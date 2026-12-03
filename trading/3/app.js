const canvas = document.getElementById("chartCanvas");
const ctx = canvas ? canvas.getContext("2d") : null;

const scenarios = [
  {
    name: "XAUUSD Escenario 1: Barrido SSL (2735) + iFVG Alcista",
    liquidityLabel: "XAUUSD Asia Low / Equal Lows (190)",
    liquidityPrice: 190,
    fvgTop: 192,
    fvgBottom: 184,
    fvgBullStep: 6,
    fvgShowStep: 5,
    candles: [
      { o: 200, h: 215, l: 190, c: 210, msg: "1. ACUMULACIÓN XAUUSD (Asia): Rango inicial del Oro con mínimos en 190." },
      { o: 210, h: 218, l: 195, c: 198, msg: "2. ACUMULACIÓN: Oro consolida creando liquidez vendedora bajo mínimos." },
      { o: 198, h: 212, l: 192, c: 205, msg: "3. ACUMULACIÓN: Rebote desde 192; se perfila techo de FVG bajista (192)." },
      { o: 205, h: 207, l: 175, c: 180, msg: "4. MANIPULACIÓN (Judas Swing): Oro barre 190 y deja imbalance bajista." },
      { o: 180, h: 184, l: 162, c: 168, msg: "5. BARRIDO COMPLETO: Toca zona de demanda (162). FVG bajista entre 184 y 192." },
      { o: 168, h: 196, l: 166, c: 194, msg: "6. ¡iFVG ALCISTA XAUUSD!: Vela cierra con cuerpo sobre 192, invalidando el FVG bajista." },
      { o: 194, h: 195, l: 186, c: 191, msg: "7. RETESTEO AL iFVG: Oro retrocede al iFVG. Entrada BUY con SL detrás de la mecha del barrido." },
      { o: 191, h: 245, l: 190, c: 240, msg: "8. DISTRIBUCIÓN: Expansión del Oro hacia la liquidez opuesta (DOL)." }
    ]
  },
  {
    name: "XAUUSD Escenario 2: Barrido BSL (2780) + iFVG Bajista",
    liquidityLabel: "XAUUSD London High / PDH (235)",
    liquidityPrice: 235,
    fvgTop: 216,
    fvgBottom: 208,
    fvgBullStep: 99,
    fvgShowStep: 5,
    candles: [
      { o: 195, h: 210, l: 190, c: 204, msg: "1. ACUMULACIÓN XAUUSD: Rango lateral en sesión previa." },
      { o: 204, h: 215, l: 198, c: 212, msg: "2. ACUMULACIÓN: Equal Highs formados en el Oro." },
      { o: 212, h: 216, l: 202, c: 206, msg: "3. ACUMULACIÓN: Retroceso con FVG alcista potencial en 208–216." },
      { o: 206, h: 242, l: 205, c: 232, msg: "4. MANIPULACIÓN: Barrido por encima de 235 tomando stops de ruptura/cortos en XAUUSD." },
      { o: 232, h: 238, l: 216, c: 220, msg: "5. RECHAZO: Pérdida de impulso tras el barrido; FVG alcista en 208–216 queda vulnerable." },
      { o: 220, h: 222, l: 203, c: 205, msg: "6. ¡iFVG BAJISTA XAUUSD!: Cierre de cuerpo bajo 208 convierte el FVG en resistencia." },
      { o: 205, h: 213, l: 202, c: 210, msg: "7. RETESTEO AL iFVG: Retroceso a 208–216 para SELL en XAUUSD con SL sobre el barrido." },
      { o: 210, h: 212, l: 155, c: 162, msg: "8. DISTRIBUCIÓN: Caída direccional del Oro hacia mínimos previos." }
    ]
  },
  {
    name: "XAUUSD Escenario 3: Falsa Mecha (NO iFVG)",
    liquidityLabel: "XAUUSD Mínimos Rango (188)",
    liquidityPrice: 188,
    fvgTop: 194,
    fvgBottom: 186,
    fvgBullStep: 99,
    fvgShowStep: 4,
    candles: [
      { o: 202, h: 212, l: 192, c: 196, msg: "1. CONTEXTO XAUUSD: Estructura bajista con FVG bajista entre 186 y 194." },
      { o: 196, h: 200, l: 182, c: 185, msg: "2. BARRIDO: Se perfora el nivel de liquidez de 188." },
      { o: 185, h: 190, l: 174, c: 178, msg: "3. MANIPULACIÓN CONTINUA: Presión bajista activa en el Oro." },
      { o: 178, h: 197, l: 176, c: 189, msg: "4. TRAMPA DE MECHA: Pincha 194 pero CIERRA ABAJO (189). Sin cierre de cuerpo, NO hay iFVG." },
      { o: 189, h: 191, l: 165, c: 168, msg: "5. RESULTADO: Sin iFVG confirmado, el Oro sigue distribuyendo a la baja." }
    ]
  }
];

const quizBank = [
  {
    category: "AMD",
    q: "En XAUUSD durante NY AM Killzone, tras una acumulación asiática, ¿qué suele representar el primer movimiento brusco contra la tendencia del día?",
    options: [
      "La distribución final asegurada",
      "La manipulación (Judas Swing) para barrer liquidez antes de la expansión real",
      "Una señal automática de duplicar lotaje sin Stop Loss"
    ],
    correct: 1,
    explain: "En XAUUSD el Judas Swing suele barrer Asia High/Low o mínimos/máximos recientes para tomar liquidez antes de distribuir."
  },
  {
    category: "iFVG",
    q: "En XAUUSD en M5, tras un barrido de mínimos, ¿qué confirma un iFVG alcista válido?",
    options: [
      "Que el precio toque el FVG bajista con mecha sin cerrarlo",
      "Que una vela cierre con cuerpo por encima del FVG bajista previo",
      "Que el rango de la vela sea menor al promedio"
    ],
    correct: 1,
    explain: "El cierre de cuerpo por encima del FVG bajista valida la inversión (iFVG) para buscar compras en el retesteo."
  },
  {
    category: "Liquidez",
    q: "¿Qué niveles de liquidez vigila con frecuencia un trader de XAUUSD con AMD?",
    options: [
      "Asia High / Asia Low, PDH / PDL y Equal Highs / Equal Lows",
      "Solo líneas de tendencia diagonales en M1",
      "Únicamente el número redondo sin contexto"
    ],
    correct: 0,
    explain: "Los máximos y mínimos asiáticos, del día anterior (PDH/PDL) y los iguales concentran liquidez relevante en XAUUSD."
  },
  {
    category: "Ejecución",
    q: "Si XAUUSD barre liquidez en M5 pero aún no cierra con cuerpo sobre el FVG contrario, ¿cuál es la regla?",
    options: [
      "Esperar la confirmación del iFVG antes de entrar",
      "Entrar en el pico del barrido sin esperar estructura",
      "Mover el Stop Loss para dar más espacio a un rango sin dirección"
    ],
    correct: 0,
    explain: "Esperar el iFVG evita entrar mientras el barrido aún está en desarrollo."
  },
  {
    category: "Ejecución",
    q: "Al calcular el tamaño de posición en XAUUSD, ¿por qué es clave medir la distancia exacta entre entrada y Stop Loss?",
    options: [
      "Porque en el Oro el rango por vela puede ampliarse bruscamente en sesiones de NY",
      "Porque el Stop Loss es opcional si hay barrido de liquidez",
      "Porque el lotaje no depende del riesgo monetario"
    ],
    correct: 0,
    explain: "La volatilidad del Oro exige ajustar el lotaje a la distancia real de invalidación para mantener el riesgo controlado."
  }
];

let scenarioIdx = 0;
let currentStep = 1;
let quizFilter = "ALL";
let currentQuestion = null;
let quizScore = 0;
let quizAnswered = 0;

function ensureTrainerUI() {
  const container = document.querySelector(".container") || document.body;
  const controls = document.querySelector(".controls");

  if (controls && !document.getElementById("scenario-select")) {
    const sel = document.createElement("select");
    sel.id = "scenario-select";
    sel.style.cssText = "padding:0.65rem 0.9rem;border-radius:6px;border:1px solid #334155;background:#0f172a;color:#fff;font-weight:600;";
    scenarios.forEach((sc, i) => {
      const opt = document.createElement("option");
      opt.value = String(i);
      opt.textContent = sc.name;
      sel.appendChild(opt);
    });
    sel.addEventListener("change", (e) => {
      scenarioIdx = Number(e.target.value);
      currentStep = 1;
      drawChart();
    });
    controls.prepend(sel);
  }

  if (!document.getElementById("qa-trainer-section")) {
    const sec = document.createElement("section");
    sec.id = "qa-trainer-section";
    sec.style.cssText = "margin-top:2rem;background:#131722;border:1px solid #2a2e39;border-radius:10px;padding:1.4rem;text-align:left;";
    sec.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:1rem;">
        <div>
          <h2 style="font-size:1.2rem;color:#f8fafc;">Entrenamiento XAUUSD: Preguntas y Respuestas (AMD + iFVG + Liquidez)</h2>
          <p style="font-size:0.85rem;color:#94a3b8;margin-top:0.2rem;">Practica criterios de barrido, inversión de FVG y ejecución en el Oro.</p>
        </div>
        <div id="quiz-score" style="font-weight:700;color:#f59e0b;font-size:0.95rem;">Aciertos: 0 / 0</div>
      </div>
      <div id="quiz-filters" style="display:flex;gap:0.4rem;flex-wrap:wrap;margin-bottom:1rem;">
        <button type="button" data-cat="ALL" class="primary">Todas</button>
        <button type="button" data-cat="AMD">AMD</button>
        <button type="button" data-cat="iFVG">iFVG</button>
        <button type="button" data-cat="Liquidez">Liquidez</button>
        <button type="button" data-cat="Ejecución">Ejecución</button>
      </div>
      <div id="quiz-card" style="background:#0b0e14;border:1px solid #262c3a;border-radius:8px;padding:1.1rem;">
        <div id="quiz-cat-tag" style="font-size:0.75rem;color:#f59e0b;font-weight:700;margin-bottom:0.4rem;"></div>
        <h3 id="quiz-question" style="font-size:1.02rem;margin-bottom:0.9rem;line-height:1.4;"></h3>
        <div id="quiz-options" style="display:flex;flex-direction:column;gap:0.55rem;"></div>
        <div id="quiz-feedback" style="margin-top:0.9rem;padding:0.8rem;border-radius:6px;display:none;font-size:0.9rem;line-height:1.45;"></div>
        <div style="margin-top:1rem;display:flex;justify-content:flex-end;">
          <button type="button" id="next-question-btn" class="primary">Siguiente Pregunta ➡️</button>
        </div>
      </div>
    `;
    container.appendChild(sec);

    sec.querySelectorAll("#quiz-filters button").forEach((btn) => {
      btn.addEventListener("click", () => {
        quizFilter = btn.dataset.cat;
        sec.querySelectorAll("#quiz-filters button").forEach((b) => b.classList.remove("primary"));
        btn.classList.add("primary");
        pickQuestion();
      });
    });

    document.getElementById("next-question-btn").addEventListener("click", pickQuestion);
  }
}

function drawChart() {
  const sc = scenarios[scenarioIdx];
  const stepData = sc.candles[currentStep - 1];
  const expEl = document.getElementById("step-explanation");
  if (expEl) expEl.textContent = stepData.msg;

  if (!ctx || !canvas) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const liqY = 400 - sc.liquidityPrice;
  ctx.strokeStyle = "#f59e0b";
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(40, liqY);
  ctx.lineTo(760, liqY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#f59e0b";
  ctx.font = "12px system-ui, sans-serif";
  ctx.fillText(sc.liquidityLabel, 50, liqY - 6);

  if (currentStep >= sc.fvgShowStep) {
    const isInverted = currentStep >= sc.fvgBullStep;
    const topY = 400 - sc.fvgTop;
    const height = Math.max(Math.abs(sc.fvgTop - sc.fvgBottom), 6);
    ctx.fillStyle = isInverted ? "rgba(16, 185, 129, 0.22)" : "rgba(239, 68, 68, 0.22)";
    ctx.fillRect(240, topY, 500, height);
    ctx.fillStyle = isInverted ? "#34d399" : "#f87171";
    ctx.fillText(isInverted ? "iFVG Confirmado (Entrada)" : "FVG Previo / Por Confirmar", 540, topY - 5);
  }

  for (let i = 0; i < currentStep; i++) {
    const c = sc.candles[i];
    const x = 80 + i * 85;
    const isBull = c.c >= c.o;
    ctx.strokeStyle = isBull ? "#10b981" : "#ef4444";
    ctx.fillStyle = isBull ? "#10b981" : "#ef4444";

    ctx.beginPath();
    ctx.moveTo(x + 15, 400 - c.h);
    ctx.lineTo(x + 15, 400 - c.l);
    ctx.stroke();

    const top = 400 - Math.max(c.o, c.c);
    const height = Math.max(Math.abs(c.c - c.o), 2);
    ctx.fillRect(x, top, 30, height);
  }
}

function pickQuestion() {
  const pool = quizFilter === "ALL" ? quizBank : quizBank.filter((q) => q.category === quizFilter);
  if (!pool.length) return;
  const candidates = pool.filter((q) => q !== currentQuestion);
  const source = candidates.length ? candidates : pool;
  currentQuestion = source[Math.floor(Math.random() * source.length)];

  const tagEl = document.getElementById("quiz-cat-tag");
  const qEl = document.getElementById("quiz-question");
  const optsEl = document.getElementById("quiz-options");
  const fbEl = document.getElementById("quiz-feedback");
  if (!qEl || !optsEl) return;

  if (tagEl) tagEl.textContent = `XAUUSD • ${currentQuestion.category.toUpperCase()}`;
  qEl.textContent = currentQuestion.q;
  optsEl.innerHTML = "";
  if (fbEl) {
    fbEl.style.display = "none";
    fbEl.textContent = "";
  }

  currentQuestion.options.forEach((optText, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = optText;
    btn.style.cssText = "text-align:left;padding:0.7rem 0.9rem;background:#151922;border:1px solid #2a2e39;border-radius:6px;color:#f1f5f9;font-weight:500;cursor:pointer;";
    btn.addEventListener("click", () => handleAnswer(idx, optsEl, fbEl));
    optsEl.appendChild(btn);
  });
}

function handleAnswer(selectedIdx, optsEl, fbEl) {
  const buttons = optsEl.querySelectorAll("button");
  if (buttons[0]?.disabled) return;

  buttons.forEach((b, i) => {
    b.disabled = true;
    if (i === currentQuestion.correct) {
      b.style.borderColor = "#10b981";
      b.style.background = "rgba(16, 185, 129, 0.16)";
    } else if (i === selectedIdx) {
      b.style.borderColor = "#ef4444";
      b.style.background = "rgba(239, 68, 68, 0.16)";
    }
  });

  quizAnswered += 1;
  const isCorrect = selectedIdx === currentQuestion.correct;
  if (isCorrect) quizScore += 1;

  const scoreEl = document.getElementById("quiz-score");
  if (scoreEl) scoreEl.textContent = `Aciertos: ${quizScore} / ${quizAnswered}`;

  if (fbEl) {
    fbEl.style.display = "block";
    fbEl.style.background = isCorrect ? "rgba(16, 185, 129, 0.14)" : "rgba(239, 68, 68, 0.14)";
    fbEl.style.border = `1px solid ${isCorrect ? "#10b981" : "#ef4444"}`;
    fbEl.innerHTML = `<strong>${isCorrect ? "✅ Correcto:" : "❌ Incorrecto:"}</strong> ${currentQuestion.explain}`;
  }
}

document.getElementById("next-btn")?.addEventListener("click", () => {
  const sc = scenarios[scenarioIdx];
  if (currentStep < sc.candles.length) {
    currentStep += 1;
    drawChart();
  }
});

document.getElementById("prev-btn")?.addEventListener("click", () => {
  if (currentStep > 1) {
    currentStep -= 1;
    drawChart();
  }
});

document.getElementById("reset-btn")?.addEventListener("click", () => {
  currentStep = 1;
  drawChart();
});

ensureTrainerUI();
drawChart();
pickQuestion();