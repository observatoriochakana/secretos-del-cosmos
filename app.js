const STATE = {
  xp: Number(localStorage.getItem("cosmos_xp") || 0),
  learned: JSON.parse(localStorage.getItem("cosmos_learned") || "[]"),
  currentIndex: 0,
  filteredSecrets: [...SECRETS],
  quizIndex: 0,
  quizScore: 0
};

function saveState() {
  localStorage.setItem("cosmos_xp", STATE.xp);
  localStorage.setItem("cosmos_learned", JSON.stringify(STATE.learned));
  updateHeaderStats();
}

function updateHeaderStats() {
  document.getElementById("xp-display").textContent = `${STATE.xp} XP`;
  document.getElementById("learned-display").textContent = `${STATE.learned.length}/1000`;
}

// Navegación por pestañas
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

// Inicializar filtro de bloques
const blockSelect = document.getElementById("block-filter");
BLOCKS.forEach(b => {
  const opt = document.createElement("option");
  opt.value = b.id;
  opt.textContent = `Bloque ${b.id}: ${b.name} (${b.range[0]}-${b.range[1]})`;
  blockSelect.appendChild(opt);
});

blockSelect.addEventListener("change", () => {
  const val = blockSelect.value;
  STATE.filteredSecrets = val === "all"
    ? [...SECRETS]
    : SECRETS.filter(s => s.block === Number(val));
  STATE.currentIndex = 0;
  renderCard();
});

function renderCard() {
  const list = STATE.filteredSecrets;
  if (!list.length) {
    document.getElementById("card-title").textContent = "Sin tarjetas cargadas aún en este bloque";
    document.getElementById("card-body").textContent = "Agrega las curiosidades de este bloque en data.js para verlas aquí.";
    return;
  }
  const item = list[STATE.currentIndex];
  const blockObj = BLOCKS.find(b => b.id === item.block);
  document.getElementById("card-number").textContent = `Secreto #${item.id}`;
  document.getElementById("card-category").textContent = blockObj ? blockObj.name : "";
  document.getElementById("card-title").textContent = item.title;
  document.getElementById("card-body").textContent = item.body;

  const isLearned = STATE.learned.includes(item.id);
  const btnLearn = document.getElementById("btn-mark-learned");
  btnLearn.textContent = isLearned ? "Aprendido (+10 XP)" : "Marcar aprendido";
}

document.getElementById("btn-prev").addEventListener("click", () => {
  STATE.currentIndex = (STATE.currentIndex - 1 + STATE.filteredSecrets.length) % STATE.filteredSecrets.length;
  renderCard();
});

document.getElementById("btn-next").addEventListener("click", () => {
  STATE.currentIndex = (STATE.currentIndex + 1) % STATE.filteredSecrets.length;
  renderCard();
});

document.getElementById("btn-random-card").addEventListener("click", () => {
  STATE.currentIndex = Math.floor(Math.random() * STATE.filteredSecrets.length);
  renderCard();
});

document.getElementById("btn-mark-learned").addEventListener("click", () => {
  const item = STATE.filteredSecrets[STATE.currentIndex];
  if (!item) return;
  if (!STATE.learned.includes(item.id)) {
    STATE.learned.push(item.id);
    STATE.xp += 10;
    saveState();
    renderCard();
  }
});

// Quiz
function renderQuiz() {
  const qObj = QUIZ_QUESTIONS[STATE.quizIndex % QUIZ_QUESTIONS.length];
  document.getElementById("quiz-index").textContent = (STATE.quizIndex % QUIZ_QUESTIONS.length) + 1;
  document.getElementById("quiz-question").textContent = qObj.q;
  document.getElementById("quiz-feedback").textContent = "";
  document.getElementById("btn-next-question").classList.add("hidden");

  const optsContainer = document.getElementById("quiz-options");
  optsContainer.innerHTML = "";
  qObj.options.forEach((optText, idx) => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.textContent = optText;
    btn.addEventListener("click", () => handleQuizAnswer(idx, btn, qObj));
    optsContainer.appendChild(btn);
  });
}

function handleQuizAnswer(selectedIdx, btnEl, qObj) {
  const buttons = document.querySelectorAll("#quiz-options .option-btn");
  buttons.forEach(b => b.disabled = true);
  const feedback = document.getElementById("quiz-feedback");

  if (selectedIdx === qObj.answer) {
    btnEl.classList.add("correct");
    feedback.textContent = `Correcto (+20 XP). ${qObj.info}`;
    STATE.xp += 20;
    saveState();
  } else {
    btnEl.classList.add("wrong");
    buttons[qObj.answer].classList.add("correct");
    feedback.textContent = `Incorrecto. ${qObj.info}`;
  }
  document.getElementById("btn-next-question").classList.remove("hidden");
}

document.getElementById("btn-next-question").addEventListener("click", () => {
  STATE.quizIndex++;
  renderQuiz();
});

// Diccionario
function renderDictionary(filter = "") {
  const listEl = document.getElementById("dict-list");
  const term = filter.toLowerCase().trim();
  const filtered = DICTIONARY.filter(d =>
    d.term.toLowerCase().includes(term) || d.def.toLowerCase().includes(term)
  );
  listEl.innerHTML = filtered.map(d => `
    <div class="dict-item">
      <h3>${d.term}</h3>
      <p>${d.def}</p>
    </div>
  `).join("");
}

document.getElementById("dict-search").addEventListener("input", e => renderDictionary(e.target.value));

// Retos
function renderChallenges() {
  const container = document.getElementById("challenges-list");
  container.innerHTML = CHALLENGES.map(c => `
    <div class="challenge-card">
      <div>
        <h3>${c.title}</h3>
        <p>${c.desc}</p>
      </div>
      <button class="btn-primary" onclick="startChallenge('${c.id}')">+${c.xp} XP</button>
    </div>
  `).join("");
}

window.startChallenge = function(id) {
  const arena = document.getElementById("challenge-arena");
  const ch = CHALLENGES.find(c => c.id === id);
  arena.classList.remove("hidden");
  let seconds = 60;
  let score = 0;
  let step = 0;

  const timer = setInterval(() => {
    seconds--;
    const tEl = document.getElementById("ch-timer");
    if (tEl) tEl.textContent = `${seconds}s`;
    if (seconds <= 0) {
      clearInterval(timer);
      finishChallenge();
    }
  }, 1000);

  function renderStep() {
    const q = QUIZ_QUESTIONS[step % QUIZ_QUESTIONS.length];
    arena.innerHTML = `
      <div class="card-meta"><span>${ch.title}</span><span id="ch-timer">${seconds}s</span></div>
      <h3>${q.q}</h3>
      <div class="options-grid">
        ${q.options.map((o, i) => `<button class="option-btn" data-i="${i}">${o}</button>`).join("")}
      </div>
    `;
    arena.querySelectorAll(".option-btn").forEach(b => {
      b.addEventListener("click", () => {
        if (Number(b.dataset.i) === q.answer) score++;
        step++;
        if (step >= 5) {
          clearInterval(timer);
          finishChallenge();
        } else {
          renderStep();
        }
      });
    });
  }

  function finishChallenge() {
    const earned = score >= 3 ? ch.xp : score * 15;
    STATE.xp += earned;
    saveState();
    arena.innerHTML = `
      <h3>Reto finalizado</h3>
      <p>Aciertos: ${score} de 5. Has ganado +${earned} XP.</p>
      <button class="btn-secondary" onclick="document.getElementById('challenge-arena').classList.add('hidden')">Cerrar</button>
    `;
  }

  renderStep();
};

document.getElementById("btn-reset-progress").addEventListener("click", () => {
  STATE.xp = 0;
  STATE.learned = [];
  saveState();
  renderCard();
});

// Registro Service Worker Offline
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

// Arranque inicial
updateHeaderStats();
renderCard();
renderQuiz();
renderDictionary();
renderChallenges();
