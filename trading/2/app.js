const sessions = [
  {
    name: "Asia Session (Acumulación)",
    start: 20, // 20:00 NY
    end: 0,    // 00:00 NY
    phase: "ACUMULACIÓN (A)",
    desc: "Creación de rango inicial (Asia High / Asia Low). Evitar operar rupturas; marcar extremos como piscinas de liquidez."
  },
  {
    name: "London Killzone (Manipulación)",
    start: 2,  // 02:00 NY
    end: 5,    // 05:00 NY
    phase: "MANIPULACIÓN (M) - Judas Swing",
    desc: "Búsqueda de barrido sobre Asia High/Low. Atento a formación de iFVG tras el barrido."
  },
  {
    name: "NY AM Killzone (Manipulación / Distribución)",
    start: 8,  // 08:30 aprox -> 8 a 11
    end: 11,
    phase: "MANIPULACIÓN / DISTRIBUCIÓN (M -> D)",
    desc: "Alta volatilidad. Barrido de liquidez de Londres o sesión previa y expansión principal del día."
  },
  {
    name: "NY PM Session (Distribución / Reversión)",
    start: 13, // 13:30 aprox -> 13 a 16
    end: 16,
    phase: "DISTRIBUCIÓN FINAL (D)",
    desc: "Continuación hacia liquidez diaria (PDH/PDL) o cierre de rangos."
  }
];

function getNYTime() {
  const now = new Date();
  const nyString = now.toLocaleString("en-US", { timeZone: "America/New_York" });
  return new Date(nyString);
}

function isHourInRange(hour, start, end) {
  if (start < end) return hour >= start && hour < end;
  return hour >= start || hour < end; // Cruza medianoche (ej. 20 a 00)
}

function updateDashboard() {
  const nyDate = getNYTime();
  const hour = nyDate.getHours();
  document.getElementById("ny-clock").textContent = nyDate.toTimeString().split(" ")[0] + " NY";

  const grid = document.getElementById("sessions-grid");
  grid.innerHTML = "";

  let activeSession = null;

  sessions.forEach(s => {
    const active = isHourInRange(hour, s.start, s.end);
    if (active) activeSession = s;

    const card = document.createElement("div");
    card.className = `card ${active ? "active" : ""}`;
    card.innerHTML = `
      <span class="badge ${active ? "active" : "inactive"}">${active ? "EN CURSO" : "INACTIVA"}</span>
      <h3>${s.name}</h3>
      <p class="time-range">Horario NY: ${String(s.start).padStart(2, '0')}:00 - ${String(s.end).padStart(2, '0')}:00</p>
      <p style="margin-top:0.6rem; font-size:0.85rem; color:#8b949e;">${s.desc}</p>
    `;
    grid.appendChild(card);
  });

  const titleEl = document.getElementById("amd-phase-title");
  const descEl = document.getElementById("amd-phase-desc");

  if (activeSession) {
    titleEl.textContent = activeSession.phase;
    descEl.textContent = activeSession.desc;
  } else {
    titleEl.textContent = "FUERA DE KILLZONE (Consolidación / Espera)";
    descEl.textContent = "No hay Killzone activa en este momento. Mantén disciplina y espera la siguiente ventana operativa.";
  }
}

setInterval(updateDashboard, 1000);
updateDashboard();