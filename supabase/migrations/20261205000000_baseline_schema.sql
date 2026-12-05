-- =============================================================================
-- Tawla — baseline schema (idempotent)
-- Creates the tables described in the specification, their indexes, RLS
-- policies, the RPC functions used by the application, and realtime.
-- No existing table is dropped. Safe to run on the empty project.
-- Run order: this file, then order_status_timestamps, then menu_images_storage.
-- =============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  currency text not null default 'TND' check (char_length(currency) between 1 and 8)
);

create table if not exists public.tables (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  number integer not null check (number between 1 and 999),
  token text not null unique check (char_length(token) between 16 and 128),
  constraint tables_restaurant_number_key unique (restaurant_id, number)
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name_fr text not null check (char_length(name_fr) between 1 and 80),
  name_ar text not null check (char_length(name_ar) between 1 and 80),
  name_en text not null check (char_length(name_en) between 1 and 80),
  position integer not null default 0 check (position >= 0)
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete cascade,
  name_fr text not null check (char_length(name_fr) between 1 and 80),
  name_ar text not null check (char_length(name_ar) between 1 and 80),
  name_en text not null check (char_length(name_en) between 1 and 80),
  description_fr text check (description_fr is null or char_length(description_fr) <= 500),
  price numeric(10, 3) not null check (price >= 0),
  image_url text,
  available boolean not null default true,
  position integer not null default 0 check (position >= 0)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references public.tables (id) on delete restrict,
  person_name text not null check (char_length(person_name) between 1 and 40),
  status text not null default 'new'
    check (status in ('new', 'preparing', 'ready', 'served', 'cancelled')),
  total numeric(10, 3) not null default 0 check (total >= 0),
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now(),
  ready_at timestamptz,
  served_at timestamptz
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  menu_item_id uuid not null references public.menu_items (id) on delete restrict,
  name text not null,
  unit_price numeric(10, 3) not null check (unit_price >= 0),
  quantity integer not null check (quantity between 1 and 20)
);

create table if not exists public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('admin', 'kitchen', 'waiter'))
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists tables_restaurant_id_idx on public.tables (restaurant_id);
create index if not exists categories_restaurant_position_idx
  on public.categories (restaurant_id, position);
create index if not exists menu_items_category_position_idx
  on public.menu_items (category_id, position);
create index if not exists orders_table_created_at_idx
  on public.orders (table_id, created_at desc);
create index if not exists orders_status_created_at_idx
  on public.orders (status, created_at);
create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists order_items_menu_item_id_idx on public.order_items (menu_item_id);

-- At least one restaurant is required by the app (single-tenant assumption).
insert into public.restaurants (name, currency)
select 'Tawla', 'TND'
where not exists (select 1 from public.restaurants);

-- ---------------------------------------------------------------------------
-- Authorization helpers
-- ---------------------------------------------------------------------------

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.staff s where s.user_id = auth.uid()
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.staff s
    where s.user_id = auth.uid() and s.role = 'admin'
  );
$$;

-- Public token resolution. Avoids exposing every table token through a
-- public SELECT policy on public.tables.
create or replace function public.get_table_by_token(p_token text)
returns table (
  id uuid,
  number integer,
  restaurant_id uuid,
  restaurant_name text,
  currency text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select t.id, t.number, t.restaurant_id, r.name, r.currency
  from public.tables t
  join public.restaurants r on r.id = t.restaurant_id
  where t.token = p_token
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- Order creation (price computation, availability, rate limit)
-- ---------------------------------------------------------------------------

create or replace function public.create_order(
  p_token text,
  p_person text,
  p_items jsonb,
  p_note text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_table record;
  v_order_id uuid;
  v_person text;
  v_note text;
  v_total numeric(10, 3);
  v_recent integer;
  v_distinct integer;
  v_valid integer;
begin
  select t.id, t.restaurant_id
    into v_table
    from public.tables t
   where t.token = p_token;

  if not found then
    raise exception 'invalid_table' using errcode = 'P0001';
  end if;

  v_person := btrim(regexp_replace(coalesce(p_person, ''), '[[:cntrl:]]', '', 'g'));
  v_person := regexp_replace(v_person, '[[:space:]]+', ' ', 'g');

  if v_person is null or char_length(v_person) < 1 or char_length(v_person) > 40 then
    raise exception 'invalid_name' using errcode = 'P0001';
  end if;

  v_note := nullif(
    btrim(regexp_replace(coalesce(p_note, ''), '[[:cntrl:]]', ' ', 'g')),
    ''
  );

  if v_note is not null and char_length(v_note) > 200 then
    raise exception 'invalid_note' using errcode = 'P0001';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'invalid_items' using errcode = 'P0001';
  end if;

  if jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'invalid_items' using errcode = 'P0001';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_items) as e
    where jsonb_typeof(e) <> 'object'
       or jsonb_typeof(e -> 'menu_item_id') is distinct from 'string'
       or (e ->> 'menu_item_id') !~*
          '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or jsonb_typeof(e -> 'quantity') is distinct from 'number'
  ) then
    raise exception 'invalid_items' using errcode = 'P0001';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_items) as e
    where coalesce(
            case
              when (e ->> 'quantity') ~ '^[0-9]+$' then (e ->> 'quantity')::integer
              else -1
            end,
            -1
          ) not between 1 and 20
  ) then
    raise exception 'invalid_quantity' using errcode = 'P0001';
  end if;

  select count(distinct (e ->> 'menu_item_id')::uuid)
    into v_distinct
    from jsonb_array_elements(p_items) as e;

  select count(*)
    into v_valid
    from public.menu_items mi
    join public.categories c on c.id = mi.category_id
   where c.restaurant_id = v_table.restaurant_id
     and mi.available
     and mi.id in (
       select (e ->> 'menu_item_id')::uuid
       from jsonb_array_elements(p_items) as e
     );

  if v_valid <> v_distinct then
    raise exception 'item_unavailable' using errcode = 'P0001';
  end if;

  -- Serialize concurrent submissions for the same table, then enforce
  -- 10 orders per rolling minute.
  perform pg_advisory_xact_lock(hashtext(v_table.id::text)::bigint);

  select count(*)
    into v_recent
    from public.orders o
   where o.table_id = v_table.id
     and o.created_at > now() - interval '1 minute';

  if v_recent >= 10 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  select coalesce(sum(mi.price * (e ->> 'quantity')::integer), 0)
    into v_total
    from jsonb_array_elements(p_items) as e
    join public.menu_items mi on mi.id = (e ->> 'menu_item_id')::uuid;

  insert into public.orders (table_id, person_name, status, total, note)
  values (v_table.id, v_person, 'new', v_total, v_note)
  returning id into v_order_id;

  insert into public.order_items (order_id, menu_item_id, name, unit_price, quantity)
  select v_order_id, mi.id, mi.name_fr, mi.price, (e ->> 'quantity')::integer
  from jsonb_array_elements(p_items) as e
  join public.menu_items mi on mi.id = (e ->> 'menu_item_id')::uuid;

  return v_order_id;
end;
$$;

-- Public status polling by unguessable order UUID.
create or replace function public.order_status(p_id uuid)
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select o.status from public.orders o where o.id = p_id;
$$;

-- ---------------------------------------------------------------------------
-- Status transition enforcement (database-level safety net)
-- ---------------------------------------------------------------------------

create or replace function public.enforce_order_status_transition()
returns trigger
language plpgsql
as $$
begin
  if new.status = old.status then
    return new;
  end if;

  if (old.status = 'new' and new.status in ('preparing', 'cancelled'))
     or (old.status = 'preparing' and new.status in ('ready', 'cancelled'))
     or (old.status = 'ready' and new.status in ('served', 'cancelled')) then
    return new;
  end if;

  raise exception 'invalid_status_transition' using errcode = 'P0001';
end;
$$;

drop trigger if exists trg_enforce_order_status_transition on public.orders;

create trigger trg_enforce_order_status_transition
before update of status on public.orders
for each row
execute function public.enforce_order_status_transition();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.restaurants enable row level security;
alter table public.tables enable row level security;
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.staff enable row level security;

drop policy if exists restaurants_public_read on public.restaurants;
create policy restaurants_public_read
on public.restaurants for select
to anon, authenticated
using (true);

drop policy if exists restaurants_admin_write on public.restaurants;
create policy restaurants_admin_write
on public.restaurants for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Tokens are secrets: only staff can read tables directly. Guests resolve one
-- table through public.get_table_by_token().
drop policy if exists tables_staff_read on public.tables;
create policy tables_staff_read
on public.tables for select
to authenticated
using (public.is_staff());

drop policy if exists tables_admin_write on public.tables;
create policy tables_admin_write
on public.tables for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists categories_public_read on public.categories;
create policy categories_public_read
on public.categories for select
to anon, authenticated
using (true);

drop policy if exists categories_admin_write on public.categories;
create policy categories_admin_write
on public.categories for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists menu_items_public_read on public.menu_items;
create policy menu_items_public_read
on public.menu_items for select
to anon, authenticated
using (true);

drop policy if exists menu_items_admin_write on public.menu_items;
create policy menu_items_admin_write
on public.menu_items for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Orders are visible to staff only. Guests only reach their own order through
-- order_status(uuid); creation goes through create_order().
drop policy if exists orders_staff_read on public.orders;
create policy orders_staff_read
on public.orders for select
to authenticated
using (public.is_staff());

drop policy if exists orders_staff_update on public.orders;
create policy orders_staff_update
on public.orders for update
to authenticated
using (public.is_staff())
with check (public.is_staff());

drop policy if exists order_items_staff_read on public.order_items;
create policy order_items_staff_read
on public.order_items for select
to authenticated
using (public.is_staff());

drop policy if exists staff_read_own on public.staff;
create policy staff_read_own
on public.staff for select
to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists staff_admin_write on public.staff;
create policy staff_admin_write
on public.staff for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Least-privilege grants
-- ---------------------------------------------------------------------------

revoke all on public.restaurants from anon, authenticated;
grant select on public.restaurants to anon, authenticated;
grant insert, update, delete on public.restaurants to authenticated;

revoke all on public.tables from anon, authenticated;
grant select, insert, update, delete on public.tables to authenticated;

revoke all on public.categories from anon, authenticated;
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;

revoke all on public.menu_items from anon, authenticated;
grant select on public.menu_items to anon, authenticated;
grant insert, update, delete on public.menu_items to authenticated;

revoke all on public.orders from anon, authenticated;
grant select on public.orders to authenticated;
-- Staff may only move an order through its status, never rewrite amounts.
grant update (status) on public.orders to authenticated;

revoke all on public.order_items from anon, authenticated;
grant select on public.order_items to authenticated;

revoke all on public.staff from anon, authenticated;
grant select, insert, update, delete on public.staff to authenticated;

revoke all on function public.is_staff() from public;
revoke all on function public.is_admin() from public;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.is_admin() to authenticated;

revoke all on function public.get_table_by_token(text) from public;
grant execute on function public.get_table_by_token(text) to anon, authenticated;

revoke all on function public.create_order(text, text, jsonb, text) from public;
grant execute on function public.create_order(text, text, jsonb, text) to anon, authenticated;

revoke all on function public.order_status(uuid) from public;
grant execute on function public.order_status(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Realtime for the kitchen board
-- ---------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'orders'
    ) then
      execute 'alter publication supabase_realtime add table public.orders';
    end if;
  end if;
end;
$$;

notify pgrst, 'reload schema';
