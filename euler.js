const eulerCard = document.querySelector('[data-simulation="euler"]');

if (eulerCard) {
  const stepSize = eulerCard.querySelector("#euler-step-size");
  const play = eulerCard.querySelector(".euler-play");
  const next = eulerCard.querySelector(".euler-next");
  const reset = eulerCard.querySelector(".euler-reset");
  const stepOutput = eulerCard.querySelector(".euler-step");
  const timeOutput = eulerCard.querySelector(".euler-time");
  const valueOutput = eulerCard.querySelector(".euler-value");
  const trajectory = eulerCard.querySelector(".euler-trajectory");
  const reference = eulerCard.querySelector(".euler-reference");
  const point = eulerCard.querySelector(".euler-point");
  const horizon = 5;
  let values = [2];
  let timer = null;

  function coordinates(time, value) {
    const x = 20 + 360 * time / horizon;
    const y = Math.max(15, Math.min(160, 110 - 35 * value));
    return [x, y];
  }

  function updateButton() {
    play.textContent = timer === null ? (document.documentElement.lang === "en" ? "Start" : "Démarrer") : "Pause";
    play.setAttribute("aria-pressed", String(timer !== null));
    next.disabled = timer !== null || values.length > Math.round(horizon / Number(stepSize.value));
  }

  function draw() {
    const dt = Number(stepSize.value);
    const points = values.map((value, i) => coordinates(i * dt, value));
    trajectory.setAttribute("points", points.map((coords) => coords.join(",")).join(" "));
    const last = points[points.length - 1];
    point.setAttribute("cx", last[0]);
    point.setAttribute("cy", last[1]);
    stepOutput.textContent = String(values.length - 1);
    timeOutput.textContent = ((values.length - 1) * dt).toFixed(2);
    valueOutput.textContent = values[values.length - 1].toFixed(2);
  }

  function pause() {
    if (timer !== null) clearInterval(timer);
    timer = null;
    updateButton();
  }

  function restart() {
    pause();
    values = [2];
    draw();
    updateButton();
  }

  function advance() {
    const dt = Number(stepSize.value);
    const maxSteps = Math.round(horizon / dt);
    if (values.length > maxSteps) {
      pause();
      return;
    }
    const u = 1 - Math.random();
    const gaussian = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
    const value = values[values.length - 1];
    values.push(value - value * dt + Math.sqrt(dt) * gaussian);
    draw();
    if (values.length > maxSteps) pause();
  }

  const referencePoints = Array.from({ length: 101 }, (_, i) => {
    const time = i * horizon / 100;
    return coordinates(time, 2 * Math.exp(-time)).join(",");
  });
  reference.setAttribute("points", referencePoints.join(" "));

  play.addEventListener("click", () => {
    if (timer !== null) {
      pause();
      return;
    }
    if (values.length > Math.round(horizon / Number(stepSize.value))) restart();
    timer = setInterval(advance, 100);
    updateButton();
  });
  next.addEventListener("click", advance);
  reset.addEventListener("click", restart);
  stepSize.addEventListener("change", restart);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  window.addEventListener("portfolio-languagechange", () => {
    draw();
    updateButton();
  });
  stepSize.disabled = false;
  play.disabled = false;
  reset.disabled = false;
  restart();
}
