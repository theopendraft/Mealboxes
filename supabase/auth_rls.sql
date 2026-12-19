-- ============================================================
-- Phase 2 Security Upgrade: Lock all tables to Authenticated Users Only
-- Paste into Supabase Dashboard -> SQL Editor -> Run
-- Safe to run on existing tables (does NOT delete any data)
-- ============================================================

alter table public.app_settings enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;

-- Remove open Phase 1 policies
drop policy if exists "allow_all_settings" on public.app_settings;
drop policy if exists "allow_all_customers" on public.customers;
drop policy if exists "allow_all_orders" on public.orders;
drop policy if exists "allow_all_payments" on public.payments;

-- Remove authenticated policies if re-running
drop policy if exists "auth_only_settings" on public.app_settings;
drop policy if exists "auth_only_customers" on public.customers;
drop policy if exists "auth_only_orders" on public.orders;
drop policy if exists "auth_only_payments" on public.payments;

-- Allow ONLY signed-in owner/family accounts
create policy "auth_only_settings"
  on public.app_settings for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "auth_only_customers"
  on public.customers for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "auth_only_orders"
  on public.orders for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "auth_only_payments"
  on public.payments for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');
