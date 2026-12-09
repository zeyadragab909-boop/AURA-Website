/* AURA — Product data */
/* Builds the right headers for Supabase's REST API. New-format keys
   (sb_publishable_... / sb_secret_...) must only go in the `apikey`
   header — sending them via Authorization: Bearer gets rejected.
   Legacy JWT-style anon keys (eyJ...) still need both. */
function supabaseHeaders(extra){
  const headers = Object.assign({ apikey: SUPABASE_ANON_KEY }, extra || {});
  if (SUPABASE_ANON_KEY && SUPABASE_ANON_KEY.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
  }
  return headers;
}

let AURA_PRODUCTS = [
  {
    id: 1,
    name: "Elara Ruched Maxi Dress",
    category: "Maxi",
    price: 248,
    color: "Midnight Navy",
    colorHex: "#2b3550",
    image: "assets/products/dress-1.jpg",
    desc: "A fluid column of draped jersey gathered at the waist, cut to move with every step. Off-shoulder neckline for effortless elegance.",
    sizes: ["XS","S","M","L","XL"],
    discountPrice: 198
  },
  {
    id: 2,
    name: "Rosalind Ruffle Midi Dress",
    category: "Midi",
    price: 198,
    color: "Crimson Red",
    colorHex: "#8c2a2f",
    image: "assets/products/dress-2.jpg",
    desc: "Puffed sleeves and a softly ruffled hem bring romantic volume to a fitted bodice, finished with delicate gathered detailing.",
    sizes: ["XS","S","M","L"]
  },
  {
    id: 3,
    name: "Noire Puff-Sleeve Dress",
    category: "Midi",
    price: 212,
    color: "Noir Black",
    colorHex: "#1c1a19",
    image: "assets/products/dress-3.jpg",
    desc: "Sculpted puff sleeves meet a full, textured skirt in this fit-and-flare silhouette designed for graceful movement.",
    sizes: ["XS","S","M","L","XL"]
  },
  {
    id: 4,
    name: "Celeste Satin Evening Gown",
    category: "Evening",
    price: 328,
    color: "Blush Pink",
    colorHex: "#e6b9c4",
    image: "assets/products/dress-4.jpg",
    desc: "Liquid satin skims the body in a fluted mermaid silhouette, catching the light with every movement across the room.",
    sizes: ["XS","S","M","L"]
  },
  {
    id: 5,
    name: "Seraphine Bow Maxi Dress",
    category: "Maxi",
    price: 265,
    color: "Noir Black",
    colorHex: "#1c1a19",
    image: "assets/products/dress-5.jpg",
    desc: "A statement bow-tied bodice tops a voluminous floor-length skirt, striking the balance between drama and refinement.",
    sizes: ["S","M","L","XL"]
  },
  {
    id: 6,
    name: "Amara Leopard Midi Dress",
    category: "Midi",
    price: 228,
    color: "Leopard Print",
    colorHex: "#6b4a2d",
    image: "assets/products/dress-6.jpg",
    desc: "Long sleeves and a softly flared skirt in a refined leopard print, for a wardrobe staple with quiet confidence.",
    sizes: ["XS","S","M","L","XL"]
  },
  {
    id: 7,
    name: "Valentina Wine Midi Dress",
    category: "Midi",
    price: 205,
    color: "Deep Wine",
    colorHex: "#5c1f28",
    image: "assets/products/dress-7.jpg",
    desc: "A clean square neckline and fitted bodice release into a graceful full skirt, tailored in a rich wine hue.",
    sizes: ["XS","S","M","L"]
  },
  {
    id: 8,
    name: "Ophelia Ivory Midi Dress",
    category: "Midi",
    price: 215,
    color: "Ivory",
    colorHex: "#f2ede2",
    image: "assets/products/dress-8.jpg",
    desc: "Balloon sleeves and a ruffled hem soften a structured ivory bodice, designed for warm-weather occasions.",
    sizes: ["XS","S","M","L"]
  },
  {
    id: 9,
    name: "Isolde Satin Slip Gown",
    category: "Evening",
    price: 298,
    color: "Powder Blue",
    colorHex: "#a9c2d6",
    image: "assets/products/dress-9.jpg",
    desc: "A bias-cut satin slip gown with a cowl neckline, falling in soft folds for an effortlessly sensual finish.",
    sizes: ["XS","S","M","L","XL"]
  },
  {
    id: 10,
    name: "Adriana Mesh-Sleeve Gown",
    category: "Evening",
    price: 312,
    color: "Deep Wine",
    colorHex: "#4a1420",
    image: "assets/products/dress-10.jpg",
    desc: "Sheer mesh sleeves frame a ruched wine-toned column gown, cut close to the body for a striking evening silhouette.",
    sizes: ["S","M","L","XL"]
  }
];

const AURA_EDITORIAL = {
  fabric: "assets/editorial/editorial-1.jpg",
  portrait: "assets/editorial/editorial-2.jpg",
  seated: "assets/editorial/editorial-3.jpg",
  walking: "assets/editorial/editorial-4.jpg",
  hero: "assets/hero/hero-main.jpg"
};

/* Bundles ("buy 2 for less"). Empty by default — populated locally
   as a demo, or from Supabase via loadRemoteBundles() below. */
let AURA_BUNDLES = [
  { id: "demo-1", name: "Evening Duo", product1_id: 4, product2_id: 9, bundle_price: 549 }
];

const AURA_CATEGORIES = [
  { name: "Maxi Dresses", slug: "Maxi", image: AURA_PRODUCTS[0].image },
  { name: "Midi Dresses", slug: "Midi", image: AURA_PRODUCTS[6].image },
  { name: "Mini Dresses", slug: "Mini", image: AURA_EDITORIAL.walking },
  { name: "Evening Dresses", slug: "Evening", image: AURA_PRODUCTS[3].image }
];

/* ---------------------------------------------------------
   Remote product loading (optional)
   If js/supabase-config.js has real credentials, this fetches
   live products from the database and replaces AURA_PRODUCTS
   before the page renders. If not configured, or the request
   fails for any reason, the built-in sample products above
   are used as-is — the storefront always works either way.
   --------------------------------------------------------- */
async function loadRemoteProducts() {
  if (typeof SUPABASE_CONFIGURED === "undefined" || !SUPABASE_CONFIGURED) return;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/products?select=*&order=created_at.desc`, {
      headers: supabaseHeaders()
    });
    if (!res.ok) return;
    const rows = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) return;
    AURA_PRODUCTS = rows.map(r => ({
      id: r.id,
      name: r.name,
      category: r.category,
      price: r.price,
      color: r.color,
      colorHex: r.color_hex,
      image: r.image_url,
      desc: r.description,
      sizes: r.sizes || ["XS","S","M","L"],
      discountPrice: (r.discount_price && r.discount_price < r.price) ? r.discount_price : null,
      stock: r.stock || {}
    }));
  } catch (e) {
    // silently keep local fallback data
  }
}

/* ---------------------------------------------------------
   Remote bundle loading (optional)
   Mirrors loadRemoteProducts(): if configured, replaces the demo
   AURA_BUNDLES with live bundles from the database. Must run
   AFTER loadRemoteProducts() so product lookups below resolve
   against the live catalog.
   --------------------------------------------------------- */
async function loadRemoteBundles() {
  if (typeof SUPABASE_CONFIGURED === "undefined" || !SUPABASE_CONFIGURED) return;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/bundles?select=*&active=eq.true&order=id.asc`, {
      headers: supabaseHeaders()
    });
    if (!res.ok) return;
    const rows = await res.json();
    if (!Array.isArray(rows)) return;
    AURA_BUNDLES = rows.filter(r =>
      AURA_PRODUCTS.some(p => p.id === r.product1_id) &&
      AURA_PRODUCTS.some(p => p.id === r.product2_id)
    );
  } catch (e) {
    // silently keep local fallback / demo bundle
  }
}

/* Helper: the price a customer actually pays for a product. */
function effectivePrice(p){
  return (p && p.discountPrice && p.discountPrice < p.price) ? p.discountPrice : (p ? p.price : 0);
}

/* Helper: quantity left for a given size. No stock data tracked for
   this product/size = treated as always available (backward compatible). */
function stockFor(p, size){
  if(!p || !p.stock || p.stock[size] === undefined || p.stock[size] === null) return Infinity;
  return p.stock[size];
}

/* Helper: true only if stock IS tracked for this product and every
   one of its sizes is at zero. */
function isSoldOut(p){
  if(!p || !p.stock || Object.keys(p.stock).length === 0) return false;
  return (p.sizes || []).every(s => stockFor(p, s) <= 0);
}

/* Helper: first size that still has stock (or just the first size
   if none/all are tracked as in stock). */
function firstInStockSize(p){
  if(!p || !p.sizes || p.sizes.length === 0) return null;
  return p.sizes.find(s => stockFor(p, s) > 0) || p.sizes[0];
}
