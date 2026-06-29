// === Konfigurasi ===
const API_BASE = "https://api.nexray.eu.cc";
const API_KEY = "";

const els = {
  loading: document.getElementById("loading"),
  error: document.getElementById("error"),
  content: document.getElementById("content"),
  title: document.getElementById("title"),
  meta: document.getElementById("meta"),
  player: document.getElementById("player"),
  servers: document.getElementById("servers"),
  downloads: document.getElementById("downloads"),
};

function getParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Icon mapping per format
function formatIcon(fmt) {
  const f = String(fmt).toLowerCase();
  if (f.includes("mkv")) return "fa-solid fa-film";
  if (f.includes("mp4")) return "fa-solid fa-video";
  if (f.includes("x265")) return "fa-solid fa-bolt";
  return "fa-solid fa-file-video";
}
function providerIcon(prov) {
  const p = String(prov).toLowerCase();
  if (p.includes("gofile")) return "fa-solid fa-folder";
  if (p.includes("kraken")) return "fa-solid fa-fish";
  if (p.includes("acefile")) return "fa-solid fa-rocket";
  if (p.includes("pixeldrain")) return "fa-solid fa-droplet";
  if (p.includes("mediafire")) return "fa-solid fa-fire";
  if (p.includes("filedon")) return "fa-solid fa-cloud";
  if (p.includes("mega")) return "fa-solid fa-cloud-arrow-down";
  return "fa-solid fa-download";
}
function serverIcon(name) {
  const n = String(name).toLowerCase();
  if (n.includes("blogspot")) return "fa-brands fa-blogger-b";
  if (n.includes("wibu")) return "fa-solid fa-ghost";
  if (n.includes("mega")) return "fa-solid fa-cloud";
  if (n.includes("pucuk")) return "fa-solid fa-leaf";
  return "fa-solid fa-server";
}

async function fetchStream(url) {
  const headers = { "Content-Type": "application/json" };
  if (API_KEY) headers["Authorization"] = `Bearer ${API_KEY}`;
  const endpoint = `${API_BASE}/anime/samehadaku/stream?url=${encodeURIComponent(url)}`;
  const res = await fetch(endpoint, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (!json.status) throw new Error("API mengembalikan status false");
  return json.result;
}

async function fetchServerEmbed(srv) {
  const headers = { "Content-Type": "application/json" };
  if (API_KEY) headers["Authorization"] = `Bearer ${API_KEY}`;
  const qs = new URLSearchParams({ post: srv.post, nume: srv.nume, type: srv.type }).toString();
  const endpoint = `${API_BASE}/anime/samehadaku/server?${qs}`;
  const res = await fetch(endpoint, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (!json.status) throw new Error("Server tidak tersedia");
  return json.result;
}

function renderServers(list) {
  if (!list?.length) {
    els.servers.innerHTML = `<p style="color:var(--muted);font-size:13px;">Tidak ada server tersedia.</p>`;
    return;
  }
  els.servers.innerHTML = list.map((s, i) =>
    `<button class="server-btn" data-i="${i}"><i class="${serverIcon(s.name)}"></i> ${esc(s.name)}</button>`
  ).join("");

  els.servers.querySelectorAll(".server-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      els.servers.querySelectorAll(".server-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const srv = list[+btn.dataset.i];
      els.player.innerHTML = `<div class="player-empty"><i class="fa-solid fa-spinner fa-spin"></i><p>Memuat ${esc(srv.name)}...</p></div>`;
      try {
        const data = await fetchServerEmbed(srv);
        const embedUrl = data?.url || data?.embed || data?.iframe || (typeof data === "string" ? data : null);
        if (embedUrl && /^https?:\/\//.test(embedUrl)) {
          els.player.innerHTML = `<iframe src="${esc(embedUrl)}" allowfullscreen allow="autoplay; fullscreen; encrypted-media" referrerpolicy="no-referrer"></iframe>`;
        } else if (typeof data === "string" && data.includes("<iframe")) {
          els.player.innerHTML = data;
        } else {
          els.player.innerHTML = `<div class="player-empty"><i class="fa-solid fa-circle-exclamation"></i><p>Server ini tidak menyediakan embed langsung. Coba server lain atau gunakan link download.</p></div>`;
        }
      } catch (e) {
        els.player.innerHTML = `<div class="player-empty"><i class="fa-solid fa-triangle-exclamation"></i><p>Gagal memuat: ${esc(e.message)}</p></div>`;
      }
    });
  });
}

function renderDownloads(formats) {
  if (!formats?.length) {
    els.downloads.innerHTML = `<p style="color:var(--muted);font-size:13px;">Tidak ada link download.</p>`;
    return;
  }
  els.downloads.innerHTML = formats.map((fmt) => `
    <div class="dl-format">
      <div class="dl-format-title"><i class="${formatIcon(fmt.format)}"></i> ${esc(fmt.format)}</div>
      ${fmt.list.map((q) => `
        <div class="dl-quality">
          <span class="dl-quality-label">${esc(q.quality)}</span>
          <div class="dl-servers">
            ${q.servers.map((s) => `
              <a class="dl-server" href="${esc(s.url)}" target="_blank" rel="noopener">
                <i class="${providerIcon(s.provider)}"></i> ${esc(s.provider)}
              </a>
            `).join("")}
          </div>
        </div>
      `).join("")}
    </div>
  `).join("");
}

async function init() {
  const url = getParam("url");
  if (!url) {
    els.loading.classList.add("hidden");
    els.error.classList.remove("hidden");
    els.error.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Parameter ?url= tidak ditemukan.`;
    return;
  }
  try {
    const data = await fetchStream(url);
    els.loading.classList.add("hidden");
    els.content.classList.remove("hidden");

    els.title.textContent = data.title || "Tanpa Judul";
    const metaBits = [];
    if (data.episode) metaBits.push(`<span><i class="fa-solid fa-tv"></i> ${esc(data.episode)}</span>`);
    if (data.posted) metaBits.push(`<span><i class="fa-solid fa-clock"></i> ${esc(data.posted)}</span>`);
    if (data.series_url) metaBits.push(`<a href="${esc(data.series_url)}" target="_blank" rel="noopener"><i class="fa-solid fa-link"></i> Halaman Serial</a>`);
    els.meta.innerHTML = metaBits.join("");

    renderServers(data.serverOptions || []);
    renderDownloads(data.downloadLinks || []);
  } catch (e) {
    console.error(e);
    els.loading.classList.add("hidden");
    els.error.classList.remove("hidden");
    els.error.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Gagal memuat: ${esc(e.message)}`;
  }
}

init();
