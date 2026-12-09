-- =========================================================
-- AURA — Migration 4: Stock / Inventory per Size
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- (Run only this file — don't re-run schema.sql or the older
--  migration files, or you'll duplicate data.)
-- =========================================================

-- Stores quantity per size as JSON, e.g. {"XS": 3, "S": 0, "M": 5}
-- An empty object ({}) means "no stock tracked" — the product stays
-- available in every size, exactly like before this migration.
alter table products add column if not exists stock jsonb default '{}'::jsonb;

-- =========================================================
-- After running this file:
-- In the admin dashboard → Products → edit any product, you'll see
-- a quantity box next to each size. Set it to how many pieces you
-- have; when it hits 0, that size shows "Sold Out" on the storefront
-- and customers can't add it to their bag. Leave it blank/unset on a
-- product and all its sizes stay available as before.
-- =========================================================
