const criteria = [
  { id: 1, text: "Sesgo Diario / 4H definido hacia un Draw on Liquidity (DOL) claro", required: true, weight: 15 },
  { id: 2, text: "Precio dentro de una Killzone válida (Londres o NY)", required: true, weight: 15 },
  { id: 3, text: "Acumulación previa identificada (rango de Asia o consolidación)", required: false, weight: 10 },
  { id: 4, text: "Barrido de Liquidez confirmado (PDH/PDL, Asia High/Low o Equal Highs/Lows)", required: true, weight: 25 },
  { id: 5, text: "Cierre de cuerpo invalidando el último FVG de la manipulación (creación de iFVG)", required: true, weight: 25 },
  { id: 6, text: "Divergencia SMT entre pares correlacionados (ej. EUR/USD vs GBP/USD o NQ vs ES)", required: false, weight: 10 }
];

const container = document.getElementById("checklist-container");

function renderChecklist() {
  container.innerHTML = "";
  criteria.forEach(item => {
    const label = document.createElement("label");
    label.className = "check-item";
    label.innerHTML = `
      <input type="checkbox" data-id="${item.id}" data-req="${item.required}" data-weight="${item.weight}">
      <div>
        <strong>${item.text}</strong>
        <span class="${item.required ? 'tag-req' : 'tag-opt'}">${item.required ? 'OBLIGATORIO' : 'CONFLUENCIA EXTRA'}</span>
      </div>
    `;
    container.appendChild(label);
  });

  document.querySelectorAll("input[type='checkbox']").forEach(cb => {
    cb.addEventListener("change", evaluateSetup);
  });
}

function evaluateSetup() {
  const checkboxes = Array.from(document.querySelectorAll("input[type='checkbox']"));
  let totalScore = 0;
  let allRequiredMet = true;

  checkboxes.forEach(cb => {
    if (cb.checked) {
      totalScore += Number(cb.dataset.weight);
    } else if (cb.dataset.req === "true") {
      allRequiredMet = false;
    }
  });

  document.getElementById("progress-bar").style.width = `${totalScore}%`;
  document.getElementById("score-text").textContent = `Probabilidad del Setup: ${totalScore}%`;

  const verdict = document.getElementById("verdict-box");
  if (allRequiredMet) {
    verdict.className = "verdict ready";
    verdict.textContent = `✅ SETUP VÁLIDO (${totalScore}%): Puedes ejecutar entrada en el retesteo del iFVG.`;
  } else {
    verdict.className = "verdict blocked";
    verdict.textContent = "⛔ OPERACIÓN BLOQUEADA: Faltan criterios obligatorios del modelo.";
  }
}

document.getElementById("reset-btn").addEventListener("click", () => {
  document.querySelectorAll("input[type='checkbox']").forEach(cb => cb.checked = false);
  evaluateSetup();
});

renderChecklist();