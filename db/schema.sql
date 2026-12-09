-- =========================================================
-- AURA — Database Schema (Supabase / PostgreSQL)
-- Run this once in: Supabase Dashboard → SQL Editor → New Query
-- =========================================================

-- ---------- PRODUCTS ----------
create table if not exists products (
  id bigint generated always as identity primary key,
  name text not null,
  category text not null,          -- Maxi | Midi | Mini | Evening
  price numeric not null,
  color text,
  color_hex text default '#3B2E2A',
  image_url text,
  description text,
  sizes text[] default array['XS','S','M','L'],
  created_at timestamptz default now()
);

alter table products enable row level security;

-- Anyone (the storefront) can READ products
create policy "Public can read products"
  on products for select
  using (true);

-- Only a logged-in admin can add/edit/delete products
create policy "Admin can manage products"
  on products for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');


-- ---------- ORDERS ----------
create table if not exists orders (
  id bigint generated always as identity primary key,
  customer_name text,
  customer_phone text,
  items jsonb not null,            -- [{id, name, size, color, qty, price}, ...]
  subtotal numeric,
  shipping numeric,
  total numeric,
  status text default 'New',       -- New | Confirmed | Shipped | Delivered | Cancelled
  created_at timestamptz default now()
);

alter table orders enable row level security;

-- Anyone (checkout on the storefront) can CREATE an order
create policy "Public can create orders"
  on orders for insert
  with check (true);

-- Only a logged-in admin can view/update orders
create policy "Admin can read orders"
  on orders for select
  using (auth.role() = 'authenticated');

create policy "Admin can update orders"
  on orders for update
  using (auth.role() = 'authenticated');


-- ---------- SEED DATA (the 10 launch products) ----------
insert into products (name, category, price, color, color_hex, image_url, description, sizes) values
('Elara Ruched Maxi Dress',   'Maxi',    248, 'Midnight Navy',  '#2b3550', 'assets/products/dress-1.jpg',  'A fluid column of draped jersey gathered at the waist, cut to move with every step. Off-shoulder neckline for effortless elegance.', array['XS','S','M','L','XL']),
('Rosalind Ruffle Midi Dress','Midi',    198, 'Crimson Red',    '#8c2a2f', 'assets/products/dress-2.jpg',  'Puffed sleeves and a softly ruffled hem bring romantic volume to a fitted bodice, finished with delicate gathered detailing.', array['XS','S','M','L']),
('Noire Puff-Sleeve Dress',   'Midi',    212, 'Noir Black',     '#1c1a19', 'assets/products/dress-3.jpg',  'Sculpted puff sleeves meet a full, textured skirt in this fit-and-flare silhouette designed for graceful movement.', array['XS','S','M','L','XL']),
('Celeste Satin Evening Gown','Evening', 328, 'Blush Pink',     '#e6b9c4', 'assets/products/dress-4.jpg',  'Liquid satin skims the body in a fluted mermaid silhouette, catching the light with every movement across the room.', array['XS','S','M','L']),
('Seraphine Bow Maxi Dress',  'Maxi',    265, 'Noir Black',     '#1c1a19', 'assets/products/dress-5.jpg',  'A statement bow-tied bodice tops a voluminous floor-length skirt, striking the balance between drama and refinement.', array['S','M','L','XL']),
('Amara Leopard Midi Dress',  'Midi',    228, 'Leopard Print',  '#6b4a2d', 'assets/products/dress-6.jpg',  'Long sleeves and a softly flared skirt in a refined leopard print, for a wardrobe staple with quiet confidence.', array['XS','S','M','L','XL']),
('Valentina Wine Midi Dress', 'Midi',    205, 'Deep Wine',      '#5c1f28', 'assets/products/dress-7.jpg',  'A clean square neckline and fitted bodice release into a graceful full skirt, tailored in a rich wine hue.', array['XS','S','M','L']),
('Ophelia Ivory Midi Dress',  'Midi',    215, 'Ivory',          '#f2ede2', 'assets/products/dress-8.jpg',  'Balloon sleeves and a ruffled hem soften a structured ivory bodice, designed for warm-weather occasions.', array['XS','S','M','L']),
('Isolde Satin Slip Gown',    'Evening', 298, 'Powder Blue',    '#a9c2d6', 'assets/products/dress-9.jpg',  'A bias-cut satin slip gown with a cowl neckline, falling in soft folds for an effortlessly sensual finish.', array['XS','S','M','L','XL']),
('Adriana Mesh-Sleeve Gown',  'Evening', 312, 'Deep Wine',      '#4a1420', 'assets/products/dress-10.jpg', 'Sheer mesh sleeves frame a ruched wine-toned column gown, cut close to the body for a striking evening silhouette.', array['S','M','L','XL']);

-- =========================================================
-- Next steps after running this file:
-- 1. Create a Storage bucket named "product-images" (make it PUBLIC).
-- 2. Go to Authentication → Users → Add User to create the admin login
--    (this is the email/password used to sign in at /admin/login.html).
-- 3. Copy your Project URL and anon public key from
--    Project Settings → API, and paste them into js/supabase-config.js
-- =========================================================
