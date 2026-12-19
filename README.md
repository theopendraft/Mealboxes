# Tiffin Khata — Phase 1 (Orders, Customers & Payments)

A clean, mobile-first tiffin service manager built with **React + Vite + Tailwind CSS + Supabase**.

## What It Does (Phase 1)
- **Orders (Lunch & Dinner):** Supports both Lunch and Dinner for the same customer on the same day, 1-tap Delivered/Skip, extra chapati/curd/box adjustments, live chapati count, and 10-second Quick Orders for one-time buyers.
- **Customers:** Searchable list of Weekly & Per-Meal customers, active/paused toggle, and inline Steel Dabba Out/Returned tracker.
- **Payments (Khata + WhatsApp):** Live pending dues & weekly/monthly collections, full or partial UPI/Cash payment recording, and 1-tap WhatsApp bill messages with your UPI ID.

## Connect to Supabase (3 Steps)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in Supabase, paste the contents of `supabase/schema.sql`, and click **Run**.
3. Copy `.env.example` to `.env` and fill in your **Project URL** and **Anon Key** (from Supabase → Settings → API):
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```

## Run Locally
```bash
npm install
npm run dev
```
*(Works immediately in Local Preview Mode even before adding `.env`.)*
