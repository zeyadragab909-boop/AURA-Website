-- =========================================================
-- AURA — Migration 2: Site Theme Settings
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- (You already ran db/schema.sql once — just run this new file,
--  don't re-run schema.sql or you'll duplicate the products.)
-- =========================================================

create table if not exists site_settings (
  id int primary key default 1,
  color_ivory  text default '#F7F4EF',
  color_beige  text default '#E7DED4',
  color_rose   text default '#D9A7A7',
  color_brown  text default '#3B2E2A',
  updated_at   timestamptz default now(),
  constraint single_row check (id = 1)
);

insert into site_settings (id) values (1)
  on conflict (id) do nothing;

alter table site_settings enable row level security;

-- Anyone (the storefront) can read the current theme
create policy "Public can read settings"
  on site_settings for select
  using (true);

-- Only a logged-in admin can change it
create policy "Admin can update settings"
  on site_settings for update
  using (auth.role() = 'authenticated');

-- Needed for the dashboard's upsert (insert-or-update) call
create policy "Admin can insert settings"
  on site_settings for insert
  with check (auth.role() = 'authenticated');
