/* =========================================================
   BASMAH LIBRARY v2 — home = category cards, featured carousel,
   one view per category, search across the whole catalogue.
   Same Supabase tables as the live site (public anon key).
========================================================= */
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const API = `${SUPABASE_URL}/rest/v1`;
const STORAGE = `${SUPABASE_URL}/storage/v1/object/public/book-library`;
const WHATSAPP = "201020867958";
const HEADERS = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` };

/* order + notes for the printing categories; anything else lands in المتجر */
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
const waIcon = `<svg viewBox="0 0 24 24"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.8 14.03c-.24.68-1.4 1.3-1.93 1.35-.53.05-1.03.24-3.47-.72-2.95-1.16-4.79-4.25-4.94-4.45-.14-.2-1.16-1.55-1.16-2.95s.73-2.09 1-2.38c.26-.29.58-.36.77-.36.19 0 .39 0 .55.01.19.01.44-.07.68.52.24.6.83 2.04.9 2.19.07.15.12.32.02.51-.1.19-.15.31-.29.48-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.3 2.33 1.44.29.15.46.12.63-.07.17-.19.73-.85.93-1.14.19-.29.39-.24.65-.14.26.1 1.68.79 1.97.94.29.15.48.22.55.34.07.13.07.75-.17 1.43z"/></svg>`;

const state = { view: "home", cat: "", q: "", categories: [], products: [], books: [], bookCategories: [], news: [], open: false };

async function table(name, order) {
  const res = await fetch(`${API}/${name}?select=*${order ? `&order=${order}` : ""}`, { headers: HEADERS });
  if (!res.ok) throw new Error(`${name} ${res.status}`);
  return res.json();
}

/* ---------- data helpers ---------- */
const groupOf = (name) => PRINTING_GROUPS.find((g) => g.cats.includes(name));
const groupOrder = (name) => { const g = PRINTING_GROUPS.findIndex((x) => x.cats.includes(name)); return g < 0 ? 99 : g; };
const isPrinting = (name) => !!groupOf(name);
const productsIn = (name) => state.products.filter((p) => p.category === name);
const orderedCats = () => state.categories.slice().sort((a, b) =>
  (isPrinting(a.name) === isPrinting(b.name) ? 0 : isPrinting(a.name) ? -1 : 1) ||
  (groupOrder(a.name) - groupOrder(b.name)) ||
  ((a.sort_order || 0) - (b.sort_order || 0)) ||
  a.name.localeCompare(b.name, "ar"));

/* ---------- cards ---------- */
/* category images: use the live image_url when the admin sets one, else the built-in placeholder */
const IMG = new Map();
function collectImages() {
  $$(".ccard[data-imgkey]").forEach((el) => { const k = el.dataset.imgkey; if (el.dataset.img && k && !IMG.has(k)) IMG.set(k, el.dataset.img); });
}
const imgHTML = (c) => {
  const src = c.image_url || IMG.get(c.name) || "";
  return src ? `<span class="cimg"><img src="${esc(src)}" alt="${esc(c.name)}" loading="lazy" width="320" height="180"></span>` : "";
};

function catCard(c) {
  const n = productsIn(c.name).length;
  if (!n) return `<div class="ccard soon" data-imgkey="${esc(c.name)}" data-img="${esc(IMG.get(c.name) || "")}">${imgHTML(c)}<span class="mk">${esc(initials(c.name))}</span><b>${esc(c.name)}</b><small>قريبًا — اسألنا عن المتاح</small></div>`;
  return `<button class="ccard" data-cat="${esc(c.name)}" data-imgkey="${esc(c.name)}" data-img="${esc(IMG.get(c.name) || "")}">
      ${imgHTML(c)}
      <span class="mk">${esc(initials(c.name))}</span>
      <b>${esc(c.name)}</b>
      <small>${num(n)} ${isPrinting(c.name) ? "خدمة" : "منتج"}</small>
      <span class="arr">اتفرج ←</span>
    </button>`;
}
const BOOKS_CARD = `<button class="ccard books-card" data-goto="books">
      <span class="mk">كت</span><b>مكتبة الكتب</b><small>كتب إلكترونية — اقرأ أو حمّل</small><span class="arr">اتفرج ←</span>
    </button>`;

function renderCards() {
  const printBox = $("#printCats"), shopBox = $("#shopCats");
  if (!printBox || !shopBox) return;
  const cats = orderedCats();
  printBox.innerHTML = cats.filter((c) => isPrinting(c.name)).map(catCard).join("");
  shopBox.innerHTML = cats.filter((c) => !isPrinting(c.name)).map(catCard).join("") +
    SHOP_SOON.map((n) => `<div class="ccard soon"><span class="mk">${esc(initials(n))}</span><b>${esc(n)}</b><small>قريبًا في المتجر</small></div>`).join("") +
    BOOKS_CARD;
  const pc = cats.filter((c) => isPrinting(c.name)).reduce((n, c) => n + productsIn(c.name).length, 0);
  const sc = cats.filter((c) => !isPrinting(c.name)).reduce((n, c) => n + productsIn(c.name).length, 0);
  const sp = $("#sec-printing small"), ss = $("#sec-shop small");
  if (sp) sp.textContent = `${num(pc)} خدمة`;
  if (ss) ss.textContent = `${num(sc)} منتج`;
  const hc = $("#headCount");
  if (hc) hc.innerHTML = `${num(pc)} خدمة` + (sc ? ` · ${num(sc)} منتج في المتجر` : "");
}

/* ---------- one block per category (kept in the page for SEO + no-JS) ---------- */
const rowHTML = (p) => `<div class="row">
    <div>
      <div class="nm">${esc(p.name)}</div>
      <div class="meta">${esc(p.category || "")}${p.price_note ? " • " + esc(p.price_note) : ""}</div>
    </div>
    <div class="p">${p.price === null || p.price === undefined ? "اسأل" : `${money(p.price)}<small> ج.م</small>`}</div>
    <button class="add" data-add="${esc(p.id)}">+ للسلة</button>
    <a class="ord" href="${esc(wa(p.name, p.category))}" target="_blank" rel="noopener">${waIcon} اطلب</a>
  </div>`;

const pcardHTML = (p) => `<article class="pcard">
    <h4>${esc(p.name)}</h4>
    <div class="pf">
      <span class="pr">${p.price === null || p.price === undefined ? "اسأل" : `${money(p.price)}<small> ج.م</small>`}</span>
      <button class="add" data-add="${esc(p.id)}">+ للسلة</button>
      <a class="ord" href="${esc(wa(p.name, p.category))}" target="_blank" rel="noopener">اطلب</a>
    </div>
  </article>`;

function blockHTML(name) {
  const items = productsIn(name);
  if (!items.length) return `<section class="cat-block" data-cat="${esc(name)}" hidden><div class="empty"><b>${esc(name)} لسه بيتجهز</b>كلّمنا على واتساب وقولنا محتاج إيه.</div></section>`;
  if (isPrinting(name)) {
    const g = groupOf(name);
    return `<section class="cat-block" data-cat="${esc(name)}" hidden>
      <div class="board single"><section class="group-card">
        <div class="group-head"><div><h3>${esc(name)}</h3><span style="background:none;border:0;padding:0;color:var(--muted);font-weight:600">${esc(g ? g.note : "")}</span></div><span>${num(items.length)}</span></div>
        <div class="rows">${items.map(rowHTML).join("")}</div>
      </section></div></section>`;
  }
  return `<section class="cat-block" data-cat="${esc(name)}" hidden><div class="grid">${items.map(pcardHTML).join("")}</div></section>`;
}

function renderBlocks() {
  const body = $("#catBody");
  if (!body) return;
  body.innerHTML = state.categories.map((c) => blockHTML(c.name)).join("");
}

/* ---------- featured carousel ---------- */
function featuredItems() {
  const seen = new Set(), out = [];
  for (const p of state.products) {
    const k = p.category;
    if (seen.has(k) || p.price === null || p.price === undefined) continue;
    seen.add(k); out.push(p);
    if (out.length >= 12) break;
  }
  return out;
}

function renderFeatured() {
  const inner = $("#featInner"), sec = $("#featSec");
  if (!inner) return;
  const items = featuredItems();
  if (!items.length) { if (sec) sec.style.display = "none"; return; }
  if (sec) sec.style.display = "";
  const card = (p) => `<a class="fcard" href="#cat" data-cat="${esc(p.category)}">
      <span class="fmk">${esc(initials(p.category))}</span>
      <b>${esc(p.name)}</b>
      <small>${esc(p.category || "")}</small>
      <span class="fpr">${money(p.price)}<i> ج.م</i></span>
    </a>`;
  inner.innerHTML = items.map(card).join("") + items.map(card).join("");
  /* the strip is a CSS marquee: half the track is a duplicate, so 50% is a seamless loop */
  inner.style.animationDuration = `${Math.max(30, items.length * 5)}s`;
}

/* ---------- views ---------- */
function setView(view) {
  state.view = ["home", "cat", "books"].includes(view) ? view : "home";
  $$(".view").forEach((v) => v.classList.toggle("on", v.dataset.view === state.view));
  $$(".switch button").forEach((b) => b.classList.toggle("on", b.dataset.goto === state.view));
  if (state.view === "home") renderFeatured();
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
}

function openCat(name) {
  state.cat = name;
  const items = productsIn(name);
  const printing = isPrinting(name);
  const g = groupOf(name);
  const title = $("#catTitle"), eye = $("#catEyebrow"), note = $("#catNote"), count = $("#catCount"), body = $("#catBody");
  if (eye) eye.textContent = printing ? "خدمات الطباعة" : "المتجر";
  if (title) title.textContent = name;
  if (note) note.textContent = printing ? (g ? g.note : "") : "منتجات القسم — ضيفها للسلة أو اطلبها على واتساب.";
  if (count) count.innerHTML = `<b>${num(items.length)}</b> ${printing ? "خدمة" : "منتج"}`;
  if (body) {
    if (!$$(".cat-block", body).some((b) => b.dataset.cat === name)) body.insertAdjacentHTML("beforeend", blockHTML(name));
    $$(".cat-block", body).forEach((b) => { b.hidden = b.dataset.cat !== name; });
  }
  setView("cat");
}

function openSearch(q) {
  const ql = q.trim().toLowerCase();
  const hits = state.products.filter((p) => `${p.name} ${p.category}`.toLowerCase().includes(ql));
  const title = $("#catTitle"), eye = $("#catEyebrow"), note = $("#catNote"), count = $("#catCount"), body = $("#catBody");
  if (eye) eye.textContent = "نتايج البحث";
  if (title) title.textContent = `نتايج «${q.trim()}»`;
  if (note) note.textContent = hits.length ? "النتايج من كل الأقسام والخدمات." : "مفيش نتايج مطابقة — جرّب كلمة تانية أو كلّمنا على واتساب.";
  if (count) count.innerHTML = `<b>${num(hits.length)}</b> نتيجة`;
  if (body) {
    body.innerHTML = hits.length
      ? `<div class="cat-block"><div class="board single"><section class="group-card"><div class="group-head"><div><h3>${num(hits.length)} نتيجة</h3><span style="background:none;border:0;padding:0;color:var(--muted);font-weight:600">من كل الأقسام</span></div></div><div class="rows">${hits.map(rowHTML).join("")}</div></section></div></div>`
      : `<div class="empty"><b>مفيش نتايج</b>جرّب كلمة أبسط، أو ابعتلنا اللي محتاجه على واتساب.</div>`;
  }
  setView("cat");
}

function goto(where) {
  if (where === "books") { setView("books"); return; }
  if (where === "printing" || where === "shop") {
    setView("home");
    const sec = where === "printing" ? $("#sec-printing") : $("#sec-shop");
    if (sec) setTimeout(() => sec.scrollIntoView({ behavior: "smooth", block: "start" }), 40);
    return;
  }
  setView("home");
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
      /* items first, then flag the order as ready: a DB trigger sends the one notification email */
      await fetch(`${API}/order_items`, {
        method: "POST",
        headers: { ...HEADERS, "Content-Type": "application/json" },
        body: JSON.stringify(cart.map((i) => ({ order_id: order.id, product_id: i.id, product_name: i.name, quantity: i.qty, unit_price: i.price })))
      }).catch(() => {});
      await fetch(`${API}/rpc/mark_order_ready`, {
        method: "POST",
        headers: { ...HEADERS, "Content-Type": "application/json" },
        body: JSON.stringify({ oid: orderId })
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

/* ---------- news ticker ---------- */
function renderNews() {
  const bar = $("#newsBar");
  const item = state.news[0];
  if (!bar) return;
  if (!item || !item.text) { bar.hidden = true; return; }
  bar.hidden = false;
  const t = $("#newsText");
  if (t) t.textContent = item.text;
}

/* ---------- wiring ---------- */
function wire() {
  document.addEventListener("click", (e) => {
    const go = e.target.closest("[data-goto]");
    if (go) { e.preventDefault(); goto(go.dataset.goto); return; }

    /* 1) the + للسلة button */
    const add = e.target.closest("[data-add]");
    if (add) {
      const p = state.products.find((x) => x.id === add.dataset.add);
      if (p) addToCart(p);
      return;
    }

    /* 2) tapping the product row / card itself also adds it (links keep working) */
    if (!e.target.closest("a")) {
      const row = e.target.closest(".row, .pcard");
      const btn = row && row.querySelector("[data-add]");
      if (btn) {
        const p = state.products.find((x) => x.id === btn.dataset.add);
        if (p) { addToCart(p); return; }
      }
    }

    /* 3) category cards (never the .cat-block containers) */
    const card = e.target.closest("[data-cat]:not(.cat-block)");
    if (card) { e.preventDefault(); openCat(card.dataset.cat); }
  });

  const s = $("#searchInput");
  if (s) {
    let timer = null;
    const run = () => {
      const q = s.value.trim();
      if (q.length >= 2) openSearch(q);
      else if (!q) setView("home");
    };
    s.addEventListener("input", () => { state.q = s.value; clearTimeout(timer); timer = setTimeout(run, 200); });
    s.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); const q = s.value.trim(); if (q) openSearch(q); } });
  }

  const bc = $("#bookClose"); if (bc) bc.addEventListener("click", closeBook);
  const bm = $("#bookModal"); if (bm) bm.addEventListener("click", (e) => { if (e.target.id === "bookModal") closeBook(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeBook(); });
  window.addEventListener("hashchange", () => {
    const h = location.hash.replace("#", "");
    if (h === "books") setView("books");
    else if (h === "home" || !h) setView("home");
  });
}

async function boot() {
  wire();
  setView(location.hash === "#books" ? "books" : "home");
  renderFeatured();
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
    collectImages();
    renderNews(); renderCards(); renderBlocks(); renderBooks(); renderFeatured();
    buildCartUI(); paintCart();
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
