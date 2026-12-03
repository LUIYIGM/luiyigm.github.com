const criteria = [
  { id: 1, text: "XAUUSD: Sesgo H4 / H1 definido hacia un Draw on Liquidity (PDH, PDL o máximo/mínimo swing)", required: true, weight: 15 },
  { id: 2, text: "Oro dentro de Killzone válida (London KZ 02:00–05:00 NY o NY AM KZ 08:00–11:00 NY)", required: true, weight: 15 },
  { id: 3, text: "Acumulación previa marcada en XAUUSD (rango asiático o consolidación con Equal Highs/Lows)", required: false, weight: 10 },
  { id: 4, text: "Barrido de liquidez confirmado en XAUUSD (mecha/impulso sobre Asia H/L, PDH/PDL o Equal H/L)", required: true, weight: 25 },
  { id: 5, text: "Cierre de cuerpo invalidando el último FVG contrario de la manipulación (iFVG en M5 / M1)", required: true, weight: 25 },
  { id: 6, text: "Confluencia extra en Oro (zona Discount/Premium o correlación con DXY / US10Y)", required: false, weight: 10 }
];

const container = document.getElementById("checklist-container");

function renderChecklist() {
  if (!container) return;
  container.innerHTML = "";

  criteria.forEach((item) => {
    const label = document.createElement("label");
    label.className = "check-item";
    label.innerHTML = `
      <input type="checkbox" data-id="${item.id}" data-req="${item.required}" data-weight="${item.weight}">
      <div>
        <strong>${item.text}</strong>
        <span class="${item.required ? "tag-req" : "tag-opt"}">${item.required ? "OBLIGATORIO XAUUSD" : "CONFLUENCIA EXTRA"}</span>
      </div>
    `;
    container.appendChild(label);
  });

  container.querySelectorAll("input[type='checkbox']").forEach((cb) => {
    cb.addEventListener("change", evaluateSetup);
  });

  evaluateSetup();
}

function evaluateSetup() {
  if (!container) return;
  const checkboxes = Array.from(container.querySelectorAll("input[type='checkbox']"));
  let totalScore = 0;
  let allRequiredMet = true;

  checkboxes.forEach((cb) => {
    if (cb.checked) {
      totalScore += Number(cb.dataset.weight || 0);
    } else if (cb.dataset.req === "true") {
      allRequiredMet = false;
    }
  });

  const progressBar = document.getElementById("progress-bar");
  const scoreText = document.getElementById("score-text");
  const verdict = document.getElementById("verdict-box");

  if (progressBar) progressBar.style.width = `${totalScore}%`;
  if (scoreText) scoreText.textContent = `Confluencia XAUUSD: ${totalScore}%`;

  if (verdict) {
    if (allRequiredMet) {
      verdict.className = "verdict ready";
      verdict.textContent = `✅ SETUP XAUUSD VÁLIDO (${totalScore}%): Barrido + iFVG listos. Busca entrada en retesteo con SL tras mecha.`;
    } else {
      verdict.className = "verdict blocked";
      verdict.textContent = "⛔ XAUUSD BLOQUEADO: Faltan criterios obligatorios de Barrido + iFVG o Killzone.";
    }
  }
}

document.getElementById("reset-btn")?.addEventListener("click", () => {
  container?.querySelectorAll("input[type='checkbox']").forEach((cb) => {
    cb.checked = false;
  });
  evaluateSetup();
});

renderChecklist();