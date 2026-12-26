-- ============================================================
-- Tiffin Khata (Phase 1) — Supabase PostgreSQL Schema
-- Paste this entire file into Supabase Dashboard -> SQL Editor -> Run
-- ============================================================

-- 1. Business Settings (single row, id = 1)
create table if not exists public.app_settings (
  id integer primary key default 1 check (id = 1),
  business_name text not null default 'Home Tiffin Service',
  owner_phone text default '',
  upi_id text default '',
  default_rate numeric(10, 2) not null default 80,
  default_chapatis integer not null default 5,
  total_dabbas integer not null default 15,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (id, business_name, default_rate, default_chapatis, total_dabbas)
values (1, 'Home Tiffin Service', 80, 5, 15)
on conflict (id) do nothing;

-- 2. Customers (Weekly regulars & Pay-per-meal buyers)
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text default '',
  location text default '',
  billing_type text not null default 'weekly' check (billing_type in ('weekly', 'per_meal')),
  meal_rate numeric(10, 2) not null default 80,
  default_tiffins integer not null default 1 check (default_tiffins >= 1),
  preferred_time text default '',
  opening_balance numeric(10, 2) not null default 0,
  takes_lunch boolean not null default true,
  takes_dinner boolean not null default false,
  status text not null default 'active' check (status in ('active', 'paused')),
  dabbas_out integer not null default 0 check (dabbas_out >= 0),
  notes text default '',
  created_at timestamptz not null default now()
);

-- 3. Daily Orders (Supports BOTH Lunch and Dinner on the same day!)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  order_date date not null,
  meal_slot text not null check (meal_slot in ('lunch', 'dinner')),
  quantity integer not null default 1 check (quantity >= 1),
  unit_price numeric(10, 2) not null default 80,
  extra_amount numeric(10, 2) not null default 0,
  extra_note text default '',
  total_amount numeric(10, 2) generated always as (quantity * unit_price + extra_amount) stored,
  status text not null default 'delivered' check (status in ('pending', 'delivered', 'skipped')),
  created_at timestamptz not null default now(),
  unique (customer_id, order_date, meal_slot)
);

create index if not exists idx_orders_date_slot on public.orders (order_date, meal_slot);
create index if not exists idx_orders_customer on public.orders (customer_id, order_date desc);

-- 4. Payments (Weekly settlements, per-meal cash/UPI, partial payments)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  amount numeric(10, 2) not null check (amount > 0),
  payment_mode text not null default 'upi' check (payment_mode in ('upi', 'cash')),
  payment_date date not null default current_date,
  note text default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_payments_customer on public.payments (customer_id, payment_date desc);
create index if not exists idx_payments_date on public.payments (payment_date desc);

-- 5. Daily Expenses (Vegetables, Groceries, Gas, Delivery, Dabbas)
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'vegetables'
    check (category in ('vegetables', 'groceries', 'gas', 'delivery', 'dabbas', 'other')),
  amount numeric(10, 2) not null check (amount > 0),
  expense_date date not null default current_date,
  note text default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_expenses_date on public.expenses (expense_date desc);

-- ============================================================
-- Row Level Security (RLS)
-- Locked to signed-in (authenticated) owner/family accounts only.
-- ============================================================
alter table public.app_settings enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;

drop policy if exists "allow_all_settings" on public.app_settings;
drop policy if exists "allow_all_customers" on public.customers;
drop policy if exists "allow_all_orders" on public.orders;
drop policy if exists "allow_all_payments" on public.payments;

drop policy if exists "auth_only_settings" on public.app_settings;
create policy "auth_only_settings" on public.app_settings for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "auth_only_customers" on public.customers;
create policy "auth_only_customers" on public.customers for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "auth_only_orders" on public.orders;
create policy "auth_only_orders" on public.orders for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "auth_only_payments" on public.payments;
create policy "auth_only_payments" on public.payments for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "auth_only_expenses" on public.expenses;
create policy "auth_only_expenses" on public.expenses for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');
