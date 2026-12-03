const SUBFOLDERS = [
  {
    folder: "1",
    path: "./1/index.html",
    title: "Protocolo Automático de Entrada",
    badge: "AMD + SWEEP + iFVG",
    category: "herramientas",
    description:
      "Evaluación automática de confluencias en XAUUSD: sesgo HTF, Killzone NY, barrido de liquidez y cierre con iFVG."
  },
  {
    folder: "2",
    path: "./2/index.html",
    title: "Monitor AMD y Killzone",
    badge: "A / M / D • NY KZ",
    category: "herramientas",
    description:
      "Seguimiento en hora de Nueva York de las fases de Acumulación, Manipulación y Distribución en el Oro."
  },
  {
    folder: "3",
    path: "./3/index.html",
    title: "Entrenador Visual AMD + iFVG",
    badge: "SIMULADOR + Q&A",
    category: "herramientas",
    description:
      "Simulador de velas paso a paso en XAUUSD con escenarios de barridos, iFVG y banco de preguntas de entrenamiento."
  },
  {
    folder: "all",
    path: "./all/index.html",
    title: "Terminal ICT: AMD + iFVG",
    badge: "LOTES + CHECKLIST",
    category: "herramientas",
    description:
      "Panel integrado con estado de Killzone, checklist rápido, cálculo de lotaje en XAUUSD y bitácora de sesión."
  },
  {
    folder: "amd",
    path: "./amd/index.html",
    title: "Auto-Radar XAUUSD + Gráfico en Vivo",
    badge: "M1–1D • AUDIO",
    category: "oro",
    description:
      "Escáner multi-temporalidad en XAUUSD con gráfico en vivo, detección automática A/M/D y alerta sonora."
  },
  {
    folder: "terminal",
    path: "./terminal/index.html",
    title: "Terminal Maestra XAUUSD",
    badge: "BUY / SELL • SL/TP",
    category: "oro",
    description:
      "Terminal completa del Oro con patrones clave, motivo de bloqueo de entrada, niveles de SL/TP y lotaje."
  },
  {
    folder: "time",
    path: "./time/index.html",
    title: "Sesiones y Horarios (NY, Londres y Asia)",
    badge: "12H • DST AUTO",
    category: "oro",
    description:
      "Aperturas y cierres en formato de 12 horas, cuenta regresiva en vivo y ajuste automático por cambio de horario."
  }
];

let activeCategory = "all";
let searchQuery = "";

const gridEl = document.getElementById("apps-grid");
const previewSection = document.getElementById("preview-section");
const previewFrame = document.getElementById("preview-frame");
const previewTitle = document.getElementById("preview-title");
const previewExternal = document.getElementById("preview-external");
const countEl = document.getElementById("desk-module-count");
const clockEl = document.getElementById("desk-ny-clock");

function updateDeskClock() {
  if (!clockEl) return;
  const nyDate = new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
  clockEl.textContent = nyDate.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
}

function renderCards() {
  if (!gridEl) return;

  const q = searchQuery.toLowerCase().trim();
  const filtered = SUBFOLDERS.filter((item) => {
    const matchCat = activeCategory === "all" || item.category === activeCategory;
    const text = `${item.folder} ${item.title} ${item.badge} ${item.description}`.toLowerCase();
    return matchCat && (!q || text.includes(q));
  });

  if (countEl) {
    countEl.textContent = String(filtered.length);
  }

  gridEl.innerHTML = "";

  if (!filtered.length) {
    gridEl.innerHTML = `<div class="empty-state">No hay módulos que coincidan con el filtro actual.</div>`;
    return;
  }

  filtered.forEach((item) => {
    const card = document.createElement("article");
    card.className = "app-card";
    card.innerHTML = `
      <div>
        <div class="card-meta-row">
          <span class="folder-pill">trading/${item.folder}/</span>
          <span class="strategy-tag">${item.badge}</span>
        </div>
        <h2>${item.title}</h2>
        <p>${item.description}</p>
      </div>
      <div class="card-actions">
        <a class="btn-launch" href="${item.path}" target="_blank" rel="noopener noreferrer">
          Abrir módulo ↗
        </a>
        <button
          class="btn-inspect"
          type="button"
          data-path="${item.path}"
          data-title="${item.title} — trading/${item.folder}/"
        >
          Previsualizar
        </button>
      </div>
    `;
    gridEl.appendChild(card);
  });

  gridEl.querySelectorAll(".btn-inspect").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!previewSection || !previewFrame || !previewTitle || !previewExternal) return;
      previewTitle.textContent = btn.dataset.title || "Vista previa";
      previewFrame.src = btn.dataset.path || "";
      previewExternal.href = btn.dataset.path || "#";
      previewSection.hidden = false;
      previewSection.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

document.querySelectorAll("#filter-group button").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeCategory = btn.dataset.filter || "all";
    document.querySelectorAll("#filter-group button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderCards();
  });
});

document.getElementById("search-input")?.addEventListener("input", (e) => {
  searchQuery = e.target.value || "";
  renderCards();
});

document.getElementById("close-preview")?.addEventListener("click", () => {
  if (previewFrame) previewFrame.src = "";
  if (previewSection) previewSection.hidden = true;
});

updateDeskClock();
setInterval(updateDeskClock, 1000);
renderCards();