const TF_LIST = [
  { label: "M1", interval: "1min", tv: "1" },
  { label: "M5", interval: "5min", tv: "5" },
  { label: "M15", interval: "15min", tv: "15" },
  { label: "M30", interval: "30min", tv: "30" },
  { label: "H1", interval: "1h", tv: "60" },
  { label: "H4", interval: "4h", tv: "240" },
  { label: "1D", interval: "1day", tv: "D" }
];

let soundEnabled = true;
let lastAlertKey = "NONE";
let audioCtx = null;
let latestTradePlan = null;

function unlockAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
}

function playAlertTone(type = "BUY") {
  if (!soundEnabled) return;
  unlockAudio();
  if (!audioCtx) return;

  const freqs = type === "SELL" ? [659.25, 523.25, 392.0] : [523.25, 659.25, 880.0];
  const now = audioCtx.currentTime;

  freqs.forEach((f, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(f, now + idx * 0.14);

    gain.gain.setValueAtTime(0.001, now + idx * 0.14);
    gain.gain.exponentialRampToValueAtTime(0.2, now + idx * 0.14 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.13);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now + idx * 0.14);
    osc.stop(now + idx * 0.14 + 0.14);
  });
}

document.getElementById("sound-btn")?.addEventListener("click", (e) => {
  soundEnabled = !soundEnabled;
  unlockAudio();
  e.target.textContent = soundEnabled ? "🔊 Sonido: ON" : "🔇 Sonido: OFF";
  e.target.className = soundEnabled ? "btn-sound on" : "btn-sound off";
});

document.getElementById("test-sound-btn")?.addEventListener("click", () => {
  const prev = soundEnabled;
  soundEnabled = true;
  playAlertTone("BUY");
  soundEnabled = prev;
});

function loadTradingView(tvInterval = "1") {
  const box = document.getElementById("tv_chart");
  if (!box) return;
  box.innerHTML = "";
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
    container_id: "tv_chart"
  });
}

document.querySelectorAll("#tf-tabs button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#tf-tabs button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    loadTradingView(btn.dataset.tf);
  });
});

function getNYInfo() {
  const ny = new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
  const h = ny.getHours();
  const clockEl = document.getElementById("ny-clock");
  if (clockEl) clockEl.textContent = ny.toTimeString().split(" ")[0] + " NY";

  let kzName = "Fuera de Killzone XAUUSD";
  let isKillzone = false;

  if (h >= 20 || h < 0) {
    kzName = "Asia Session XAUUSD (Acumulación)";
  } else if (h >= 2 && h < 5) {
    kzName = "London Killzone XAUUSD (Manipulación)";
    isKillzone = true;
  } else if (h >= 8 && h < 11) {
    kzName = "NY AM Killzone XAUUSD (Ventana Clave)";
    isKillzone = true;
  } else if (h >= 13 && h < 16) {
    kzName = "NY PM Session XAUUSD (Distribución)";
    isKillzone = true;
  }

  const kzPill = document.getElementById("kz-pill");
  if (kzPill) kzPill.textContent = kzName;

  return { ny, h, kzName, isKillzone };
}
setInterval(getNYInfo, 1000);
getNYInfo();

function generateFallbackCandles(count = 40, seed = 0) {
  let price = 2745 + seed * 1.5;
  const candles = [];
  for (let i = 0; i < count; i++) {
    let move = Math.sin(i * 0.55 + seed) * 2.1 + (i % 6 === 0 ? -1.8 : 1.3);
    if (i === count - 6) move = -8.8;
    if (i === count - 4) move = 10.5;
    if (i === count - 2) move = -2.2;
    if (i === count - 1) move = 5.4;

    const open = price;
    const close = +(open + move).toFixed(2);
    const high = +(Math.max(open, close) + Math.abs(move) * 0.3 + 0.9).toFixed(2);
    const low = +(Math.min(open, close) - Math.abs(move) * 0.3 - 0.9).toFixed(2);
    candles.push({ open, high, low, close });
    price = close;
  }
  return candles;
}

async function fetchCandles(interval, apiKey, idx) {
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

function analyzeTimeframe(tfLabel, candles) {
  const n = candles.length;
  const last = candles[n - 1];
  const prev = candles[n - 2];
  const prev2 = candles[n - 3];
  const recent = candles.slice(-12);
  const priorRange = candles.slice(-22, -4);

  const rangeHigh = Math.max(...priorRange.map((c) => c.high));
  const rangeLow = Math.min(...priorRange.map((c) => c.low));
  const midRange = (rangeHigh + rangeLow) / 2;
  const zoneLabel = last.close >= midRange ? "Premium (Caro)" : "Discount (Barato)";

  const avgBody = recent.reduce((acc, c) => acc + Math.abs(c.close - c.open), 0) / recent.length;
  const lastBody = Math.abs(last.close - last.open);

  const sweptLowCandle = recent.find((c) => c.low < rangeLow && c.close > rangeLow);
  const sweptHighCandle = recent.find((c) => c.high > rangeHigh && c.close < rangeHigh);

  const bullIFVG = prev2.close < prev2.open && last.close > last.open && last.close > prev.high;
  const bearIFVG = prev2.close > prev2.open && last.close < last.open && last.close < prev.low;
  const bullBOS = last.close > rangeHigh;
  const bearBOS = last.close < rangeLow;

  let phase = "A";
  let phaseName = "Acumulación (A)";
  let pattern = "Rango / Equal Highs-Lows XAUUSD";
  let bias = "NEUTRAL";
  let statusReason = "No entrar en XAUUSD: precio en acumulación sin barrido previo.";
  let tradeSetup = null;

  if ((bullIFVG || bullBOS) && lastBody > avgBody * 1.1) {
    phase = "D";
    phaseName = "Distribución (D)";
    pattern = bullIFVG ? "Barrido SSL + iFVG Alcista + MSS" : "Expansión BOS hacia DOL Alcista";
    bias = "BUY";
    statusReason = "Gatillo BUY en XAUUSD: cierre de cuerpo tras barrido confirmando distribución alcista.";

    const entryPrice = +((prev.high + prev.low) / 2).toFixed(2);
    const slPrice = +(sweptLowCandle ? sweptLowCandle.low - 1.2 : Math.min(prev.low, prev2.low) - 1.5).toFixed(2);
    const riskDist = Math.max(entryPrice - slPrice, 1.5);
    tradeSetup = {
      dir: "BUY",
      entry: entryPrice,
      sl: slPrice,
      tp1: +(entryPrice + riskDist * 2).toFixed(2),
      tp2: +(entryPrice + riskDist * 3).toFixed(2),
      riskDist
    };
  } else if ((bearIFVG || bearBOS) && lastBody > avgBody * 1.1) {
    phase = "D";
    phaseName = "Distribución (D)";
    pattern = bearIFVG ? "Barrido BSL + iFVG Bajista + MSS" : "Expansión BOS hacia DOL Bajista";
    bias = "SELL";
    statusReason = "Gatillo SELL en XAUUSD: cierre de cuerpo tras barrido confirmando distribución bajista.";

    const entryPrice = +((prev.high + prev.low) / 2).toFixed(2);
    const slPrice = +(sweptHighCandle ? sweptHighCandle.high + 1.2 : Math.max(prev.high, prev2.high) + 1.5).toFixed(2);
    const riskDist = Math.max(slPrice - entryPrice, 1.5);
    tradeSetup = {
      dir: "SELL",
      entry: entryPrice,
      sl: slPrice,
      tp1: +(entryPrice - riskDist * 2).toFixed(2),
      tp2: +(entryPrice - riskDist * 3).toFixed(2),
      riskDist
    };
  } else if (sweptLowCandle || sweptHighCandle) {
    phase = "M";
    phaseName = "Manipulación (M)";
    pattern = sweptLowCandle ? "Barrido Liquidez Inferior (SSL)" : "Barrido Liquidez Superior (BSL)";
    bias = sweptLowCandle ? "BUY (en formación)" : "SELL (en formación)";
    statusReason = "NO ENTRAR AÚN en XAUUSD: barrido activo, falta cierre de cuerpo que cree iFVG.";
  }

  return {
    tfLabel,
    lastClose: last.close,
    phase,
    phaseName,
    pattern,
    zoneLabel,
    bias,
    statusReason,
    tradeSetup
  };
}

function renderTradePlan(setup, m5, m15, h1) {
  latestTradePlan = setup;
  const bal = parseFloat(document.getElementById("acc-balance")?.value) || 10000;
  const riskPct = parseFloat(document.getElementById("acc-risk")?.value) || 1;
  const riskUsd = bal * (riskPct / 100);

  const patternsUl = document.getElementById("patterns-list");
  if (patternsUl) {
    patternsUl.innerHTML = `
      <li><strong>XAUUSD H1:</strong> ${h1.phaseName} — ${h1.pattern} (${h1.zoneLabel})</li>
      <li><strong>XAUUSD M15:</strong> ${m15.phaseName} — ${m15.pattern}</li>
      <li><strong>XAUUSD M5:</strong> ${m5.phaseName} — ${m5.pattern}</li>
    `;
  }

  const dirEl = document.getElementById("lv-dir");
  const lotsEl = document.getElementById("lv-lots");
  const entryEl = document.getElementById("lv-entry");
  const slEl = document.getElementById("lv-sl");
  const tp1El = document.getElementById("lv-tp1");
  const tp2El = document.getElementById("lv-tp2");

  if (!setup) {
    if (dirEl) {
      dirEl.textContent = "ESPERAR GATILLO";
      dirEl.className = "";
    }
    if (lotsEl) lotsEl.textContent = "0.00 lotes XAUUSD";
    if (entryEl) entryEl.textContent = "Sin confirmación";
    if (slEl) slEl.textContent = "--";
    if (tp1El) tp1El.textContent = "--";
    if (tp2El) tp2El.textContent = "--";
    return;
  }

  const lots = riskUsd / (setup.riskDist * 100);

  if (dirEl) {
    dirEl.textContent = setup.dir === "BUY" ? "🟢 XAUUSD BUY" : "🔴 XAUUSD SELL";
    dirEl.className = setup.dir === "BUY" ? "text-green" : "text-red";
  }
  if (lotsEl) lotsEl.textContent = `${lots.toFixed(2)} lotes ($${riskUsd.toFixed(0)} riesgo)`;
  if (entryEl) entryEl.textContent = setup.entry.toFixed(2);
  if (slEl) slEl.textContent = setup.sl.toFixed(2);
  if (tp1El) tp1El.textContent = setup.tp1.toFixed(2);
  if (tp2El) tp2El.textContent = setup.tp2.toFixed(2);
}

function evaluateGlobalDecision(results, nyInfo) {
  const m5 = results.find((r) => r.tfLabel === "M5") || results[0];
  const m15 = results.find((r) => r.tfLabel === "M15") || results[0];
  const h1 = results.find((r) => r.tfLabel === "H1") || results[0];

  const card = document.getElementById("decision-card");
  const title = document.getElementById("decision-title");
  const what = document.getElementById("decision-what");
  const why = document.getElementById("decision-why");
  const priceLive = document.getElementById("price-live");

  if (priceLive) {
    priceLive.textContent = `XAUUSD ref: $${m5.lastClose.toFixed(2)}`;
  }

  const activeSetup = m5.tradeSetup || m15.tradeSetup;
  const alignedBuy = m5.bias.startsWith("BUY") && (m15.bias.startsWith("BUY") || h1.bias.startsWith("BUY"));
  const alignedSell = m5.bias.startsWith("SELL") && (m15.bias.startsWith("SELL") || h1.bias.startsWith("SELL"));

  if (activeSetup && (alignedBuy || alignedSell)) {
    const dir = activeSetup.dir;
    if (card) card.className = `decision-card ${dir === "BUY" ? "buy" : "sell"}`;
    if (title) {
      title.textContent = dir === "BUY"
        ? "🟢 XAUUSD SEÑAL CONFIRMADA: BUY (COMPRAS)"
        : "🔴 XAUUSD SEÑAL CONFIRMADA: SELL (VENTAS)";
    }
    if (what) {
      what.innerHTML = `<strong>Qué está pasando en XAUUSD:</strong> Barrido completado + <strong>${m5.pattern}</strong> en M5 alineado con ${m15.phaseName} en M15 y ${h1.phaseName} en H1.`;
    }
    if (why) {
      why.innerHTML = `<strong>Por qué SÍ entrar en XAUUSD:</strong> Cierre de cuerpo con iFVG/MSS y estructura alineada. Entrada en <strong>${activeSetup.entry.toFixed(2)}</strong> y SL en <strong>${activeSetup.sl.toFixed(2)}</strong>.${!nyInfo.isKillzone ? " <em>(Fuera de Killzone: opera con menor riesgo).</em>" : ""}`;
    }

    renderTradePlan(activeSetup, m5, m15, h1);

    const alertKey = `XAUUSD_${dir}_${activeSetup.entry}`;
    if (lastAlertKey !== alertKey) {
      lastAlertKey = alertKey;
      playAlertTone(dir);
    }
  } else {
    lastAlertKey = "NONE";
    if (card) card.className = "decision-card wait";
    if (title) title.textContent = "🔵 XAUUSD NO ENTRAR TODAVÍA — ESPERAR";
    if (what) {
      what.innerHTML = `<strong>Qué está pasando en XAUUSD:</strong> M5 está en <strong>${m5.phaseName}</strong> (${m5.pattern}), M15 en <strong>${m15.phaseName}</strong> y H1 en <strong>${h1.phaseName}</strong>.`;
    }

    let reason = "";
    if (m5.phase === "M" || m15.phase === "M") {
      reason = "XAUUSD está barriendo liquidez (Manipulación), pero aún no cierra con cuerpo invalidando el FVG contrario (iFVG).";
    } else if (m5.phase === "A" && m15.phase === "A") {
      reason = "XAUUSD está en Acumulación (rango); entrar dentro de la caja expone a barridos sin dirección confirmada.";
    } else {
      reason = "Falta confirmación de iFVG o alineación entre temporalidades en XAUUSD.";
    }

    if (why) why.innerHTML = `<strong>Por qué NO entrar ahora en XAUUSD:</strong> ${reason}`;
    renderTradePlan(null, m5, m15, h1);
  }
}

async function runFullScan() {
  const apiKey = document.getElementById("api-key-input")?.value.trim() || "";
  const tbody = document.getElementById("matrix-body");
  if (tbody) tbody.innerHTML = "";

  let anyLive = false;
  const results = [];

  for (let i = 0; i < TF_LIST.length; i++) {
    const tf = TF_LIST[i];
    const { candles, live } = await fetchCandles(tf.interval, apiKey, i);
    if (live) anyLive = true;

    const analysis = analyzeTimeframe(tf.label, candles);
    results.push(analysis);

    const dirClass = analysis.bias.startsWith("BUY")
      ? "dir-buy"
      : analysis.bias.startsWith("SELL")
      ? "dir-sell"
      : "dir-none";

    if (tbody) {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${tf.label}</strong></td>
        <td><span class="pill p-${analysis.phase}">${analysis.phaseName}</span></td>
        <td>${analysis.pattern}</td>
        <td>${analysis.zoneLabel}</td>
        <td class="${dirClass}">${analysis.bias}</td>
        <td>${analysis.statusReason}</td>
      `;
      tbody.appendChild(tr);
    }
  }

  const badge = document.getElementById("source-badge");
  if (badge) {
    badge.textContent = anyLive
      ? "🟢 XAUUSD en vivo (Twelve Data)"
      : "🟡 XAUUSD Simulación / Respaldo";
  }

  const scanTime = document.getElementById("scan-time");
  if (scanTime) {
    scanTime.textContent = `Actualizado: ${new Date().toLocaleTimeString()}`;
  }

  evaluateGlobalDecision(results, getNYInfo());
}

document.getElementById("scan-btn")?.addEventListener("click", () => {
  unlockAudio();
  runFullScan();
});

["acc-balance", "acc-risk"].forEach((id) => {
  document.getElementById(id)?.addEventListener("input", () => {
    if (latestTradePlan) runFullScan();
  });
});

loadTradingView("1");
runFullScan();
setInterval(runFullScan, 60000);