const criteria = [
  {
    id: 1,
    text: "XAUUSD: Sesgo H4 / H1 definido hacia un Draw on Liquidity (PDH, PDL o máximo/mínimo swing)",
    required: true,
    weight: 15
  },
  {
    id: 2,
    text: "Oro dentro de Killzone válida (London KZ 02:00–05:00 NY o NY AM KZ 08:00–11:00 NY)",
    required: true,
    weight: 15
  },
  {
    id: 3,
    text: "Acumulación previa marcada en XAUUSD (rango asiático o consolidación con Equal Highs/Lows)",
    required: false,
    weight: 10
  },
  {
    id: 4,
    text: "Barrido de liquidez confirmado en XAUUSD (mecha/impulso sobre Asia H/L, PDH/PDL o Equal H/L)",
    required: true,
    weight: 25
  },
  {
    id: 5,
    text: "Cierre de cuerpo invalidando el último FVG contrario de la manipulación (iFVG en M5 / M1)",
    required: true,
    weight: 25
  },
  {
    id: 6,
    text: "Confluencia extra en Oro (zona Discount/Premium o impulso de distribución activo)",
    required: false,
    weight: 10
  }
];

const container = document.getElementById("checklist-container");
let manualOverride = false;
let lastDetectedDirection = null;

function updateClockAndKillzone() {
  const ny = new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
  const h = ny.getHours();

  const clockEl = document.getElementById("ny-clock");
  const kzEl = document.getElementById("kz-status");

  if (clockEl) {
    clockEl.textContent = ny.toTimeString().split(" ")[0];
  }

  if (kzEl) {
    if (h >= 20 || h < 0) kzEl.textContent = "Asia (Acumulación)";
    else if (h >= 2 && h < 5) kzEl.textContent = "London KZ (Activa)";
    else if (h >= 8 && h < 11) kzEl.textContent = "NY AM KZ (Activa)";
    else if (h >= 13 && h < 16) kzEl.textContent = "NY PM (Activa)";
    else kzEl.textContent = "Fuera de KZ";
  }

  return (h >= 2 && h < 5) || (h >= 8 && h < 11) || (h >= 13 && h < 16);
}

setInterval(updateClockAndKillzone, 1000);

function generateFallbackCandles(count = 40, seed = 0) {
  let price = 2745 + seed * 2;
  const candles = [];
  for (let i = 0; i < count; i++) {
    let move = Math.sin(i * 0.55 + seed) * 2.1 + (i % 6 === 0 ? -1.8 : 1.3);
    if (i === count - 6) move = -9.2;
    if (i === count - 4) move = 11.2;
    if (i === count - 2) move = -2.1;
    if (i === count - 1) move = 5.8;

    const open = price;
    const close = +(open + move).toFixed(2);
    const high = +(Math.max(open, close) + Math.abs(move) * 0.3 + 0.9).toFixed(2);
    const low = +(Math.min(open, close) - Math.abs(move) * 0.3 - 0.9).toFixed(2);
    candles.push({ open, high, low, close });
    price = close;
  }
  return candles;
}

async function fetchXAUUSD(interval, apiKey, idx) {
  if (!apiKey) return { candles: generateFallbackCandles(40, idx), live: false };
  try {
    const url = `https://api.twelvedata.com/time_series?symbol=XAU/USD&interval=${interval}&outputsize=40&apikey=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.status === "ok" && Array.isArray(data.values)) {
      const candles = data.values.reverse().map((v) => ({
        open: parseFloat(v.open),
        high: parseFloat(v.high),
        low: parseFloat(v.low),
        close: parseFloat(v.close)
      }));
      return { candles, live: true };
    }
  } catch (_) {}
  return { candles: generateFallbackCandles(40, idx), live: false };
}

function detectXAUUSDConfluences(h1Candles, m5Candles) {
  const n5 = m5Candles.length;
  const last5 = m5Candles[n5 - 1];
  const prev5 = m5Candles[n5 - 2];
  const prev2_5 = m5Candles[n5 - 3];
  const recent5 = m5Candles.slice(-14);
  const range5 = m5Candles.slice(-24, -4);

  const rangeHigh5 = Math.max(...range5.map((c) => c.high));
  const rangeLow5 = Math.min(...range5.map((c) => c.low));
  const mid5 = (rangeHigh5 + rangeLow5) / 2;

  const lastH1 = h1Candles[h1Candles.length - 1];
  const prevH1 = h1Candles[h1Candles.length - 2];
  const htfBiasDefined = Boolean(lastH1 && prevH1 && Math.abs(lastH1.close - prevH1.close) > 0.5);
  const dir = lastH1 && lastH1.close >= prevH1.close ? "BUY" : "SELL";

  const inKillzone = updateClockAndKillzone();

  const rangeSpan = rangeHigh5 - rangeLow5;
  const recentSpan = Math.max(...recent5.map((c) => c.high)) - Math.min(...recent5.map((c) => c.low));
  const hasAccumulation = rangeSpan > 0 && recentSpan <= rangeSpan * 1.15;

  const sweptLow = recent5.some((c) => c.low < rangeLow5 && c.close > rangeLow5);
  const sweptHigh = recent5.some((c) => c.high > rangeHigh5 && c.close < rangeHigh5);
  const hasSweep = sweptLow || sweptHigh;

  const bullIFVG = prev2_5.close < prev2_5.open && last5.close > last5.open && last5.close > prev5.high;
  const bearIFVG = prev2_5.close > prev2_5.open && last5.close < last5.open && last5.close < prev5.low;
  const hasIFVG = bullIFVG || bearIFVG;

  const extraConfluence =
    (dir === "BUY" && last5.close <= mid5) ||
    (dir === "SELL" && last5.close >= mid5) ||
    Math.abs(last5.close - last5.open) > 4;

  return {
    1: htfBiasDefined,
    2: inKillzone,
    3: hasAccumulation,
    4: hasSweep,
    5: hasIFVG,
    6: extraConfluence,
    direction: hasIFVG ? (bullIFVG ? "BUY" : "SELL") : dir
  };
}

function syncCardStyles() {
  container?.querySelectorAll(".check-item").forEach((label) => {
    const cb = label.querySelector("input[type='checkbox']");
    label.classList.toggle("checked", Boolean(cb?.checked));
  });
}

function renderChecklist() {
  if (!container) return;
  container.innerHTML = "";

  criteria.forEach((item) => {
    const label = document.createElement("label");
    label.className = "check-item";
    label.innerHTML = `
      <input type="checkbox" data-id="${item.id}" data-req="${item.required}" data-weight="${item.weight}">
      <div class="check-body">
        <strong>${item.text}</strong>
        <span class="${item.required ? "tag-req" : "tag-opt"}">${item.required ? "OBLIGATORIO XAUUSD" : "CONFLUENCIA EXTRA"}</span>
      </div>
    `;
    container.appendChild(label);
  });

  container.querySelectorAll("input[type='checkbox']").forEach((cb) => {
    cb.addEventListener("change", () => {
      manualOverride = true;
      const badge = document.getElementById("auto-mode-badge");
      if (badge) badge.textContent = "✏️ Modo manual activo (pulsa Evaluar XAUUSD para sincronizar)";
      evaluateSetup(lastDetectedDirection);
    });
  });

  evaluateSetup();
}

function evaluateSetup(directionHint = null) {
  if (!container) return;
  syncCardStyles();

  const checkboxes = Array.from(container.querySelectorAll("input[type='checkbox']"));
  let totalScore = 0;
  let checkedCount = 0;
  let allRequiredMet = true;

  checkboxes.forEach((cb) => {
    if (cb.checked) {
      totalScore += Number(cb.dataset.weight || 0);
      checkedCount += 1;
    } else if (cb.dataset.req === "true") {
      allRequiredMet = false;
    }
  });

  const progressBar = document.getElementById("progress-bar");
  const scoreText = document.getElementById("score-text");
  const countText = document.getElementById("criteria-count");
  const verdict = document.getElementById("verdict-box");

  if (progressBar) progressBar.style.width = `${totalScore}%`;
  if (scoreText) scoreText.textContent = `Probabilidad del Setup XAUUSD: ${totalScore}%`;
  if (countText) countText.textContent = `${checkedCount} / ${checkboxes.length} criterios activos`;

  if (verdict) {
    if (allRequiredMet) {
      const dirLabel = directionHint ? ` → ${directionHint}` : "";
      verdict.className = "verdict ready";
      verdict.textContent = `✅ PROTOCOLO XAUUSD APROBADO (${totalScore}%)${dirLabel}: Ejecuta en retesteo del iFVG con SL tras mecha.`;
    } else {
      verdict.className = "verdict blocked";
      verdict.textContent = "⛔ PROTOCOLO XAUUSD BLOQUEADO: Faltan criterios obligatorios de Barrido, iFVG o Killzone.";
    }
  }
}

async function runAutoProtocol() {
  const apiKey = document.getElementById("xau-api-key")?.value.trim() || "";
  const badge = document.getElementById("auto-mode-badge");
  if (badge) badge.textContent = "⏳ Escaneando velas XAUUSD (H1 y M5)...";

  const [h1Res, m5Res] = await Promise.all([
    fetchXAUUSD("1h", apiKey, 1),
    fetchXAUUSD("5min", apiKey, 2)
  ]);

  const detected = detectXAUUSDConfluences(h1Res.candles, m5Res.candles);
  lastDetectedDirection = detected.direction;

  container?.querySelectorAll("input[type='checkbox']").forEach((cb) => {
    const id = Number(cb.dataset.id);
    cb.checked = Boolean(detected[id]);
  });

  if (badge) {
    badge.textContent = m5Res.live
      ? `🟢 XAUUSD en vivo (${new Date().toLocaleTimeString()})`
      : `🟡 XAUUSD Respaldo / Simulación (${new Date().toLocaleTimeString()})`;
  }

  const biasEl = document.getElementById("auto-bias-readout");
  if (biasEl) {
    biasEl.textContent = `Dirección: ${detected.direction}`;
  }

  evaluateSetup(detected.direction);
}

document.getElementById("auto-scan-btn")?.addEventListener("click", () => {
  manualOverride = false;
  runAutoProtocol();
});

document.getElementById("reset-btn")?.addEventListener("click", () => {
  manualOverride = true;
  container?.querySelectorAll("input[type='checkbox']").forEach((cb) => {
    cb.checked = false;
  });
  const badge = document.getElementById("auto-mode-badge");
  if (badge) badge.textContent = "✏️ Modo manual reiniciado";
  evaluateSetup(lastDetectedDirection);
});

updateClockAndKillzone();
renderChecklist();
runAutoProtocol();
setInterval(() => {
  if (!manualOverride) runAutoProtocol();
}, 60000);