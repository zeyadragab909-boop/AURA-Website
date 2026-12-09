/* =========================================================
   AURA Admin — admin.js
   Requires: supabase-js CDN + js/supabase-config.js loaded first
   ========================================================= */

let sb = null;
if (typeof SUPABASE_CONFIGURED !== "undefined" && SUPABASE_CONFIGURED && window.supabase) {
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

const BUCKET = "product-images";
const ALL_SIZES = ["XS","S","M","L","XL"];
const STATUSES = ["New","Confirmed","Shipped","Delivered","Cancelled"];

/* ---------- Setup guard ---------- */
function showSetupNotice(containerId){
  const el = document.getElementById(containerId);
  if(!el) return;
  el.innerHTML = `
    <div class="admin-setup-notice">
      <h2>One-time setup needed</h2>
      <p style="font-size:14px;color:var(--brown-soft);margin-bottom:16px;">The admin dashboard connects to a Supabase project for its database. Connect it once:</p>
      <ol>
        <li>Create a free project at <strong>supabase.com</strong></li>
        <li>Open the SQL Editor and run <code>db/schema.sql</code> (included in this project)</li>
        <li>Create a Storage bucket named <code>product-images</code> and make it public</li>
        <li>Go to Authentication → Users → Add User to create your login</li>
        <li>Copy your Project URL and anon key into <code>js/supabase-config.js</code></li>
      </ol>
    </div>`;
}

/* ---------- Auth ---------- */
async function requireAuth(){
  if(!sb) { showSetupNotice("adminRoot"); return false; }
  const { data } = await sb.auth.getSession();
  if(!data.session){ window.location.href = "login.html"; return false; }
  return true;
}

async function handleLogin(e){
  e.preventDefault();
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;
  const errEl = document.getElementById("loginError");
  errEl.classList.remove("show");
  if(!sb){ return; }
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if(error){
    errEl.textContent = "Incorrect email or password.";
    errEl.classList.add("show");
    return;
  }
  window.location.href = "dashboard.html";
}

async function handleLogout(){
  if(sb) await sb.auth.signOut();
  window.location.href = "login.html";
}

/* ---------- Tabs ---------- */
function showPanel(name){
  document.querySelectorAll(".admin-panel").forEach(p=>p.classList.remove("active"));
  document.querySelectorAll(".admin-nav a").forEach(a=>a.classList.remove("active"));
  document.getElementById("panel-"+name).classList.add("active");
  document.getElementById("nav-"+name).classList.add("active");
  if(name==="products") loadProducts();
  if(name==="bundles") loadBundles();
  if(name==="orders") loadOrders();
  if(name==="reports") loadReports();
  if(name==="settings") loadTheme();
}

/* ---------- Products ---------- */
let currentProducts = [];
let editingId = null;
let pendingImageFile = null;

function stockCellHtml(p){
  const stock = p.stock || {};
  const sizes = p.sizes || [];
  if(!sizes.length || Object.keys(stock).length === 0){
    return `<span style="color:var(--brown-soft);font-size:12px;">Not tracked</span>`;
  }
  const total = sizes.reduce((sum,s)=> sum + (stock[s] !== undefined && stock[s] !== null ? stock[s] : 0), 0);
  if(total <= 0){
    return `<span style="color:#a33;font-size:12px;font-weight:500;">Sold Out</span>`;
  }
  return `<span style="font-size:12px;">${total} pcs</span>`;
}

async function loadProducts(){
  const tbody = document.getElementById("productsBody");
  tbody.innerHTML = `<tr class="admin-empty-row"><td colspan="7">Loading…</td></tr>`;
  const { data, error } = await sb.from("products").select("*").order("id", { ascending:true });
  if(error){ tbody.innerHTML = `<tr class="admin-empty-row"><td colspan="7">Couldn't load products.</td></tr>`; return; }
  currentProducts = data || [];
  document.getElementById("statProductCount").textContent = currentProducts.length;
  if(currentProducts.length === 0){
    tbody.innerHTML = `<tr class="admin-empty-row"><td colspan="7">No products yet — add your first piece.</td></tr>`;
    return;
  }
  tbody.innerHTML = currentProducts.map(p => `
    <tr>
      <td><img class="admin-thumb" src="${p.image_url || ''}" alt=""></td>
      <td>${p.name}</td>
      <td>${p.category}</td>
      <td>${p.color || ""}</td>
      <td>${(p.discount_price && p.discount_price < p.price) ? `<span style="text-decoration:line-through;opacity:.6;">$${p.price}</span> <strong>$${p.discount_price}</strong>` : `$${p.price}`}</td>
      <td>${stockCellHtml(p)}</td>
      <td>
        <div class="admin-actions-cell">
          <button class="admin-icon-btn" onclick="openProductForm(${p.id})" aria-label="Edit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 00-3-3L5 17v3z"/></svg>
          </button>
          <button class="admin-icon-btn" onclick="deleteProduct(${p.id})" aria-label="Delete">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 7h14M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2m-8 0v12a1 1 0 001 1h6a1 1 0 001-1V7"/></svg>
          </button>
        </div>
      </td>
    </tr>`).join("");
}

function openProductForm(id){
  editingId = id || null;
  pendingImageFile = null;
  const p = id ? currentProducts.find(x=>x.id===id) : null;

  document.getElementById("modalTitle").textContent = p ? "Edit Product" : "Add New Product";
  document.getElementById("f_name").value = p ? p.name : "";
  document.getElementById("f_category").value = p ? p.category : "Midi";
  document.getElementById("f_price").value = p ? p.price : "";
  document.getElementById("f_discount").value = p && p.discount_price ? p.discount_price : "";
  document.getElementById("f_color").value = p ? p.color || "" : "";
  document.getElementById("f_colorHex").value = p ? (p.color_hex || "#3B2E2A") : "#3B2E2A";
  document.getElementById("f_desc").value = p ? p.description || "" : "";
  document.getElementById("imagePreview").src = p && p.image_url ? p.image_url : "";
  document.getElementById("imagePreview").style.display = p && p.image_url ? "block" : "none";
  document.getElementById("imageDropText").textContent = p && p.image_url ? "Click to replace image" : "Click to upload an image";

  const sel = p ? (p.sizes || []) : ["XS","S","M","L"];
  const stockMap = p && p.stock ? p.stock : {};
  document.getElementById("sizesCheck").innerHTML = ALL_SIZES.map(s=>{
    const checked = sel.includes(s);
    const qty = stockMap[s] !== undefined && stockMap[s] !== null ? stockMap[s] : "";
    return `
    <div class="size-stock-row">
      <label><input type="checkbox" value="${s}" ${checked?"checked":""} onchange="toggleSizeStock(this)"> ${s}</label>
      <input type="number" min="0" step="1" class="size-stock-input" data-size="${s}" placeholder="qty" value="${qty}" ${checked?"":"disabled"} title="Quantity in stock (leave blank for unlimited)">
    </div>`;
  }).join("");

  document.getElementById("productModalOverlay").classList.add("open");
}

function closeProductForm(){
  document.getElementById("productModalOverlay").classList.remove("open");
}

function toggleSizeStock(cb){
  const row = cb.closest(".size-stock-row");
  const qtyInput = row.querySelector(".size-stock-input");
  qtyInput.disabled = !cb.checked;
}

function onImageChosen(input){
  const file = input.files[0];
  if(!file) return;
  pendingImageFile = file;
  const reader = new FileReader();
  reader.onload = e=>{
    const img = document.getElementById("imagePreview");
    img.src = e.target.result;
    img.style.display = "block";
    document.getElementById("imageDropText").textContent = file.name;
  };
  reader.readAsDataURL(file);
}

async function saveProduct(e){
  e.preventDefault();
  const saveBtn = document.getElementById("saveProductBtn");
  saveBtn.textContent = "Saving…";
  saveBtn.disabled = true;

  let imageUrl = editingId ? (currentProducts.find(x=>x.id===editingId)?.image_url || null) : null;

  if(pendingImageFile){
    const path = `${Date.now()}-${pendingImageFile.name.replace(/[^a-zA-Z0-9.\-_]/g,"_")}`;
    const { error: upErr } = await sb.storage.from(BUCKET).upload(path, pendingImageFile, { upsert:true });
    if(!upErr){
      const { data: pub } = sb.storage.from(BUCKET).getPublicUrl(path);
      imageUrl = pub.publicUrl;
    }
  }

  const sizes = Array.from(document.querySelectorAll("#sizesCheck input[type=checkbox]:checked")).map(c=>c.value);
  const stock = {};
  document.querySelectorAll("#sizesCheck .size-stock-row").forEach(row=>{
    const cb = row.querySelector("input[type=checkbox]");
    if(!cb.checked) return;
    const qtyRaw = row.querySelector(".size-stock-input").value;
    if(qtyRaw !== ""){ stock[cb.value] = Math.max(0, parseInt(qtyRaw) || 0); }
  });

  const discountVal = document.getElementById("f_discount").value;
  const record = {
    name: document.getElementById("f_name").value.trim(),
    category: document.getElementById("f_category").value,
    price: parseFloat(document.getElementById("f_price").value) || 0,
    discount_price: discountVal !== "" ? parseFloat(discountVal) : null,
    color: document.getElementById("f_color").value.trim(),
    color_hex: document.getElementById("f_colorHex").value,
    description: document.getElementById("f_desc").value.trim(),
    sizes: sizes.length ? sizes : ["XS","S","M","L"],
    stock: stock,
    image_url: imageUrl
  };

  if(editingId){
    await sb.from("products").update(record).eq("id", editingId);
  } else {
    await sb.from("products").insert(record);
  }

  saveBtn.textContent = "Save Product";
  saveBtn.disabled = false;
  closeProductForm();
  loadProducts();
}

async function deleteProduct(id){
  if(!confirm("Delete this product? This can't be undone.")) return;
  await sb.from("products").delete().eq("id", id);
  loadProducts();
}

/* ---------- Bundles ---------- */
let currentBundles = [];
let editingBundleId = null;

async function loadBundles(){
  const tbody = document.getElementById("bundlesBody");
  tbody.innerHTML = `<tr class="admin-empty-row"><td colspan="5">Loading…</td></tr>`;

  if(currentProducts.length === 0){
    const { data: prods } = await sb.from("products").select("*").order("id",{ascending:true});
    currentProducts = prods || [];
  }

  const { data, error } = await sb.from("bundles").select("*").order("id", { ascending:true });
  if(error){ tbody.innerHTML = `<tr class="admin-empty-row"><td colspan="5">Couldn't load bundles.</td></tr>`; return; }
  currentBundles = data || [];
  if(currentBundles.length === 0){
    tbody.innerHTML = `<tr class="admin-empty-row"><td colspan="5">No bundles yet — pair two products to create your first offer.</td></tr>`;
    return;
  }
  tbody.innerHTML = currentBundles.map(b=>{
    const p1 = currentProducts.find(x=>x.id===b.product1_id);
    const p2 = currentProducts.find(x=>x.id===b.product2_id);
    return `
    <tr>
      <td>${b.name}</td>
      <td>${p1 ? p1.name : "—"}</td>
      <td>${p2 ? p2.name : "—"}</td>
      <td>$${b.bundle_price}</td>
      <td>
        <div class="admin-actions-cell">
          <button class="admin-icon-btn" onclick="openBundleForm(${b.id})" aria-label="Edit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 00-3-3L5 17v3z"/></svg>
          </button>
          <button class="admin-icon-btn" onclick="deleteBundle(${b.id})" aria-label="Delete">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 7h14M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2m-8 0v12a1 1 0 001 1h6a1 1 0 001-1V7"/></svg>
          </button>
        </div>
      </td>
    </tr>`;
  }).join("");
}

function openBundleForm(id){
  editingBundleId = id || null;
  const b = id ? currentBundles.find(x=>x.id===id) : null;

  document.getElementById("bundleModalTitle").textContent = b ? "Edit Bundle" : "Add New Bundle";
  document.getElementById("b_name").value = b ? b.name : "";
  document.getElementById("b_price").value = b ? b.bundle_price : "";

  const options = currentProducts.map(p=>`<option value="${p.id}">${p.name} — $${p.price}</option>`).join("");
  document.getElementById("b_product1").innerHTML = options;
  document.getElementById("b_product2").innerHTML = options;
  if(b){
    document.getElementById("b_product1").value = b.product1_id;
    document.getElementById("b_product2").value = b.product2_id;
  }

  document.getElementById("bundleModalOverlay").classList.add("open");
}

function closeBundleForm(){
  document.getElementById("bundleModalOverlay").classList.remove("open");
}

async function saveBundle(e){
  e.preventDefault();
  const saveBtn = document.getElementById("saveBundleBtn");
  const p1 = document.getElementById("b_product1").value;
  const p2 = document.getElementById("b_product2").value;
  if(p1 === p2){
    alert("Please choose two different products for the bundle.");
    return;
  }
  saveBtn.textContent = "Saving…";
  saveBtn.disabled = true;

  const record = {
    name: document.getElementById("b_name").value.trim(),
    product1_id: parseInt(p1),
    product2_id: parseInt(p2),
    bundle_price: parseFloat(document.getElementById("b_price").value) || 0,
    active: true
  };

  if(editingBundleId){
    await sb.from("bundles").update(record).eq("id", editingBundleId);
  } else {
    await sb.from("bundles").insert(record);
  }

  saveBtn.textContent = "Save Bundle";
  saveBtn.disabled = false;
  closeBundleForm();
  loadBundles();
}

async function deleteBundle(id){
  if(!confirm("Delete this bundle? This can't be undone.")) return;
  await sb.from("bundles").delete().eq("id", id);
  loadBundles();
}

/* ---------- Orders ---------- */
async function loadOrders(){
  const tbody = document.getElementById("ordersBody");
  tbody.innerHTML = `<tr class="admin-empty-row"><td colspan="7">Loading…</td></tr>`;
  const { data, error } = await sb.from("orders").select("*").order("created_at", { ascending:false });
  if(error){ tbody.innerHTML = `<tr class="admin-empty-row"><td colspan="7">Couldn't load orders.</td></tr>`; return; }
  const orders = data || [];
  document.getElementById("statOrderCount").textContent = orders.length;
  const revenue = orders.filter(o=>o.status!=="Cancelled").reduce((s,o)=>s+(o.total||0),0);
  document.getElementById("statRevenue").textContent = "$"+revenue.toFixed(0);

  if(orders.length === 0){
    tbody.innerHTML = `<tr class="admin-empty-row"><td colspan="7">No orders yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = orders.map(o => {
    const itemsSummary = (o.items||[]).map(i=>`${i.name} (${i.size}) ×${i.qty}`).join(", ");
    const date = new Date(o.created_at).toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" });
    const customer = o.customer_name || o.customer_phone
      ? `<div>${o.customer_name || "—"}</div><div style="font-size:11.5px;color:var(--brown-soft);">${o.customer_phone || ""}</div>`
      : "—";
    return `
    <tr>
      <td>#${o.id}</td>
      <td>${date}</td>
      <td title="${(o.customer_address||"").replace(/"/g,'&quot;')}">${customer}</td>
      <td style="max-width:260px;">${itemsSummary || "—"}</td>
      <td>${o.payment_method || "Cash on Delivery"}</td>
      <td>$${(o.total||0).toFixed(0)}</td>
      <td>
        <select class="status-select" onchange="updateOrderStatus(${o.id}, this.value)">
          ${STATUSES.map(s=>`<option value="${s}" ${s===o.status?"selected":""}>${s}</option>`).join("")}
        </select>
      </td>
    </tr>`;
  }).join("");
}

async function updateOrderStatus(id, status){
  await sb.from("orders").update({ status }).eq("id", id);
}

/* ---------- Reports ---------- */
let chartInstances = {};
function renderChart(canvasId, type, labels, datasets){
  const ctx = document.getElementById(canvasId);
  if(!ctx || typeof Chart === "undefined") return;
  if(chartInstances[canvasId]) chartInstances[canvasId].destroy();
  chartInstances[canvasId] = new Chart(ctx, {
    type, data:{ labels, datasets },
    options:{
      responsive:true,
      plugins:{ legend:{ display:type==="doughnut" } },
      scales: type==="doughnut" ? {} : { y:{ beginAtZero:true } }
    }
  });
}

async function loadReports(){
  const { data: orders, error } = await sb.from("orders").select("*");
  if(error || !orders) return;

  if(currentProducts.length === 0){
    const { data: prods } = await sb.from("products").select("*");
    currentProducts = prods || [];
  }

  const validOrders = orders.filter(o=>o.status!=="Cancelled");
  const totalRevenue = validOrders.reduce((s,o)=>s+(o.total||0),0);
  const totalOrders = orders.length;
  const aov = validOrders.length ? totalRevenue/validOrders.length : 0;

  document.getElementById("repRevenue").textContent = "$"+totalRevenue.toFixed(0);
  document.getElementById("repOrders").textContent = totalOrders;
  document.getElementById("repAOV").textContent = "$"+aov.toFixed(0);

  const catUnits = {};
  const productUnits = {};
  validOrders.forEach(o=>{
    (o.items||[]).forEach(i=>{
      const p = currentProducts.find(x=>x.id===i.id);
      const cat = p ? p.category : "Other";
      catUnits[cat] = (catUnits[cat]||0) + i.qty;
      productUnits[i.name] = (productUnits[i.name]||0) + i.qty;
    });
  });
  const topCat = Object.entries(catUnits).sort((a,b)=>b[1]-a[1])[0];
  document.getElementById("repTopCat").textContent = topCat ? topCat[0] : "—";

  const days = [];
  const dayMap = {};
  for(let i=29;i>=0;i--){
    const d = new Date();
    d.setDate(d.getDate()-i);
    const key = d.toISOString().slice(0,10);
    days.push(key);
    dayMap[key] = 0;
  }
  validOrders.forEach(o=>{
    const key = (o.created_at||"").slice(0,10);
    if(key in dayMap) dayMap[key] += (o.total||0);
  });

  renderChart("revenueChart", "line", days.map(d=>d.slice(5)), [{
    label:"Revenue", data: days.map(d=>dayMap[d]),
    borderColor:"#D9A7A7", backgroundColor:"rgba(217,167,167,.15)", tension:.35, fill:true
  }]);

  const topProducts = Object.entries(productUnits).sort((a,b)=>b[1]-a[1]).slice(0,5);
  renderChart("topProductsChart", "bar", topProducts.map(p=>p[0]), [{
    label:"Units sold", data: topProducts.map(p=>p[1]), backgroundColor:"#3B2E2A"
  }]);

  const statusCounts = {};
  STATUSES.forEach(s=>statusCounts[s]=0);
  orders.forEach(o=>{ statusCounts[o.status] = (statusCounts[o.status]||0)+1; });
  renderChart("statusChart", "doughnut", Object.keys(statusCounts), [{
    data: Object.values(statusCounts),
    backgroundColor:["#D9A7A7","#c58f8f","#6b5a52","#3B2E2A","#a9927e"]
  }]);
}

/* ---------- Theme Settings ---------- */
const DEFAULT_THEME = { ivory:"#F7F4EF", beige:"#E7DED4", rose:"#D9A7A7", brown:"#3B2E2A" };

async function loadTheme(){
  const { data, error } = await sb.from("site_settings").select("*").eq("id",1).single();
  const t = (!error && data) ? {
    ivory: data.color_ivory || DEFAULT_THEME.ivory,
    beige: data.color_beige || DEFAULT_THEME.beige,
    rose: data.color_rose || DEFAULT_THEME.rose,
    brown: data.color_brown || DEFAULT_THEME.brown,
  } : DEFAULT_THEME;
  document.getElementById("t_ivory").value = t.ivory;
  document.getElementById("t_beige").value = t.beige;
  document.getElementById("t_rose").value = t.rose;
  document.getElementById("t_brown").value = t.brown;
}

function resetThemeDefaults(){
  document.getElementById("t_ivory").value = DEFAULT_THEME.ivory;
  document.getElementById("t_beige").value = DEFAULT_THEME.beige;
  document.getElementById("t_rose").value = DEFAULT_THEME.rose;
  document.getElementById("t_brown").value = DEFAULT_THEME.brown;
}

async function saveTheme(e){
  e.preventDefault();
  const btn = document.getElementById("saveThemeBtn");
  btn.textContent = "Saving…"; btn.disabled = true;
  const record = {
    color_ivory: document.getElementById("t_ivory").value,
    color_beige: document.getElementById("t_beige").value,
    color_rose: document.getElementById("t_rose").value,
    color_brown: document.getElementById("t_brown").value,
  };
  await sb.from("site_settings").upsert({ id:1, ...record });
  btn.textContent = "Save Colors"; btn.disabled = false;
}
