const app = {
  answers: {},
  shuffledQuestions: []
};

const screens = {
  intro: document.getElementById("intro"),
  test: document.getElementById("test"),
  result: document.getElementById("result")
};

const questionList = document.getElementById("questionList");
const progressBar = document.getElementById("progressBar");
const progressText = document.getElementById("progressText");
const submitBtn = document.getElementById("submitBtn");
const testHint = document.getElementById("testHint");

function showScreen(name) {
  Object.entries(screens).forEach(([key, element]) => {
    element.classList.toggle("active", key === name);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function shuffle(items) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function renderQuestions() {
  questionList.innerHTML = "";
  app.shuffledQuestions.forEach((question, index) => {
    const article = document.createElement("article");
    article.className = "question";
    article.innerHTML = `
      <div class="question-head">
        <span class="badge">第 ${index + 1} 题</span>
        <span>${dimensionMeta[question.dim].model}</span>
      </div>
      <div class="question-title">${question.text}</div>
      <div class="options">
        ${question.options.map((option, optionIndex) => {
          const code = ["A", "B", "C"][optionIndex];
          const checked = app.answers[question.id] === option.value ? "checked" : "";
          return `
            <label class="option">
              <input type="radio" name="${question.id}" value="${option.value}" ${checked} />
              <span class="option-code">${code}</span>
              <span>${option.label}</span>
            </label>
          `;
        }).join("")}
      </div>
    `;
    questionList.appendChild(article);
  });

  questionList.querySelectorAll("input[type='radio']").forEach((input) => {
    input.addEventListener("change", (event) => {
      app.answers[event.target.name] = Number(event.target.value);
      updateProgress();
    });
  });

  updateProgress();
}

function updateProgress() {
  const done = app.shuffledQuestions.filter((question) => app.answers[question.id] !== undefined).length;
  const total = app.shuffledQuestions.length;
  const percent = total ? (done / total) * 100 : 0;
  progressBar.style.width = `${percent}%`;
  progressText.textContent = `${done} / ${total}`;
  submitBtn.disabled = done !== total;
  testHint.textContent = done === total
    ? "答案已经集齐，星轨可以开始连线。"
    : "慢慢选，直觉通常比纠结更诚实。";
}

function sumToLevel(score) {
  if (score <= 3) return "L";
  if (score === 4) return "M";
  return "H";
}

function levelToNumber(level) {
  return { L: 1, M: 2, H: 3 }[level];
}

function parsePattern(pattern) {
  return pattern.replace(/-/g, "").split("");
}

function computeResult() {
  const rawScores = {};
  const levels = {};

  dimensionOrder.forEach((dimension) => {
    rawScores[dimension] = 0;
  });

  questions.forEach((question) => {
    rawScores[question.dim] += Number(app.answers[question.id] || 0);
  });

  dimensionOrder.forEach((dimension) => {
    levels[dimension] = sumToLevel(rawScores[dimension]);
  });

  const userVector = dimensionOrder.map((dimension) => levelToNumber(levels[dimension]));
  const ranked = typePatterns.map((type) => {
    const typeVector = parsePattern(type.pattern).map(levelToNumber);
    let distance = 0;
    let exact = 0;

    typeVector.forEach((value, index) => {
      const diff = Math.abs(value - userVector[index]);
      distance += diff;
      if (diff === 0) exact += 1;
    });

    return {
      ...typeLibrary[type.code],
      distance,
      exact,
      similarity: Math.max(0, Math.round((1 - distance / 30) * 100))
    };
  }).sort((a, b) => {
    if (a.distance !== b.distance) return a.distance - b.distance;
    if (b.exact !== a.exact) return b.exact - a.exact;
    return b.similarity - a.similarity;
  });

  return {
    rawScores,
    levels,
    ranked,
    best: ranked[0]
  };
}

function renderDimList(result) {
  const dimList = document.getElementById("dimList");
  dimList.innerHTML = dimensionOrder.map((dimension) => {
    const level = result.levels[dimension];
    return `
      <div class="dim-item">
        <div class="dim-item-top">
          <span class="dim-name">${dimensionMeta[dimension].name}</span>
          <span class="dim-score">${level} / ${result.rawScores[dimension]}分</span>
        </div>
        <p>${dimensionExplanations[dimension][level]}</p>
      </div>
    `;
  }).join("");
}

function renderResult() {
  const result = computeResult();
  const type = result.best;
  const posterImage = document.getElementById("posterImage");

  document.getElementById("resultTypeName").textContent = `${type.code}（${type.cn}）`;
  document.getElementById("matchBadge").textContent = `匹配度 ${type.similarity}% · 命中 ${type.exact}/15 维`;
  document.getElementById("resultDesc").textContent = type.desc;
  document.getElementById("posterCaption").textContent = type.intro;

  posterImage.src = typeImages[type.code];
  posterImage.alt = `${type.code}（${type.cn}）`;

  renderDimList(result);
  showScreen("result");
}

function startTest() {
  app.answers = {};
  app.shuffledQuestions = shuffle(questions);
  renderQuestions();
  showScreen("test");
}

document.getElementById("startBtn").addEventListener("click", startTest);
document.getElementById("backIntroBtn").addEventListener("click", () => showScreen("intro"));
document.getElementById("submitBtn").addEventListener("click", renderResult);
document.getElementById("restartBtn").addEventListener("click", startTest);
document.getElementById("toTopBtn").addEventListener("click", () => showScreen("intro"));
