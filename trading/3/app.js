const canvas = document.getElementById("chartCanvas");
const ctx = canvas.getContext("2d");

// Velas: [open, high, low, close, comentario]
const scenario = [
  { o: 200, h: 215, l: 190, c: 210, msg: "1. ACUMULACIÓN (Asia): Se forma un rango inicial." },
  { o: 210, h: 218, l: 195, c: 198, msg: "2. ACUMULACIÓN: El precio consolida creando liquidez en mínimos (Asia Low en 190)." },
  { o: 198, h: 212, l: 192, c: 205, msg: "3. ACUMULACIÓN: Sigue respetando el soporte de 190. Traders retail ponen Stop Loss debajo." },
  { o: 205, h: 207, l: 175, c: 180, msg: "4. MANIPULACIÓN (Judas Swing): Vela fuerte rompe Asia Low (190) barriendo liquidez y dejando un FVG bajista." },
  { o: 180, h: 184, l: 162, c: 168, msg: "5. BARRIDO COMPLETADO: Toca un POI mayor en 162. Observa el FVG bajista entre 192 (vela 3) y 184 (vela 5)." },
  { o: 168, h: 196, l: 166, c: 194, msg: "6. ¡INVERSION FVG (iFVG)!: Vela alcista cierra con cuerpo POR ENCIMA del FVG bajista (192). El soporte institucional está confirmado." },
  { o: 194, h: 195, l: 186, c: 191, msg: "7. RETESTEO AL iFVG (Entrada): El precio retrocede al antiguo FVG bajista (ahora iFVG). ¡Aquí ejecutas COMPRA con SL debajo de 162!" },
  { o: 191, h: 245, l: 190, c: 240, msg: "8. DISTRIBUCIÓN (Expansión): El precio expande fuertemente hacia el Asia High (liquidez opuesta)." }
];

let currentStep = 1;

function drawChart() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Línea de Asia Low (190) -> En canvas Y es invertido (400 - precio)
  const asiaLowY = 400 - 190;
  ctx.strokeStyle = "#f59e0b";
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(40, asiaLowY);
  ctx.lineTo(760, asiaLowY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#f59e0b";
  ctx.fillText("Asia Low (Liquidez)", 50, asiaLowY - 6);

  // Zona iFVG visible desde paso 5
  if (currentStep >= 5) {
    ctx.fillStyle = currentStep >= 6 ? "rgba(16, 185, 129, 0.22)" : "rgba(239, 68, 68, 0.22)";
    ctx.fillRect(240, 400 - 192, 500, 192 - 184);
    ctx.fillStyle = currentStep >= 6 ? "#34d399" : "#f87171";
    ctx.fillText(currentStep >= 6 ? "iFVG Alcista (Zona de Entrada)" : "FVG Bajista", 560, 400 - 186);
  }

  // Dibujar velas hasta currentStep
  for (let i = 0; i < currentStep; i++) {
    const c = scenario[i];
    const x = 80 + i * 85;
    const isBull = c.c >= c.o;
    ctx.strokeStyle = isBull ? "#10b981" : "#ef4444";
    ctx.fillStyle = isBull ? "#10b981" : "#ef4444";

    // Mecha
    ctx.beginPath();
    ctx.moveTo(x + 15, 400 - c.h);
    ctx.lineTo(x + 15, 400 - c.l);
    ctx.stroke();

    // Cuerpo
    const top = 400 - Math.max(c.o, c.c);
    const height = Math.max(Math.abs(c.c - c.o), 2);
    ctx.fillRect(x, top, 30, height);
  }

  document.getElementById("step-explanation").textContent = scenario[currentStep - 1].msg;
}

document.getElementById("next-btn").addEventListener("click", () => {
  if (currentStep < scenario.length) { currentStep++; drawChart(); }
});

document.getElementById("prev-btn").addEventListener("click", () => {
  if (currentStep > 1) { currentStep--; drawChart(); }
});

document.getElementById("reset-btn").addEventListener("click", () => {
  currentStep = 1; drawChart();
});

drawChart();