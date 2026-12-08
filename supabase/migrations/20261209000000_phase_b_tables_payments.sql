-- =============================================================================
-- Tawla — Phase B (sessions, addition, paiements, fidélité, confidentialité)
-- Additive only: existing tables and policies are untouched, new columns are
-- nullable or carry a default.
--   * one open session per table, orders attached to it
--   * bill payload / splits (equal, per person, per dish) with exact rounding
--   * cash / card payments recorded by staff, table closing
--   * loyalty with a hashed phone number (never the raw number)
--   * configurable retention + purge function
-- Run after 20261208000200_service_role_grants.sql.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Configuration
-- ---------------------------------------------------------------------------

alter table public.restaurants
  add column if not exists loyalty_reward_threshold integer not null default 8;

alter table public.restaurants
  drop constraint if exists restaurants_loyalty_threshold_check;
alter table public.restaurants
  add constraint restaurants_loyalty_threshold_check
  check (loyalty_reward_threshold between 2 and 50);

alter table public.restaurants
  add column if not exists retention_days integer not null default 90;

alter table public.restaurants
  drop constraint if exists restaurants_retention_days_check;
alter table public.restaurants
  add constraint restaurants_retention_days_check
  check (retention_days between 7 and 3650);

-- ---------------------------------------------------------------------------
-- Table sessions: one meal = one session, orders are attached to it
-- ---------------------------------------------------------------------------

create table if not exists public.table_sessions (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references public.tables (id) on delete cascade,
  opened_at timestamptz not null default now(),
  closed_at timestamptz
);

create unique index if not exists table_sessions_one_open_per_table_idx
  on public.table_sessions (table_id)
  where closed_at is null;

create index if not exists table_sessions_table_opened_at_idx
  on public.table_sessions (table_id, opened_at desc);

alter table public.orders
  add column if not exists session_id uuid references public.table_sessions (id) on delete set null;

create index if not exists orders_session_id_idx on public.orders (session_id);

-- ---------------------------------------------------------------------------
-- Payments
-- ---------------------------------------------------------------------------

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.table_sessions (id) on delete cascade,
  order_id uuid references public.orders (id) on delete set null,
  method text not null check (method in ('cash', 'card', 'online')),
  amount numeric(10, 3) not null check (amount > 0),
  tip numeric(10, 3) not null default 0 check (tip >= 0),
  status text not null default 'paid' check (status in ('pending', 'paid', 'failed')),
  provider_ref text,
  recorded_by uuid references public.staff (user_id) on delete set null,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists payments_session_created_at_idx
  on public.payments (session_id, created_at desc);
create unique index if not exists payments_provider_ref_key
  on public.payments (provider_ref)
  where provider_ref is not null;

-- ---------------------------------------------------------------------------
-- Loyalty: hashed phone only, no account, explicit opt-in
-- ---------------------------------------------------------------------------

create table if not exists public.loyalty_accounts (
  id uuid primary key default gen_random_uuid(),
  phone_hash text not null unique
    check (phone_hash ~ '^[a-f0-9]{32,128}$'),
  first_name text not null check (char_length(first_name) between 1 and 40),
  stamps integer not null default 0 check (stamps >= 0),
  rewards_available integer not null default 0 check (rewards_available >= 0),
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.loyalty_transactions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.loyalty_accounts (id) on delete cascade,
  order_id uuid references public.orders (id) on delete set null,
  kind text not null check (kind in ('earn', 'redeem', 'adjust')),
  delta integer not null,
  created_at timestamptz not null default now()
);

create index if not exists loyalty_transactions_account_created_at_idx
  on public.loyalty_transactions (account_id, created_at desc);

-- One stamp per order, even if the client retries the enrollment call.
create unique index if not exists loyalty_transactions_one_earn_per_order_idx
  on public.loyalty_transactions (order_id)
  where kind = 'earn' and order_id is not null;

-- ---------------------------------------------------------------------------
-- Row Level Security: staff read, functions write
-- ---------------------------------------------------------------------------

alter table public.table_sessions enable row level security;
alter table public.payments enable row level security;
alter table public.loyalty_accounts enable row level security;
alter table public.loyalty_transactions enable row level security;

drop policy if exists table_sessions_staff_read on public.table_sessions;
create policy table_sessions_staff_read
on public.table_sessions for select
to authenticated
using (public.is_staff());

drop policy if exists payments_staff_read on public.payments;
create policy payments_staff_read
on public.payments for select
to authenticated
using (public.is_staff());

drop policy if exists loyalty_accounts_staff_read on public.loyalty_accounts;
create policy loyalty_accounts_staff_read
on public.loyalty_accounts for select
to authenticated
using (public.is_staff());

drop policy if exists loyalty_transactions_staff_read on public.loyalty_transactions;
create policy loyalty_transactions_staff_read
on public.loyalty_transactions for select
to authenticated
using (public.is_staff());

revoke all on public.table_sessions from anon, authenticated;
revoke all on public.payments from anon, authenticated;
revoke all on public.loyalty_accounts from anon, authenticated;
revoke all on public.loyalty_transactions from anon, authenticated;

grant select on public.table_sessions to authenticated;
grant select on public.payments to authenticated;
grant select on public.loyalty_accounts to authenticated;
grant select on public.loyalty_transactions to authenticated;

grant select on public.table_sessions to service_role;
grant select on public.payments to service_role;
grant select on public.loyalty_accounts to service_role;
grant select on public.loyalty_transactions to service_role;

-- ---------------------------------------------------------------------------
-- Session helper (internal)
-- ---------------------------------------------------------------------------

create or replace function public._ensure_open_session(p_table_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_session_id uuid;
begin
  select ts.id into v_session_id
    from public.table_sessions ts
   where ts.table_id = p_table_id
     and ts.closed_at is null
   limit 1;

  if v_session_id is not null then
    return v_session_id;
  end if;

  -- The partial unique index resolves a race between two phones ordering at
  -- the same second: one insert wins, the other re-reads it.
  insert into public.table_sessions (table_id)
  values (p_table_id)
  on conflict do nothing;

  select ts.id into v_session_id
    from public.table_sessions ts
   where ts.table_id = p_table_id
     and ts.closed_at is null
   limit 1;

  return v_session_id;
end;
$$;

revoke all on function public._ensure_open_session(uuid) from public;

-- Attach active and recent session-less orders to a fresh session.
do $$
declare
  v_table record;
  v_session uuid;
begin
  for v_table in
    select distinct o.table_id
      from public.orders o
     where o.session_id is null
       and (o.status in ('new', 'preparing', 'ready')
            or o.created_at > now() - interval '6 hours')
  loop
    v_session := public._ensure_open_session(v_table.table_id);
    update public.orders o
       set session_id = v_session
     where o.table_id = v_table.table_id
       and o.session_id is null;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Order creation now attaches the order to the table's session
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
  v_session uuid;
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

  perform pg_advisory_xact_lock(hashtext(v_table.id::text)::bigint);

  select count(*)
    into v_recent
    from public.orders o
   where o.table_id = v_table.id
     and o.created_at > now() - interval '1 minute';

  if v_recent >= 10 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  v_session := public._ensure_open_session(v_table.id);
  v_total := public._order_items_total(p_items);

  insert into public.orders (table_id, person_name, status, total, note, session_id)
  values (v_table.id, v_person, 'new', v_total, v_note, v_session)
  returning id into v_order_id;

  perform public._insert_order_lines(v_order_id, p_items);

  return v_order_id;
end;
$$;

revoke all on function public.create_order(text, text, jsonb, text) from public;
grant execute on function public.create_order(text, text, jsonb, text) to anon, authenticated;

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

  insert into public.orders (table_id, person_name, status, total, note, created_by, session_id)
  values (
    v_table.id,
    v_person,
    'new',
    public._order_items_total(p_items),
    v_note,
    auth.uid(),
    public._ensure_open_session(v_table.id)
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

-- ---------------------------------------------------------------------------
-- Bill payload (internal, then guest by token / staff by session)
-- ---------------------------------------------------------------------------

create or replace function public._bill_payload(p_session_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_session record;
  v_total numeric(10, 3);
  v_paid numeric(10, 3);
begin
  select ts.id,
         ts.table_id,
         ts.opened_at,
         ts.closed_at,
         t.number as table_number,
         r.name as restaurant_name,
         r.currency
    into v_session
    from public.table_sessions ts
    join public.tables t on t.id = ts.table_id
    join public.restaurants r on r.id = t.restaurant_id
   where ts.id = p_session_id;

  if not found then
    raise exception 'session_not_found' using errcode = 'P0001';
  end if;

  select coalesce(sum(o.total), 0)
    into v_total
    from public.orders o
   where o.session_id = p_session_id;

  select coalesce(sum(p.amount), 0)
    into v_paid
    from public.payments p
   where p.session_id = p_session_id
     and p.status = 'paid';

  return jsonb_build_object(
    'sessionId', v_session.id,
    'tableNumber', v_session.table_number,
    'restaurantName', v_session.restaurant_name,
    'currency', v_session.currency,
    'openedAt', v_session.opened_at,
    'closedAt', v_session.closed_at,
    'total', v_total,
    'paid', v_paid,
    'remaining', greatest(v_total - v_paid, 0),
    'orders', coalesce(
      (
        select jsonb_agg(
                 jsonb_build_object(
                   'id', o.id,
                   'code', o.code,
                   'personName', o.person_name,
                   'status', o.status,
                   'total', o.total,
                   'paid', coalesce(
                     (
                       select sum(p.amount)
                       from public.payments p
                       where p.order_id = o.id and p.status = 'paid'
                     ),
                     0
                   ),
                   'items', coalesce(
                     (
                       select jsonb_agg(
                                jsonb_build_object(
                                  'name', oi.name,
                                  'quantity', oi.quantity,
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
               )
        from public.orders o
        where o.session_id = p_session_id
      ),
      '[]'::jsonb
    ),
    'payments', coalesce(
      (
        select jsonb_agg(
                 jsonb_build_object(
                   'id', p.id,
                   'orderId', p.order_id,
                   'method', p.method,
                   'amount', p.amount,
                   'tip', p.tip,
                   'status', p.status,
                   'createdAt', p.created_at
                 )
                 order by p.created_at desc
               )
        from public.payments p
        where p.session_id = p_session_id
      ),
      '[]'::jsonb
    )
  );
end;
$$;

revoke all on function public._bill_payload(uuid) from public;

-- Most recent session of a table (open one preferred): a guest can still read
-- the receipt after the staff closed the table.
create or replace function public._session_for_table(p_table_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select ts.id
  from public.table_sessions ts
  where ts.table_id = p_table_id
  order by (ts.closed_at is null) desc, ts.opened_at desc
  limit 1;
$$;

revoke all on function public._session_for_table(uuid) from public;

create or replace function public.customer_bill(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_table_id uuid;
  v_session uuid;
begin
  select t.id into v_table_id from public.tables t where t.token = p_token;

  if v_table_id is null then
    raise exception 'invalid_table' using errcode = 'P0001';
  end if;

  v_session := public._session_for_table(v_table_id);
  if v_session is null then
    return null;
  end if;

  return public._bill_payload(v_session);
end;
$$;

revoke all on function public.customer_bill(text) from public;
grant execute on function public.customer_bill(text) to anon, authenticated;

create or replace function public.staff_table_bill(p_session_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_staff() then
    raise exception 'not_staff' using errcode = 'P0001';
  end if;

  return public._bill_payload(p_session_id);
end;
$$;

revoke all on function public.staff_table_bill(uuid) from public;
grant execute on function public.staff_table_bill(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Splits with exact rounding: the parts always sum to the table total
-- ---------------------------------------------------------------------------

create or replace function public._split_millimes(p_total_millimes bigint, p_parts integer)
returns integer[]
language plpgsql
immutable
as $$
declare
  v_base bigint;
  v_rest integer;
  v_result integer[] := '{}';
  i integer;
begin
  if p_parts < 1 or p_parts > 50 then
    raise exception 'invalid_parts' using errcode = 'P0001';
  end if;

  v_base := p_total_millimes / p_parts;
  v_rest := (p_total_millimes % p_parts)::integer;

  for i in 1..p_parts loop
    v_result := v_result || (v_base + case when i <= v_rest then 1 else 0 end)::integer;
  end loop;

  return v_result;
end;
$$;

revoke all on function public._split_millimes(bigint, integer) from public;

create or replace function public._bill_split(
  p_session_id uuid,
  p_mode text,
  p_parts integer
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_total numeric(10, 3);
  v_total_millimes bigint;
  v_shares jsonb := '[]'::jsonb;
  v_amounts integer[];
  v_share record;
  v_sum bigint;
  i integer := 0;
begin
  select coalesce(sum(o.total), 0) into v_total
    from public.orders o
   where o.session_id = p_session_id;

  v_total_millimes := round(v_total * 1000)::bigint;

  if p_mode = 'equal' then
    if p_parts is null or p_parts < 2 then
      raise exception 'invalid_parts' using errcode = 'P0001';
    end if;

    v_amounts := public._split_millimes(v_total_millimes, p_parts);

    for i in 1..p_parts loop
      v_shares := v_shares || jsonb_build_object(
        'label', 'Part ' || i,
        'amount', v_amounts[i]::numeric / 1000
      );
    end loop;

  elsif p_mode = 'person' then
    for v_share in
      select o.person_name as label,
             round(sum(o.total) * 1000)::bigint as amount_millimes
        from public.orders o
       where o.session_id = p_session_id
       group by o.person_name
       order by min(o.created_at)
    loop
      v_shares := v_shares || jsonb_build_object(
        'label', v_share.label,
        'amount', v_share.amount_millimes::numeric / 1000
      );
    end loop;

  elsif p_mode = 'item' then
    for v_share in
      select oi.name as label,
             oi.quantity as quantity,
             round(oi.unit_price * oi.quantity * 1000)::bigint as amount_millimes
        from public.order_items oi
        join public.orders o on o.id = oi.order_id
       where o.session_id = p_session_id
       order by o.created_at, oi.name
    loop
      v_shares := v_shares || jsonb_build_object(
        'label', v_share.quantity || '× ' || v_share.label,
        'amount', v_share.amount_millimes::numeric / 1000
      );
    end loop;

    -- Absorb the rounding difference on the last line so the sum is exact.
    select coalesce(sum((share ->> 'amount')::numeric), 0) * 1000
      into v_sum
      from jsonb_array_elements(v_shares) as share;

    if jsonb_array_length(v_shares) > 0 and v_sum <> v_total_millimes then
      v_shares := jsonb_set(
        v_shares,
        array[(jsonb_array_length(v_shares) - 1)::text, 'amount'],
        to_jsonb(
          (((v_shares -> -1) ->> 'amount')::numeric
            + (v_total_millimes - v_sum)::numeric / 1000)
        )
      );
    end if;

  else
    raise exception 'invalid_split_mode' using errcode = 'P0001';
  end if;

  return jsonb_build_object(
    'mode', p_mode,
    'total', v_total,
    'shares', v_shares
  );
end;
$$;

revoke all on function public._bill_split(uuid, text, integer) from public;

create or replace function public.bill_split_by_token(
  p_token text,
  p_mode text,
  p_parts integer default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_table_id uuid;
  v_session uuid;
begin
  select t.id into v_table_id from public.tables t where t.token = p_token;

  if v_table_id is null then
    raise exception 'invalid_table' using errcode = 'P0001';
  end if;

  v_session := public._session_for_table(v_table_id);
  if v_session is null then
    raise exception 'session_not_found' using errcode = 'P0001';
  end if;

  return public._bill_split(v_session, p_mode, p_parts);
end;
$$;

revoke all on function public.bill_split_by_token(text, text, integer) from public;
grant execute on function public.bill_split_by_token(text, text, integer) to anon, authenticated;

create or replace function public.bill_split_by_session(
  p_session_id uuid,
  p_mode text,
  p_parts integer default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_staff() then
    raise exception 'not_staff' using errcode = 'P0001';
  end if;

  return public._bill_split(p_session_id, p_mode, p_parts);
end;
$$;

revoke all on function public.bill_split_by_session(uuid, text, integer) from public;
grant execute on function public.bill_split_by_session(uuid, text, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- Staff payments and table closing
-- ---------------------------------------------------------------------------

create or replace function public.record_table_payment(
  p_session_id uuid,
  p_method text,
  p_amount numeric,
  p_tip numeric default 0,
  p_order_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_total numeric(10, 3);
  v_paid numeric(10, 3);
  v_order_total numeric(10, 3);
  v_order_paid numeric(10, 3);
  v_closed timestamptz;
  v_payment_id uuid;
begin
  if not public.is_staff() then
    raise exception 'not_staff' using errcode = 'P0001';
  end if;

  if p_method is null or p_method not in ('cash', 'card') then
    raise exception 'invalid_payment_method' using errcode = 'P0001';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'invalid_amount' using errcode = 'P0001';
  end if;

  if p_tip is null or p_tip < 0 then
    raise exception 'invalid_amount' using errcode = 'P0001';
  end if;

  select ts.closed_at into v_closed
    from public.table_sessions ts
   where ts.id = p_session_id;

  if not found then
    raise exception 'session_not_found' using errcode = 'P0001';
  end if;

  if v_closed is not null then
    raise exception 'session_closed' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_session_id::text)::bigint);

  select coalesce(sum(o.total), 0) into v_total
    from public.orders o
   where o.session_id = p_session_id;

  select coalesce(sum(p.amount), 0) into v_paid
    from public.payments p
   where p.session_id = p_session_id
     and p.status = 'paid';

  if v_paid + p_amount > v_total + 0.0005 then
    raise exception 'amount_exceeds_balance' using errcode = 'P0001';
  end if;

  if p_order_id is not null then
    select o.total into v_order_total
      from public.orders o
     where o.id = p_order_id
       and o.session_id = p_session_id;

    if not found then
      raise exception 'order_not_in_session' using errcode = 'P0001';
    end if;

    select coalesce(sum(p.amount), 0) into v_order_paid
      from public.payments p
     where p.order_id = p_order_id
       and p.status = 'paid';

    if v_order_paid + p_amount > v_order_total + 0.0005 then
      raise exception 'amount_exceeds_balance' using errcode = 'P0001';
    end if;
  end if;

  insert into public.payments (
    session_id, order_id, method, amount, tip, status, recorded_by, paid_at
  )
  values (
    p_session_id, p_order_id, p_method, p_amount, p_tip, 'paid', auth.uid(), now()
  )
  returning id into v_payment_id;

  return v_payment_id;
end;
$$;

revoke all on function public.record_table_payment(uuid, text, numeric, numeric, uuid) from public;
grant execute on function public.record_table_payment(uuid, text, numeric, numeric, uuid) to authenticated;

create or replace function public.close_table_session(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_total numeric(10, 3);
  v_paid numeric(10, 3);
  v_closed timestamptz;
begin
  if not public.is_staff() then
    raise exception 'not_staff' using errcode = 'P0001';
  end if;

  select ts.closed_at into v_closed
    from public.table_sessions ts
   where ts.id = p_session_id;

  if not found then
    raise exception 'session_not_found' using errcode = 'P0001';
  end if;

  if v_closed is not null then
    return;
  end if;

  select coalesce(sum(o.total), 0) into v_total
    from public.orders o
   where o.session_id = p_session_id;

  select coalesce(sum(p.amount), 0) into v_paid
    from public.payments p
   where p.session_id = p_session_id
     and p.status = 'paid';

  if v_paid + 0.0005 < v_total then
    raise exception 'session_not_settled' using errcode = 'P0001';
  end if;

  update public.table_sessions
     set closed_at = now()
   where id = p_session_id;
end;
$$;

revoke all on function public.close_table_session(uuid) from public;
grant execute on function public.close_table_session(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Loyalty
-- ---------------------------------------------------------------------------

create or replace function public.loyalty_earn(
  p_token text,
  p_order_id uuid,
  p_phone_hash text,
  p_first_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_table record;
  v_status text;
  v_threshold integer;
  v_account record;
  v_stamps integer;
  v_rewards integer;
  v_name text;
begin
  select t.id, t.restaurant_id into v_table
    from public.tables t
   where t.token = p_token;

  if not found then
    raise exception 'invalid_table' using errcode = 'P0001';
  end if;

  if p_phone_hash is null or p_phone_hash !~ '^[a-f0-9]{32,128}$' then
    raise exception 'invalid_phone_hash' using errcode = 'P0001';
  end if;

  v_name := btrim(regexp_replace(coalesce(p_first_name, ''), '[[:cntrl:]]', '', 'g'));
  v_name := regexp_replace(v_name, '[[:space:]]+', ' ', 'g');

  if v_name is null or char_length(v_name) < 1 or char_length(v_name) > 40 then
    raise exception 'invalid_name' using errcode = 'P0001';
  end if;

  select o.status into v_status
    from public.orders o
   where o.id = p_order_id
     and o.table_id = v_table.id;

  if not found then
    raise exception 'order_not_found' using errcode = 'P0001';
  end if;

  if v_status = 'cancelled' then
    raise exception 'order_not_found' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.loyalty_transactions lt
    where lt.order_id = p_order_id and lt.kind = 'earn'
  ) then
    raise exception 'loyalty_already_credited' using errcode = 'P0001';
  end if;

  select r.loyalty_reward_threshold into v_threshold
    from public.restaurants r
   where r.id = v_table.restaurant_id;

  insert into public.loyalty_accounts (phone_hash, first_name)
  values (p_phone_hash, v_name)
  on conflict (phone_hash) do update
    set first_name = excluded.first_name,
        last_activity_at = now()
  returning id, stamps, rewards_available into v_account;

  v_stamps := v_account.stamps + 1;
  v_rewards := v_account.rewards_available;

  if v_stamps >= v_threshold then
    v_stamps := 0;
    v_rewards := v_rewards + 1;
  end if;

  update public.loyalty_accounts
     set stamps = v_stamps,
         rewards_available = v_rewards,
         last_activity_at = now()
   where id = v_account.id;

  insert into public.loyalty_transactions (account_id, order_id, kind, delta)
  values (v_account.id, p_order_id, 'earn', 1);

  return jsonb_build_object(
    'stamps', v_stamps,
    'threshold', v_threshold,
    'rewardsAvailable', v_rewards
  );
end;
$$;

revoke all on function public.loyalty_earn(text, uuid, text, text) from public;
grant execute on function public.loyalty_earn(text, uuid, text, text) to anon, authenticated;

create or replace function public.loyalty_redeem(p_phone_hash text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_account record;
begin
  if not public.is_staff() then
    raise exception 'not_staff' using errcode = 'P0001';
  end if;

  select la.id, la.rewards_available into v_account
    from public.loyalty_accounts la
   where la.phone_hash = p_phone_hash;

  if not found then
    raise exception 'loyalty_not_found' using errcode = 'P0001';
  end if;

  if v_account.rewards_available < 1 then
    raise exception 'no_reward_available' using errcode = 'P0001';
  end if;

  update public.loyalty_accounts
     set rewards_available = rewards_available - 1,
         last_activity_at = now()
   where id = v_account.id;

  insert into public.loyalty_transactions (account_id, kind, delta)
  values (v_account.id, 'redeem', -1);

  return jsonb_build_object(
    'rewardsAvailable', v_account.rewards_available - 1
  );
end;
$$;

revoke all on function public.loyalty_redeem(text) from public;
grant execute on function public.loyalty_redeem(text) to authenticated;

create or replace function public.loyalty_export(p_phone_hash text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_account record;
begin
  if not public.is_staff() then
    raise exception 'not_staff' using errcode = 'P0001';
  end if;

  select la.id, la.first_name, la.stamps, la.rewards_available, la.created_at, la.last_activity_at
    into v_account
    from public.loyalty_accounts la
   where la.phone_hash = p_phone_hash;

  if not found then
    raise exception 'loyalty_not_found' using errcode = 'P0001';
  end if;

  return jsonb_build_object(
    'firstName', v_account.first_name,
    'stamps', v_account.stamps,
    'rewardsAvailable', v_account.rewards_available,
    'createdAt', v_account.created_at,
    'lastActivityAt', v_account.last_activity_at,
    'transactions', coalesce(
      (
        select jsonb_agg(
                 jsonb_build_object(
                   'kind', lt.kind,
                   'delta', lt.delta,
                   'createdAt', lt.created_at
                 )
                 order by lt.created_at
               )
        from public.loyalty_transactions lt
        where lt.account_id = v_account.id
      ),
      '[]'::jsonb
    )
  );
end;
$$;

revoke all on function public.loyalty_export(text) from public;
grant execute on function public.loyalty_export(text) to authenticated;

create or replace function public.loyalty_delete(p_phone_hash text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_staff() then
    raise exception 'not_staff' using errcode = 'P0001';
  end if;

  delete from public.loyalty_accounts la where la.phone_hash = p_phone_hash;

  return found;
end;
$$;

revoke all on function public.loyalty_delete(text) from public;
grant execute on function public.loyalty_delete(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Retention: purge old rows. Runs with the server key or a scheduled job.
-- ---------------------------------------------------------------------------

create or replace function public.purge_stale_data()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_retention integer;
  v_orders integer;
  v_accounts integer;
  v_requests integer;
  v_sessions integer;
begin
  select r.retention_days into v_retention
    from public.restaurants r
   order by r.id
   limit 1;

  v_retention := coalesce(v_retention, 90);

  with deleted as (
    delete from public.orders o
     where o.created_at < now() - make_interval(days => v_retention)
       and o.status in ('served', 'cancelled')
    returning 1
  )
  select count(*) into v_orders from deleted;

  with deleted as (
    delete from public.loyalty_accounts la
     where la.last_activity_at < now() - make_interval(days => v_retention)
       and la.rewards_available = 0
    returning 1
  )
  select count(*) into v_accounts from deleted;

  with deleted as (
    delete from public.service_requests sr
     where sr.status = 'done'
       and sr.created_at < now() - make_interval(days => v_retention)
    returning 1
  )
  select count(*) into v_requests from deleted;

  with deleted as (
    delete from public.table_sessions ts
     where ts.closed_at is not null
       and ts.closed_at < now() - make_interval(days => v_retention)
       and not exists (select 1 from public.orders o where o.session_id = ts.id)
    returning 1
  )
  select count(*) into v_sessions from deleted;

  return jsonb_build_object(
    'retentionDays', v_retention,
    'ordersDeleted', v_orders,
    'loyaltyAccountsDeleted', v_accounts,
    'serviceRequestsDeleted', v_requests,
    'sessionsDeleted', v_sessions
  );
end;
$$;

revoke all on function public.purge_stale_data() from public, anon, authenticated;
grant execute on function public.purge_stale_data() to service_role;

-- Schedule the nightly purge when pg_cron is available; otherwise the README
-- documents the dashboard job. Missing extension is not an error.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if exists (select 1 from cron.job where jobname = 'tawla-purge-daily') then
      perform cron.unschedule('tawla-purge-daily');
    end if;
    perform cron.schedule('tawla-purge-daily', '15 3 * * *', 'select public.purge_stale_data()');
  end if;
exception
  when others then
    raise notice 'pg_cron scheduling skipped: %', sqlerrm;
end;
$$;

notify pgrst, 'reload schema';
