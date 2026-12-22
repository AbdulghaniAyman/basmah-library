/* =========================================================
   BASMAH LIBRARY — v2 preview app
   Reads the same Supabase tables as the live site (public anon key).
========================================================= */
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const API = `${SUPABASE_URL}/rest/v1`;
const STORAGE = `${SUPABASE_URL}/storage/v1/object/public/book-library`;
const WHATSAPP = "201020867958";
const HEADERS = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` };

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
const money = (v) => (v === null || v === undefined || v === "") ? "" : new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(Number(v));
const arNum = (n) => new Intl.NumberFormat("en-US").format(n);

const state = { categories: [], products: [], books: [], bookCategories: [], news: [], q: "", cat: "all", sort: "default" };

async function table(name, order) {
  const url = `${API}/${name}?select=*${order ? `&order=${order}` : ""}`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return res.json();
}

const waLink = (product) => {
  const text = `مرحبًا، أريد الاستفسار عن المنتج:\nالاسم: ${product.name}\nالقسم: ${product.category || ""}`;
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
};

const initials = (name) => {
  const clean = String(name || "").replace(/^(قسم|منتجات|منتج)\s+/, "").trim();
  if (!clean) return "ب";
  return clean.split(/\s+/)[0].replace(/^ال/, "").slice(0, 2);
};

/* ---------------- category rail + tiles ---------------- */
function renderRail() {
  const counts = countByCategory();
  const rail = $("#railScroll");
  if (!rail) return;
  rail.innerHTML = [
    `<button class="chip active" data-cat="all">كل المنتجات <b>${arNum(state.products.length)}</b></button>`,
    ...state.categories.filter((c) => counts[c.id]).map((c) => `<button class="chip" data-cat="${esc(c.id)}">${esc(c.name)} <b>${arNum(counts[c.id])}</b></button>`)
  ].join("");
  rail.addEventListener("click", (e) => {
    const b = e.target.closest(".chip");
    if (!b) return;
    setCategory(b.dataset.cat);
    const target = $("#catalog");
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }, { once: false });
}

function countByCategory() {
  return state.products.reduce((acc, p) => { acc[p.category_id] = (acc[p.category_id] || 0) + 1; return acc; }, {});
}

function renderTiles() {
  const box = $("#catsGrid");
  if (!box) return;
  const counts = countByCategory();
  box.innerHTML = state.categories.map((c) => {
    const n = counts[c.id] || 0;
    return `<a class="cat-tile${n ? "" : " empty"}" href="#catalog" data-cat="${esc(c.id)}">
      <span class="cat-mark">${esc(initials(c.name))}</span>
      <h3>${esc(c.name)}</h3>
      <small>${n ? `${arNum(n)} منتج` : "خدمة — اسألنا على واتساب"}</small>
    </a>`;
  }).join("");
  box.addEventListener("click", (e) => {
    const t = e.target.closest("[data-cat]");
    if (!t) return;
    setCategory(t.dataset.cat);
  });
}

/* ---------------- products ---------------- */
function productCard(p) {
  const note = p.price_note ? `<span class="card-note">${esc(p.price_note)}</span>` : "";
  const price = p.price === null || p.price === undefined
    ? `<span class="price">اسأل عن السعر</span>`
    : `<span class="price">${money(p.price)}<small>ج.م</small></span>`;
  return `<article class="card">
    <div class="card-top">
      <span class="card-mark">${esc(initials(p.category || "بصمة"))}</span>
      ${note}
    </div>
    <div class="card-body">
      <h4 class="card-title">${esc(p.name)}</h4>
      <div class="card-foot">
        ${price}
        <a class="order" href="${esc(waLink(p))}" target="_blank" rel="noopener">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.8 14.03c-.24.68-1.4 1.3-1.93 1.35-.53.05-1.03.24-3.47-.72-2.95-1.16-4.79-4.25-4.94-4.45-.14-.2-1.16-1.55-1.16-2.95s.73-2.09 1-2.38c.26-.29.58-.36.77-.36.19 0 .39 0 .55.01.19.01.44-.07.68.52.24.6.83 2.04.9 2.19.07.15.12.32.02.51-.1.19-.15.31-.29.48-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.3 2.33 1.44.29.15.46.12.63-.07.17-.19.73-.85.93-1.14.19-.29.39-.24.65-.14.26.1 1.68.79 1.97.94.29.15.48.22.55.34.07.13.07.75-.17 1.43z"/></svg>
          اطلب
        </a>
      </div>
    </div>
  </article>`;
}

function visibleProducts() {
  let list = state.products.slice();
  if (state.cat !== "all") list = list.filter((p) => p.category_id === state.cat);
  const q = state.q.trim().toLowerCase();
  if (q) list = list.filter((p) => `${p.name} ${p.category} ${p.description || ""}`.toLowerCase().includes(q));
  if (state.sort === "asc") list.sort((a, b) => (a.price ?? 1e9) - (b.price ?? 1e9));
  if (state.sort === "desc") list.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
  return list;
}

function renderProducts() {
  const box = $("#productSections");
  const counter = $("#resultCount");
  if (!box) return;
  const list = visibleProducts();
  if (counter) counter.innerHTML = `<b>${arNum(list.length)}</b> منتج`;

  if (!list.length) {
    box.innerHTML = `<div class="empty-state"><strong>مفيش نتايج للبحث ده</strong><p>جرّب كلمة تانية أو اختار قسم مختلف، أو كلّمنا على واتساب ونقولك المتاح.</p></div>`;
    return;
  }

  if (state.cat !== "all") {
    box.innerHTML = `<section class="cat-block"><div class="cat-block-head"><h3>${esc(nameOf(state.cat))}</h3><span>${arNum(list.length)}</span></div>
      <div class="products">${list.map(productCard).join("")}</div></section>`;
    return;
  }

  const groups = state.categories
    .map((c) => ({ c, items: list.filter((p) => p.category_id === c.id) }))
    .filter((g) => g.items.length);

  box.innerHTML = groups.map((g) => `<section class="cat-block" id="cat-${esc(g.c.id)}">
      <div class="cat-block-head"><h3>${esc(g.c.name)}</h3><span>${arNum(g.items.length)}</span></div>
      <div class="products">${g.items.map(productCard).join("")}</div>
    </section>`).join("");
}

const nameOf = (id) => (state.categories.find((c) => c.id === id) || {}).name || "";

function setCategory(id) {
  state.cat = id;
  $$(".chip").forEach((c) => c.classList.toggle("active", c.dataset.cat === id));
  renderProducts();
}

/* ---------------- books ---------------- */
function bookCard(b) {
  const cover = b.cover_url ? `<img src="${esc(b.cover_url.startsWith("http") ? b.cover_url : `${STORAGE}/${b.cover_url}`)}" alt="${esc(b.title)}" loading="lazy">` : `<span>${esc(initials(b.title))}</span>`;
  const cat = (state.bookCategories.find((c) => c.id === b.category_id) || {}).name || "";
  const pages = b.pages ? `${arNum(b.pages)} صفحة` : "";
  return `<article class="book">
    <div class="book-cover">${cover}</div>
    <div class="book-body">
      <h3>${esc(b.title)}</h3>
      <div class="book-meta">${esc([cat, pages].filter(Boolean).join(" • "))}</div>
      <div class="book-actions">
        <button class="btn btn-navy" data-read="${esc(b.pdf_url || "")}" data-title="${esc(b.title)}">اقرأ الكتاب</button>
        ${b.pdf_url ? `<a class="btn btn-ghost" href="${esc(b.pdf_url.startsWith("http") ? b.pdf_url : `${STORAGE}/${b.pdf_url}`)}" download>تحميل PDF</a>` : ""}
      </div>
    </div>
  </article>`;
}

function renderBooks() {
  const box = $("#bookList");
  if (!box) return;
  box.innerHTML = state.books.length ? state.books.map(bookCard).join("") : `<div class="empty-state">لا توجد كتب متاحة حاليًا.</div>`;
  box.onclick = (e) => {
    const b = e.target.closest("[data-read]");
    if (b) openBook(b.dataset.read, b.dataset.title);
  };
}

function openBook(path, title) {
  const modal = $("#bookModal");
  if (!modal) return;
  const url = path.startsWith("http") ? path : `${STORAGE}/${path}`;
  $("#bookModalTitle").textContent = title || "قراءة الكتاب";
  $("#bookFrame").src = url;
  modal.classList.add("on");
  document.body.style.overflow = "hidden";
}
function closeBook() {
  const modal = $("#bookModal");
  if (!modal) return;
  modal.classList.remove("on");
  $("#bookFrame").src = "about:blank";
  document.body.style.overflow = "";
}

/* ---------------- misc UI ---------------- */
function renderNews() {
  const item = state.news[0];
  const bar = $("#newsBar");
  if (!bar) return;
  if (!item || !item.text) { bar.hidden = true; return; }
  bar.hidden = false;
  $("#newsText").textContent = item.text;
}

function renderStats() {
  const s = { cats: state.categories.length, products: state.products.length, books: state.books.length };
  Object.entries(s).forEach(([k, v]) => { const el = $(`[data-stat="${k}"]`); if (el) el.textContent = arNum(v); });
}

function wireUI() {
  const search = $("#searchInput");
  const clear = $("#searchClear");
  const sync = () => {
    state.q = search.value;
    clear.classList.toggle("on", !!search.value);
    renderProducts();
  };
  search.addEventListener("input", sync);
  clear.addEventListener("click", () => { search.value = ""; sync(); search.focus(); });

  $("#catSelect").addEventListener("change", (e) => setCategory(e.target.value));
  $("#sortSelect").addEventListener("change", (e) => { state.sort = e.target.value; renderProducts(); });
  $("#bookModalClose").addEventListener("click", closeBook);
  $("#bookModal").addEventListener("click", (e) => { if (e.target.id === "bookModal") closeBook(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeBook(); });
}

function fillCategorySelect() {
  const sel = $("#catSelect");
  if (!sel) return;
  sel.innerHTML = `<option value="all">كل الأقسام</option>` + state.categories.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("");
}

async function boot() {
  wireUI();
  const wanted = new URLSearchParams(location.search).get("cat");
  if (wanted) { state.cat = wanted; }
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
    fillCategorySelect();
    if (state.cat !== "all") { const s = $("#catSelect"); if (s) s.value = state.cat; }
    renderRail();
    renderTiles();
    renderProducts();
    renderBooks();
    renderNews();
    renderStats();
  } catch (err) {
    console.warn("live data unavailable, keeping prerendered catalogue", err);
    const t = $("#toast");
    if (t) { t.textContent = "الكتالوج معروض من نسخة محفوظة — بعض البيانات قد تكون قديمة."; t.classList.add("on"); setTimeout(() => t.classList.remove("on"), 6000); }
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
