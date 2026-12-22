/* =========================================================
   BASMAH LIBRARY v2 — two areas: خدمات الطباعة + المتجر
   Same Supabase tables as the live site (public anon key).
========================================================= */
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const API = `${SUPABASE_URL}/rest/v1`;
const STORAGE = `${SUPABASE_URL}/storage/v1/object/public/book-library`;
const WHATSAPP = "201020867958";
const HEADERS = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` };

const PRINTING_GROUPS = [
  { id: "paper", name: "طباعة ورقية", note: "تابلوهات، صور، برواز، تصوير", cats: ["قسم الطباعة", "برواز بالصورة", "تصوير"] },
  { id: "design", name: "تصميم وتجليد", note: "تصميم وتنفيذ وتجليد", cats: ["تصميم", "تجليد"] },
  { id: "stickers", name: "ستيكرات وورقيات", note: "ستيكرات، ورقيات، فينيل", cats: ["الإستيكرات والورقيات", "ابتكارات الورقيات والإستيكرات", "فينيل إستيكر المرايات والمسطحات"] },
  { id: "gifts", name: "هدايا ومناسبات", note: "دروع، ميداليات، مجات، تخرج، زفاف", cats: ["دروع التكريم", "الميداليات المعدنية المطبوعة", "مجات الطباعة", "عبارات الورد والإكسسوارات", "الملابس وطباعتها", "منتجات التخرج", "منتجات البيبي", "منتجات مناسبات الزفاف"] }
];
const SHOP_SOON = ["كشاكيل وكراسات", "أقلام", "أدوات هندسية", "دفاتر ومذكرات", "حقائب مدرسية", "كتب خارجية", "روايات وكتب عامة", "ورق طباعة وأحبار"];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
const money = (v) => (v === null || v === undefined || v === "") ? "" : new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(Number(v));
const num = (n) => new Intl.NumberFormat("en-US").format(n);
const initials = (name) => {
  const c = String(name || "").replace(/^(قسم|منتجات|منتج)\s+/, "").trim();
  return c ? c.split(/\s+/)[0].replace(/^ال/, "").slice(0, 2) : "ب";
};
const wa = (name, area) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`مرحبًا، أريد الاستفسار عن: ${name}\nالقسم: ${area || ""}`)}`;

const state = { view: "printing", q: "", categories: [], products: [], books: [], bookCategories: [], news: [], open: false };

async function table(name, order) {
  const res = await fetch(`${API}/${name}?select=*${order ? `&order=${order}` : ""}`, { headers: HEADERS });
  if (!res.ok) throw new Error(`${name} ${res.status}`);
  return res.json();
}

/* ---------- grouping ---------- */
const groupOf = (cat) => PRINTING_GROUPS.find((g) => g.cats.includes(cat.name));
const shopCats = () => state.categories.filter((c) => !groupOf(c));
const activeNames = () => new Set(state.categories.map((c) => c.name));
const productsIn = (names) => state.products.filter((p) => names.includes(p.category) && activeNames().has(p.category));
const matchQ = (p) => !state.q || `${p.name} ${p.category}`.toLowerCase().includes(state.q.toLowerCase());

/* ---------- printing view ---------- */
function renderPrinting() {
  const box = $("#printBoard");
  const nav = $("#printNav");
  if (!box) return;
  const groups = PRINTING_GROUPS.map((g) => {
    const cats = state.categories.filter((c) => g.cats.includes(c.name));
    const items = productsIn(cats.map((c) => c.name)).filter(matchQ);
    return { g, cats, items };
  }).filter((x) => x.cats.length && x.items.length);

  if (nav) nav.innerHTML = groups.map((x) => `<a href="#grp-${x.g.id}">${esc(x.g.name)} <b>${num(x.items.length)}</b></a>`).join("");

  const total = groups.reduce((n, x) => n + x.items.length, 0);
  const counter = $("#printCount");
  if (counter) counter.innerHTML = `<b>${num(total)}</b> خدمة ومنتج`;

  box.innerHTML = groups.map(({ g, cats, items }) => `
    <section class="group-card" id="grp-${g.id}">
      <div class="group-head">
        <div><h3>${esc(g.name)}</h3><span style="background:none;border:0;padding:0;color:var(--muted);font-weight:600">${esc(g.note)}</span></div>
        <span>${num(items.length)}</span>
      </div>
      <div class="rows">
        ${items.map((p) => row(p)).join("")}
      </div>
    </section>`).join("");
}

const row = (p) => `<div class="row">
    <div>
      <div class="nm">${esc(p.name)}</div>
      <div class="meta">${esc(p.category || "")}${p.price_note ? " • " + esc(p.price_note) : ""}</div>
    </div>
    <div class="p">${p.price === null || p.price === undefined ? "اسأل" : `${money(p.price)}<small> ج.م</small>`}</div>
    <button class="add" data-add="${esc(p.id)}">+ للسلة</button>
    <a class="ord" href="${esc(wa(p.name, p.category))}" target="_blank" rel="noopener">
      <svg viewBox="0 0 24 24"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.8 14.03c-.24.68-1.4 1.3-1.93 1.35-.53.05-1.03.24-3.47-.72-2.95-1.16-4.79-4.25-4.94-4.45-.14-.2-1.16-1.55-1.16-2.95s.73-2.09 1-2.38c.26-.29.58-.36.77-.36.19 0 .39 0 .55.01.19.01.44-.07.68.52.24.6.83 2.04.9 2.19.07.15.12.32.02.51-.1.19-.15.31-.29.48-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.3 2.33 1.44.29.15.46.12.63-.07.17-.19.73-.85.93-1.14.19-.29.39-.24.65-.14.26.1 1.68.79 1.97.94.29.15.48.22.55.34.07.13.07.75-.17 1.43z"/></svg>
      اطلب
    </a>
  </div>`;

/* ---------- shop view ---------- */
function renderShop() {
  const tiles = $("#shopTiles");
  const grid = $("#shopGrid");
  if (!tiles) return;
  const cats = shopCats();
  const withProducts = cats.filter((c) => productsIn([c.name]).length);
  const empty = cats.filter((c) => !productsIn([c.name]).length);

  tiles.innerHTML = [
    ...withProducts.map((c) => `<a class="tile" href="#shop-list" data-shopcat="${esc(c.name)}">
        <span class="mk">${esc(initials(c.name))}</span><h3>${esc(c.name)}</h3><small>${num(productsIn([c.name]).length)} منتج</small></a>`),
    ...empty.map((c) => `<div class="tile soon"><span class="mk">${esc(initials(c.name))}</span><h3>${esc(c.name)}</h3><small>قريبًا — اسألنا عن المتاح</small></div>`),
    ...SHOP_SOON.map((n) => `<div class="tile soon"><span class="mk">${esc(initials(n))}</span><h3>${esc(n)}</h3><small>قريبًا في المتجر</small></div>`)
  ].join("");

  const items = state.products.filter((p) => !groupOf({ name: p.category }) && activeNames().has(p.category)).filter(matchQ);
  const counter = $("#shopCount");
  if (counter) counter.innerHTML = items.length ? `<b>${num(items.length)}</b> منتج في المتجر` : "المتجر بيتجهز — الأقسام ظاهرة تحت";
  grid.innerHTML = items.length
    ? items.map((p) => `<article class="pcard">
        <h4>${esc(p.name)}</h4>
        <div class="pf">
          <span class="pr">${p.price === null || p.price === undefined ? "اسأل" : `${money(p.price)}<small> ج.م</small>`}</span>
          <button class="add" data-add="${esc(p.id)}">+ للسلة</button>
    <a class="ord" href="${esc(wa(p.name, p.category))}" target="_blank" rel="noopener">اطلب</a>
        </div>
      </article>`).join("")
    : `<div class="empty"><b>المتجر لسه بيتجهز</b>هنضيف المنتجات هنا أول ما تنزل. لحد ساعتها كلّمنا على واتساب وقولنا محتاج إيه.</div>`;
}

/* ---------- books ---------- */
function renderBooks() {
  const box = $("#bookList");
  if (!box) return;
  box.innerHTML = state.books.length ? state.books.map((b) => {
    const cu = b.cover_url || "";
    const src = cu.startsWith("http") ? cu : `${STORAGE}/${cu}`;
    const cat = (state.bookCategories.find((c) => c.id === b.category_id) || {}).name || "";
    const pdf = b.pdf_url || "";
    const pdfUrl = pdf.startsWith("http") ? pdf : `${STORAGE}/${pdf}`;
    return `<article class="book">
      <div class="bcover">${cu ? `<img src="${esc(src)}" alt="${esc(b.title)}" loading="lazy">` : esc(initials(b.title))}</div>
      <div class="bbody">
        <h4>${esc(b.title)}</h4>
        <div class="bm">${esc([cat, b.pages ? `${num(b.pages)} صفحة` : ""].filter(Boolean).join(" • "))}</div>
        <div class="ba">
          <button class="solid" data-read="${esc(pdf)}" data-title="${esc(b.title)}">اقرأ</button>
          <a href="${esc(pdfUrl)}" download>تحميل PDF</a>
        </div>
      </div>
    </article>`;
  }).join("") : `<div class="empty"><b>لا توجد كتب متاحة حاليًا</b></div>`;
  box.onclick = (e) => {
    const b = e.target.closest("[data-read]");
    if (b) openBook(b.dataset.read, b.dataset.title);
  };
}

function openBook(path, title) {
  const m = $("#bookModal");
  if (!m) return;
  $("#bookTitle").textContent = title || "قراءة الكتاب";
  $("#bookFrame").src = path.startsWith("http") ? path : `${STORAGE}/${path}`;
  m.classList.add("on");
  document.body.style.overflow = "hidden";
}
function closeBook() {
  const m = $("#bookModal");
  if (!m) return;
  m.classList.remove("on");
  $("#bookFrame").src = "about:blank";
  document.body.style.overflow = "";
}


/* =========================================================
   CART + CHECKOUT (guest) — delivery per governorate
========================================================= */
const CART_KEY = "basmah_cart_v1";
const GOV_DEFAULT = [{"governorate": "المنوفية", "fee": 20, "eta": "١–٢ يوم"}, {"governorate": "القاهرة", "fee": 30, "eta": "١–٢ يوم"}, {"governorate": "الجيزة", "fee": 30, "eta": "١–٢ يوم"}, {"governorate": "القليوبية", "fee": 35, "eta": "١–٢ يوم"}, {"governorate": "الشرقية", "fee": 40, "eta": "٢–٣ أيام"}, {"governorate": "الدقهلية", "fee": 40, "eta": "٢–٣ أيام"}, {"governorate": "الغربية", "fee": 40, "eta": "٢–٣ أيام"}, {"governorate": "كفر الشيخ", "fee": 45, "eta": "٢–٣ أيام"}, {"governorate": "البحيرة", "fee": 45, "eta": "٢–٣ أيام"}, {"governorate": "دمياط", "fee": 45, "eta": "٢–٣ أيام"}, {"governorate": "بورسعيد", "fee": 45, "eta": "٢–٣ أيام"}, {"governorate": "الإسماعيلية", "fee": 45, "eta": "٢–٣ أيام"}, {"governorate": "السويس", "fee": 45, "eta": "٢–٣ أيام"}, {"governorate": "الإسكندرية", "fee": 40, "eta": "١–٢ يوم"}, {"governorate": "الفيوم", "fee": 50, "eta": "٢–٣ أيام"}, {"governorate": "بني سويف", "fee": 50, "eta": "٢–٣ أيام"}, {"governorate": "المنيا", "fee": 55, "eta": "٢–٤ أيام"}, {"governorate": "أسيوط", "fee": 60, "eta": "٢–٤ أيام"}, {"governorate": "سوهاج", "fee": 60, "eta": "٢–٤ أيام"}, {"governorate": "قنا", "fee": 65, "eta": "٣–٤ أيام"}, {"governorate": "الأقصر", "fee": 70, "eta": "٣–٤ أيام"}, {"governorate": "أسوان", "fee": 75, "eta": "٣–٥ أيام"}, {"governorate": "البحر الأحمر", "fee": 90, "eta": "٣–٥ أيام"}, {"governorate": "الوادي الجديد", "fee": 90, "eta": "٤–٦ أيام"}, {"governorate": "مطروح", "fee": 80, "eta": "٣–٥ أيام"}, {"governorate": "شمال سيناء", "fee": 90, "eta": "٤–٦ أيام"}, {"governorate": "جنوب سيناء", "fee": 90, "eta": "٤–٦ أيام"}];
let shipping = GOV_DEFAULT.slice();
let cart = (() => { try { return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); } catch { return []; } })();

const subtotal = () => cart.reduce((n, i) => n + Number(i.price || 0) * i.qty, 0);
const cartCount = () => cart.reduce((n, i) => n + i.qty, 0);
const feeFor = (gov) => { const z = shipping.find((x) => x.governorate === gov); return z ? Number(z.fee) : 0; };

function saveCart() {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
  paintCart();
}

function addToCart(p) {
  const hit = cart.find((i) => i.id === p.id);
  if (hit) hit.qty += 1;
  else cart.push({ id: p.id, name: p.name, price: Number(p.price || 0), qty: 1, category: p.category || "", ask: p.price === null || p.price === undefined });
  saveCart();
  openCart();
}

function setQty(id, q) {
  const i = cart.find((x) => x.id === id);
  if (!i) return;
  i.qty = Math.max(0, q);
  if (!i.qty) cart = cart.filter((x) => x.id !== id);
  saveCart();
}

function buildCartUI() {
  const head = document.querySelector(".head-actions");
  if (head && !document.querySelector("#cartBtn")) {
    const b = document.createElement("button");
    b.id = "cartBtn"; b.className = "ic cart-btn"; b.setAttribute("aria-label", "السلة");
    b.innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 5h2l2.2 10.2a2 2 0 0 0 2 1.6h7.4a2 2 0 0 0 2-1.6L21 8H7"/><circle cx="10" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/></svg><b id="cartBadge">0</b>`;
    b.addEventListener("click", openCart);
    head.prepend(b);
  }
  if (!document.querySelector("#cartDrawer")) {
    const d = document.createElement("div");
    d.id = "cartDrawer"; d.className = "drawer";
    d.innerHTML = `<div class="drawer-bg" data-close></div>
      <aside class="drawer-panel" role="dialog" aria-label="السلة">
        <header><h3>سلة الطلب</h3><button class="ic" data-close aria-label="إغلاق">×</button></header>
        <div class="drawer-body">
          <div id="cartItems" class="cart-items"></div>
          <form id="checkoutForm" class="checkout" novalidate>
            <div class="row2">
              <label>الاسم<input name="name" required minlength="3" placeholder="اسمك"></label>
              <label>الموبايل<input name="phone" required inputmode="tel" pattern="[0-9+ ]{9,15}" placeholder="01xxxxxxxxx"></label>
            </div>
            <label>المحافظة<select name="gov" required id="govSelect"></select></label>
            <label>العنوان بالتفصيل<input name="address" required minlength="5" placeholder="الشارع، رقم العمارة، علامة مميزة"></label>
            <label>ملاحظات (اختياري)<textarea name="notes" rows="2" placeholder="أي تفاصيل تخص الطلب"></textarea></label>
            <div class="invoice" id="invoice"></div>
            <button class="go-submit" type="submit">ابعت الطلب</button>
            <p class="tiny">لو حصلت مشكلة في الإرسال، هيظهرلك زرار يبعت نفس الطلب على واتساب.</p>
          </form>
        </div>
      </aside>`;
    document.body.appendChild(d);
    d.querySelectorAll("[data-close]").forEach((x) => x.addEventListener("click", closeCart));
    d.querySelector("#govSelect").innerHTML = `<option value="">اختار المحافظة</option>` +
      shipping.map((z) => `<option value="${esc(z.governorate)}">${esc(z.governorate)} — ${num(z.fee)} ج.م</option>`).join("");
    d.querySelector("#govSelect").addEventListener("change", paintInvoice);
    d.querySelector("#checkoutForm").addEventListener("submit", submitOrder);
    d.querySelector("#cartItems").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const id = btn.dataset.id, act = btn.dataset.act;
      const item = cart.find((i) => i.id === id);
      if (!item) return;
      if (act === "plus") setQty(id, item.qty + 1);
      if (act === "minus") setQty(id, item.qty - 1);
      if (act === "del") setQty(id, 0);
    });
  }
}

function openCart() { buildCartUI(); paintCart(); document.querySelector("#cartDrawer").classList.add("on"); document.body.style.overflow = "hidden"; }
function closeCart() { document.querySelector("#cartDrawer")?.classList.remove("on"); document.body.style.overflow = ""; }

function paintCart() {
  const box = document.querySelector("#cartItems");
  const badge = document.querySelector("#cartBadge");
  if (badge) { badge.textContent = num(cartCount()); badge.style.display = cartCount() ? "grid" : "none"; }
  if (!box) return;
  box.innerHTML = cart.length ? cart.map((i) => `<div class="citem-row">
      <div class="ci-nm">${esc(i.name)}<small>${esc(i.category || "")}</small></div>
      <div class="ci-qty"><button data-act="minus" data-id="${esc(i.id)}">−</button><span>${num(i.qty)}</span><button data-act="plus" data-id="${esc(i.id)}">+</button></div>
      <div class="ci-pr">${i.ask ? "اسأل" : num(i.price * i.qty) + " ج.م"}</div>
      <button class="ci-del" data-act="del" data-id="${esc(i.id)}" aria-label="حذف">×</button>
    </div>`).join("") : `<p class="cart-empty">السلة فاضية. ضيف اللي محتاجه من المنتجات أو الخدمات.</p>`;
  paintInvoice();
}

function paintInvoice() {
  const inv = document.querySelector("#invoice");
  const form = document.querySelector("#checkoutForm");
  if (!inv || !form) return;
  const gov = form.gov.value || "";
  const fee = gov ? feeFor(gov) : 0;
  const sub = subtotal();
  inv.innerHTML = `<div><span>المنتجات (${num(cartCount())})</span><b>${num(sub)} ج.م</b></div>
    <div><span>التوصيل${gov ? " — " + esc(gov) : ""}</span><b>${gov ? num(fee) + " ج.م" : "اختار المحافظة"}</b></div>
    <div class="inv-total"><span>الإجمالي</span><b>${num(sub + (gov ? fee : 0))} ج.م</b></div>`;
}

function orderText(form, gov, fee) {
  const lines = cart.map((i) => `• ${i.name} × ${i.qty} — ${i.ask ? "سعر بالاستفسار" : num(i.price * i.qty) + " ج.م"}`).join("\n");
  return `طلب جديد من موقع مكتبة بصمة\n\nالاسم: ${form.name.value}\nالموبايل: ${form.phone.value}\nالمحافظة: ${gov}\nالعنوان: ${form.address.value}\n${form.notes.value ? "ملاحظات: " + form.notes.value + "\n" : ""}\n${lines}\n\nالمنتجات: ${num(subtotal())} ج.م\nالتوصيل: ${num(fee)} ج.م\nالإجمالي: ${num(subtotal() + fee)} ج.م`;
}

async function submitOrder(e) {
  e.preventDefault();
  const form = e.target;
  if (!cart.length) { alert("السلة فاضية"); return; }
  if (!form.checkValidity()) { form.reportValidity(); return; }
  const gov = form.gov.value;
  if (!gov) { form.gov.focus(); return; }
  const fee = feeFor(gov);
  const btn = form.querySelector(".go-submit");
  btn.disabled = true; btn.textContent = "بيتبعت…";
  const orderId = (crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); }));
  const payload = {
    id: orderId,
    customer_name: form.name.value.trim(),
    customer_phone: form.phone.value.trim(),
    customer_address: `${gov} — ${form.address.value.trim()}`,
    customer_notes: form.notes.value.trim() || null,
    governorate: gov,
    shipping_fee: fee,
    total: subtotal() + fee,
    status: "new"
  };
  let ok = false, order = null;
  try {
    const res = await fetch(`${API}/orders`, {
      method: "POST",
      headers: { ...HEADERS, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      order = { id: orderId, order_number: "BSM-" + orderId.slice(0, 6).toUpperCase() };
      ok = true;
      await fetch(`${SUPABASE_URL}/functions/v1/notify-order`, {
        method: "POST",
        headers: { ...HEADERS, "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId })
      }).catch(() => {});
      await fetch(`${API}/order_items`, {
        method: "POST",
        headers: { ...HEADERS, "Content-Type": "application/json" },
        body: JSON.stringify(cart.map((i) => ({ order_id: order.id, product_id: i.id, product_name: i.name, quantity: i.qty, unit_price: i.price })))
      }).catch(() => {});
    }
  } catch (err) { ok = false; }

  btn.disabled = false; btn.textContent = "ابعت الطلب";
  const panel = document.querySelector("#cartItems");
  if (ok) {
    cart = []; saveCart();
    panel.innerHTML = `<div class="ok-box"><b>تم استلام طلبك</b><p>رقم الطلب: ${esc(order.order_number || order.id.slice(0, 8))}</p><p>هنتواصل معاك على ${esc(payload.customer_phone)} لتأكيد التفاصيل.</p></div>`;
    document.querySelector("#checkoutForm").style.display = "none";
  } else {
    const link = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(orderText(form, gov, fee))}`;
    panel.insertAdjacentHTML("afterbegin", `<div class="fail-box"><b>الإرسال المباشر مش متاح دلوقتي</b><p>ابعت نفس الطلب على واتساب بضغطة:</p><a href="${link}" target="_blank" rel="noopener">ابعت الطلب على واتساب</a></div>`);
  }
}

async function loadShipping() {
  try {
    const res = await fetch(`${API}/shipping_zones?select=governorate,fee,eta,active&order=sort_order.asc`, { headers: HEADERS });
    if (res.ok) {
      const rows = (await res.json()).filter((z) => z.active !== false);
      if (rows.length) { shipping = rows; return; }
    }
  } catch (e) {}
  if (!shipping.length) shipping = GOV_DEFAULT.slice();
}

/* ---------- view switching ---------- */
function setView(view, push = true) {
  state.view = view === "shop" ? "shop" : "printing";
  $$(".view").forEach((v) => v.classList.toggle("on", v.dataset.view === state.view));
  $$(".switch button").forEach((b) => b.classList.toggle("on", b.dataset.view === state.view));
  if (push) history.replaceState(null, "", `#${state.view}`);
  if (state.view === "printing") renderPrinting(); else renderShop();
}

function renderNews() {
  const bar = $("#newsBar");
  const item = state.news[0];
  if (!bar) return;
  if (!item || !item.text) { bar.hidden = true; return; }
  bar.hidden = false;
  $("#newsText").textContent = item.text;
}

function renderStats() {
  const printCount = state.products.filter((p) => groupOf({ name: p.category })).length;
  const shopCount = state.products.length - printCount;
  const hc = $("#headCount");
  if (hc) hc.innerHTML = `${num(printCount)} خدمة` + (shopCount ? ` · ${num(shopCount)} منتج في المتجر` : " · المتجر بيتجهز");
  const map = { printing: printCount, shop: shopCount, books: state.books.length, cats: state.categories.length };
  Object.entries(map).forEach(([k, v]) => { const el = $(`[data-stat="${k}"]`); if (el) el.textContent = num(v); });
}

function wire() {
  $$(".switch button").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
  $$("[data-go]").forEach((b) => b.addEventListener("click", () => { setView(b.dataset.go); document.querySelector("#area").scrollIntoView({ behavior: "smooth", block: "start" }); }));
  const s = $("#searchInput");
  if (s) {
    s.addEventListener("input", () => { state.q = s.value; renderPrinting(); renderShop(); });
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-add]");
    if (!b) return;
    const p = state.products.find((x) => x.id === b.dataset.add);
    if (p) addToCart(p);
  });
  $("#bookClose").addEventListener("click", closeBook);
  $("#bookModal").addEventListener("click", (e) => { if (e.target.id === "bookModal") closeBook(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeBook(); });
  window.addEventListener("hashchange", () => setView(location.hash.replace("#", ""), false));
}

async function boot() {
  wire();
  setView(location.hash.replace("#", "") || "printing", false);
  try {
    const [categories, products, books, bookCategories, news] = await Promise.all([
      table("categories", "sort_order.asc"),
      table("products", "sort_order.asc"),
      table("books", "sort_order.asc"),
      table("book_categories", "sort_order.asc"),
      table("news_ticker", "sort_order.asc")
    ]);
    state.categories = categories.filter((c) => c.active !== false);
    state.products = products.filter((p) => p.active !== false);
    state.books = books.filter((b) => b.active !== false);
    state.bookCategories = bookCategories;
    state.news = news.filter((n) => n.active !== false);
    await loadShipping();
    renderNews(); renderStats(); renderPrinting(); renderShop(); renderBooks();
    buildCartUI(); paintCart();
    setView(state.view, false);
  } catch (err) {
    await loadShipping().catch(() => {});
    buildCartUI(); paintCart();
    console.warn("live data unavailable, keeping prerendered content", err);
    const t = $("#toast");
    if (t) { t.textContent = "الكتالوج معروض من نسخة محفوظة — ممكن يكون فيه تحديث لسه مش ظاهر."; t.classList.add("on"); setTimeout(() => t.classList.remove("on"), 6000); }
  }
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
