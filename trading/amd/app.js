const TF_LIST = [
  { label: "M1", interval: "1min", tvInterval: "1" },
  { label: "M5", interval: "5min", tvInterval: "5" },
  { label: "M15", interval: "15min", tvInterval: "15" },
  { label: "M30", interval: "30min", tvInterval: "30" },
  { label: "H1", interval: "1h", tvInterval: "60" },
  { label: "H4", interval: "4h", tvInterval: "240" },
  { label: "1D", interval: "1day", tvInterval: "D" }
];

let soundEnabled = true;
let lastAlertKey = "NONE";
let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playEntrySound(direction = "BUY") {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = direction === "SELL" ? [660, 520, 390] : [523.25, 659.25, 783.99];
  const now = ctx.currentTime;

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now + i * 0.14);

    gain.gain.setValueAtTime(0.001, now + i * 0.14);
    gain.gain.exponentialRampToValueAtTime(0.18, now + i * 0.14 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.13);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.14);
    osc.stop(now + i * 0.14 + 0.14);
  });
}

document.getElementById("sound-toggle-btn")?.addEventListener("click", (e) => {
  soundEnabled = !soundEnabled;
  getAudioContext();
  e.target.textContent = soundEnabled ? "🔊 Sonido: ON" : "🔇 Sonido: OFF";
  e.target.className = soundEnabled ? "sound-on" : "sound-off";
});

document.getElementById("test-sound-btn")?.addEventListener("click", () => {
  const prevState = soundEnabled;
  soundEnabled = true;
  playEntrySound("BUY");
  soundEnabled = prevState;
});

function loadTradingView(tvInterval = "1") {
  const container = document.getElementById("tv_chart_container");
  if (!container) return;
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

document.querySelectorAll("#tf-buttons button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#tf-buttons button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    loadTradingView(btn.dataset.tf);
  });
});

function updateClock() {
  const clockEl = document.getElementById("ny-clock");
  if (!clockEl) return;
  const ny = new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
  clockEl.textContent = ny.toTimeString().split(" ")[0] + " NY";
}
setInterval(updateClock, 1000);
updateClock();

function generateFallbackCandles(count = 35, seedOffset = 0) {
  let price = 2740 + seedOffset;
  const candles = [];
  for (let i = 0; i < count; i++) {
    let move = Math.sin(i * 0.6 + seedOffset) * 2.2 + (i % 7 === 0 ? -1 : 1) * 1.4;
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
      const candles = data.values.reverse().map((v) => ({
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

  const rangeHigh = Math.max(...prevWindow.map((c) => c.high));
  const rangeLow = Math.min(...prevWindow.map((c) => c.low));
  const avgRange = recent.reduce((acc, c) => acc + (c.high - c.low), 0) / recent.length;
  const lastRange = last.high - last.low;

  const sweptLow = recent.some((c) => c.low < rangeLow && c.close > rangeLow);
  const sweptHigh = recent.some((c) => c.high > rangeHigh && c.close < rangeHigh);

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
    action = direction === "BUY" ? "BUSCAR BUY XAUUSD" : "BUSCAR SELL XAUUSD";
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
  }

  return { phase, phaseText, eventText, direction, action };
}

function updateGlobalDecision(results) {
  const m15 = results.find((r) => r.label === "M15") || results[0];
  const m5 = results.find((r) => r.label === "M5") || results[0];
  const h1 = results.find((r) => r.label === "H1") || results[0];

  const banner = document.getElementById("signal-banner");
  const actionEl = document.getElementById("signal-action");
  const reasonEl = document.getElementById("signal-reason");

  const signals = [m5?.direction, m15?.direction, h1?.direction];
  const hasBuy = signals.some((d) => d && d.startsWith("BUY"));
  const hasSell = signals.some((d) => d && d.startsWith("SELL"));

  if (hasBuy && !hasSell && (m5?.eventText.includes("iFVG") || m15?.eventText.includes("iFVG") || m5?.eventText.includes("Expansión"))) {
    if (banner) banner.className = "signal-banner buy";
    if (actionEl) actionEl.textContent = "🟢 XAUUSD ENTRAR → BUY (COMPRAS)";
    if (reasonEl) reasonEl.textContent = `Confirmación alcista en XAUUSD (M5: ${m5.eventText} | M15: ${m15.eventText} | H1: ${h1.phaseText}).`;
    const alertKey = `XAUUSD_BUY_${m5.eventText}_${m15.eventText}`;
    if (lastAlertKey !== alertKey) {
      lastAlertKey = alertKey;
      playEntrySound("BUY");
    }
  } else if (hasSell && !hasBuy && (m5?.eventText.includes("iFVG") || m15?.eventText.includes("iFVG") || m5?.eventText.includes("Expansión"))) {
    if (banner) banner.className = "signal-banner sell";
    if (actionEl) actionEl.textContent = "🔴 XAUUSD ENTRAR → SELL (VENTAS)";
    if (reasonEl) reasonEl.textContent = `Confirmación bajista en XAUUSD (M5: ${m5.eventText} | M15: ${m15.eventText} | H1: ${h1.phaseText}).`;
    const alertKey = `XAUUSD_SELL_${m5.eventText}_${m15.eventText}`;
    if (lastAlertKey !== alertKey) {
      lastAlertKey = alertKey;
      playEntrySound("SELL");
    }
  } else {
    lastAlertKey = "NONE";
    if (banner) banner.className = "signal-banner wait";
    if (actionEl) actionEl.textContent = "🔵 XAUUSD NO ENTRAR TODAVÍA → ESPERAR";
    if (reasonEl) reasonEl.textContent = `XAUUSD en M5 (${m5.phaseText} - ${m5.eventText}) y M15 (${m15.phaseText} - ${m15.eventText}). Espera barrido + iFVG.`;
  }
}

async function runScan() {
  const apiKey = document.getElementById("api-key-input")?.value.trim() || "";
  const tbody = document.getElementById("auto-table-body");
  if (tbody) tbody.innerHTML = "";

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

    if (tbody) {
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
  }

  const badge = document.getElementById("data-source-badge");
  if (badge) {
    badge.textContent = anyLive
      ? "🟢 XAUUSD en vivo (Twelve Data)"
      : "🟡 XAUUSD Simulación / Respaldo";
  }

  const lastScan = document.getElementById("last-scan");
  if (lastScan) lastScan.textContent = "Último escaneo: " + new Date().toLocaleTimeString();

  updateGlobalDecision(results);
}

document.getElementById("scan-btn")?.addEventListener("click", () => {
  getAudioContext();
  runScan();
});

loadTradingView("1");
runScan();
setInterval(runScan, 60000);