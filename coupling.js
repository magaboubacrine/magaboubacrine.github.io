for (const card of document.querySelectorAll('[data-simulation="coupling"], [data-simulation="kinetic"]')) {
  const isCoupling = card.dataset.simulation === "coupling";
  const select = card.querySelector("select");
  const play = card.querySelector(".experiment-play");
  const next = card.querySelector(".experiment-next");
  const reset = card.querySelector(".experiment-reset");
  const step = card.querySelector(".experiment-step");
  const value = card.querySelector(".experiment-value");
  const secondary = card.querySelector(".experiment-secondary");
  const lines = [...card.querySelectorAll(".lab-series")];
  const dt = 0.05;
  const maxSteps = isCoupling ? 100 : 200;
  let first;
  let second;
  let iteration;
  let history;
  let timer = null;

  function gaussian() {
    return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  }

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

  function mean(items) {
    return items.reduce((sum, item) => sum + item, 0) / items.length;
  }

  function draw() {
    const values = isCoupling ? [first[0], second[0]] : [mean(first), mean(second)];
    values.forEach((current, i) => {
      const y = Math.max(15, Math.min(165, 90 - 25 * current));
      history[i].push(`${20 + 360 * iteration / maxSteps},${y}`);
      lines[i].setAttribute("points", history[i].join(" "));
    });
    step.textContent = String(iteration);
    value.textContent = (isCoupling ? Math.abs(values[0] - values[1]) : values[0]).toFixed(2);
    if (secondary) secondary.textContent = values[1].toFixed(2);
  }

  function restart() {
    pause();
    first = Array(isCoupling ? 1 : 100).fill(2);
    second = Array(isCoupling ? 1 : 100).fill(isCoupling ? -2 : 0);
    iteration = 0;
    history = [[], []];
    draw();
    updateButtons();
  }

  function advance() {
    if (iteration >= maxSteps) return;
    const noiseScale = Math.sqrt(2 * dt);
    if (isCoupling) {
      const noise = gaussian();
      const otherNoise = select.value === "shared" ? noise : gaussian();
      first[0] += -first[0] * dt + noiseScale * noise;
      second[0] += -second[0] * dt + noiseScale * otherNoise;
    } else {
      const positionMean = mean(first);
      const friction = Number(select.value);
      for (let i = 0; i < first.length; i += 1) {
        const position = first[i];
        const velocity = second[i];
        first[i] = position + velocity * dt;
        second[i] = velocity + (-friction * velocity - 2 * position + positionMean) * dt + noiseScale * gaussian();
      }
    }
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
  select.addEventListener("change", restart);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  window.addEventListener("portfolio-languagechange", updateButtons);
  select.disabled = false;
  play.disabled = false;
  reset.disabled = false;
  restart();
}
