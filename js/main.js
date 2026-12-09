/* =========================================================
   AURA — main.js
   ========================================================= */

/* ---------------- Storage helpers ---------------- */
const Store = {
  get(key){ try{ return JSON.parse(localStorage.getItem(key)) || []; }catch(e){ return []; } },
  set(key, val){ localStorage.setItem(key, JSON.stringify(val)); }
};
const CART_KEY = "aura_cart";
const WISH_KEY = "aura_wishlist";

function getCart(){ return Store.get(CART_KEY); }
function setCart(c){ Store.set(CART_KEY, c); updateBadges(); }
function getWishlist(){ return Store.get(WISH_KEY); }
function setWishlist(w){ Store.set(WISH_KEY, w); updateBadges(); }

function addToCart(id, size, color, qty){
  const cart = getCart();
  const existing = cart.find(i => i.id === id && i.size === size);
  if(existing){ existing.qty += qty; }
  else{ cart.push({ id, size, color, qty }); }
  setCart(cart);
  showToast("Added to your bag");
}
function removeFromCart(index){
  const cart = getCart();
  cart.splice(index,1);
  setCart(cart);
  renderCartPage();
}
function updateCartQty(index, delta){
  const cart = getCart();
  cart[index].qty = Math.max(1, cart[index].qty + delta);
  setCart(cart);
  renderCartPage();
}
function toggleWishlist(id){
  let wish = getWishlist();
  if(wish.includes(id)){ wish = wish.filter(w => w !== id); showToast("Removed from wishlist"); }
  else{ wish.push(id); showToast("Added to wishlist"); }
  setWishlist(wish);
  document.querySelectorAll(`[data-wish-id="${id}"]`).forEach(el => el.classList.toggle("active", wish.includes(id)));
  if(document.body.dataset.page === "wishlist") renderWishlistPage();
}
function isWished(id){ return getWishlist().includes(id); }

function updateBadges(){
  const cartCount = getCart().reduce((s,i)=> s + (i.bundleId ? i.items.length*i.qty : i.qty), 0);
  const wishCount = getWishlist().length;
  document.querySelectorAll(".cart-badge").forEach(b => b.textContent = cartCount);
  document.querySelectorAll(".wish-badge").forEach(b => b.textContent = wishCount);
}

/* ---------------- Toast ---------------- */
let toastTimer;
function showToast(msg){
  const toast = document.getElementById("toast");
  if(!toast) return;
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=> toast.classList.remove("show"), 2400);
}

/* ---------------- Header scroll + mobile nav ---------------- */
function initHeader(){
  const header = document.querySelector(".site-header");
  if(!header) return;
  const onMedia = header.classList.contains("on-media");
  function onScroll(){
    if(window.scrollY > 40){ header.classList.add("scrolled"); }
    else{ header.classList.remove("scrolled"); }
  }
  window.addEventListener("scroll", onScroll);
  onScroll();

  const toggle = document.querySelector(".menu-toggle");
  const mobileNav = document.querySelector(".mobile-nav");
  const closeBtn = document.querySelector(".mobile-close");
  if(toggle && mobileNav){
    toggle.addEventListener("click", ()=> mobileNav.classList.add("open"));
    closeBtn && closeBtn.addEventListener("click", ()=> mobileNav.classList.remove("open"));
    mobileNav.querySelectorAll("a").forEach(a => a.addEventListener("click", ()=> mobileNav.classList.remove("open")));
  }
}

/* ---------------- Scroll reveal ---------------- */
function initReveal(){
  const els = document.querySelectorAll(".reveal, .reveal-mask");
  if(!("IntersectionObserver" in window)){ els.forEach(el=>el.classList.add("in-view")); return; }
  const obs = new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){ entry.target.classList.add("in-view"); obs.unobserve(entry.target); }
    });
  }, { threshold:.15, rootMargin:"0px 0px -60px 0px" });
  els.forEach(el => obs.observe(el));
}

/* ---------------- Custom cursor ---------------- */
function initCursor(){
  if(window.matchMedia("(hover:none), (pointer:coarse)").matches) return;
  const dot = document.createElement("div"); dot.className = "cursor-dot";
  const ring = document.createElement("div"); ring.className = "cursor-ring";
  document.body.append(dot, ring);
  let rx=0, ry=0;
  window.addEventListener("mousemove", e=>{
    dot.style.opacity = 1; ring.style.opacity = 1;
    dot.style.left = e.clientX+"px"; dot.style.top = e.clientY+"px";
    rx = e.clientX; ry = e.clientY;
    ring.style.left = rx+"px"; ring.style.top = ry+"px";
  });
  document.querySelectorAll("a,button").forEach(el=>{
    el.addEventListener("mouseenter", ()=>{ ring.style.width="52px"; ring.style.height="52px"; ring.style.borderColor="#D9A7A7"; });
    el.addEventListener("mouseleave", ()=>{ ring.style.width="34px"; ring.style.height="34px"; ring.style.borderColor="#3B2E2A"; });
  });
}

/* ---------------- Product card builder ---------------- */
function productCard(p){
  const wished = isWished(p.id) ? "active" : "";
  const onSale = p.discountPrice && p.discountPrice < p.price;
  const soldOut = isSoldOut(p);
  const priceHtml = onSale
    ? `<span class="price-was">$${p.price}</span><span class="price-now">$${p.discountPrice}</span>`
    : `$${p.price}`;
  return `
  <div class="product-card reveal ${soldOut ? "is-sold-out" : ""}">
    <a href="product.html?id=${p.id}">
      <div class="thumb">
        <img src="${p.image}" alt="${p.name}" loading="lazy">
        <div class="thumb-overlay"></div>
        ${soldOut ? `<span class="sale-badge soldout-badge">Sold Out</span>` : (onSale ? `<span class="sale-badge">Sale</span>` : "")}
        <button class="wish-btn ${wished}" data-wish-id="${p.id}" onclick="event.preventDefault(); toggleWishlist(${p.id});" aria-label="Add to wishlist">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12 21s-7.5-4.6-10-9.1C.5 8.6 2 5 5.5 5c2 0 3.4 1.1 4.5 2.6C11.1 6.1 12.5 5 14.5 5 18 5 19.5 8.6 22 11.9 19.5 16.4 12 21 12 21z"/></svg>
        </button>
        <div class="quickview" onclick="event.preventDefault(); openQuickView(${p.id});">Quick View</div>
      </div>
      <div class="info">
        <div>
          <div class="name">${p.name}</div>
          <div class="cat">${p.category} · ${p.color}</div>
        </div>
        <div class="price">${priceHtml}</div>
      </div>
    </a>
  </div>`;
}

function renderGrid(containerId, products){
  const el = document.getElementById(containerId);
  if(!el) return;
  el.innerHTML = products.map(productCard).join("");
  initReveal();
}

/* ---------------- Bundles ("buy 2 for less") ---------------- */
function bundleCard(b){
  const p1 = AURA_PRODUCTS.find(x=>x.id===b.product1_id);
  const p2 = AURA_PRODUCTS.find(x=>x.id===b.product2_id);
  if(!p1 || !p2) return "";
  const bundleSoldOut = isSoldOut(p1) || isSoldOut(p2);
  const originalTotal = effectivePrice(p1) + effectivePrice(p2);
  const savings = Math.max(0, originalTotal - b.bundle_price);
  return `
  <div class="bundle-card reveal">
    <div class="bundle-imgs">
      <img src="${p1.image}" alt="${p1.name}">
      <img src="${p2.image}" alt="${p2.name}">
    </div>
    <div class="bundle-info">
      <div class="name">${b.name}</div>
      <div class="cat">${p1.name} &amp; ${p2.name}</div>
      <div class="price">
        <span class="price-was">$${originalTotal.toFixed(0)}</span>
        <span class="price-now">$${b.bundle_price}</span>
      </div>
      ${savings > 0 ? `<div class="bundle-save">You save $${savings.toFixed(0)}</div>` : ""}
      ${bundleSoldOut
        ? `<button class="btn primary is-disabled" style="width:100%;margin-top:14px;" disabled>Sold Out</button>`
        : `<button class="btn primary" style="width:100%;margin-top:14px;" onclick="addBundleToCart('${b.id}')">Add Bundle to Bag</button>`}
    </div>
  </div>`;
}

function renderBundles(){
  const section = document.getElementById("bundlesSection");
  const grid = document.getElementById("bundlesGrid");
  if(!section || !grid) return;
  if(!AURA_BUNDLES || AURA_BUNDLES.length === 0){ section.style.display = "none"; return; }
  section.style.display = "";
  grid.innerHTML = AURA_BUNDLES.map(bundleCard).join("");
  initReveal();
}

function addBundleToCart(bundleId){
  const b = AURA_BUNDLES.find(x=>String(x.id)===String(bundleId));
  if(!b) return;
  const p1 = AURA_PRODUCTS.find(x=>x.id===b.product1_id);
  const p2 = AURA_PRODUCTS.find(x=>x.id===b.product2_id);
  if(!p1 || !p2) return;
  if(isSoldOut(p1) || isSoldOut(p2)){ showToast("One of these pieces is sold out"); return; }
  const cart = getCart();
  const existing = cart.find(i=>i.bundleId===String(bundleId));
  if(existing){ existing.qty += 1; }
  else{
    cart.push({
      bundleId: String(bundleId),
      name: b.name,
      price: b.bundle_price,
      qty: 1,
      items: [
        { id: p1.id, name: p1.name, size: firstInStockSize(p1), color: p1.color, image: p1.image },
        { id: p2.id, name: p2.name, size: firstInStockSize(p2), color: p2.color, image: p2.image }
      ]
    });
  }
  setCart(cart);
  showToast("Bundle added to your bag");
}

/* ---------------- Quick View modal ---------------- */
function openQuickView(id){
  const p = AURA_PRODUCTS.find(x=>x.id===id);
  if(!p) return;
  const overlay = document.getElementById("quickViewOverlay");
  document.getElementById("qvImage").src = p.image;
  document.getElementById("qvName").textContent = p.name;
  const qvOnSale = p.discountPrice && p.discountPrice < p.price;
  document.getElementById("qvPrice").innerHTML = qvOnSale
    ? `<span class="price-was">$${p.price}</span><span class="price-now">$${p.discountPrice}</span>`
    : "$"+p.price;
  document.getElementById("qvDesc").textContent = p.desc;
  document.getElementById("qvSizes").innerHTML = p.sizes.map((s)=>{
    const out = stockFor(p,s) <= 0;
    return `<div class="size-box ${!out && s===firstInStockSize(p) ? 'selected':''} ${out?'sold-out':''}" data-size="${s}" ${out?'':`onclick="selectQvSize(this)"`}>${s}</div>`;
  }).join("");
  document.getElementById("qvLink").href = "product.html?id="+p.id;
  overlay.dataset.productId = id;
  overlay.classList.add("open");
  document.body.style.overflow = "hidden";
}
function selectQvSize(el){
  el.parentElement.querySelectorAll(".size-box").forEach(s=>s.classList.remove("selected"));
  el.classList.add("selected");
}
function closeQuickView(){
  document.getElementById("quickViewOverlay").classList.remove("open");
  document.body.style.overflow = "";
}
function qvAddToCart(){
  const overlay = document.getElementById("quickViewOverlay");
  const id = parseInt(overlay.dataset.productId);
  const p = AURA_PRODUCTS.find(x=>x.id===id);
  const size = overlay.querySelector(".size-box.selected")?.dataset.size || firstInStockSize(p) || "M";
  if(stockFor(p, size) <= 0){ showToast("This size is sold out"); return; }
  addToCart(id, size, p.color, 1);
  closeQuickView();
}

/* ---------------- Filtering / sorting (Shop & New Collection) ---------------- */
function initFilterablePage(containerId){
  const params = new URLSearchParams(window.location.search);
  let activeCat = params.get("cat") || "All";
  let sortBy = "featured";
  const filterBtns = document.querySelectorAll("[data-filter]");
  const sortSelect = document.getElementById("sortSelect");
  const countEl = document.getElementById("resultCount");

  /* Optional filters — only present on the Shop page */
  const swatches = document.querySelectorAll(".swatch[data-color]");
  const sizeChecks = document.querySelectorAll(".size-filter");
  const priceRange = document.getElementById("priceRange");
  const priceLabel = document.getElementById("priceLabel");
  const clearBtn = document.getElementById("clearFiltersBtn");

  filterBtns.forEach(b=>{
    b.classList.toggle("active", b.dataset.filter === activeCat);
  });

  function selectedColors(){
    return Array.from(swatches).filter(s=>s.classList.contains("active")).map(s=>s.dataset.color.toLowerCase());
  }
  function selectedSizes(){
    return Array.from(sizeChecks).filter(c=>c.checked).map(c=>c.value);
  }
  function maxPrice(){
    return priceRange ? parseInt(priceRange.value, 10) : Infinity;
  }
  /* effectivePrice() is defined globally in data.js */

  function apply(){
    let items = AURA_PRODUCTS.slice();
    if(activeCat !== "All") items = items.filter(p=>p.category===activeCat);

    const colors = selectedColors();
    if(colors.length){
      items = items.filter(p => colors.some(c => (p.color||"").toLowerCase().includes(c)));
    }

    const sizes = selectedSizes();
    if(sizes.length){
      items = items.filter(p => sizes.some(s => (p.sizes||[]).includes(s) && stockFor(p,s) > 0));
    }

    if(priceRange){
      const cap = maxPrice();
      items = items.filter(p => effectivePrice(p) <= cap);
    }

    if(sortBy==="price-low") items.sort((a,b)=>effectivePrice(a)-effectivePrice(b));
    if(sortBy==="price-high") items.sort((a,b)=>effectivePrice(b)-effectivePrice(a));
    if(sortBy==="name") items.sort((a,b)=>a.name.localeCompare(b.name));
    renderGrid(containerId, items);
    if(countEl) countEl.textContent = items.length + (items.length===1 ? " Piece" : " Pieces");
  }

  filterBtns.forEach(btn=>{
    btn.addEventListener("click", ()=>{
      filterBtns.forEach(b=>b.classList.remove("active"));
      btn.classList.add("active");
      activeCat = btn.dataset.filter;
      apply();
    });
  });
  if(sortSelect){
    sortSelect.addEventListener("change", ()=>{ sortBy = sortSelect.value; apply(); });
  }
  swatches.forEach(sw=>{
    sw.addEventListener("click", ()=>{
      sw.classList.toggle("active");
      apply();
    });
  });
  sizeChecks.forEach(cb=>{
    cb.addEventListener("change", apply);
  });
  if(priceRange){
    priceRange.addEventListener("input", ()=>{
      if(priceLabel) priceLabel.textContent = "Up to $" + priceRange.value;
      apply();
    });
  }
  if(clearBtn){
    clearBtn.addEventListener("click", ()=>{
      activeCat = "All";
      filterBtns.forEach(b=>b.classList.toggle("active", b.dataset.filter==="All"));
      swatches.forEach(s=>s.classList.remove("active"));
      sizeChecks.forEach(c=>c.checked=false);
      if(priceRange){ priceRange.value = priceRange.max; if(priceLabel) priceLabel.textContent = "Up to $"+priceRange.max; }
      sortBy = "featured";
      if(sortSelect) sortSelect.value = "featured";
      apply();
    });
  }
  apply();
}

/* ---------------- Product Details Page ---------------- */
function renderProductPage(){
  const params = new URLSearchParams(window.location.search);
  const id = parseInt(params.get("id")) || AURA_PRODUCTS[0].id;
  const p = AURA_PRODUCTS.find(x=>x.id===id) || AURA_PRODUCTS[0];

  document.title = p.name + " — AURA";
  document.getElementById("pdpMainImg").src = p.image;
  document.getElementById("pdpCat").textContent = p.category + " Dresses";
  document.getElementById("pdpName").textContent = p.name;
  const pdpOnSale = p.discountPrice && p.discountPrice < p.price;
  document.getElementById("pdpPrice").innerHTML = pdpOnSale
    ? `<span class="price-was">$${p.price}</span><span class="price-now">$${p.discountPrice}</span>`
    : "$"+p.price;
  document.getElementById("pdpDesc").textContent = p.desc;
  document.getElementById("pdpColor").textContent = p.color;

  const sizesEl = document.getElementById("pdpSizes");
  const defaultSize = firstInStockSize(p);
  sizesEl.innerHTML = p.sizes.map((s)=>{
    const out = stockFor(p,s) <= 0;
    return `<div class="size-box ${!out && s===defaultSize ? 'selected':''} ${out?'sold-out':''}" data-size="${s}" ${out?'':`onclick="pdpSelectSize(this)"`}>${s}</div>`;
  }).join("");

  const addBtn = document.getElementById("pdpAddBtn");
  if(isSoldOut(p)){
    addBtn.textContent = "Sold Out";
    addBtn.disabled = true;
    addBtn.classList.add("is-disabled");
  } else {
    addBtn.textContent = "Add to Bag";
    addBtn.disabled = false;
    addBtn.classList.remove("is-disabled");
  }

  const wishBtn = document.getElementById("pdpWishBtn");
  wishBtn.dataset.wishId = p.id;
  wishBtn.classList.toggle("active", isWished(p.id));
  wishBtn.onclick = ()=> { toggleWishlist(p.id); wishBtn.classList.toggle("active", isWished(p.id)); };

  document.getElementById("pdpAddBtn").onclick = ()=>{
    const size = document.querySelector("#pdpSizes .size-box.selected")?.dataset.size || defaultSize;
    if(stockFor(p, size) <= 0){ showToast("This size is sold out"); return; }
    const qty = parseInt(document.getElementById("qtyVal").textContent);
    addToCart(p.id, size, p.color, qty);
  };

  // thumbs (reuse same image + related as gallery feel)
  const related = AURA_PRODUCTS.filter(x=>x.category===p.category && x.id!==p.id).slice(0,3);
  const gallery = [p, ...related.slice(0,2)];
  document.getElementById("pdpThumbs").innerHTML = gallery.map((g,i)=>`<img src="${g.image}" class="${i===0?'active':''}" onclick="pdpSwapImg(this,'${g.image}')">`).join("");

  // related products
  const relGrid = related.length ? related : AURA_PRODUCTS.filter(x=>x.id!==p.id).slice(0,3);
  document.getElementById("relatedGrid").innerHTML = relGrid.slice(0,4).map(productCard).join("");

  initReveal();
  initAccordion();
}
function pdpSwapImg(el, src){
  document.getElementById("pdpMainImg").src = src;
  document.querySelectorAll("#pdpThumbs img").forEach(t=>t.classList.remove("active"));
  el.classList.add("active");
}
function pdpSelectSize(el){
  el.parentElement.querySelectorAll(".size-box").forEach(s=>s.classList.remove("selected"));
  el.classList.add("selected");
}
function qtyChange(delta){
  const el = document.getElementById("qtyVal");
  el.textContent = Math.max(1, parseInt(el.textContent)+delta);
}
function initAccordion(){
  document.querySelectorAll(".acc-item").forEach(item=>{
    const head = item.querySelector(".acc-head");
    const body = item.querySelector(".acc-body");
    head.addEventListener("click", ()=>{
      const isOpen = item.classList.contains("open");
      document.querySelectorAll(".acc-item").forEach(i=>{ i.classList.remove("open"); i.querySelector(".acc-body").style.maxHeight = null; });
      if(!isOpen){ item.classList.add("open"); body.style.maxHeight = body.scrollHeight+"px"; }
    });
  });
}

/* ---------------- Cart Page ---------------- */
function renderCartPage(){
  const listEl = document.getElementById("cartList");
  const emptyEl = document.getElementById("cartEmpty");
  const summaryEl = document.getElementById("cartSummary");
  if(!listEl) return;
  const cart = getCart();
  if(cart.length === 0){
    listEl.innerHTML = "";
    if(summaryEl) summaryEl.style.display = "none";
    emptyEl.style.display = "block";
    return;
  }
  emptyEl.style.display = "none";
  if(summaryEl) summaryEl.style.display = "block";
  let subtotal = 0;
  listEl.innerHTML = cart.map((item, idx)=>{
    if(item.bundleId){
      const lineTotal = item.price * item.qty;
      subtotal += lineTotal;
      const thumbs = item.items.map(bi=>`<img src="${bi.image}" alt="${bi.name}">`).join("");
      const names = item.items.map(bi=>`${bi.name} (Size ${bi.size})`).join(" + ");
      return `
      <div class="cart-item bundle-cart-item reveal in-view">
        <a href="index.html#bundlesSection" class="bundle-thumbs">${thumbs}</a>
        <div>
          <div class="name">${item.name} <span class="bundle-tag">Bundle</span></div>
          <div class="meta">${names}</div>
          <div class="row-actions">
            <div class="qty-control">
              <button onclick="updateCartQty(${idx},-1)">–</button>
              <span>${item.qty}</span>
              <button onclick="updateCartQty(${idx},1)">+</button>
            </div>
            <div class="remove" onclick="removeFromCart(${idx})">Remove</div>
          </div>
        </div>
        <div class="price-col">$${lineTotal.toFixed(0)}</div>
      </div>`;
    }
    const p = AURA_PRODUCTS.find(x=>x.id===item.id);
    const price = effectivePrice(p);
    subtotal += price * item.qty;
    return `
    <div class="cart-item reveal in-view">
      <a href="product.html?id=${p.id}"><img src="${p.image}" alt="${p.name}"></a>
      <div>
        <div class="name">${p.name}</div>
        <div class="meta">Size ${item.size} · ${item.color}</div>
        <div class="row-actions">
          <div class="qty-control">
            <button onclick="updateCartQty(${idx},-1)">–</button>
            <span>${item.qty}</span>
            <button onclick="updateCartQty(${idx},1)">+</button>
          </div>
          <div class="remove" onclick="removeFromCart(${idx})">Remove</div>
        </div>
      </div>
      <div class="price-col">$${(price*item.qty).toFixed(0)}</div>
    </div>`;
  }).join("");

  const shipping = subtotal > 300 || subtotal===0 ? 0 : 18;
  document.getElementById("sumSubtotal").textContent = "$"+subtotal.toFixed(0);
  document.getElementById("sumShipping").textContent = shipping===0 ? "Free" : "$"+shipping;
  document.getElementById("sumTotal").textContent = "$"+(subtotal+shipping).toFixed(0);
}

/* ---------------- Wishlist Page ---------------- */
function renderWishlistPage(){
  const grid = document.getElementById("wishGrid");
  const empty = document.getElementById("wishEmpty");
  if(!grid) return;
  const wish = getWishlist();
  const items = AURA_PRODUCTS.filter(p=>wish.includes(p.id));
  if(items.length === 0){
    grid.style.display = "none";
    empty.style.display = "block";
    return;
  }
  grid.style.display = "grid";
  empty.style.display = "none";
  grid.innerHTML = items.map(productCard).join("");
  initReveal();
}

/* ---------------- Forms ---------------- */
function initForms(){
  document.querySelectorAll(".newsletter-form").forEach(form=>{
    form.addEventListener("submit", e=>{
      e.preventDefault();
      const msg = form.parentElement.querySelector(".form-msg");
      if(msg){ msg.textContent = "Welcome to AURA — check your inbox soon."; msg.classList.add("show"); }
      form.reset();
    });
  });
  const contactForm = document.getElementById("contactForm");
  if(contactForm){
    contactForm.addEventListener("submit", e=>{
      e.preventDefault();
      document.getElementById("contactMsg").classList.add("show");
      document.getElementById("contactMsg").textContent = "Thank you — our styling team will reply within 24 hours.";
      contactForm.reset();
    });
  }
}

/* ---------------- Checkout ---------------- */
function openCheckoutModal(){
  const cart = getCart();
  if(cart.length === 0){ showToast("Your bag is empty"); return; }
  const overlay = document.getElementById("checkoutOverlay");
  if(!overlay) return;
  document.getElementById("checkoutError").classList.remove("show");
  overlay.classList.add("open");
  document.body.style.overflow = "hidden";
}
function closeCheckoutModal(){
  const overlay = document.getElementById("checkoutOverlay");
  if(!overlay) return;
  overlay.classList.remove("open");
  document.body.style.overflow = "";
}

async function handleCheckoutSubmit(e){
  e.preventDefault();
  const name = document.getElementById("coName").value.trim();
  const phone = document.getElementById("coPhone").value.trim();
  const address = document.getElementById("coAddress").value.trim();
  const errEl = document.getElementById("checkoutError");
  if(!name || !phone || !address){
    errEl.textContent = "Please fill in your name, phone, and address.";
    errEl.classList.add("show");
    return;
  }
  errEl.classList.remove("show");
  const btn = document.getElementById("coSubmitBtn");
  btn.textContent = "Placing Order…";
  btn.disabled = true;
  await submitOrder({ name, phone, address, paymentMethod: "Cash on Delivery" });
  btn.textContent = "Place Order";
  btn.disabled = false;
}

async function submitOrder(details){
  const cart = getCart();
  if(cart.length === 0){ showToast("Your bag is empty"); return; }

  // Flatten both plain items and bundle items into one list for storage/reporting.
  const items = [];
  let subtotal = 0;
  cart.forEach(i=>{
    if(i.bundleId){
      const perItem = i.price / i.items.length;
      i.items.forEach(bi=>{
        items.push({ id: bi.id, name: bi.name, size: bi.size, color: bi.color, qty: i.qty, price: perItem, bundle: i.name });
      });
      subtotal += i.price * i.qty;
    } else {
      const p = AURA_PRODUCTS.find(x=>x.id===i.id);
      const price = effectivePrice(p);
      items.push({ id: i.id, name: p ? p.name : "Item", size: i.size, color: i.color, qty: i.qty, price });
      subtotal += price * i.qty;
    }
  });
  const shipping = subtotal > 300 ? 0 : 18;
  const total = subtotal + shipping;

  const order = {
    items, subtotal, shipping, total, status: "New",
    customer_name: details ? details.name : null,
    customer_phone: details ? details.phone : null,
    customer_address: details ? details.address : null,
    payment_method: details ? details.paymentMethod : "Cash on Delivery"
  };

  if(typeof SUPABASE_CONFIGURED !== "undefined" && SUPABASE_CONFIGURED){
    try{
      const res = await fetch(`${SUPABASE_URL}/rest/v1/orders`, {
        method: "POST",
        headers: supabaseHeaders({
          "Content-Type": "application/json",
          Prefer: "return=minimal"
        }),
        body: JSON.stringify(order)
      });
      if(res.ok){
        setCart([]);
        renderCartPage();
        closeCheckoutModal();
        showToast("Order placed — pay cash when it arrives. Thank you!");
        return;
      }
    }catch(e){ /* fall through to demo toast below */ }
  }
  setCart([]);
  renderCartPage();
  closeCheckoutModal();
  showToast("This is a demo checkout — no payment was taken.");
}

/* ---------------- Init on load ---------------- */
document.addEventListener("DOMContentLoaded", async ()=>{
  await loadRemoteProducts();
  await loadRemoteBundles();

  initHeader();
  initReveal();
  initCursor();
  initForms();
  updateBadges();

  const page = document.body.dataset.page;
  if(page === "home"){
    renderGrid("newCollectionGrid", AURA_PRODUCTS.slice(0,4));
    renderBundles();
  }
  if(page === "new-collection"){
    initFilterablePage("newCollFullGrid");
  }
  if(page === "shop"){
    initFilterablePage("shopGrid");
  }
  if(page === "product"){
    renderProductPage();
  }
  if(page === "cart"){
    renderCartPage();
    const checkoutForm = document.getElementById("checkoutForm");
    if(checkoutForm) checkoutForm.addEventListener("submit", handleCheckoutSubmit);
  }
  if(page === "wishlist"){
    renderWishlistPage();
  }

  document.querySelectorAll(".wish-btn[data-wish-id]").forEach(btn=>{
    const id = parseInt(btn.dataset.wishId);
    btn.classList.toggle("active", isWished(id));
  });
});
