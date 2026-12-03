// Horarios base en hora de Nueva York (America/New_York)
// openMinutes y closeMinutes en minutos del día [0..1439]
const SESSIONS = [
  {
    id: "asia",
    name: "Asia (Tokio / Sídney)",
    role: "Fase habitual de Acumulación (A)",
    openMinutes: 19 * 60,      // 07:00 PM NY
    closeMinutes: 4 * 60,      // 04:00 AM NY (cruza medianoche)
    note: "Construcción de rango inicial (Asia High / Asia Low) y liquidez previa en XAUUSD."
  },
  {
    id: "london",
    name: "Londres",
    role: "Manipulación inicial / Judas Swing",
    openMinutes: 3 * 60,       // 03:00 AM NY
    closeMinutes: 12 * 60,     // 12:00 PM NY
    note: "Alta probabilidad de barridos sobre extremos asiáticos y formación de estructura/iFVG."
  },
  {
    id: "ny",
    name: "Nueva York",
    role: "Expansión y Distribución (D) en Oro",
    openMinutes: 8 * 60,       // 08:00 AM NY
    closeMinutes: 17 * 60,     // 05:00 PM NY
    note: "Sesión clave para XAUUSD: barridos, confirmación de iFVG y distribución hacia el DOL."
  }
];

let displayInNY = true;

function getZonedNow(timeZone) {
  const now = new Date();
  return new Date(now.toLocaleString("en-US", { timeZone }));
}

function formatDateTo12h(dateObj, includeSeconds = true) {
  return dateObj.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    ...(includeSeconds ? { second: "2-digit" } : {}),
    hour12: true
  });
}

function formatMinutesTo12h(totalMinutes) {
  const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

function getNYDstInfo(referenceDate = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    timeZoneName: "short"
  }).formatToParts(referenceDate);

  const tzPart = parts.find((p) => p.type === "timeZoneName")?.value || "EST";
  const isDST = tzPart.includes("DT");
  const nyUtcOffsetMinutes = isDST ? -240 : -300;
  const localUtcOffsetMinutes = -referenceDate.getTimezoneOffset();
  const nyToLocalMinutes = localUtcOffsetMinutes - nyUtcOffsetMinutes;

  return {
    abbr: isDST ? "EDT (UTC-4)" : "EST (UTC-5)",
    isDST,
    nyUtcOffsetMinutes,
    localUtcOffsetMinutes,
    nyToLocalMinutes
  };
}

function checkUpcomingDstChange(now = new Date()) {
  const current = getNYDstInfo(now);
  for (let day = 1; day <= 7; day++) {
    const future = new Date(now.getTime() + day * 24 * 60 * 60 * 1000);
    const next = getNYDstInfo(future);
    if (next.isDST !== current.isDST) {
      return {
        daysAway: day,
        fromAbbr: current.abbr,
        toAbbr: next.abbr,
        dateStr: future.toLocaleDateString("es-CO", {
          timeZone: "America/New_York",
          day: "2-digit",
          month: "short"
        })
      };
    }
  }
  return null;
}

function formatDuration(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function computeSessionTiming(session, nyNow) {
  const year = nyNow.getFullYear();
  const month = nyNow.getMonth();
  const day = nyNow.getDate();

  const openH = Math.floor(session.openMinutes / 60);
  const openM = session.openMinutes % 60;
  const closeH = Math.floor(session.closeMinutes / 60);
  const closeM = session.closeMinutes % 60;

  const crossesMidnight = session.closeMinutes <= session.openMinutes;

  let openDt = new Date(year, month, day, openH, openM, 0, 0);
  let closeDt;

  if (!crossesMidnight) {
    closeDt = new Date(year, month, day, closeH, closeM, 0, 0);
    if (nyNow >= closeDt) {
      openDt = new Date(year, month, day + 1, openH, openM, 0, 0);
      closeDt = new Date(year, month, day + 1, closeH, closeM, 0, 0);
    }
  } else {
    const currentMin = nyNow.getHours() * 60 + nyNow.getMinutes() + nyNow.getSeconds() / 60;
    if (currentMin < session.closeMinutes) {
      openDt = new Date(year, month, day - 1, openH, openM, 0, 0);
      closeDt = new Date(year, month, day, closeH, closeM, 0, 0);
    } else {
      closeDt = new Date(year, month, day + 1, closeH, closeM, 0, 0);
    }
  }

  const isOpen = nyNow >= openDt && nyNow < closeDt;
  const remainingMs = isOpen ? closeDt - nyNow : openDt - nyNow;

  return {
    isOpen,
    remainingMs
  };
}

function renderSessions() {
  const realNow = new Date();
  const nyNow = getZonedNow("America/New_York");
  const dstInfo = getNYDstInfo(realNow);
  const upcomingDst = checkUpcomingDstChange(realNow);

  const clockNyEl = document.getElementById("clock-ny");
  const clockLocalEl = document.getElementById("clock-local");
  if (clockNyEl) clockNyEl.textContent = formatDateTo12h(nyNow, true);
  if (clockLocalEl) clockLocalEl.textContent = formatDateTo12h(realNow, true);

  const offsetMin = displayInNY ? 0 : dstInfo.nyToLocalMinutes;
  const tzTag = displayInNY ? `NY • ${dstInfo.abbr}` : "Local";

  const gridEl = document.getElementById("sessions-grid");
  if (!gridEl) return;

  const computedList = SESSIONS.map((s) => ({
    ...s,
    timing: computeSessionTiming(s, nyNow)
  }));

  gridEl.innerHTML = computedList
    .map((item) => {
      const { isOpen, remainingMs } = item.timing;
      const openFormatted = formatMinutesTo12h(item.openMinutes + offsetMin);
      const closeFormatted = formatMinutesTo12h(item.closeMinutes + offsetMin);

      return `
        <article class="session-card ${isOpen ? "is-open" : ""}">
          <div>
            <div class="session-top">
              <div>
                <h3 class="session-name">${item.name}</h3>
                <p class="session-role">${item.role}</p>
              </div>
              <span class="status-badge ${isOpen ? "open" : "closed"}">
                ${isOpen ? "● ABIERTA" : "● CERRADA"}
              </span>
            </div>

            <div class="countdown-box" style="margin-top: 1rem;">
              <div class="countdown-label">
                ${isOpen ? "Tiempo restante para que cierre" : "En cuánto tiempo abre"}
              </div>
              <div class="countdown-timer ${isOpen ? "open" : "closed"}">
                ${formatDuration(remainingMs)}
              </div>
            </div>
          </div>

          <div>
            <div class="schedule-meta">
              <div class="meta-cell">
                <span>Apertura (${tzTag})</span>
                <strong>${openFormatted}</strong>
              </div>
              <div class="meta-cell">
                <span>Cierre (${tzTag})</span>
                <strong>${closeFormatted}</strong>
              </div>
            </div>
            <p class="session-note" style="margin-top: 0.75rem;">${item.note}</p>
          </div>
        </article>
      `;
    })
    .join("");

  const openSessions = computedList.filter((c) => c.timing.isOpen);
  const summaryTitle = document.getElementById("summary-title");
  const summaryDesc = document.getElementById("summary-desc");
  const nextEventEl = document.getElementById("next-event-text");

  const diffHours = dstInfo.nyToLocalMinutes / 60;
  const diffLabel =
    diffHours === 0
      ? "Tu hora local coincide con NY"
      : diffHours > 0
      ? `Tu hora local va ${diffHours}h adelante de NY`
      : `Tu hora local va ${Math.abs(diffHours)}h atrás de NY`;

  const dstAlertText = upcomingDst
    ? ` ⚠️ Cambio de horario en NY en ${upcomingDst.daysAway} día(s) (${upcomingDst.dateStr}: ${upcomingDst.fromAbbr} → ${upcomingDst.toAbbr}).`
    : "";

  if (summaryTitle && summaryDesc) {
    if (openSessions.length > 0) {
      const names = openSessions.map((o) => o.name.split(" ")[0]).join(" + ");
      summaryTitle.textContent = `Sesiones activas ahora: ${names}`;
      summaryDesc.textContent = `NY está en ${dstInfo.abbr} (${diffLabel}). Vigila barridos e iFVG en XAUUSD.${dstAlertText}`;
    } else {
      summaryTitle.textContent = "Las tres sesiones principales están cerradas";
      summaryDesc.textContent = `NY está en ${dstInfo.abbr} (${diffLabel}). Prepara niveles PDH/PDL y rangos en XAUUSD.${dstAlertText}`;
    }
  }

  if (nextEventEl) {
    let soonest = null;
    computedList.forEach((c) => {
      const label = c.timing.isOpen
        ? `Cierra ${c.name.split(" ")[0]} en ${formatDuration(c.timing.remainingMs)}`
        : `Abre ${c.name.split(" ")[0]} en ${formatDuration(c.timing.remainingMs)}`;
      if (!soonest || c.timing.remainingMs < soonest.ms) {
        soonest = { ms: c.timing.remainingMs, text: label };
      }
    });
    if (soonest) nextEventEl.textContent = soonest.text;
  }
}

document.getElementById("btn-tz-ny")?.addEventListener("click", (e) => {
  displayInNY = true;
  e.target.classList.add("active");
  document.getElementById("btn-tz-local")?.classList.remove("active");
  renderSessions();
});

document.getElementById("btn-tz-local")?.addEventListener("click", (e) => {
  displayInNY = false;
  e.target.classList.add("active");
  document.getElementById("btn-tz-ny")?.classList.remove("active");
  renderSessions();
});

renderSessions();
setInterval(renderSessions, 1000);