-- Cancelled orders must never be billed.
--
-- The phase B functions summed every order of the table session, cancelled ones
-- included: guests were asked to pay for dishes the kitchen never sent, and the
-- table could not be closed until that amount was collected.
--
-- Same signatures, grants and behaviour as before; the only change is the
-- `o.status <> 'cancelled'` filter wherever a session's orders are read.
-- Data is untouched. Safe to run more than once.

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
   where o.session_id = p_session_id
     and o.status <> 'cancelled';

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
          and o.status <> 'cancelled'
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
   where o.session_id = p_session_id
     and o.status <> 'cancelled';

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
         and o.status <> 'cancelled'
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
         and o.status <> 'cancelled'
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
   where o.session_id = p_session_id
     and o.status <> 'cancelled';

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
       and o.session_id = p_session_id
       and o.status <> 'cancelled';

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
   where o.session_id = p_session_id
     and o.status <> 'cancelled';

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
