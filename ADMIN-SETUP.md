# AURA — Admin Dashboard Setup

The storefront (all the pages in the main folder) works immediately with
no setup — it ships with 10 sample products built in.

The **admin dashboard** (`/admin`) is where you add, edit, and delete
products, and view orders placed through the site. It needs a free
database to store that data. This project uses **Supabase**
(supabase.com) — a free hosting service for exactly this kind of small
site. No coding needed, just following the steps below once.

## Setup (about 10 minutes, one-time)

1. **Create a project**
   Go to [supabase.com](https://supabase.com) → sign up (free) → "New Project".
   Pick any name and password, and wait ~2 minutes for it to spin up.

2. **Create the database tables**
   In your new project, open **SQL Editor** (left sidebar) → **New Query**.
   Open the file `db/schema.sql` from this project, copy all of it, paste
   it into the SQL editor, and click **Run**.
   This creates the `products` and `orders` tables, sets their permissions,
   and loads in the 10 starting products.

3. **Create a storage bucket for product photos**
   Go to **Storage** (left sidebar) → **New Bucket** → name it exactly
   `product-images` → toggle **Public bucket** ON → Create.

4. **Create your admin login**
   Go to **Authentication** → **Users** → **Add User** → **Create new user**.
   Enter the email and password you want to log into `/admin` with, and
   turn OFF "Auto confirm user" if shown, or just make sure the user is
   confirmed. This email + password is what you'll use to sign in.

5. **Connect the site to your project**
   Go to **Project Settings** (gear icon) → **API Keys**.
   Copy the **Project URL** and the **Publishable key** (starts with
   `sb_publishable_...`) — NOT the **Secret key** (`sb_secret_...`),
   that one must stay private and never go in this file.
   Open `js/supabase-config.js` in this project and paste them in:

   ```js
   const SUPABASE_URL = "https://xxxxxxxx.supabase.co";
   const SUPABASE_ANON_KEY = "sb_publishable_...";
   ```

   Save the file.

That's it. Re-upload the site (or just this one file if it's already
hosted), then open `admin/login.html`, sign in with the email/password
from step 4, and you'll see the dashboard.

## Later updates (already applied if you're reading this after them)

If you set up your project before these were added, run these once,
the same way as step 2 above (SQL Editor → paste → Run), in order —
don't re-run `schema.sql` itself, or you'll duplicate the products:

- `db/migration-2-theme.sql` — adds the **Settings** tab (live site colors).
- `db/migration-3-bundles-discounts.sql` — adds product **discount prices**,
  the **Bundles** tab ("buy 2 for less" offers), and the delivery-address /
  payment-method fields captured by the new checkout dialog.
- `db/migration-4-stock.sql` — adds per-size **stock/inventory** tracking.

## What the dashboard can do

- **Products** — add new dresses (with photo upload), edit price/name/
  color/sizes/description, set an optional **discount price** to put a
  piece on sale, and set how many pieces you have **in stock per size**
  (leave a size's quantity blank to keep it always available). Once a
  size's stock hits 0, it shows "Sold Out" on the storefront and can't
  be added to a bag.
- **Bundles** — pair any two products together at a lower combined
  price. Active bundles show automatically on the homepage under
  "Bundle & Save"; customers add the pair to their bag in one click.
- **Orders** — every checkout on the storefront creates a real order
  here, with the customer's name, phone, delivery address, payment
  method, items, and total. You can update each order's status
  (New → Confirmed → Shipped → Delivered).
- **Reports** — revenue over the last 30 days, top-selling products,
  and orders by status, at a glance.
- **Settings** — change the storefront's core colors (background,
  secondary background, accent, text) live, without touching code.

## Checkout on the storefront

Checkout now opens a proper dialog asking for the customer's name,
phone, and full address, with **Cash on Delivery** as the payment
method (Online Payment is shown as "Coming soon" until the Paymob
integration is connected).

## Notes

- Until you complete the setup above, the storefront keeps working
  normally with its built-in sample products, and `/admin` shows a
  setup reminder instead of a broken login.
- The dashboard is reachable at `admin/login.html` — it isn't linked
  from the storefront's menus on purpose, so customers don't stumble
  onto it. Bookmark that URL for yourself.
- This uses Supabase's free tier, which comfortably covers a store of
  this size (500MB database, 1GB file storage, 50,000 monthly users).
