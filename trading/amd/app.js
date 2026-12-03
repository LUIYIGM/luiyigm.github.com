const TF_LIST = [
  { label: "M1", interval: "1min", tvInterval: "1" },
  { label: "M5", interval: "5min", tvInterval: "5" },
  { label: "M15", interval: "15min", tvInterval: "15" },
  { label: "M30", interval: "30min", tvInterval: "30" },
  { label: "H1", interval: "1h", tvInterval: "60" },
  { label: "H4", interval: "4h", tvInterval: "240" },
  { label: "1D", interval: "1day", tvInterval: "D" }
];

// Cargar Gráfico en Vivo de TradingView para XAUUSD
function loadTradingView(tvInterval = "1") {
  const container = document.getElementById("tv_chart_container");
  container.innerHTML = "";
  if (typeof TradingView === "undefined") return;

  new TradingView.widget({
    autosize: true,
    symbol: "OANDA:XAUUSD",
    interval: tvInterval,
    timezone: "America/New_York",
    theme: "dark",
    style: "1",
    locale: "es",
    toolbar_bg: "#111827",
    enable_publishing: false,
    hide_side_toolbar: false,
    allow_symbol_change: true,
    container_id: "tv_chart_container"
  });
}

document.querySelectorAll("#tf-buttons button").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#tf-buttons button").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    loadTradingView(btn.dataset.tf);
  });
});

// Reloj NY
function updateClock() {
  const ny = new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
  document.getElementById("ny-clock").textContent = ny.toTimeString().split(" ")[0] + " NY";
}
setInterval(updateClock, 1000);
updateClock();

// Genera velas de respaldo si no hay API key o falla la conexión
function generateFallbackCandles(count = 35, seedOffset = 0) {
  let price = 2740 + seedOffset;
  const candles = [];
  for (let i = 0; i < count; i++) {
    let move = (Math.sin(i * 0.6 + seedOffset) * 2.2) + ((i % 7 === 0 ? -1 : 1) * 1.4);
    if (i === count - 5) move = -9.5;
    if (i === count - 3) move = 11.0;
    if (i === count - 2) move = -2.5;
    if (i === count - 1) move = 6.5;

    const open = price;
    const close = +(open + move).toFixed(2);
    const high = +(Math.max(open, close) + Math.abs(move) * 0.35 + 1.1).toFixed(2);
    const low = +(Math.min(open, close) - Math.abs(move) * 0.35 - 1.1).toFixed(2);
    candles.push({ open, high, low, close });
    price = close;
  }
  return candles;
}

async function fetchCandles(interval, apiKey, idx) {
  if (!apiKey) return { candles: generateFallbackCandles(35, idx * 3), live: false };
  try {
    const url = `https://api.twelvedata.com/time_series?symbol=XAU/USD&interval=${interval}&outputsize=35&apikey=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.status === "ok" && Array.isArray(data.values)) {
      const candles = data.values.reverse().map(v => ({
        open: parseFloat(v.open),
        high: parseFloat(v.high),
        low: parseFloat(v.low),
        close: parseFloat(v.close)
      }));
      return { candles, live: true };
    }
  } catch (_) {}
  return { candles: generateFallbackCandles(35, idx * 3), live: false };
}

function analyzeCandles(candles) {
  const n = candles.length;
  const recent = candles.slice(-12);
  const prevWindow = candles.slice(-18, -3);
  const last = candles[n - 1];
  const prev = candles[n - 2];
  const prev2 = candles[n - 3];

  const rangeHigh = Math.max(...prevWindow.map(c => c.high));
  const rangeLow = Math.min(...prevWindow.map(c => c.low));
  const avgRange = recent.reduce((acc, c) => acc + (c.high - c.low), 0) / recent.length;
  const lastRange = last.high - last.low;

  const sweptLow = recent.some(c => c.low < rangeLow && c.close > rangeLow);
  const sweptHigh = recent.some(c => c.high > rangeHigh && c.close < rangeHigh);

  const bullishIFVG = prev2.close < prev2.open && last.close > last.open && last.close > prev.high;
  const bearishIFVG = prev2.close > prev2.open && last.close < last.open && last.close < prev.low;

  let phase = "A";
  let phaseText = "Acumulación (A)";
  let eventText = "Rango / Consolidación";
  let direction = "NEUTRAL";
  let action = "ESPERAR";

  if (lastRange > avgRange * 1.45 && (bullishIFVG || bearishIFVG)) {
    phase = "D";
    phaseText = "Distribución (D)";
    eventText = "Expansión hacia DOL";
    direction = bullishIFVG ? "BUY" : "SELL";
    action = direction === "BUY" ? "BUSCAR BUY" : "BUSCAR SELL";
  } else if (bullishIFVG || bearishIFVG) {
    phase = "D";
    phaseText = "Distribución (D)";
    eventText = "iFVG Confirmado";
    direction = bullishIFVG ? "BUY" : "SELL";
    action = direction === "BUY" ? "ENTRAR BUY (Retesteo iFVG)" : "ENTRAR SELL (Retesteo iFVG)";
  } else if (sweptLow || sweptHigh) {
    phase = "M";
    phaseText = "Manipulación (M)";
    eventText = "Barrido de Liquidez";
    direction = sweptLow ? "BUY (potencial)" : "SELL (potencial)";
    action = "NO ENTRAR AÚN (Esperar iFVG)";
  } else {
    phase = "A";
    phaseText = "Acumulación (A)";
    eventText = "Construyendo Liquidez";
    direction = "NEUTRAL";
    action = "NO ENTRAR (Rango)";
  }

  return { phase, phaseText, eventText, direction, action };
}

function updateGlobalDecision(results) {
  const m15 = results.find(r => r.label === "M15");
  const m5 = results.find(r => r.label === "M5");
  const h1 = results.find(r => r.label === "H1");

  const banner = document.getElementById("signal-banner");
  const actionEl = document.getElementById("signal-action");
  const reasonEl = document.getElementById("signal-reason");

  const signals = [m5?.direction, m15?.direction, h1?.direction];
  const hasBuy = signals.some(d => d && d.startsWith("BUY"));
  const hasSell = signals.some(d => d && d.startsWith("SELL"));

  if (hasBuy && !hasSell && (m5?.eventText.includes("iFVG") || m15?.eventText.includes("iFVG") || m5?.eventText.includes("Expansión"))) {
    banner.className = "signal-banner buy";
    actionEl.textContent = "🟢 SÍ PUEDES ENTRAR → BUY (COMPRAS)";
    reasonEl.textContent = `Confirmación alcista en ejecución (M5: ${m5.eventText} | M15: ${m15.eventText} | H1: ${h1.phaseText}).`;
  } else if (hasSell && !hasBuy && (m5?.eventText.includes("iFVG") || m15?.eventText.includes("iFVG") || m5?.eventText.includes("Expansión"))) {
    banner.className = "signal-banner sell";
    actionEl.textContent = "🔴 SÍ PUEDES ENTRAR → SELL (VENTAS)";
    reasonEl.textContent = `Confirmación bajista en ejecución (M5: ${m5.eventText} | M15: ${m15.eventText} | H1: ${h1.phaseText}).`;
  } else {
    banner.className = "signal-banner wait";
    actionEl.textContent = "🔵 NO ENTRAR TODAVÍA → ESPERAR";
    reasonEl.textContent = `Estado actual en M5 (${m5.phaseText} - ${m5.eventText}) y M15 (${m15.phaseText} - ${m15.eventText}). Espera barrido + cierre con iFVG.`;
  }
}

async function runScan() {
  const apiKey = document.getElementById("api-key-input").value.trim();
  const tbody = document.getElementById("auto-table-body");
  tbody.innerHTML = "";

  let anyLive = false;
  const results = [];

  for (let i = 0; i < TF_LIST.length; i++) {
    const tf = TF_LIST[i];
    const { candles, live } = await fetchCandles(tf.interval, apiKey, i);
    if (live) anyLive = true;

    const analysis = analyzeCandles(candles);
    results.push({ label: tf.label, ...analysis });

    const dirClass = analysis.direction.startsWith("BUY")
      ? "dir-buy"
      : analysis.direction.startsWith("SELL")
      ? "dir-sell"
      : "dir-none";

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${tf.label}</strong></td>
      <td><span class="pill p-${analysis.phase}">${analysis.phaseText}</span></td>
      <td>${analysis.eventText}</td>
      <td class="${dirClass}">${analysis.direction}</td>
      <td><strong>${analysis.action}</strong></td>
    `;
    tbody.appendChild(tr);
  }

  document.getElementById("data-source-badge").textContent = anyLive
    ? "🟢 Datos en vivo (Twelve Data)"
    : "🟡 Modo Simulación / Respaldo (sin API Key)";

  document.getElementById("last-scan").textContent = "Último escaneo: " + new Date().toLocaleTimeString();
  updateGlobalDecision(results);
}

document.getElementById("scan-btn").addEventListener("click", runScan);
loadTradingView("1");
runScan();
setInterval(runScan, 60000);