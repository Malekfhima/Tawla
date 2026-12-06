-- =============================================================================
-- Tawla — table service requests (phase 1.1)
-- Guests call a waiter, ask for the bill or water through a token-validated
-- security-definer RPC. Staff read and handle the requests; anonymous clients
-- never get direct table access. Additive only.
-- Run after 20261206000000_order_items_ready.sql.
-- =============================================================================

create table if not exists public.service_requests (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references public.tables (id) on delete cascade,
  type text not null check (type in ('waiter', 'bill', 'water', 'other')),
  status text not null default 'open' check (status in ('open', 'done')),
  created_at timestamptz not null default now(),
  handled_by uuid references public.staff (user_id) on delete set null
);

create index if not exists service_requests_status_created_at_idx
  on public.service_requests (status, created_at);
create index if not exists service_requests_table_created_at_idx
  on public.service_requests (table_id, created_at desc);

-- One open request per type and per table: tapping twice never queues twice.
create unique index if not exists service_requests_one_open_per_type_idx
  on public.service_requests (table_id, type)
  where status = 'open';

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.service_requests enable row level security;

drop policy if exists service_requests_staff_read on public.service_requests;
create policy service_requests_staff_read
on public.service_requests for select
to authenticated
using (public.is_staff());

-- Staff mark requests as done only through handle_service_request(), which
-- stamps handled_by with auth.uid(). No direct UPDATE policy is exposed.

revoke all on public.service_requests from anon, authenticated;
grant select on public.service_requests to authenticated;

-- ---------------------------------------------------------------------------
-- Guest request creation (token validation, de-duplication, rate limit)
-- ---------------------------------------------------------------------------

create or replace function public.request_service(p_token text, p_type text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_table_id uuid;
  v_existing_id uuid;
  v_recent integer;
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

  -- Serialize submissions for the same table so the duplicate check and the
  -- rate limit cannot be raced.
  perform pg_advisory_xact_lock(hashtext(v_table_id::text)::bigint);

  select sr.id into v_existing_id
    from public.service_requests sr
   where sr.table_id = v_table_id
     and sr.type = p_type
     and sr.status = 'open'
   limit 1;

  -- Idempotent: re-tapping returns the request already waiting.
  if v_existing_id is not null then
    return v_existing_id;
  end if;

  select count(*) into v_recent
    from public.service_requests sr
   where sr.table_id = v_table_id
     and sr.created_at > now() - interval '10 minutes';

  if v_recent >= 5 then
    raise exception 'service_rate_limited' using errcode = 'P0001';
  end if;

  insert into public.service_requests (table_id, type)
  values (v_table_id, p_type)
  returning id into v_existing_id;

  return v_existing_id;
end;
$$;

revoke all on function public.request_service(text, text) from public;
grant execute on function public.request_service(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Staff handling
-- ---------------------------------------------------------------------------

create or replace function public.handle_service_request(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_staff() then
    raise exception 'not_staff' using errcode = 'P0001';
  end if;

  if not exists (select 1 from public.service_requests where id = p_id) then
    raise exception 'service_request_not_found' using errcode = 'P0001';
  end if;

  update public.service_requests
     set status = 'done',
         handled_by = auth.uid()
   where id = p_id
     and status = 'open';
end;
$$;

revoke all on function public.handle_service_request(uuid) from public;
grant execute on function public.handle_service_request(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime for the staff board
-- ---------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'service_requests'
    ) then
      execute 'alter publication supabase_realtime add table public.service_requests';
    end if;
  end if;
end;
$$;

notify pgrst, 'reload schema';
