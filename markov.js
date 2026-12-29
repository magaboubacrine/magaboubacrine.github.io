const markovModels = {
  maintenance: {
    states: [["Normal", "Normal"], ["Dégradé", "Degraded"], ["En panne", "Failed"]],
    description: [
      "Machine fictive : à chaque période, elle peut fonctionner, se dégrader, tomber en panne ou être réparée. Les probabilités sont illustratives, pas des données industrielles.",
      "Fictional machine: in each period it may operate, degrade, fail or be repaired. The probabilities are illustrative, not industrial data.",
    ],
    matrix: [
      [0.85, 0.13, 0.02],
      [0.20, 0.65, 0.15],
      [0.40, 0, 0.60],
    ],
  },
  weather: {
    states: [["Soleil", "Sunny"], ["Nuages", "Cloudy"], ["Pluie", "Rainy"]],
    description: [
      "Météo fictive : le temps du lendemain dépend uniquement du temps actuel. Les probabilités sont illustratives et ne constituent pas une prévision météorologique.",
      "Fictional weather: tomorrow depends only on today's weather. The probabilities are illustrative and are not a weather forecast.",
    ],
    matrix: [
      [0.70, 0.20, 0.10],
      [0.30, 0.40, 0.30],
      [0.20, 0.30, 0.50],
    ],
  },
  queue: {
    states: [["0 client", "0 customers"], ["1 client", "1 customer"], ["2 clients", "2 customers"], ["3 clients", "3 customers"]],
    description: [
      "File fictive de capacité 3 : à chaque pas, arrivée de probabilité 40 % et départ de probabilité 60 % sont indépendants. Une arrivée est refusée si la file est déjà pleine au début du pas ; un départ est impossible si elle est vide.",
      "Fictional queue with capacity 3: at each step, arrival probability 40% and departure probability 60% are independent. An arrival is rejected if the queue is full at the start of the step; a departure is impossible if it is empty.",
    ],
    matrix: [
      [0.60, 0.40, 0, 0],
      [0.36, 0.48, 0.16, 0],
      [0, 0.36, 0.48, 0.16],
      [0, 0, 0.60, 0.40],
    ],
  },
};

const markovLab = document.querySelector(".markov-lab");

if (markovLab) {
  const modelSelect = markovLab.querySelector("#markov-model");
  const initialSelect = markovLab.querySelector("#markov-initial");
  const description = markovLab.querySelector(".markov-description");
  const currentState = markovLab.querySelector(".markov-state");
  const stepOutput = markovLab.querySelector(".markov-step");
  const play = markovLab.querySelector(".markov-play");
  const next = markovLab.querySelector(".markov-next");
  const reset = markovLab.querySelector(".markov-reset");
  const resultsBody = markovLab.querySelector(".markov-results tbody");
  const matrixHead = markovLab.querySelector(".markov-matrix thead");
  const matrixBody = markovLab.querySelector(".markov-matrix tbody");
  let state = 0;
  let initialState = 0;
  let steps = 0;
  let visits = [];
  let distribution = [];
  let stationary = [];
  let timer = null;

  function multiply(vector, matrix) {
    return matrix[0].map((_, column) =>
      vector.reduce((sum, probability, row) => sum + probability * matrix[row][column], 0),
    );
  }

  function getStationary(matrix) {
    let vector = Array(matrix.length).fill(1 / matrix.length);
    for (let iteration = 0; iteration < 10000; iteration += 1) {
      const nextVector = multiply(vector, matrix);
      if (nextVector.every((value, i) => Math.abs(value - vector[i]) < 1e-13)) return nextVector;
      vector = nextVector;
    }
    throw new Error("Stationary distribution did not converge");
  }

  function cell(tag, text, scope) {
    const element = document.createElement(tag);
    element.textContent = text;
    if (scope) element.scope = scope;
    return element;
  }

  function percentage(value) {
    return `${(value * 100).toFixed(1)} %`;
  }

  function updateButton() {
    play.textContent = timer === null ? (document.documentElement.lang === "en" ? "Start" : "Démarrer") : "Pause";
    play.setAttribute("aria-pressed", String(timer !== null));
    next.disabled = timer !== null;
  }

  function pause() {
    if (timer !== null) clearInterval(timer);
    timer = null;
    updateButton();
  }

  function render() {
    const model = markovModels[modelSelect.value];
    const language = document.documentElement.lang === "en" ? 1 : 0;
    const names = model.states.map((name) => name[language]);
    description.textContent = model.description[language];
    currentState.textContent = names[state];
    stepOutput.textContent = String(steps);

    initialSelect.replaceChildren(...names.map((name, i) => new Option(name, String(i))));
    initialSelect.value = String(initialState);

    resultsBody.replaceChildren(...names.map((name, i) => {
      const row = document.createElement("tr");
      row.append(
        cell("th", name, "row"),
        cell("td", percentage(visits[i] / (steps + 1))),
        cell("td", percentage(distribution[i])),
        cell("td", percentage(stationary[i])),
      );
      return row;
    }));

    const header = document.createElement("tr");
    header.append(cell("th", document.documentElement.lang === "en" ? "From / to" : "De / vers", "col"));
    names.forEach((name) => header.append(cell("th", name, "col")));
    matrixHead.replaceChildren(header);
    matrixBody.replaceChildren(...model.matrix.map((probabilities, i) => {
      const row = document.createElement("tr");
      row.append(cell("th", names[i], "row"));
      probabilities.forEach((value) => row.append(cell("td", percentage(value))));
      return row;
    }));
    updateButton();
  }

  function restart(initial = Number(initialSelect.value)) {
    pause();
    const model = markovModels[modelSelect.value];
    initialState = initial;
    state = initial;
    steps = 0;
    visits = model.states.map((_, i) => i === state ? 1 : 0);
    distribution = model.states.map((_, i) => i === state ? 1 : 0);
    stationary = getStationary(model.matrix);
    render();
  }

  function advance() {
    const matrix = markovModels[modelSelect.value].matrix;
    const draw = Math.random();
    let cumulative = 0;
    let destination = matrix.length - 1;
    for (let i = 0; i < matrix.length; i += 1) {
      cumulative += matrix[state][i];
      if (draw < cumulative) {
        destination = i;
        break;
      }
    }
    state = destination;
    steps += 1;
    visits[state] += 1;
    distribution = multiply(distribution, matrix);
    render();
  }

  modelSelect.addEventListener("change", () => restart(0));
  initialSelect.addEventListener("change", () => restart());
  play.addEventListener("click", () => {
    if (timer !== null) {
      pause();
    } else {
      timer = setInterval(advance, 350);
      updateButton();
    }
  });
  next.addEventListener("click", advance);
  reset.addEventListener("click", () => restart());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  window.addEventListener("portfolio-languagechange", render);

  modelSelect.disabled = false;
  initialSelect.disabled = false;
  play.disabled = false;
  reset.disabled = false;
  restart(0);
}
