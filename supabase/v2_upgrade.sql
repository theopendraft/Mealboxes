-- ============================================================
-- Tiffin Khata v2 Upgrade: Default Tiffins, Delivery Time & Opening Due
-- Paste into Supabase Dashboard -> SQL Editor -> Run
-- Safe on existing database (does NOT delete any existing data)
-- ============================================================

alter table public.customers
  add column if not exists default_tiffins integer not null default 1 check (default_tiffins >= 1),
  add column if not exists preferred_time text default '',
  add column if not exists opening_balance numeric(10, 2) not null default 0;
