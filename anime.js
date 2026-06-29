// === Konfigurasi API ===
const API_BASE = "https://api.nexray.eu.cc";
const API_KEY = "";

// === Elemen ===
const els = {
  loading: document.getElementById("loading"),
  error: document.getElementById("error"),
  latestGrid: document.getElementById("latest-grid"),
  topGrid: document.getElementById("top-grid"),
  moviesGrid: document.getElementById("movies-grid"),
  modal: document.getElementById("modal"),
  modalBody: document.getElementById("modal-body"),
  modalClose: document.getElementById("modal-close"),
  searchForm: document.getElementById("search-form"),
  searchInput: document.getElementById("search-input"),
  searchGrid: document.getElementById("search-grid"),
  searchSub: document.getElementById("search-sub"),
  searchStatus: document.getElementById("search-status"),
};

// === Tabs ===
document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!btn.dataset.tab) return;
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
});

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// === Modal ===
async function fetchDetail(url) {
  const headers = { "Content-Type": "application/json" };
  if (API_KEY) headers["Authorization"] = `Bearer ${API_KEY}`;
  const res = await fetch(`${API_BASE}/anime/samehadaku/detail?url=${encodeURIComponent(url)}`, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (!json.status) throw new Error("API status false");
  return json.result;
}

function renderModal(item, detail) {
  const d = detail || {};
  const det = d.details || {};
  const title = d.title || item.title;
  const thumb = d.thumbnail || item.thumbnail;
  const rating = d.rating || item.rating;
  const genres = Array.isArray(d.genres) ? d.genres.join(", ") : (item.genres || "");

  let html = `<img class="modal-hero" src="${esc(thumb)}" alt="${esc(title)}" onerror="this.style.display='none'"/>`;
  html += `<div class="modal-info"><h3>${esc(title)}</h3>`;

  const chips = [];
  if (rating) chips.push(`<span class="chip"><i class="fa-solid fa-star"></i> ${esc(rating)}</span>`);
  if (det.status) chips.push(`<span class="chip"><i class="fa-solid fa-signal"></i> ${esc(det.status)}</span>`);
  if (det.type) chips.push(`<span class="chip"><i class="fa-solid fa-tv"></i> ${esc(det.type)}</span>`);
  if (det.season) chips.push(`<span class="chip"><i class="fa-solid fa-leaf"></i> ${esc(det.season)}</span>`);
  if (det.studio) chips.push(`<span class="chip"><i class="fa-solid fa-building"></i> ${esc(det.studio)}</span>`);
  const epCount = (d.episodeList && d.episodeList.length) || det.total_episode || item.episode;
  if (epCount) chips.push(`<span class="chip chip-accent"><i class="fa-solid fa-list-ol"></i> ${esc(epCount)} Episode</span>`);
  if (chips.length) html += `<div class="chips">${chips.join("")}</div>`;

  if (genres) html += `<p class="meta-row"><i class="fa-solid fa-tags"></i> ${esc(genres)}</p>`;
  if (det.released) html += `<p class="meta-row"><i class="fa-solid fa-calendar"></i> ${esc(det.released)}</p>`;
  if (d.synopsis) html += `<p class="synopsis">${esc(d.synopsis)}</p>`;

  // First episode watch
  const epList = d.episodeList || [];
  const firstEp = epList.length ? epList[epList.length - 1] : null;
  const latestEp = epList.length ? epList[0] : null;
  if (latestEp) {
    html += `<a class="watch-btn" href="watch.html?url=${encodeURIComponent(latestEp.url)}"><i class="fa-solid fa-play"></i> Tonton EP ${esc(latestEp.episode_number)} (Terbaru)</a>`;
  } else if (item.url) {
    html += `<a class="watch-btn" href="watch.html?url=${encodeURIComponent(item.url)}"><i class="fa-solid fa-play"></i> Tonton Sekarang</a>`;
  }

  if (epList.length) {
    html += `<div class="ep-section"><h4><i class="fa-solid fa-list"></i> Daftar Episode (${epList.length})</h4><div class="ep-grid">`;
    html += epList.map((ep) => `
      <a class="ep-item" href="watch.html?url=${encodeURIComponent(ep.url)}">
        <span class="ep-num">EP ${esc(ep.episode_number)}</span>
        <span class="ep-date"><i class="fa-regular fa-calendar"></i> ${esc(ep.date)}</span>
      </a>
    `).join("");
    html += `</div></div>`;
  }

  html += `</div>`;
  els.modalBody.innerHTML = html;
}

async function openModal(item) {
  renderModal(item, null);
  els.modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";

  // Determine series URL for detail. If item.url is episode URL, derive series URL.
  let seriesUrl = item.series_url || item.anime_url || null;
  if (!seriesUrl && item.url) {
    // latestUpdates url is usually episode; detail endpoint expects series url like /anime/<slug>/
    // If it already contains /anime/ treat as series, else skip detail (will only load via episode in watch page)
    if (/\/anime\//.test(item.url)) seriesUrl = item.url;
  }
  if (!seriesUrl) {
    // append a loader note that detail unavailable
    const info = els.modalBody.querySelector(".modal-info");
    if (info && !info.querySelector(".ep-section")) {
      const note = document.createElement("p");
      note.className = "meta-row";
      note.style.color = "var(--muted)";
      note.innerHTML = `<i class="fa-solid fa-circle-info"></i> Detail episode tidak tersedia dari kartu ini. Klik Tonton untuk membuka episode.`;
      info.appendChild(note);
    }
    return;
  }

  // Loading indicator
  const info = els.modalBody.querySelector(".modal-info");
  const loader = document.createElement("p");
  loader.className = "meta-row detail-loader";
  loader.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Memuat daftar episode...`;
  if (info) info.appendChild(loader);

  try {
    const detail = await fetchDetail(seriesUrl);
    renderModal(item, detail);
  } catch (e) {
    if (loader) loader.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Gagal memuat detail: ${esc(e.message)}`;
  }
}
function closeModal() {
  els.modal.classList.add("hidden");
  document.body.style.overflow = "";
}
els.modalClose.addEventListener("click", closeModal);
els.modal.querySelector(".modal-backdrop").addEventListener("click", closeModal);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

// === Render Card ===
const PLACEHOLDER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 300'><rect width='200' height='300' fill='%231c1c2a'/><text x='50%25' y='50%25' fill='%238a8fa3' font-family='sans-serif' font-size='14' text-anchor='middle' dy='.3em'>No Image</text></svg>";

function thumbImg(item) {
  return `<img class="card-thumb" src="${esc(item.thumbnail)}" alt="${esc(item.title)}" loading="lazy" onerror="this.src='${PLACEHOLDER}'"/>`;
}

function cardLatest(item) {
  return `
    <div class="card">
      <div class="card-thumb-wrap">
        ${item.episode ? `<span class="badge-ep"><i class="fa-solid fa-tv"></i> EP ${esc(item.episode)}</span>` : ""}
        ${thumbImg(item)}
        <div class="card-overlay"><div class="card-play"><i class="fa-solid fa-play"></i></div></div>
      </div>
      <div class="card-body">
        <div class="card-title">${esc(item.title)}</div>
        <div class="card-meta">
          <span><i class="fa-regular fa-clock"></i>${esc(item.released || "-")}</span>
          ${item.posted_by ? `<span><i class="fa-regular fa-user"></i>${esc(item.posted_by)}</span>` : ""}
        </div>
      </div>
    </div>`;
}
function cardTop(item) {
  return `
    <div class="card">
      <div class="card-thumb-wrap">
        <span class="badge-rank">${esc(item.rank)}</span>
        ${thumbImg(item)}
        <div class="card-overlay"><div class="card-play"><i class="fa-solid fa-play"></i></div></div>
      </div>
      <div class="card-body">
        <div class="card-title">${esc(item.title)}</div>
        <div class="card-meta">
          <span class="badge-rating"><i class="fa-solid fa-star"></i> ${esc(item.rating || "-")}</span>
          <span><i class="fa-solid fa-fire"></i>Trending</span>
        </div>
      </div>
    </div>`;
}
function cardMovie(item) {
  return `
    <div class="card">
      <div class="card-thumb-wrap">
        <span class="badge-ep"><i class="fa-solid fa-film"></i> MOVIE</span>
        ${thumbImg(item)}
        <div class="card-overlay"><div class="card-play"><i class="fa-solid fa-play"></i></div></div>
      </div>
      <div class="card-body">
        <div class="card-title">${esc(item.title)}</div>
        <div class="card-meta">
          <span><i class="fa-regular fa-calendar"></i>${esc(item.release_date || "Coming Soon")}</span>
        </div>
      </div>
    </div>`;
}

function attachCardClicks(grid, list) {
  grid.querySelectorAll(".card").forEach((card, i) => {
    card.addEventListener("click", () => openModal(list[i]));
  });
}

// === Fetch API ===
async function fetchHome() {
  const headers = { "Content-Type": "application/json" };
  if (API_KEY) headers["Authorization"] = `Bearer ${API_KEY}`;
  const res = await fetch(`${API_BASE}/anime/samehadaku/home`, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (!json.status) throw new Error("API mengembalikan status false");
  return json.result;
}

async function init() {
  try {
    const data = await fetchHome();
    els.loading.classList.add("hidden");

    const latest = data.latestUpdates || [];
    const top = data.top10Weekly || [];
    const movies = data.projectMovies || [];

    els.latestGrid.innerHTML = latest.map(cardLatest).join("");
    els.topGrid.innerHTML = top.map(cardTop).join("");
    els.moviesGrid.innerHTML = movies.map(cardMovie).join("");

    attachCardClicks(els.latestGrid, latest);
    attachCardClicks(els.topGrid, top);
    attachCardClicks(els.moviesGrid, movies);
  } catch (err) {
    console.error(err);
    els.loading.classList.add("hidden");
    els.error.classList.remove("hidden");
    els.error.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Gagal memuat data: ${esc(err.message)}`;
  }
}

init();

// === Search ===
function cardSearch(item) {
  const genres = Array.isArray(item.genres) ? item.genres.slice(0, 3).join(", ") : "";
  return `
    <div class="card">
      <div class="card-thumb-wrap">
        ${item.type ? `<span class="badge-ep"><i class="fa-solid fa-tv"></i> ${esc(item.type)}</span>` : ""}
        ${thumbImg(item)}
        <div class="card-overlay"><div class="card-play"><i class="fa-solid fa-play"></i></div></div>
      </div>
      <div class="card-body">
        <div class="card-title">${esc(item.title)}</div>
        <div class="card-meta">
          ${item.score ? `<span class="badge-rating"><i class="fa-solid fa-star"></i> ${esc(item.score)}</span>` : ""}
          ${item.status ? `<span><i class="fa-solid fa-signal"></i>${esc(item.status)}</span>` : ""}
        </div>
        ${genres ? `<div class="card-meta"><span><i class="fa-solid fa-tags"></i>${esc(genres)}</span></div>` : ""}
      </div>
    </div>`;
}

async function fetchSearch(q) {
  const headers = { "Content-Type": "application/json" };
  if (API_KEY) headers["Authorization"] = `Bearer ${API_KEY}`;
  const res = await fetch(`${API_BASE}/anime/samehadaku/search?q=${encodeURIComponent(q)}`, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (!json.status) throw new Error("API status false");
  return json.result;
}

function switchToSearchTab() {
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === "search"));
  document.querySelectorAll(".tab-content").forEach((c) => c.classList.toggle("active", c.id === "search"));
}

async function doSearch(q) {
  switchToSearchTab();
  els.searchGrid.innerHTML = "";
  els.searchStatus.classList.remove("hidden");
  els.searchStatus.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Mencari "${esc(q)}"...`;
  els.searchSub.textContent = `Pencarian: "${q}"`;
  try {
    const result = await fetchSearch(q);
    const list = result.data || [];
    if (!list.length) {
      els.searchStatus.innerHTML = `<i class="fa-solid fa-circle-info"></i> Tidak ada hasil untuk "${esc(q)}".`;
      return;
    }
    els.searchStatus.classList.add("hidden");
    els.searchSub.textContent = `${result.total_results ?? list.length} hasil untuk "${result.query || q}"`;
    els.searchGrid.innerHTML = list.map(cardSearch).join("");
    attachCardClicks(els.searchGrid, list);
  } catch (e) {
    els.searchStatus.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Gagal mencari: ${esc(e.message)}`;
  }
}

els.searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = els.searchInput.value.trim();
  if (q.length < 2) return;
  doSearch(q);
});
