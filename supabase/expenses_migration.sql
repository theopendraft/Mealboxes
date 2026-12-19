-- ============================================================
-- Phase 2 Feature 2: Daily Expenses Table (for Real Profit & Cost/Tiffin)
-- Paste into Supabase Dashboard -> SQL Editor -> Run
-- Safe to run on existing database (does NOT touch existing tables)
-- ============================================================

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

alter table public.expenses enable row level security;

drop policy if exists "auth_only_expenses" on public.expenses;
create policy "auth_only_expenses"
  on public.expenses for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');
