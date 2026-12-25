-- One tap = one order, even on a bad network.
--
-- When the answer to POST /api/orders is lost (tunnel, weak 4G), the guest taps
-- "Réessayer" and the kitchen used to receive the same order twice. The browser
-- now sends a random request id with the order; replaying the same id returns
-- the order that was already created instead of a second one.
--
-- Additive only: create_order() is unchanged and still callable.

create table if not exists public.order_requests (
  request_id uuid primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists order_requests_order_id_idx
  on public.order_requests (order_id);

-- No policy on purpose: only the security-definer function below reads or writes.
alter table public.order_requests enable row level security;
revoke all on table public.order_requests from public, anon, authenticated;

create or replace function public.create_order_once(
  p_token text,
  p_person text,
  p_items jsonb,
  p_note text,
  p_request_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order_id uuid;
  v_token text;
begin
  if p_request_id is null then
    return public.create_order(p_token, p_person, p_items, p_note);
  end if;

  -- Two simultaneous sends of the same request wait for each other here.
  perform pg_advisory_xact_lock(hashtextextended(p_request_id::text, 0));

  select r.order_id, t.token
    into v_order_id, v_token
    from public.order_requests r
    join public.orders o on o.id = r.order_id
    join public.tables t on t.id = o.table_id
   where r.request_id = p_request_id;

  if found then
    -- The id only replays at the table it was created for.
    if v_token is distinct from p_token then
      raise exception 'invalid_table' using errcode = 'P0001';
    end if;
    return v_order_id;
  end if;

  v_order_id := public.create_order(p_token, p_person, p_items, p_note);

  insert into public.order_requests (request_id, order_id)
  values (p_request_id, v_order_id);

  return v_order_id;
end;
$$;

revoke all on function public.create_order_once(text, text, jsonb, text, uuid) from public;
grant execute on function public.create_order_once(text, text, jsonb, text, uuid) to anon, authenticated;
