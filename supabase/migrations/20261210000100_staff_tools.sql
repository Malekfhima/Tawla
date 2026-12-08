-- =============================================================================
-- Phase D + transverse — staff tools
--   * configurable waiting thresholds (green / orange / red)
--   * one-gesture sold-out for staff (RPC, staff only)
--   * "active table" option: staff opens a table before orders are accepted
--   * realtime publication for menu availability (clients see sold-out live)
-- =============================================================================

alter table public.restaurants
  add column if not exists wait_warn_minutes integer not null default 8;
alter table public.restaurants
  add column if not exists wait_late_minutes integer not null default 15;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'restaurants_wait_warn_minutes_check'
  ) then
    alter table public.restaurants
      add constraint restaurants_wait_warn_minutes_check
      check (wait_warn_minutes between 1 and 120);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'restaurants_wait_late_minutes_check'
  ) then
    alter table public.restaurants
      add constraint restaurants_wait_late_minutes_check
      check (wait_late_minutes between wait_warn_minutes and 240);
  end if;
end;
$$;

alter table public.tables
  add column if not exists active boolean not null default true;

-- ---------------------------------------------------------------------------
-- Active table gate: applies to client and staff order creation alike.
-- Default true keeps existing QR codes working until the restaurant opts in.
-- ---------------------------------------------------------------------------

create or replace function public.enforce_active_table()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not exists (
    select 1 from public.tables t where t.id = new.table_id and t.active
  ) then
    raise exception 'table_inactive' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_active_table on public.orders;
create trigger trg_enforce_active_table
before insert on public.orders
for each row
execute function public.enforce_active_table();

-- ---------------------------------------------------------------------------
-- Staff RPCs (security definer, explicit role checks)
-- ---------------------------------------------------------------------------

create or replace function public.set_table_active(
  p_table_id uuid,
  p_active boolean
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_staff() then
    raise exception 'not_staff' using errcode = 'P0001';
  end if;

  update public.tables set active = p_active where id = p_table_id;
  if not found then
    raise exception 'invalid_table' using errcode = 'P0001';
  end if;
end;
$$;

create or replace function public.set_menu_item_available(
  p_item_id uuid,
  p_available boolean
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_staff() then
    raise exception 'not_staff' using errcode = 'P0001';
  end if;

  update public.menu_items set available = p_available where id = p_item_id;
  if not found then
    raise exception 'invalid_item' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.set_table_active(uuid, boolean) from public;
grant execute on function public.set_table_active(uuid, boolean) to authenticated;

revoke all on function public.set_menu_item_available(uuid, boolean) from public;
grant execute on function public.set_menu_item_available(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime: clients subscribe to menu_items availability updates.
-- ---------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'menu_items'
    ) then
      execute 'alter publication supabase_realtime add table public.menu_items';
    end if;
  end if;
end;
$$;

notify pgrst, 'reload schema';
