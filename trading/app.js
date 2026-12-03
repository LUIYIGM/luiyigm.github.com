const SUBFOLDERS = [
  {
    folder: "1",
    path: "./1/index.html",
    title: "Protocolo de Entrada XAUUSD",
    category: "herramientas",
    description: "Checklist pre-trade para el Oro: sesgo HTF, Killzone, barrido de liquidez (PDH/PDL, Asia H/L) y cierre con iFVG."
  },
  {
    folder: "2",
    path: "./2/index.html",
    title: "Monitor AMD y Killzone (XAUUSD)",
    category: "herramientas",
    description: "Reloj en hora de Nueva York con fases de Acumulación, Manipulación y Distribución aplicadas al Oro."
  },
  {
    folder: "3",
    path: "./3/index.html",
    title: "Entrenador Visual XAUUSD (AMD + iFVG)",
    category: "herramientas",
    description: "Simulador de velas en XAUUSD paso a paso (barridos, iFVG, falsas mechas) y preguntas de entrenamiento."
  },
  {
    folder: "all",
    path: "./all/index.html",
    title: "Terminal ICT XAUUSD: AMD + iFVG",
    category: "herramientas",
    description: "Panel rápido con Killzone NY, checklist de confluencias, calculadora de lotes en Oro y notas de sesión."
  },
  {
    folder: "amd",
    path: "./amd/index.html",
    title: "Auto-Radar XAUUSD + Gráfico en Vivo",
    category: "oro",
    description: "Escáner multi-temporalidad (M1–1D) en XAUUSD con gráfico en vivo, detección A/M/D y alerta sonora."
  },
  {
    folder: "terminal",
    path: "./terminal/index.html",
    title: "Terminal Maestra XAUUSD",
    category: "oro",
    description: "Terminal completa para XAUUSD con patrones clave, motivo de no-entrada, SL/TP y lotaje automático."
  }
];

let activeCategory = "all";
let searchQuery = "";

const gridEl = document.getElementById("apps-grid");
const previewSection = document.getElementById("preview-section");
const previewFrame = document.getElementById("preview-frame");
const previewTitle = document.getElementById("preview-title");
const previewExternal = document.getElementById("preview-external");

function renderCards() {
  if (!gridEl) return;

  const q = searchQuery.toLowerCase().trim();
  const filtered = SUBFOLDERS.filter((item) => {
    const matchCat = activeCategory === "all" || item.category === activeCategory;
    const text = `${item.folder} ${item.title} ${item.description}`.toLowerCase();
    return matchCat && (!q || text.includes(q));
  });

  gridEl.innerHTML = "";

  if (!filtered.length) {
    gridEl.innerHTML = `<p style="color:#94a3b8;">No hay módulos que coincidan con el filtro.</p>`;
    return;
  }

  filtered.forEach((item) => {
    const card = document.createElement("article");
    card.className = "app-card";
    card.innerHTML = `
      <div>
        <div class="card-top">
          <span class="folder-badge">XAUUSD • trading/${item.folder}/</span>
        </div>
        <h2>${item.title}</h2>
        <p>${item.description}</p>
      </div>
      <div class="card-actions">
        <a class="btn-open" href="${item.path}" target="_blank" rel="noopener noreferrer">Abrir ↗</a>
        <button class="btn-preview" type="button" data-path="${item.path}" data-title="${item.title} (trading/${item.folder}/)">Previsualizar</button>
      </div>
    `;
    gridEl.appendChild(card);
  });

  gridEl.querySelectorAll(".btn-preview").forEach((btn) => {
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

renderCards();