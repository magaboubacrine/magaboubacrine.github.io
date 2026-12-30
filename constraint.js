const constraintCard = document.querySelector('[data-simulation="constraint"]');

if (constraintCard) {
  const mode = constraintCard.querySelector("#constraint-mode");
  const play = constraintCard.querySelector(".constraint-play");
  const next = constraintCard.querySelector(".constraint-next");
  const reset = constraintCard.querySelector(".constraint-reset");
  const step = constraintCard.querySelector(".constraint-step");
  const meanValue = constraintCard.querySelector(".constraint-mean-value");
  const varianceValue = constraintCard.querySelector(".constraint-variance-value");
  const lambdaValue = constraintCard.querySelector(".constraint-lambda");
  const energyValue = constraintCard.querySelector(".constraint-energy");
  const meanLine = constraintCard.querySelector(".constraint-mean");
  const varianceLine = constraintCard.querySelector(".constraint-variance");
  const dt = 0.05;
  const maxSteps = 100;
  let iteration = 0;
  let timer = null;
  let means = [];
  let variances = [];

  function updateButtons() {
    play.textContent = timer === null ? (document.documentElement.lang === "en" ? "Start" : "Démarrer") : "Pause";
    play.setAttribute("aria-pressed", String(timer !== null));
    next.disabled = timer !== null || iteration >= maxSteps;
  }

  function pause() {
    if (timer !== null) clearInterval(timer);
    timer = null;
    updateButtons();
  }

  function draw() {
    const time = iteration * dt;
    const constrained = mode.value === "constrained";
    const mean = constrained ? 2 : 2 * Math.exp(-time);
    const variance = 1 - 0.75 * Math.exp(-2 * time);
    const equilibriumMean = constrained ? 2 : 0;
    const energy = 0.5 * ((mean - equilibriumMean) ** 2 + variance - 1 - Math.log(variance));
    const x = 20 + 360 * iteration / maxSteps;
    means.push(`${x},${150 - 48 * mean}`);
    variances.push(`${x},${150 - 48 * variance}`);
    meanLine.setAttribute("points", means.join(" "));
    varianceLine.setAttribute("points", variances.join(" "));
    meanValue.textContent = mean.toFixed(2);
    varianceValue.textContent = variance.toFixed(2);
    lambdaValue.textContent = constrained ? "−2.00" : "0.00";
    energyValue.textContent = energy.toFixed(3);
    step.textContent = String(iteration);
  }

  function restart() {
    pause();
    iteration = 0;
    means = [];
    variances = [];
    draw();
    updateButtons();
  }

  function advance() {
    if (iteration >= maxSteps) return;
    iteration += 1;
    draw();
    if (iteration >= maxSteps) pause();
  }

  play.addEventListener("click", () => {
    if (timer !== null) {
      pause();
      return;
    }
    if (iteration >= maxSteps) restart();
    timer = setInterval(advance, 100);
    updateButtons();
  });
  next.addEventListener("click", advance);
  reset.addEventListener("click", restart);
  mode.addEventListener("change", restart);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  window.addEventListener("portfolio-languagechange", updateButtons);
  mode.disabled = false;
  play.disabled = false;
  reset.disabled = false;
  restart();
}
