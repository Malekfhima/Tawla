-- =============================================================================
-- Tawla — service_role grants (server-side key only)
-- The baseline revoked anon/authenticated privileges but this project never
-- granted the service_role anything on public tables, so /admin/personnel could
-- not read or write public.staff even with SUPABASE_SECRET_KEY configured.
-- The key stays server-only: it is never shipped to the browser.
-- =============================================================================

grant select, insert, update, delete on public.staff to service_role;

-- Read-only access for back-office scripts using the secret key (diagnostics,
-- exports). No write privilege on orders: mutations go through the RPCs.
grant select on public.restaurants to service_role;
grant select on public.tables to service_role;
grant select on public.categories to service_role;
grant select on public.menu_items to service_role;
grant select on public.orders to service_role;
grant select on public.order_items to service_role;
grant select on public.service_requests to service_role;
grant select on public.order_events to service_role;
grant select on public.order_ratings to service_role;

notify pgrst, 'reload schema';
