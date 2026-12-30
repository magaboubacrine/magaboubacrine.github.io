const qsdCard = document.querySelector('[data-simulation="qsd"]');

if (qsdCard) {
  const gamma = qsdCard.querySelector("#qsd-gamma");
  const initial = qsdCard.querySelector("#qsd-initial");
  const play = qsdCard.querySelector(".qsd-play");
  const next = qsdCard.querySelector(".qsd-next");
  const reset = qsdCard.querySelector(".qsd-reset");
  const step = qsdCard.querySelector(".qsd-step");
  const mean = qsdCard.querySelector(".qsd-mean");
  const position = qsdCard.querySelector(".qsd-position");
  const deaths = qsdCard.querySelector(".qsd-deaths");
  const density = qsdCard.querySelector(".qsd-density");
  const reference = qsdCard.querySelector(".qsd-reference");
  const bins = 40;
  const batchSize = 500;
  const maxSteps = 100000;
  const history = new Float64Array(maxSteps + 1);
  const counts = new Uint32Array(bins);
  let iteration = 0;
  let sum = 0;
  let current = 0;
  let rebirths = 0;
  let timer = null;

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

  function add(value) {
    history[iteration] = value;
    sum += value;
    counts[Math.min(bins - 1, Math.floor((value + 1) * bins / 2))] += 1;
  }

  function draw() {
    const points = [];
    for (let i = 0; i < bins; i += 1) {
      const height = counts[i] / ((iteration + 1) * (2 / bins));
      points.push(`${20 + 360 * (i + 0.5) / bins},${150 - 60 * Math.min(height, 2)}`);
    }
    density.setAttribute("points", points.join(" "));
    mean.textContent = (sum / (iteration + 1)).toFixed(2);
    position.textContent = current.toFixed(2);
    deaths.textContent = String(rebirths);
    step.textContent = String(iteration);
  }

  function restart() {
    pause();
    counts.fill(0);
    iteration = 0;
    sum = 0;
    current = Number(initial.value);
    rebirths = 0;
    add(current);
    draw();
    updateButtons();
  }

  function advance() {
    const end = Math.min(iteration + batchSize, maxSteps);
    while (iteration < end) {
      const gaussian = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
      const proposal = current + Number(gamma.value) * (sum / (iteration + 1)) * 0.01 + 0.1 * gaussian;
      if (proposal <= -1 || proposal >= 1) {
        current = history[Math.floor(Math.random() * (iteration + 1))];
        rebirths += 1;
      } else {
        current = proposal;
      }
      iteration += 1;
      add(current);
    }
    draw();
    if (iteration >= maxSteps) pause();
  }

  reference.setAttribute("points", Array.from({ length: 81 }, (_, i) => {
    const x = -1 + i / 40;
    return `${20 + 360 * i / 80},${150 - 60 * (Math.PI / 4) * Math.cos(Math.PI * x / 2)}`;
  }).join(" "));
  play.addEventListener("click", () => {
    if (timer !== null) {
      pause();
      return;
    }
    if (iteration >= maxSteps) restart();
    timer = setInterval(advance, 75);
    updateButtons();
  });
  next.addEventListener("click", advance);
  reset.addEventListener("click", restart);
  gamma.addEventListener("change", restart);
  initial.addEventListener("change", restart);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  window.addEventListener("portfolio-languagechange", updateButtons);
  gamma.disabled = false;
  initial.disabled = false;
  play.disabled = false;
  reset.disabled = false;
  restart();
}
