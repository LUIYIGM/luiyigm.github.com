// 1. Reloj y Killzones NY
function updateClock() {
  const ny = new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
  const h = ny.getHours();
  document.getElementById("clock").textContent = ny.toTimeString().split(" ")[0] + " NY";

  const kz = document.getElementById("kz-status");
  if (h >= 20 || h < 0) kz.textContent = "🟡 ASIA (Acumulación)";
  else if (h >= 2 && h < 5) kz.textContent = "🟢 LONDON KILLZONE (Manipulación)";
  else if (h >= 8 && h < 11) kz.textContent = "🟢 NY AM KILLZONE (Manipulación / Distribución)";
  else if (h >= 13 && h < 16) kz.textContent = "🔵 NY PM SESSION (Distribución)";
  else kz.textContent = "⚪ FUERA DE KILLZONE";
}
setInterval(updateClock, 1000);
updateClock();

// 2. Checklist
const checks = document.querySelectorAll(".chk");
checks.forEach(c => c.addEventListener("change", () => {
  const count = Array.from(checks).filter(x => x.checked).length;
  const sig = document.getElementById("trade-signal");
  if (count === 5) {
    sig.className = "signal go";
    sig.textContent = "✅ GATILLO CONFIRMADO (5/5) - EJECUTAR";
  } else {
    sig.className = "signal wait";
    sig.textContent = `ESPERANDO CONFLUENCIAS (${count}/5)`;
  }
}));

// 3. Calculadora rápida
document.getElementById("btn-calc").addEventListener("click", () => {
  const bal = parseFloat(document.getElementById("bal").value);
  const rsk = parseFloat(document.getElementById("rsk").value);
  const ent = parseFloat(document.getElementById("ent").value);
  const stp = parseFloat(document.getElementById("stp").value);
  if (!bal || !rsk || !ent || !stp || ent === stp) return;

  const usd = bal * (rsk / 100);
  const pips = Math.abs(ent - stp) * 10000;
  const lots = usd / (pips * 10);

  document.getElementById("out-usd").textContent = `$${usd.toFixed(2)}`;
  document.getElementById("out-lot").textContent = `${lots.toFixed(2)} lotes`;
});

// 4. Notas persistentes
const notesEl = document.getElementById("session-notes");
notesEl.value = localStorage.getItem("ict_daily_notes") || "";
document.getElementById("save-notes").addEventListener("click", () => {
  localStorage.setItem("ict_daily_notes", notesEl.value);
  alert("Notas de sesión guardadas.");
});