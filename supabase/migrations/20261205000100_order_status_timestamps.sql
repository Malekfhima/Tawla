-- Additive migration only: existing tables, columns and policies are untouched.
-- Required by the admin statistics (average preparation time).
-- Run with: supabase db push   (or paste into the Supabase SQL editor)

alter table public.orders
  add column if not exists ready_at timestamptz;

alter table public.orders
  add column if not exists served_at timestamptz;

create or replace function public.set_order_status_timestamps()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'ready' and (old.status is distinct from 'ready') then
    new.ready_at := now();
  end if;

  if new.status = 'served' and (old.status is distinct from 'served') then
    new.served_at := now();
  end if;

  return new;
end;
$$;

drop trigger if exists trg_order_status_timestamps on public.orders;

create trigger trg_order_status_timestamps
before update of status on public.orders
for each row
execute function public.set_order_status_timestamps();
