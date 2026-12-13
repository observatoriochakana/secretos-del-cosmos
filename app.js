const STATE = {
  xp: Number(localStorage.getItem("cosmos_xp") || 0),
  learned: JSON.parse(localStorage.getItem("cosmos_learned") || "[]"),
  currentIndex: 0,
  orderMode: "sequential",
  filteredSecrets: [...SECRETS],
  quizIndex: 0,
  challengeTimer: null
};

function saveState() {
  localStorage.setItem("cosmos_xp", STATE.xp);
  localStorage.setItem("cosmos_learned", JSON.stringify(STATE.learned));
  document.getElementById("xp-display").textContent = `${STATE.xp} XP`;
  document.getElementById("learned-display").textContent = `${STATE.learned.length}/1000`;
}

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

const blockSelect = document.getElementById("block-filter");
BLOCKS.forEach(b => {
  const opt = document.createElement("option");
  opt.value = b.id;
  opt.textContent = `Bloque ${b.id}: ${b.name} (${b.range[0]}-${b.range[1]})`;
  blockSelect.appendChild(opt);
});
blockSelect.addEventListener("change", () => {
  const val = blockSelect.value;
  STATE.filteredSecrets = val === "all" ? [...SECRETS] : SECRETS.filter(s => s.block === Number(val));
  STATE.filteredSecrets.sort((a, b) => a.id - b.id);
  STATE.currentIndex = 0;
  renderCard();
});

const btnOrder = document.getElementById("btn-order-card");
const btnRandom = document.getElementById("btn-random-card");

btnOrder.addEventListener("click", () => {
  STATE.orderMode = "sequential";
  btnOrder.classList.add("active-mode");
  btnRandom.classList.remove("active-mode");
  STATE.filteredSecrets.sort((a, b) => a.id - b.id);
  STATE.currentIndex = 0;
  renderCard();
});

btnRandom.addEventListener("click", () => {
  STATE.orderMode = "random";
  btnRandom.classList.add("active-mode");
  btnOrder.classList.remove("active-mode");
  if (STATE.filteredSecrets.length > 1) {
    let next;
    do { next = Math.floor(Math.random() * STATE.filteredSecrets.length); } while (next === STATE.currentIndex);
    STATE.currentIndex = next;
  }
  renderCard();
});
function renderCard() {
  const list = STATE.filteredSecrets;
  if (!list.length) return;
  const item = list[STATE.currentIndex];
  const blockObj = BLOCKS.find(b => b.id === item.block);
  document.getElementById("card-number").textContent = `Secreto #${item.id}`;
  document.getElementById("card-category").textContent = blockObj ? blockObj.name : "";
  document.getElementById("card-title").textContent = item.title;
  document.getElementById("card-body").textContent = item.body;
  const isLearned = STATE.learned.includes(item.id);
  document.getElementById("btn-mark-learned").textContent = isLearned ? "Aprendido (+10 XP)" : "Marcar aprendido";
}

document.getElementById("btn-prev").addEventListener("click", () => {
  STATE.currentIndex = (STATE.currentIndex - 1 + STATE.filteredSecrets.length) % STATE.filteredSecrets.length;
  renderCard();
});

document.getElementById("btn-next").addEventListener("click", () => {
  if (STATE.orderMode === "random" && STATE.filteredSecrets.length > 1) {
    let next;
    do { next = Math.floor(Math.random() * STATE.filteredSecrets.length); } while (next === STATE.currentIndex);
    STATE.currentIndex = next;
  } else {
    STATE.currentIndex = (STATE.currentIndex + 1) % STATE.filteredSecrets.length;
  }
  renderCard();
});

document.getElementById("btn-mark-learned").addEventListener("click", () => {
  const item = STATE.filteredSecrets[STATE.currentIndex];
  if (item && !STATE.learned.includes(item.id)) {
    STATE.learned.push(item.id);
    STATE.xp += 10;
    saveState();
    renderCard();
  }
});
document.getElementById("quiz-total").textContent = QUIZ_QUESTIONS.length;

function renderQuiz() {
  const qObj = QUIZ_QUESTIONS[STATE.quizIndex % QUIZ_QUESTIONS.length];
  document.getElementById("quiz-index").textContent = (STATE.quizIndex % QUIZ_QUESTIONS.length) + 1;
  document.getElementById("quiz-question").textContent = qObj.q;
  document.getElementById("quiz-feedback").textContent = "";
  document.getElementById("btn-next-question").classList.add("hidden");
  const opts = document.getElementById("quiz-options");
  opts.innerHTML = "";
  qObj.options.forEach((txt, idx) => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.textContent = txt;
    btn.addEventListener("click", () => {
      document.querySelectorAll("#quiz-options .option-btn").forEach(b => b.disabled = true);
      const fb = document.getElementById("quiz-feedback");
      if (idx === qObj.answer) {
        btn.classList.add("correct");
        fb.textContent = `Correcto (+20 XP). ${qObj.info}`;
        STATE.xp += 20;
        saveState();
      } else {
        btn.classList.add("wrong");
        document.querySelectorAll("#quiz-options .option-btn")[qObj.answer].classList.add("correct");
        fb.textContent = `Incorrecto. ${qObj.info}`;
      }
      document.getElementById("btn-next-question").classList.remove("hidden");
    });
    opts.appendChild(btn);
  });
}

document.getElementById("btn-next-question").addEventListener("click", () => { STATE.quizIndex++; renderQuiz(); });

const dictCategorySelect = document.getElementById("dict-category-filter");
[...new Set(DICTIONARY.map(d => d.theme))].forEach(theme => {
  const opt = document.createElement("option");
  opt.value = theme;
  opt.textContent = theme;
  dictCategorySelect.appendChild(opt);
});

function renderDictionary() {
  const listEl = document.getElementById("dict-list");
  const term = document.getElementById("dict-search").value.toLowerCase().trim();
  const sel = dictCategorySelect.value;
  const filtered = DICTIONARY.filter(d =>
    (sel === "all" || d.theme === sel) &&
    (d.term.toLowerCase().includes(term) || d.def.toLowerCase().includes(term))
  );
  document.getElementById("dict-count").textContent = filtered.length;
  const grouped = {};
  filtered.forEach(item => { (grouped[item.theme] = grouped[item.theme] || []).push(item); });
  listEl.innerHTML = Object.keys(grouped).map(theme => `
    <div class="dict-theme-group">
      <h3 class="dict-theme-title">${theme} (${grouped[theme].length})</h3>
      <div class="dict-grid">${grouped[theme].sort((a,b) => a.term.localeCompare(b.term, "es")).map(d => `
        <div class="dict-item"><h4>${d.term}</h4><p>${d.def}</p></div>`).join("")}
      </div>
    </div>`).join("");
}

document.getElementById("dict-search").addEventListener("input", renderDictionary);
dictCategorySelect.addEventListener("change", renderDictionary);
function renderChallenges() {
  document.getElementById("challenges-list").innerHTML = CHALLENGES.map(c => `
    <div class="challenge-card">
      <div><h3>${c.title}</h3><p>${c.desc}</p></div>
      <button class="btn-primary" onclick="startChallenge('${c.id}')">Iniciar (+${c.xp} XP)</button>
    </div>`).join("");
}

window.startChallenge = function(id) {
  if (STATE.challengeTimer) clearInterval(STATE.challengeTimer);
  const arena = document.getElementById("challenge-arena");
  const ch = CHALLENGES.find(c => c.id === id);
  const showErr = document.getElementById("chk-show-answer").checked;
  arena.classList.remove("hidden");
  let seconds = 60, score = 0, step = 0, paused = false;
  const pool = [...QUIZ_QUESTIONS].sort(() => Math.random() - 0.5);

  STATE.challengeTimer = setInterval(() => {
    if (paused) return;
    seconds--;
    const tEl = document.getElementById("ch-timer");
    if (tEl) tEl.textContent = `${seconds}s`;
    if (seconds <= 0) { clearInterval(STATE.challengeTimer); finishChallenge(); }
  }, 1000);
  function renderStep() {
    paused = false;
    const q = pool[step % pool.length];
    arena.innerHTML = `<div class="card-meta"><span>${ch.title} (${step + 1}/5)</span><span id="ch-timer">${seconds}s</span></div><h3>${q.q}</h3><div class="options-grid">${q.options.map((o, i) => `<button class="option-btn" data-i="${i}">${o}</button>`).join("")}</div><p id="ch-feedback" class="feedback hidden"></p><button id="ch-next" class="btn-primary hidden">Siguiente</button>`;
    const btns = arena.querySelectorAll(".option-btn");
    btns.forEach(b => b.addEventListener("click", () => {
      btns.forEach(x => x.disabled = true);
      if (Number(b.dataset.i) === q.answer) { score++; b.classList.add("correct"); setTimeout(nextStep, 350); }
      else {
        b.classList.add("wrong");
        if (showErr) { paused = true; btns[q.answer].classList.add("correct"); const fb = document.getElementById("ch-feedback"); fb.textContent = `Correcta: ${q.options[q.answer]}. ${q.info}`; fb.classList.remove("hidden"); const nx = document.getElementById("ch-next"); nx.classList.remove("hidden"); nx.addEventListener("click", nextStep); }
        else setTimeout(nextStep, 350);
      }
    }));
  }
  function nextStep() { step++; if (step >= 5) { clearInterval(STATE.challengeTimer); finishChallenge(); } else renderStep(); }
  function finishChallenge() { const earned = score >= 3 ? ch.xp : score * 15; STATE.xp += earned; saveState(); arena.innerHTML = `<h3>Reto finalizado</h3><p style="margin:0.5rem 0 1rem">Aciertos: ${score}/5 (+${earned} XP)</p><button class="btn-secondary" onclick="document.getElementById('challenge-arena').classList.add('hidden')">Cerrar</button>`; }
  renderStep();
};

document.getElementById("btn-reset-progress").addEventListener("click", () => { STATE.xp = 0; STATE.learned = []; saveState(); renderCard(); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
saveState(); renderCard(); renderQuiz(); renderDictionary(); renderChallenges();
