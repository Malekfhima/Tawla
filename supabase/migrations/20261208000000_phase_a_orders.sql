-- =============================================================================
-- Tawla — Phase A (guest experience)
-- Additive only: no table, column or policy is dropped.
--   * short readable order code (A-42) + order_events trail
--   * guest cancellation of its own order, staff cancellation with a reason
--   * staff-assisted order creation and edition before preparation
--   * shared table view (table_orders) and "for the table" lines
--   * preparation time estimate from recent history
--   * multi-size WebP menu images + blurred placeholder
--   * bill requests carry the chosen payment method, guests can cancel a call
-- Run after 20261207000000_service_requests.sql.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------

alter table public.restaurants
  add column if not exists default_wait_minutes integer not null default 12;

alter table public.restaurants
  drop constraint if exists restaurants_default_wait_minutes_check;

alter table public.restaurants
  add constraint restaurants_default_wait_minutes_check
  check (default_wait_minutes between 1 and 120);

alter table public.orders
  add column if not exists code text;

alter table public.orders
  add column if not exists created_by uuid references public.staff (user_id) on delete set null;

alter table public.order_items
  add column if not exists shared boolean not null default false;

alter table public.menu_items
  add column if not exists image_variants jsonb;

-- Tiny inline WebP (data URI) shown while the real picture downloads.
alter table public.menu_items
  add column if not exists image_blur text;

alter table public.service_requests
  add column if not exists payment_method text;

alter table public.service_requests
  drop constraint if exists service_requests_payment_method_check;

alter table public.service_requests
  add constraint service_requests_payment_method_check
  check (payment_method is null or payment_method in ('cash', 'card'));

-- ---------------------------------------------------------------------------
-- Short order code: A-01, A-02, … unique for the lifetime of the restaurant.
-- ---------------------------------------------------------------------------

create sequence if not exists public.order_code_seq;

create or replace function public.set_order_code()
returns trigger
language plpgsql
as $$
begin
  if new.code is null then
    new.code := 'A-' || lpad(nextval('public.order_code_seq')::text, 2, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_set_order_code on public.orders;
create trigger trg_set_order_code
before insert on public.orders
for each row
execute function public.set_order_code();

-- Backfill existing orders, oldest first, then align the sequence.
with numbered as (
  select id, row_number() over (order by created_at, id) as rn
  from public.orders
  where code is null
)
update public.orders o
   set code = 'A-' || lpad(numbered.rn::text, 2, '0')
  from numbered
 where o.id = numbered.id;

select setval(
  'public.order_code_seq',
  coalesce(
    (select max(substring(code from 3)::bigint) from public.orders where code ~ '^A-[0-9]+$'),
    0
  ) + 1,
  false
);

create unique index if not exists orders_code_key on public.orders (code);

create index if not exists orders_table_active_idx
  on public.orders (table_id, status, created_at);

-- ---------------------------------------------------------------------------
-- Order events (audit trail). Staff read only; writes go through functions.
-- ---------------------------------------------------------------------------

create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  event text not null check (char_length(event) between 1 and 40),
  actor uuid references public.staff (user_id) on delete set null,
  reason text check (reason is null or char_length(reason) between 1 and 200),
  created_at timestamptz not null default now()
);

create index if not exists order_events_order_id_created_at_idx
  on public.order_events (order_id, created_at desc);

alter table public.order_events enable row level security;

drop policy if exists order_events_staff_read on public.order_events;
create policy order_events_staff_read
on public.order_events for select
to authenticated
using (public.is_staff());

revoke all on public.order_events from anon, authenticated;
grant select on public.order_events to authenticated;

-- Plain status transitions are traced automatically. Cancellations carry a
-- reason and are written by cancel_my_order / staff_cancel_order instead.
create or replace function public.log_order_status_event()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status is distinct from old.status and new.status <> 'cancelled' then
    insert into public.order_events (order_id, event, actor)
    values (new.id, 'status_' || new.status, auth.uid());
  end if;
  return new;
end;
$$;

drop trigger if exists trg_log_order_status_event on public.orders;
create trigger trg_log_order_status_event
after update of status on public.orders
for each row
execute function public.log_order_status_event();

-- ---------------------------------------------------------------------------
-- Shared order helpers (never callable by a client)
-- ---------------------------------------------------------------------------

-- Shape + availability validation, scoped to the table's restaurant.
create or replace function public._validate_order_items(
  p_restaurant_id uuid,
  p_items jsonb
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_distinct integer;
  v_valid integer;
begin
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
       or (e ? 'shared' and jsonb_typeof(e -> 'shared') not in ('boolean', 'null'))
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
   where c.restaurant_id = p_restaurant_id
     and mi.available
     and mi.id in (
       select (e ->> 'menu_item_id')::uuid
       from jsonb_array_elements(p_items) as e
     );

  if v_valid <> v_distinct then
    raise exception 'item_unavailable' using errcode = 'P0001';
  end if;
end;
$$;

-- Total is always recomputed from menu_items: a client-sent price is ignored.
create or replace function public._order_items_total(p_items jsonb)
returns numeric
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(sum(mi.price * (e ->> 'quantity')::integer), 0)
  from jsonb_array_elements(p_items) as e
  join public.menu_items mi on mi.id = (e ->> 'menu_item_id')::uuid;
$$;

create or replace function public._insert_order_lines(p_order_id uuid, p_items jsonb)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  insert into public.order_items (order_id, menu_item_id, name, unit_price, quantity, shared)
  select p_order_id,
         mi.id,
         mi.name_fr,
         mi.price,
         (e ->> 'quantity')::integer,
         coalesce((e ->> 'shared')::boolean, false)
  from jsonb_array_elements(p_items) as e
  join public.menu_items mi on mi.id = (e ->> 'menu_item_id')::uuid;
$$;

revoke all on function public._validate_order_items(uuid, jsonb) from public;
revoke all on function public._order_items_total(jsonb) from public;
revoke all on function public._insert_order_lines(uuid, jsonb) from public;

-- ---------------------------------------------------------------------------
-- Guest order creation (unchanged signature, shared lines supported)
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

  perform public._validate_order_items(v_table.restaurant_id, p_items);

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

  v_total := public._order_items_total(p_items);

  insert into public.orders (table_id, person_name, status, total, note)
  values (v_table.id, v_person, 'new', v_total, v_note)
  returning id into v_order_id;

  perform public._insert_order_lines(v_order_id, p_items);

  return v_order_id;
end;
$$;

revoke all on function public.create_order(text, text, jsonb, text) from public;
grant execute on function public.create_order(text, text, jsonb, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Guest cancellation: only its own table's order, only while `new`.
-- ---------------------------------------------------------------------------

create or replace function public.cancel_my_order(p_token text, p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_table_id uuid;
  v_status text;
  v_order_table uuid;
begin
  select t.id into v_table_id from public.tables t where t.token = p_token;

  if v_table_id is null then
    raise exception 'invalid_table' using errcode = 'P0001';
  end if;

  select o.status, o.table_id
    into v_status, v_order_table
    from public.orders o
   where o.id = p_order_id;

  -- Same answer for "unknown" and "another table's order": nothing leaks.
  if v_order_table is null or v_order_table <> v_table_id then
    raise exception 'order_not_found' using errcode = 'P0001';
  end if;

  if v_status <> 'new' then
    raise exception 'order_not_cancellable' using errcode = 'P0001';
  end if;

  update public.orders
     set status = 'cancelled'
   where id = p_order_id
     and status = 'new';

  if not found then
    raise exception 'order_not_cancellable' using errcode = 'P0001';
  end if;

  insert into public.order_events (order_id, event, actor)
  values (p_order_id, 'cancelled_by_guest', null);
end;
$$;

revoke all on function public.cancel_my_order(text, uuid) from public;
grant execute on function public.cancel_my_order(text, uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Staff cancellation with a mandatory reason
-- ---------------------------------------------------------------------------

create or replace function public.staff_cancel_order(p_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_reason text;
  v_status text;
begin
  if not public.is_staff() then
    raise exception 'not_staff' using errcode = 'P0001';
  end if;

  v_reason := nullif(btrim(regexp_replace(coalesce(p_reason, ''), '[[:cntrl:]]', ' ', 'g')), '');

  if v_reason is null or char_length(v_reason) < 3 or char_length(v_reason) > 200 then
    raise exception 'invalid_reason' using errcode = 'P0001';
  end if;

  select o.status into v_status from public.orders o where o.id = p_id;

  if v_status is null then
    raise exception 'order_not_found' using errcode = 'P0001';
  end if;

  if v_status not in ('new', 'preparing', 'ready') then
    raise exception 'order_not_cancellable' using errcode = 'P0001';
  end if;

  update public.orders
     set status = 'cancelled'
   where id = p_id
     and status in ('new', 'preparing', 'ready');

  insert into public.order_events (order_id, event, actor, reason)
  values (p_id, 'cancelled_by_staff', auth.uid(), v_reason);
end;
$$;

revoke all on function public.staff_cancel_order(uuid, text) from public;
grant execute on function public.staff_cancel_order(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Staff-assisted order (same price computation, traced as created_by)
-- ---------------------------------------------------------------------------

create or replace function public.create_order_staff(
  p_table_id uuid,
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
  v_person text;
  v_note text;
  v_order_id uuid;
begin
  if not public.is_staff() then
    raise exception 'not_staff' using errcode = 'P0001';
  end if;

  select t.id, t.restaurant_id into v_table
    from public.tables t
   where t.id = p_table_id;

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

  perform public._validate_order_items(v_table.restaurant_id, p_items);

  insert into public.orders (table_id, person_name, status, total, note, created_by)
  values (
    v_table.id,
    v_person,
    'new',
    public._order_items_total(p_items),
    v_note,
    auth.uid()
  )
  returning id into v_order_id;

  perform public._insert_order_lines(v_order_id, p_items);

  insert into public.order_events (order_id, event, actor)
  values (v_order_id, 'created_by_staff', auth.uid());

  return v_order_id;
end;
$$;

revoke all on function public.create_order_staff(uuid, text, jsonb, text) from public;
grant execute on function public.create_order_staff(uuid, text, jsonb, text) to authenticated;

-- Staff edition before preparation: lines are replaced, totals recomputed.
create or replace function public.staff_update_order(
  p_id uuid,
  p_person text,
  p_items jsonb,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order record;
  v_person text;
  v_note text;
begin
  if not public.is_staff() then
    raise exception 'not_staff' using errcode = 'P0001';
  end if;

  select o.id, o.status, t.restaurant_id
    into v_order
    from public.orders o
    join public.tables t on t.id = o.table_id
   where o.id = p_id;

  if not found then
    raise exception 'order_not_found' using errcode = 'P0001';
  end if;

  -- Once the kitchen started, changes go through cancellation.
  if v_order.status <> 'new' then
    raise exception 'order_not_editable' using errcode = 'P0001';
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

  perform public._validate_order_items(v_order.restaurant_id, p_items);

  delete from public.order_items where order_id = p_id;

  perform public._insert_order_lines(p_id, p_items);

  update public.orders
     set person_name = v_person,
         note = v_note,
         total = public._order_items_total(p_items)
   where id = p_id
     and status = 'new';

  insert into public.order_events (order_id, event, actor)
  values (p_id, 'edited_by_staff', auth.uid());
end;
$$;

revoke all on function public.staff_update_order(uuid, text, jsonb, text) from public;
grant execute on function public.staff_update_order(uuid, text, jsonb, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Preparation time estimate (last 14 days of ready orders, configurable fallback)
-- ---------------------------------------------------------------------------

create or replace function public.estimated_wait_minutes()
returns integer
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    (
      select ceil(extract(epoch from avg(o.ready_at - o.created_at)) / 60)::integer
      from public.orders o
      where o.ready_at is not null
        and o.status in ('ready', 'served')
        and o.created_at > now() - interval '14 days'
    ),
    (select r.default_wait_minutes from public.restaurants r order by r.id limit 1),
    12
  );
$$;

revoke all on function public.estimated_wait_minutes() from public;
grant execute on function public.estimated_wait_minutes() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Public tracking v2: code, total, estimate, shared lines
-- ---------------------------------------------------------------------------

create or replace function public.order_tracking(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'code', o.code,
    'status', o.status,
    'personName', o.person_name,
    'total', o.total,
    'etaMinutes', public.estimated_wait_minutes(),
    'items', coalesce(
      (
        select jsonb_agg(
                 jsonb_build_object(
                   'id', oi.id,
                   'name', oi.name,
                   'quantity', oi.quantity,
                   'ready', oi.ready,
                   'shared', oi.shared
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

-- ---------------------------------------------------------------------------
-- Shared table: active orders of THE token's table only
-- ---------------------------------------------------------------------------

create or replace function public.table_orders(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_table record;
  v_orders jsonb;
  v_total numeric;
begin
  select t.id, t.number
    into v_table
    from public.tables t
   where t.token = p_token;

  if not found then
    raise exception 'invalid_table' using errcode = 'P0001';
  end if;

  select coalesce(
           jsonb_agg(
             jsonb_build_object(
               'id', o.id,
               'code', o.code,
               'personName', o.person_name,
               'status', o.status,
               'total', o.total,
               'createdAt', o.created_at,
               'items', coalesce(
                 (
                   select jsonb_agg(
                            jsonb_build_object(
                              'name', oi.name,
                              'quantity', oi.quantity,
                              'ready', oi.ready,
                              'shared', oi.shared
                            )
                            order by oi.name
                          )
                   from public.order_items oi
                   where oi.order_id = o.id
                 ),
                 '[]'::jsonb
               )
             )
             order by o.created_at
           ),
           '[]'::jsonb
         ),
         coalesce(sum(o.total), 0)
    into v_orders, v_total
    from public.orders o
   where o.table_id = v_table.id
     and o.status in ('new', 'preparing', 'ready');

  return jsonb_build_object(
    'tableNumber', v_table.number,
    'orders', v_orders,
    'total', v_total
  );
end;
$$;

revoke all on function public.table_orders(text) from public;
grant execute on function public.table_orders(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Service requests: payment method + guest cancellation
-- ---------------------------------------------------------------------------

create or replace function public.request_service(
  p_token text,
  p_type text,
  p_payment_method text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_table_id uuid;
  v_existing_id uuid;
  v_recent integer;
  v_payment text;
begin
  select t.id into v_table_id
    from public.tables t
   where t.token = p_token;

  if v_table_id is null then
    raise exception 'invalid_table' using errcode = 'P0001';
  end if;

  if p_type is null or p_type not in ('waiter', 'bill', 'water', 'other') then
    raise exception 'invalid_service_type' using errcode = 'P0001';
  end if;

  if p_payment_method is not null and p_payment_method not in ('cash', 'card') then
    raise exception 'invalid_payment_method' using errcode = 'P0001';
  end if;

  -- Only a bill request can carry a payment preference.
  v_payment := case when p_type = 'bill' then p_payment_method else null end;

  perform pg_advisory_xact_lock(hashtext(v_table_id::text)::bigint);

  select sr.id into v_existing_id
    from public.service_requests sr
   where sr.table_id = v_table_id
     and sr.type = p_type
     and sr.status = 'open'
   limit 1;

  if v_existing_id is not null then
    if v_payment is not null then
      update public.service_requests
         set payment_method = v_payment
       where id = v_existing_id;
    end if;
    return v_existing_id;
  end if;

  select count(*) into v_recent
    from public.service_requests sr
   where sr.table_id = v_table_id
     and sr.created_at > now() - interval '10 minutes';

  if v_recent >= 5 then
    raise exception 'service_rate_limited' using errcode = 'P0001';
  end if;

  insert into public.service_requests (table_id, type, payment_method)
  values (v_table_id, p_type, v_payment)
  returning id into v_existing_id;

  return v_existing_id;
end;
$$;

-- Backwards-compatible 2-argument form (used by the first release).
create or replace function public.request_service(p_token text, p_type text)
returns uuid
language sql
security definer
set search_path = public, pg_temp
as $$
  select public.request_service(p_token, p_type, null);
$$;

revoke all on function public.request_service(text, text, text) from public;
revoke all on function public.request_service(text, text) from public;
grant execute on function public.request_service(text, text, text) to anon, authenticated;
grant execute on function public.request_service(text, text) to anon, authenticated;

-- A guest may withdraw a call that has not been handled yet.
create or replace function public.cancel_service_request(p_token text, p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_table_id uuid;
begin
  select t.id into v_table_id from public.tables t where t.token = p_token;

  if v_table_id is null then
    raise exception 'invalid_table' using errcode = 'P0001';
  end if;

  delete from public.service_requests sr
   where sr.id = p_request_id
     and sr.table_id = v_table_id
     and sr.status = 'open';
end;
$$;

revoke all on function public.cancel_service_request(text, uuid) from public;
grant execute on function public.cancel_service_request(text, uuid) to anon, authenticated;

notify pgrst, 'reload schema';
