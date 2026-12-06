-- =============================================================================
-- Tawla — per-dish readiness
-- Staff can mark each order line as ready; guests follow it through the public
-- tracking endpoint. Additive only: no table or column is dropped.
-- Run after 20261205000300_order_ratings.sql.
-- =============================================================================

alter table public.order_items
  add column if not exists ready boolean not null default false;

-- Staff may update the readiness flag (and nothing else on the line).
drop policy if exists order_items_staff_update on public.order_items;

create policy order_items_staff_update
on public.order_items for update
to authenticated
using (public.is_staff())
with check (public.is_staff());

grant update (ready) on public.order_items to authenticated;

-- Public tracking: status + per-line readiness, resolved by unguessable UUID.
create or replace function public.order_tracking(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'status', o.status,
    'items', coalesce(
      (
        select jsonb_agg(
                 jsonb_build_object(
                   'id', oi.id,
                   'name', oi.name,
                   'quantity', oi.quantity,
                   'ready', oi.ready
                 )
                 order by oi.name
               )
        from public.order_items oi
        where oi.order_id = o.id
      ),
      '[]'::jsonb
    )
  )
  from public.orders o
  where o.id = p_id;
$$;

revoke all on function public.order_tracking(uuid) from public;
grant execute on function public.order_tracking(uuid) to anon, authenticated;

-- Keep the kitchen boards in sync when a dish is marked ready elsewhere.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'order_items'
    ) then
      execute 'alter publication supabase_realtime add table public.order_items';
    end if;
  end if;
end;
$$;

notify pgrst, 'reload schema';
