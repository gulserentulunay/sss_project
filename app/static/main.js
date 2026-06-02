/* ═══════════════════════════════════════════════════════════════════
   SSS Destek Paneli  –  main.js
   ═══════════════════════════════════════════════════════════════════ */

const API = "";          // aynı origin, prefix: /api
let token     = localStorage.getItem("token")     || null;
let isAdmin   = localStorage.getItem("isAdmin")   === "true";
let username  = localStorage.getItem("username")  || null;
let activeCat = null;
let allFaqs   = [];
let favorites = new Set();
let debTimer  = null;
let categories = [];

/* ── Başlangıç ────────────────────────────────────────────────────── */
document.addEventListener("DOMContentLoaded", () => {
  updateNav();
  loadCategories();
  loadFaqs();
});

/* ══════════════════════════════════════════════════════════════════
   NAV & VIEW
   ══════════════════════════════════════════════════════════════════ */
function showView(name) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById("view-" + name).classList.add("active");
  window.scrollTo(0, 0);

  if (name === "admin") {
    if (!isAdmin) { showView("home"); return; }
    loadAdminFaqs();
    loadAdminRequests();
    loadAdminCategories();
  }
  if (name === "ask") {
    document.getElementById("askAuthWarn").style.display  = token ? "none"  : "block";
    document.getElementById("askSuccess").style.display   = "none";
    document.getElementById("askForm").style.display      = token ? "flex"  : "none";
  }
}

function updateNav() {
  const loggedIn = !!token;
  document.getElementById("navLogin").style.display   = loggedIn ? "none"         : "inline-flex";
  document.getElementById("navLogout").style.display  = loggedIn ? "inline-flex"  : "none";
  document.getElementById("navUser").style.display    = loggedIn ? "inline-flex"  : "none";
  document.getElementById("navAsk").style.display     = loggedIn ? "inline-flex"  : "none";
  document.getElementById("navAdmin").style.display   = (loggedIn && isAdmin) ? "inline-flex" : "none";
  if (loggedIn) document.getElementById("navUser").textContent = "👤 " + username;
}

/* ══════════════════════════════════════════════════════════════════
   AUTH
   ══════════════════════════════════════════════════════════════════ */
async function doLogin() {
  const user = document.getElementById("loginUser").value.trim();
  const pass = document.getElementById("loginPass").value;
  if (!user || !pass) { toast("Kullanıcı adı ve şifre giriniz", "error"); return; }

  const btn = document.getElementById("loginBtn");
  btn.disabled = true; btn.textContent = "Giriş yapılıyor...";

  try {
    const fd = new FormData();
    fd.append("username", user);
    fd.append("password", pass);
    const res  = await fetch(`${API}/api/auth/token`, { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Hata");

    token    = data.access_token;
    isAdmin  = data.is_admin;
    username = data.username;
    localStorage.setItem("token",    token);
    localStorage.setItem("isAdmin",  isAdmin);
    localStorage.setItem("username", username);
    updateNav();
    await loadFavorites();
    showView("home");
    toast("Hoş geldiniz, " + username + "! 👋", "success");
  } catch (e) {
    toast(e.message, "error");
  } finally {
    btn.disabled = false; btn.textContent = "Giriş Yap";
  }
}

async function doRegister() {
  const name  = document.getElementById("regName").value.trim();
  const user  = document.getElementById("regUser").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const pass  = document.getElementById("regPass").value;
  const pass2 = document.getElementById("regPass2").value;

  if (!user || !email || !pass) { toast("Zorunlu alanları doldurun", "error"); return; }
  if (pass !== pass2)           { toast("Şifreler eşleşmiyor", "error"); return; }
  if (pass.length < 6)          { toast("Şifre en az 6 karakter olmalı", "error"); return; }

  const btn = document.getElementById("regBtn");
  btn.disabled = true; btn.textContent = "Kaydediliyor...";

  try {
    const res  = await fetch(`${API}/api/auth/register`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ username: user, email, password: pass, full_name: name })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Kayıt hatası");

    toast("Kayıt başarılı! Giriş yapabilirsiniz.", "success");
    showView("login");
  } catch (e) {
    toast(e.message, "error");
  } finally {
    btn.disabled = false; btn.textContent = "Kayıt Ol";
  }
}

function logout() {
  token = isAdmin = username = null;
  localStorage.removeItem("token");
  localStorage.removeItem("isAdmin");
  localStorage.removeItem("username");
  favorites.clear();
  updateNav();
  showView("home");
  renderFaqs(allFaqs);
  toast("Çıkış yapıldı", "info");
}

/* ══════════════════════════════════════════════════════════════════
   CATEGORIES
   ══════════════════════════════════════════════════════════════════ */
async function loadCategories() {
  try {
    const res  = await fetch(`${API}/api/categories`);
    categories = await res.json();
    renderCategories(categories);
  } catch {
    document.getElementById("catGrid").innerHTML = '<p style="color:var(--muted)">Kategoriler yüklenemedi.</p>';
  }
}

function renderCategories(cats) {
  const grid = document.getElementById("catGrid");
  if (!cats.length) { grid.innerHTML = '<p style="color:var(--muted)">Henüz kategori yok.</p>'; return; }

  const counts = {};
  allFaqs.forEach(f => { if (f.category_id) counts[f.category_id] = (counts[f.category_id] || 0) + 1; });

  grid.innerHTML = cats.map(c => `
    <div class="cat-card ${activeCat === c.id ? 'active' : ''}" onclick="filterCat(${c.id})">
      <div class="cat-emoji">${c.icon || "📁"}</div>
      <div class="cat-name">${c.name}</div>
      <div class="cat-count">${counts[c.id] || 0} soru</div>
    </div>`).join("");
}

function filterCat(id) {
  if (activeCat === id) {
    activeCat = null;
  } else {
    activeCat = id;
  }
  renderCategories(categories);
  const filtered = activeCat ? allFaqs.filter(f => f.category_id === activeCat) : allFaqs;
  renderFaqs(filtered);
}

/* ══════════════════════════════════════════════════════════════════
   FAQs
   ══════════════════════════════════════════════════════════════════ */
async function loadFaqs(search = "") {
  const list = document.getElementById("faqList");
  list.innerHTML = `<div class="skel skel-faq"></div><div class="skel skel-faq"></div><div class="skel skel-faq"></div>`;

  try {
    let url = `${API}/api/faqs`;
    const params = [];
    if (search)    params.push(`search=${encodeURIComponent(search)}`);
    if (activeCat) params.push(`category_id=${activeCat}`);
    if (params.length) url += "?" + params.join("&");

    const res = await fetch(url);
    if (!res.ok) throw new Error("API hatası");
    allFaqs = await res.json();

    if (token) await loadFavorites();
    renderFaqs(allFaqs);
    renderCategories(categories);          // soru sayılarını güncelle
  } catch (e) {
    list.innerHTML = `<div class="empty"><div class="empty-ico">⚠️</div><p>Sorular yüklenemedi: ${e.message}</p></div>`;
  }
}

async function loadFavorites() {
  if (!token) return;
  try {
    const res  = await fetch(`${API}/api/faqs/favorites/me`, { headers: authHeaders() });
    if (!res.ok) return;
    const favs = await res.json();
    favorites  = new Set(favs.map(f => f.id));
  } catch { /* sessizce geç */ }
}

function renderFaqs(faqs) {
  const list  = document.getElementById("faqList");
  const badge = document.getElementById("faqCount");
  badge.textContent = faqs.length ? `${faqs.length} soru` : "";

  if (!faqs.length) {
    list.innerHTML = `<div class="empty"><div class="empty-ico">🔍</div><p>Sonuç bulunamadı.</p></div>`;
    return;
  }

  list.innerHTML = faqs.map(f => `
    <div class="faq-item" id="faq-${f.id}">
      <div class="faq-q" onclick="toggleFaq(${f.id})">
        <span class="faq-q-text">${escHtml(f.question)}</span>
        <span class="faq-arrow">▼</span>
      </div>
      <div class="faq-a">
        <p>${escHtml(f.answer)}</p>
        <div class="faq-meta">
          ${f.category ? `<span class="faq-tag">${f.category.icon || ''} ${escHtml(f.category.name)}</span>` : ""}
          <span class="views-txt">👁 ${f.view_count} görüntülenme</span>
          ${token ? `<button class="fav-btn" title="${favorites.has(f.id)?'Favoriden çıkar':'Favoriye ekle'}" onclick="toggleFav(event,${f.id})">${favorites.has(f.id)?"❤️":"🤍"}</button>` : ""}
        </div>
      </div>
    </div>`).join("");
}

function toggleFaq(id) {
  const el = document.getElementById("faq-" + id);
  el.classList.toggle("open");
  // Görüntülenme sayısını artır (arka planda)
  if (el.classList.contains("open")) {
    fetch(`${API}/api/faqs/${id}`).catch(() => {});
  }
}

async function toggleFav(e, id) {
  e.stopPropagation();
  if (!token) { toast("Favori için giriş yapın", "info"); return; }
  const isFav = favorites.has(id);
  const method = isFav ? "DELETE" : "POST";
  try {
    const res = await fetch(`${API}/api/faqs/${id}/favorite`, { method, headers: authHeaders() });
    if (!res.ok) throw new Error();
    isFav ? favorites.delete(id) : favorites.add(id);
    renderFaqs(activeCat ? allFaqs.filter(f => f.category_id === activeCat) : allFaqs);
    toast(isFav ? "Favorilerden kaldırıldı" : "Favorilere eklendi ❤️", "success");
  } catch {
    toast("İşlem başarısız", "error");
  }
}

/* ── Arama ───────────────────────────────────────────────────────── */
function debounce(val) {
  clearTimeout(debTimer);
  debTimer = setTimeout(() => loadFaqs(val), 400);
}

function doSearch() {
  loadFaqs(document.getElementById("searchInput").value.trim());
}

/* ══════════════════════════════════════════════════════════════════
   ASK (Soru Talebi)
   ══════════════════════════════════════════════════════════════════ */
async function submitAsk() {
  const q   = document.getElementById("askQ").value.trim();
  const ctx = document.getElementById("askCtx").value.trim();
  if (!q) { toast("Soruyu yazın", "error"); return; }

  const btn = document.getElementById("askBtn");
  btn.disabled = true; btn.textContent = "Gönderiliyor...";

  try {
    const res = await fetch(`${API}/api/requests`, {
      method:  "POST",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body:    JSON.stringify({ question: q, context: ctx })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Hata");

    document.getElementById("askQ").value   = "";
    document.getElementById("askCtx").value = "";
    document.getElementById("askSuccess").style.display = "block";
    document.getElementById("askForm").style.display    = "none";
    toast("Talebiniz gönderildi!", "success");
  } catch (e) {
    toast(e.message, "error");
  } finally {
    btn.disabled = false; btn.textContent = "Talebi Gönder";
  }
}

/* ══════════════════════════════════════════════════════════════════
   ADMIN – FAQs
   ══════════════════════════════════════════════════════════════════ */
async function loadAdminFaqs() {
  const list = document.getElementById("adminFaqList");
  list.innerHTML = `<div class="skel skel-faq"></div><div class="skel skel-faq"></div>`;
  try {
    const res  = await fetch(`${API}/api/faqs/all`, { headers: authHeaders() });
    const faqs = await res.json();
    if (!faqs.length) { list.innerHTML = `<div class="empty"><div class="empty-ico">📋</div><p>Soru yok.</p></div>`; return; }
    list.innerHTML = faqs.map(f => `
      <div class="a-row">
        <div class="a-row-body">
          <div class="a-row-title">${escHtml(f.question)}</div>
          <div class="a-row-meta">${f.category ? escHtml(f.category.name) : "Kategorisiz"} · ${f.view_count} görüntülenme · ${f.is_approved ? '<span class="pill pill-green">Yayında</span>' : '<span class="pill pill-amber">Beklemede</span>'}</div>
        </div>
        <div class="a-row-actions">
          <button class="btn btn-sm btn-blue" onclick="openEditModal(${f.id})">✏️ Düzenle</button>
          <button class="btn btn-sm btn-red"  onclick="deleteFaq(${f.id})">🗑️ Sil</button>
        </div>
      </div>`).join("");
  } catch {
    list.innerHTML = `<p style="color:var(--red)">Yüklenemedi.</p>`;
  }
}

/* ── FAQ Modal ───────────────────────────────────────────────────── */
async function openModal() {
  document.getElementById("modalTitle").textContent = "Yeni Soru";
  document.getElementById("editId").value    = "";
  document.getElementById("editQ").value     = "";
  document.getElementById("editA").value     = "";
  document.getElementById("editApproved").checked = true;
  await populateCatSelect();
  document.getElementById("faqModal").classList.add("open");
}

async function openEditModal(id) {
  try {
    const res = await fetch(`${API}/api/faqs/${id}`, { headers: authHeaders() });
    const faq = await res.json();
    document.getElementById("modalTitle").textContent   = "Soruyu Düzenle";
    document.getElementById("editId").value             = faq.id;
    document.getElementById("editQ").value              = faq.question;
    document.getElementById("editA").value              = faq.answer;
    document.getElementById("editApproved").checked     = faq.is_approved;
    await populateCatSelect(faq.category_id);
    document.getElementById("faqModal").classList.add("open");
  } catch {
    toast("Soru yüklenemedi", "error");
  }
}

async function populateCatSelect(selectedId = null) {
  const sel = document.getElementById("editCat");
  sel.innerHTML = `<option value="">-- Seçin --</option>`;
  try {
    const res  = await fetch(`${API}/api/categories`);
    const cats = await res.json();
    cats.forEach(c => {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = `${c.icon || ""} ${c.name}`;
      if (c.id === selectedId) opt.selected = true;
      sel.appendChild(opt);
    });
  } catch { /* kategoriler yüklenemedi */ }
}

function closeModal() {
  document.getElementById("faqModal").classList.remove("open");
}

async function saveFaq() {
  const id      = document.getElementById("editId").value;
  const q       = document.getElementById("editQ").value.trim();
  const a       = document.getElementById("editA").value.trim();
  const catId   = document.getElementById("editCat").value;
  const approved = document.getElementById("editApproved").checked;

  if (!q || !a) { toast("Soru ve cevap zorunludur", "error"); return; }

  const body = { question: q, answer: a, category_id: catId ? parseInt(catId) : null, is_approved: approved };
  const isEdit = !!id;
  const url    = isEdit ? `${API}/api/faqs/${id}` : `${API}/api/faqs`;
  const method = isEdit ? "PUT" : "POST";

  try {
    const res  = await fetch(url, {
      method,
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body:    JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Kayıt hatası");

    closeModal();
    toast(isEdit ? "Soru güncellendi ✅" : "Soru eklendi ✅", "success");
    loadAdminFaqs();
    loadFaqs();
  } catch (e) {
    toast(e.message, "error");
  }
}

async function deleteFaq(id) {
  if (!confirm("Bu soruyu silmek istediğinize emin misiniz?")) return;
  try {
    const res = await fetch(`${API}/api/faqs/${id}`, { method: "DELETE", headers: authHeaders() });
    if (!res.ok) throw new Error();
    toast("Soru silindi", "info");
    loadAdminFaqs();
    loadFaqs();
  } catch {
    toast("Silme başarısız", "error");
  }
}

/* ══════════════════════════════════════════════════════════════════
   ADMIN – Talepler
   ══════════════════════════════════════════════════════════════════ */
async function loadAdminRequests() {
  const list = document.getElementById("adminReqList");
  list.innerHTML = `<div class="skel skel-faq"></div><div class="skel skel-faq"></div>`;
  try {
    const res  = await fetch(`${API}/api/requests`, { headers: authHeaders() });
    const reqs = await res.json();
    if (!reqs.length) { list.innerHTML = `<div class="empty"><div class="empty-ico">📩</div><p>Bekleyen talep yok.</p></div>`; return; }
    list.innerHTML = reqs.map(r => `
      <div class="a-row" id="req-${r.id}">
        <div class="a-row-body">
          <div class="a-row-title">${escHtml(r.question)}</div>
          <div class="a-row-meta">
            ${r.context ? escHtml(r.context) + " · " : ""}
            <span class="pill ${r.status === 'pending' ? 'pill-amber' : r.status === 'approved' ? 'pill-green' : ''}">${statusLabel(r.status)}</span>
          </div>
        </div>
        ${r.status === "pending" ? `
        <div class="a-row-actions">
          <button class="btn btn-sm btn-green" onclick="approveReq(${r.id})">✅ Onayla</button>
          <button class="btn btn-sm btn-red"   onclick="rejectReq(${r.id})">✕ Reddet</button>
        </div>` : ""}
      </div>`).join("");
  } catch {
    list.innerHTML = `<p style="color:var(--red)">Yüklenemedi.</p>`;
  }
}

async function approveReq(id) {
  try {
    const res = await fetch(`${API}/api/requests/${id}/approve`, { method: "POST", headers: authHeaders() });
    if (!res.ok) throw new Error();
    toast("Talep onaylandı, SSS'e eklendi ✅", "success");
    loadAdminRequests(); loadAdminFaqs(); loadFaqs();
  } catch { toast("İşlem başarısız", "error"); }
}

async function rejectReq(id) {
  try {
    const res = await fetch(`${API}/api/requests/${id}`, { method: "DELETE", headers: authHeaders() });
    if (!res.ok) throw new Error();
    toast("Talep reddedildi", "info");
    loadAdminRequests();
  } catch { toast("İşlem başarısız", "error"); }
}

function statusLabel(s) {
  return s === "pending" ? "⏳ Beklemede" : s === "approved" ? "✅ Onaylandı" : "✕ Reddedildi";
}

/* ══════════════════════════════════════════════════════════════════
   ADMIN – Kategoriler
   ══════════════════════════════════════════════════════════════════ */
async function loadAdminCategories() {
  const list = document.getElementById("adminCatList");
  list.innerHTML = `<div class="skel skel-faq"></div>`;
  try {
    const res  = await fetch(`${API}/api/categories`);
    const cats = await res.json();
    if (!cats.length) { list.innerHTML = `<div class="empty"><div class="empty-ico">🗂️</div><p>Kategori yok.</p></div>`; return; }
    list.innerHTML = cats.map(c => `
      <div class="a-row">
        <div class="a-row-body">
          <div class="a-row-title">${c.icon || ""} ${escHtml(c.name)}</div>
        </div>
        <div class="a-row-actions">
          <button class="btn btn-sm btn-red" onclick="deleteCat(${c.id})">🗑️ Sil</button>
        </div>
      </div>`).join("");
  } catch {
    list.innerHTML = `<p style="color:var(--red)">Yüklenemedi.</p>`;
  }
}

async function addCategory() {
  const name = document.getElementById("newCatName").value.trim();
  const icon = document.getElementById("newCatIcon").value.trim() || "📁";
  if (!name) { toast("Kategori adı girin", "error"); return; }
  try {
    const res = await fetch(`${API}/api/categories`, {
      method:  "POST",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body:    JSON.stringify({ name, icon })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Hata");
    document.getElementById("newCatName").value = "";
    document.getElementById("newCatIcon").value = "";
    toast("Kategori eklendi ✅", "success");
    loadAdminCategories();
    loadCategories();
  } catch (e) { toast(e.message, "error"); }
}

async function deleteCat(id) {
  if (!confirm("Bu kategoriyi silmek istediğinize emin misiniz?")) return;
  try {
    const res = await fetch(`${API}/api/categories/${id}`, { method: "DELETE", headers: authHeaders() });
    if (!res.ok) throw new Error();
    toast("Kategori silindi", "info");
    loadAdminCategories();
    loadCategories();
  } catch { toast("Silme başarısız", "error"); }
}

/* ══════════════════════════════════════════════════════════════════
   TABS
   ══════════════════════════════════════════════════════════════════ */
function switchTab(name, btn) {
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));
  btn.classList.add("active");
  document.getElementById("tab-" + name).classList.add("active");

  if (name === "requests")   loadAdminRequests();
  if (name === "categories") loadAdminCategories();
  if (name === "faqs")       loadAdminFaqs();
}

/* ══════════════════════════════════════════════════════════════════
   YARDIMCI FONKSİYONLAR
   ══════════════════════════════════════════════════════════════════ */
function authHeaders() {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function escHtml(str) {
  if (!str) return "";
  return str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function togglePw(inputId, btn) {
  const inp = document.getElementById(inputId);
  if (inp.type === "password") { inp.type = "text"; btn.textContent = "🙈"; }
  else                         { inp.type = "password"; btn.textContent = "👁️"; }
}

function toast(msg, type = "info") {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className   = `toast ${type}`;
  t.style.display = "block";
  clearTimeout(t._timer);
  t._timer = setTimeout(() => { t.style.display = "none"; }, 3200);
}

// Enter tuşu ile arama
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && document.activeElement.id === "searchInput") doSearch();
  if (e.key === "Enter" && document.activeElement.id === "loginPass")   doLogin();
  if (e.key === "Escape") closeModal();
});