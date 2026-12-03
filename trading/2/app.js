const sessions = [
  {
    name: "Asia Session — XAUUSD (Acumulación)",
    start: 20,
    end: 0,
    phase: "ACUMULACIÓN (A) • XAUUSD",
    desc: "Rango asiático del Oro (Asia High / Asia Low). Marca extremos como liquidez a barrer; evita entradas dentro del rango."
  },
  {
    name: "London Killzone — XAUUSD (Manipulación)",
    start: 2,
    end: 5,
    phase: "MANIPULACIÓN (M) • Judas Swing Oro",
    desc: "Posible barrido de Asia High/Low en XAUUSD. Espera cierre de cuerpo que cree iFVG tras el barrido."
  },
  {
    name: "NY AM Killzone — XAUUSD (Manipulación / Distribución)",
    start: 8,
    end: 11,
    phase: "MANIPULACIÓN / DISTRIBUCIÓN (M -> D) • XAUUSD",
    desc: "Máxima expansión del Oro. Vigila barridos de sesión previa/PDH/PDL, formación de iFVG y distribución hacia DOL."
  },
  {
    name: "NY PM Session — XAUUSD (Distribución Final)",
    start: 13,
    end: 16,
    phase: "DISTRIBUCIÓN FINAL (D) • XAUUSD",
    desc: "Continuación hacia objetivos de liquidez diaria en el Oro o consolidación de cierre."
  }
];

function getNYTime() {
  const now = new Date();
  return new Date(now.toLocaleString("en-US", { timeZone: "America/New_York" }));
}

function isHourInRange(hour, start, end) {
  if (start < end) return hour >= start && hour < end;
  return hour >= start || hour < end;
}

function updateDashboard() {
  const nyDate = getNYTime();
  const hour = nyDate.getHours();

  const clockEl = document.getElementById("ny-clock");
  if (clockEl) clockEl.textContent = nyDate.toTimeString().split(" ")[0] + " NY";

  const grid = document.getElementById("sessions-grid");
  let activeSession = null;

  if (grid) {
    grid.innerHTML = "";
    sessions.forEach((s) => {
      const active = isHourInRange(hour, s.start, s.end);
      if (active) activeSession = s;

      const card = document.createElement("div");
      card.className = `card ${active ? "active" : ""}`;
      card.innerHTML = `
        <span class="badge ${active ? "active" : "inactive"}">${active ? "EN CURSO (XAUUSD)" : "INACTIVA"}</span>
        <h3>${s.name}</h3>
        <p class="time-range">Horario NY: ${String(s.start).padStart(2, "0")}:00 - ${String(s.end).padStart(2, "0")}:00</p>
        <p style="margin-top:0.6rem; font-size:0.85rem; color:#8b949e;">${s.desc}</p>
      `;
      grid.appendChild(card);
    });
  } else {
    activeSession = sessions.find((s) => isHourInRange(hour, s.start, s.end)) || null;
  }

  const titleEl = document.getElementById("amd-phase-title");
  const descEl = document.getElementById("amd-phase-desc");

  if (titleEl && descEl) {
    if (activeSession) {
      titleEl.textContent = activeSession.phase;
      descEl.textContent = activeSession.desc;
    } else {
      titleEl.textContent = "FUERA DE KILLZONE • XAUUSD EN ESPERA";
      descEl.textContent = "Sin Killzone activa para el Oro. Evita sobreoperar y espera la siguiente ventana AMD.";
    }
  }
}

setInterval(updateDashboard, 1000);
updateDashboard();