-- =============================================================================
-- Tawla — order ratings
-- Guests can rate a served order once (1-5 stars + optional comment).
-- Direct table access stays private: the only write path is the RPC below.
-- =============================================================================

create table if not exists public.order_ratings (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 300),
  created_at timestamptz not null default now()
);

create index if not exists order_ratings_created_at_idx
  on public.order_ratings (created_at desc);

-- ---------------------------------------------------------------------------
-- Public submission by unguessable order UUID
-- ---------------------------------------------------------------------------

create or replace function public.submit_order_rating(
  p_order_id uuid,
  p_rating integer,
  p_comment text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_status text;
  v_comment text;
  v_inserted uuid;
begin
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'invalid_rating' using errcode = 'P0001';
  end if;

  v_comment := nullif(
    btrim(regexp_replace(coalesce(p_comment, ''), '[[:cntrl:]]', ' ', 'g')),
    ''
  );

  if v_comment is not null and char_length(v_comment) > 300 then
    raise exception 'invalid_comment' using errcode = 'P0001';
  end if;

  select o.status
    into v_status
    from public.orders o
   where o.id = p_order_id;

  if not found then
    raise exception 'order_not_found' using errcode = 'P0001';
  end if;

  if v_status <> 'served' then
    raise exception 'order_not_served' using errcode = 'P0001';
  end if;

  insert into public.order_ratings (order_id, rating, comment)
  values (p_order_id, p_rating, v_comment)
  on conflict (order_id) do nothing
  returning id into v_inserted;

  if v_inserted is null then
    raise exception 'already_rated' using errcode = 'P0001';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.order_ratings enable row level security;

-- Staff can read feedback; guests write only through submit_order_rating().
drop policy if exists order_ratings_staff_read on public.order_ratings;
create policy order_ratings_staff_read
on public.order_ratings for select
to authenticated
using (public.is_staff());

-- ---------------------------------------------------------------------------
-- Least-privilege grants
-- ---------------------------------------------------------------------------

revoke all on public.order_ratings from anon, authenticated;
grant select on public.order_ratings to authenticated;

revoke all on function public.submit_order_rating(uuid, integer, text) from public;
grant execute on function public.submit_order_rating(uuid, integer, text) to anon, authenticated;

notify pgrst, 'reload schema';
