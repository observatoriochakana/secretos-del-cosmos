const STATE = {
  xp: Number(localStorage.getItem("cosmos_xp") || 0),
  learned: JSON.parse(localStorage.getItem("cosmos_learned") || "[]"),
  mastery: JSON.parse(localStorage.getItem("cosmos_mastery") || "{}"),
  currentIndex: 0,
  orderMode: "sequential",
  filteredSecrets: [...SECRETS],
  quizIndex: 0,
  challengeTimer: null
};

function getDifficulty(key) {
  const rec = STATE.mastery[key];
  if (!rec) return "new";
  if (rec.wrong >= 2) return "very-hard";
  if (rec.wrong === 1) return "hard";
  if (rec.right >= 1) return "easy";
  return "new";
}

function recordResult(key, isCorrect) {
  if (!STATE.mastery[key]) STATE.mastery[key] = { right: 0, wrong: 0 };
  if (isCorrect) {
    STATE.mastery[key].right++;
    if (STATE.mastery[key].wrong > 0 && STATE.mastery[key].right >= 2) STATE.mastery[key].wrong--;
  } else {
    STATE.mastery[key].wrong++;
  }
  saveState();
}

function saveState() {
  localStorage.setItem("cosmos_xp", STATE.xp);
  localStorage.setItem("cosmos_learned", JSON.stringify(STATE.learned));
  localStorage.setItem("cosmos_mastery", JSON.stringify(STATE.mastery));
  document.getElementById("xp-display").textContent = `${STATE.xp} XP`;
  document.getElementById("learned-display").textContent = `${STATE.learned.length}/1000`;
  updateMasteryCounts();
}

function updateMasteryCounts() {
  const cCounts = { easy: 0, hard: 0, "very-hard": 0 };
  SECRETS.forEach(s => {
    const d = STATE.learned.includes(s.id) && getDifficulty(`s_${s.id}`) === "new" ? "easy" : getDifficulty(`s_${s.id}`);
    if (cCounts[d] !== undefined) cCounts[d]++;
  });
  const cm = document.getElementById("card-mastery-filter");
  cm.options[1].textContent = `Aprendidas / Fáciles (${cCounts.easy})`;
  cm.options[2].textContent = `Difíciles (${cCounts.hard})`;
  cm.options[3].textContent = `Muy difíciles (${cCounts["very-hard"]})`;

  const qCounts = { easy: 0, hard: 0, "very-hard": 0 };
  QUIZ_QUESTIONS.forEach((_, idx) => {
    const d = getDifficulty(`q_${idx}`);
    if (qCounts[d] !== undefined) qCounts[d]++;
  });
  const qm = document.getElementById("quiz-mastery-filter");
  qm.options[1].textContent = `Fáciles (${qCounts.easy})`;
  qm.options[2].textContent = `Difíciles (${qCounts.hard})`;
  qm.options[3].textContent = `Muy difíciles (${qCounts["very-hard"]})`;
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

function applyCardFilters() {
  const bVal = blockSelect.value;
  const mVal = document.getElementById("card-mastery-filter").value;
  STATE.filteredSecrets = SECRETS.filter(s => {
    const okBlock = bVal === "all" || s.block === Number(bVal);
    const diff = STATE.learned.includes(s.id) && getDifficulty(`s_${s.id}`) === "new" ? "easy" : getDifficulty(`s_${s.id}`);
    const okDiff = mVal === "all" || diff === mVal;
    return okBlock && okDiff;
  }).sort((a, b) => a.id - b.id);
  STATE.currentIndex = 0;
  renderCard();
}

blockSelect.addEventListener("change", applyCardFilters);
document.getElementById("card-mastery-filter").addEventListener("change", applyCardFilters);

const btnOrder = document.getElementById("btn-order-card");
const btnRandom = document.getElementById("btn-random-card");
btnOrder.addEventListener("click", () => { STATE.orderMode = "sequential"; btnOrder.classList.add("active-mode"); btnRandom.classList.remove("active-mode"); applyCardFilters(); });
btnRandom.addEventListener("click", () => {
  STATE.orderMode = "random"; btnRandom.classList.add("active-mode"); btnOrder.classList.remove("active-mode");
  if (STATE.filteredSecrets.length > 1) { STATE.currentIndex = Math.floor(Math.random() * STATE.filteredSecrets.length); }
  renderCard();
});

function renderCard() {
  const list = STATE.filteredSecrets;
  const badge = document.getElementById("card-mastery-badge");
  if (!list.length) {
    document.getElementById("card-number").textContent = "0 resultados";
    document.getElementById("card-title").textContent = "No hay tarjetas en esta categoría";
    document.getElementById("card-body").textContent = "Cambia el filtro superior para ver más secretos.";
    badge.className = "badge"; badge.textContent = "-";
    return;
  }
  const item = list[STATE.currentIndex];
  const blockObj = BLOCKS.find(b => b.id === item.block);
  const diff = STATE.learned.includes(item.id) && getDifficulty(`s_${item.id}`) === "new" ? "easy" : getDifficulty(`s_${item.id}`);
  const labels = { new: "Sin clasificar", easy: "Aprendida / Fácil", hard: "Difícil", "very-hard": "Muy difícil" };
  badge.className = `badge ${diff}`; badge.textContent = labels[diff];
  document.getElementById("card-number").textContent = `Secreto #${item.id}`;
  document.getElementById("card-category").textContent = blockObj ? blockObj.name : "";
  document.getElementById("card-title").textContent = item.title;
  document.getElementById("card-body").textContent = item.body;
  document.getElementById("btn-mark-learned").textContent = STATE.learned.includes(item.id) ? "Aprendido (+10 XP)" : "Marcar aprendido";
}

document.getElementById("btn-prev").addEventListener("click", () => { if (STATE.filteredSecrets.length) { STATE.currentIndex = (STATE.currentIndex - 1 + STATE.filteredSecrets.length) % STATE.filteredSecrets.length; renderCard(); } });
document.getElementById("btn-next").addEventListener("click", () => {
  if (!STATE.filteredSecrets.length) return;
  STATE.currentIndex = STATE.orderMode === "random" && STATE.filteredSecrets.length > 1 ? Math.floor(Math.random() * STATE.filteredSecrets.length) : (STATE.currentIndex + 1) % STATE.filteredSecrets.length;
  renderCard();
});
document.getElementById("btn-mark-learned").addEventListener("click", () => {
  const item = STATE.filteredSecrets[STATE.currentIndex];
  if (item && !STATE.learned.includes(item.id)) { STATE.learned.push(item.id); STATE.xp += 10; recordResult(`s_${item.id}`, true); renderCard(); }
});

function getFilteredQuiz() {
  const f = document.getElementById("quiz-mastery-filter").value;
  return QUIZ_QUESTIONS.map((q, idx) => ({ ...q, qIdx: idx })).filter(item => f === "all" || getDifficulty(`q_${item.qIdx}`) === f);
}

function renderQuiz() {
  const list = getFilteredQuiz();
  const badge = document.getElementById("quiz-badge");
  document.getElementById("quiz-total").textContent = list.length;
  if (!list.length) {
    document.getElementById("quiz-index").textContent = "0";
    document.getElementById("quiz-question").textContent = "No hay preguntas en esta categoría aún.";
    document.getElementById("quiz-options").innerHTML = "";
    document.getElementById("quiz-feedback").textContent = "";
    badge.className = "badge"; badge.textContent = "-";
    return;
  }
  const qObj = list[STATE.quizIndex % list.length];
  const diff = getDifficulty(`q_${qObj.qIdx}`);
  const labels = { new: "Nueva", easy: "Fácil", hard: "Difícil", "very-hard": "Muy difícil" };
  badge.className = `badge ${diff}`; badge.textContent = labels[diff];
  document.getElementById("quiz-index").textContent = (STATE.quizIndex % list.length) + 1;
  document.getElementById("quiz-question").textContent = qObj.q;
  document.getElementById("quiz-feedback").textContent = "";
  document.getElementById("btn-next-question").classList.add("hidden");
  const opts = document.getElementById("quiz-options"); opts.innerHTML = "";
  qObj.options.forEach((txt, idx) => {
    const btn = document.createElement("button"); btn.className = "option-btn"; btn.textContent = txt;
    btn.addEventListener("click", () => {
      document.querySelectorAll("#quiz-options .option-btn").forEach(b => b.disabled = true);
      const fb = document.getElementById("quiz-feedback");
      if (idx === qObj.answer) { btn.classList.add("correct"); fb.textContent = `Correcto (+20 XP). ${qObj.info}`; STATE.xp += 20; recordResult(`q_${qObj.qIdx}`, true); }
      else { btn.classList.add("wrong"); document.querySelectorAll("#quiz-options .option-btn")[qObj.answer].classList.add("correct"); fb.textContent = `Incorrecto. ${qObj.info}`; recordResult(`q_${qObj.qIdx}`, false); }
      document.getElementById("btn-next-question").classList.remove("hidden");
    });
    opts.appendChild(btn);
  });
}

document.getElementById("quiz-mastery-filter").addEventListener("change", () => { STATE.quizIndex = 0; renderQuiz(); });
document.getElementById("btn-next-question").addEventListener("click", () => { STATE.quizIndex++; renderQuiz(); });

const dictCategorySelect = document.getElementById("dict-category-filter");
[...new Set(DICTIONARY.map(d => d.theme))].forEach(theme => { const opt = document.createElement("option"); opt.value = theme; opt.textContent = theme; dictCategorySelect.appendChild(opt); });

function renderDictionary() {
  const listEl = document.getElementById("dict-list");
  const term = document.getElementById("dict-search").value.toLowerCase().trim();
  const sel = dictCategorySelect.value;
  const filtered = DICTIONARY.filter(d => (sel === "all" || d.theme === sel) && (d.term.toLowerCase().includes(term) || d.def.toLowerCase().includes(term)));
  document.getElementById("dict-count").textContent = filtered.length;
  const grouped = {};
  filtered.forEach(item => { (grouped[item.theme] = grouped[item.theme] || []).push(item); });
  listEl.innerHTML = Object.keys(grouped).map(theme => `<div class="dict-theme-group"><h3 class="dict-theme-title">${theme} (${grouped[theme].length})</h3><div class="dict-grid">${grouped[theme].sort((a,b) => a.term.localeCompare(b.term, "es")).map(d => `<div class="dict-item"><h4>${d.term}</h4><p>${d.def}</p></div>`).join("")}</div></div>`).join("");
}

document.getElementById("dict-search").addEventListener("input", renderDictionary);
dictCategorySelect.addEventListener("change", renderDictionary);

function renderChallenges() {
  document.getElementById("challenges-list").innerHTML = CHALLENGES.map(c => `<div class="challenge-card"><div><h3>${c.title}</h3><p>${c.desc}</p></div><button class="btn-primary" onclick="startChallenge('${c.id}')">Iniciar (+${c.xp} XP)</button></div>`).join("");
}

window.startChallenge = function(id) {
  if (STATE.challengeTimer) clearInterval(STATE.challengeTimer);
  const arena = document.getElementById("challenge-arena");
  const ch = CHALLENGES.find(c => c.id === id);
  const showErr = document.getElementById("chk-show-answer").checked;
  arena.classList.remove("hidden");
  let seconds = 60, score = 0, step = 0, paused = false;
  const pool = QUIZ_QUESTIONS.map((q, idx) => ({ ...q, qIdx: idx })).sort(() => Math.random() - 0.5);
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
      const ok = Number(b.dataset.i) === q.answer;
      recordResult(`q_${q.qIdx}`, ok);
      if (ok) { score++; b.classList.add("correct"); setTimeout(nextStep, 350); }
      else {
        b.classList.add("wrong");
        if (showErr) { paused = true; btns[q.answer].classList.add("correct"); const fb = document.getElementById("ch-feedback"); fb.textContent = `Correcta: ${q.options[q.answer]}. ${q.info}`; fb.classList.remove("hidden"); const nx = document.getElementById("ch-next"); nx.classList.remove("hidden"); nx.addEventListener("click", nextStep); }
        else setTimeout(nextStep, 350);
      }
    }));
  }
  function nextStep() { step++; if (step >= 5) { clearInterval(STATE.challengeTimer); finishChallenge(); } else renderStep(); }
  function finishChallenge() {
    const earned = score >= 3 ? ch.xp : score * 15; STATE.xp += earned; saveState();
    arena.innerHTML = `<h3>Reto finalizado</h3><p style="margin:0.5rem 0">Aciertos: ${score}/5 (+${earned} XP)</p><div class="arena-actions"><button class="btn-primary" onclick="startChallenge('${id}')">Nuevo Reto</button><button class="btn-secondary" onclick="document.getElementById('challenge-arena').classList.add('hidden')">Cerrar</button></div>`;
  }
  renderStep();
};

document.getElementById("btn-reset-progress").addEventListener("click", () => { STATE.xp = 0; STATE.learned = []; STATE.mastery = {}; saveState(); applyCardFilters(); renderQuiz(); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
saveState(); renderCard(); renderQuiz(); renderDictionary(); renderChallenges();

let VU_SCORE = Number(localStorage.getItem("cosmos_vu_score") || 0);

function updateVuMeter(delta = 0) {
  VU_SCORE = Math.max(0, Math.min(1000, VU_SCORE + delta));
  localStorage.setItem("cosmos_vu_score", VU_SCORE);
  const ranks = [
    { min: 0, label: "Nivel 1: Observador Nocturno" },
    { min: 150, label: "Nivel 2: Aficionado Estelar" },
    { min: 350, label: "Nivel 3: Explorador Orbital" },
    { min: 650, label: "Nivel 4: Astrofísico" },
    { min: 900, label: "Nivel 5: Maestro del Cosmos" }
  ];
  const currentRank = [...ranks].reverse().find(r => VU_SCORE >= r.min) || ranks[0];
  document.getElementById("vu-rank-title").textContent = currentRank.label;
  document.getElementById("vu-score-label").textContent = `${VU_SCORE} / 1000 PTS`;

  const bar = document.getElementById("vu-meter-bar");
  const activeLeds = Math.round((VU_SCORE / 1000) * 20);
  bar.innerHTML = Array.from({ length: 20 }, (_, i) => {
    if (i >= activeLeds) return `<span class="vu-led"></span>`;
    const cls = i < 10 ? "on-green" : i < 15 ? "on-yellow" : i < 18 ? "on-orange" : "on-peak";
    return `<span class="vu-led ${cls}"></span>`;
  }).join("");
}

const _origRecordResult = recordResult;
recordResult = function(key, isCorrect) {
  _origRecordResult(key, isCorrect);
  updateVuMeter(isCorrect ? 25 : -20);
};

document.getElementById("btn-reset-progress").addEventListener("click", () => {
  VU_SCORE = 0;
  updateVuMeter(0);
});

updateVuMeter(0);
