-- =========================================================
-- AURA — Migration 3: Discounts, Bundles & Checkout Details
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- (You already ran schema.sql and migration-2-theme.sql once —
--  just run this new file, don't re-run the older ones.)
-- =========================================================

-- ---------- PRODUCT DISCOUNTS ----------
-- If discount_price is set (and lower than price), the storefront
-- shows the original price struck through next to the sale price.
alter table products add column if not exists discount_price numeric;

-- ---------- BUNDLES ("buy 2 for less") ----------
create table if not exists bundles (
  id bigint generated always as identity primary key,
  name text not null,
  product1_id bigint references products(id) on delete cascade,
  product2_id bigint references products(id) on delete cascade,
  bundle_price numeric not null,
  active boolean default true,
  created_at timestamptz default now()
);

alter table bundles enable row level security;

-- Anyone (the storefront) can read bundles
create policy "Public can read bundles"
  on bundles for select
  using (true);

-- Only a logged-in admin can add/edit/delete bundles
create policy "Admin can manage bundles"
  on bundles for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');


-- ---------- CHECKOUT DETAILS ----------
-- Captured by the new checkout dialog (name/phone already existed).
alter table orders add column if not exists customer_address text;
alter table orders add column if not exists payment_method text default 'Cash on Delivery';

-- =========================================================
-- After running this file:
-- 1. In the admin dashboard → Products, you can now set an optional
--    "Discount Price" on any product to put it on sale.
-- 2. A new "Bundles" tab appears in the sidebar — pick any two
--    products and a bundle price, and it shows on the homepage
--    automatically under "Bundle & Save".
-- =========================================================
