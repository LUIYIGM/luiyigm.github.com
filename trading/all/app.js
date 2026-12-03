function updateClock() {
  const clockEl = document.getElementById("clock");
  const kzEl = document.getElementById("kz-status");
  const ny = new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
  const h = ny.getHours();

  if (clockEl) clockEl.textContent = ny.toTimeString().split(" ")[0] + " NY";

  if (kzEl) {
    if (h >= 20 || h < 0) kzEl.textContent = "🟡 XAUUSD • ASIA (Acumulación)";
    else if (h >= 2 && h < 5) kzEl.textContent = "🟢 XAUUSD • LONDON KZ (Manipulación)";
    else if (h >= 8 && h < 11) kzEl.textContent = "🟢 XAUUSD • NY AM KZ (Manipulación / Distribución)";
    else if (h >= 13 && h < 16) kzEl.textContent = "🔵 XAUUSD • NY PM (Distribución)";
    else kzEl.textContent = "⚪ XAUUSD • FUERA DE KILLZONE";
  }
}

setInterval(updateClock, 1000);
updateClock();

const checks = Array.from(document.querySelectorAll(".chk"));
const sigEl = document.getElementById("trade-signal");

function updateChecklistSignal() {
  if (!checks.length || !sigEl) return;
  const count = checks.filter((x) => x.checked).length;
  const total = checks.length;
  if (count === total) {
    sigEl.className = "signal go";
    sigEl.textContent = `✅ XAUUSD GATILLO CONFIRMADO (${count}/${total}) - EJECUTAR`;
  } else {
    sigEl.className = "signal wait";
    sigEl.textContent = `XAUUSD ESPERANDO BARRIDO + iFVG (${count}/${total})`;
  }
}

checks.forEach((c) => c.addEventListener("change", updateChecklistSignal));
updateChecklistSignal();

// En XAUUSD: 1.00 lote = $100 por cada $1.00 de movimiento del oro
const calcBtn = document.getElementById("btn-calc");
if (calcBtn) {
  calcBtn.addEventListener("click", () => {
    const bal = parseFloat(document.getElementById("bal")?.value);
    const rsk = parseFloat(document.getElementById("rsk")?.value);
    const ent = parseFloat(document.getElementById("ent")?.value);
    const stp = parseFloat(document.getElementById("stp")?.value);

    if (!Number.isFinite(bal) || !Number.isFinite(rsk) || !Number.isFinite(ent) || !Number.isFinite(stp) || bal <= 0 || rsk <= 0 || ent === stp) {
      return;
    }

    const usd = bal * (rsk / 100);
    const goldMove = Math.abs(ent - stp);
    const lots = goldMove > 0 ? usd / (goldMove * 100) : 0;

    const outUsd = document.getElementById("out-usd");
    const outLot = document.getElementById("out-lot");
    if (outUsd) outUsd.textContent = `$${usd.toFixed(2)}`;
    if (outLot) outLot.textContent = `${lots.toFixed(2)} lotes XAUUSD`;
  });
}

const notesEl = document.getElementById("session-notes");
const saveNotesBtn = document.getElementById("save-notes");
if (notesEl) {
  notesEl.value = localStorage.getItem("xauusd_ict_daily_notes") || localStorage.getItem("ict_daily_notes") || "";
}
if (saveNotesBtn && notesEl) {
  saveNotesBtn.addEventListener("click", () => {
    localStorage.setItem("xauusd_ict_daily_notes", notesEl.value);
    alert("Notas de sesión XAUUSD guardadas.");
  });
}