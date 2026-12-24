const STATE = {
  xp: Number(localStorage.getItem("cosmos_xp") || 0),
  learned: JSON.parse(localStorage.getItem("cosmos_learned") || "[]"),
  favs: JSON.parse(localStorage.getItem("cosmos_favs") || "[]"),
  mastery: JSON.parse(localStorage.getItem("cosmos_mastery") || "{}"),
  vuScore: Number(localStorage.getItem("cosmos_vu_score") || 0),
  soundOn: localStorage.getItem("cosmos_sound") !== "off",
  nightVision: localStorage.getItem("cosmos_night") === "on",
  streak: Number(localStorage.getItem("cosmos_streak") || 1),
  currentIndex: 0,
  orderMode: "sequential",
  filteredSecrets: [...SECRETS],
  quizIndex: 0,
  challengeTimer: null
};

(function checkDailyStreak() {
  const today = new Date().toISOString().slice(0, 10);
  const last = localStorage.getItem("cosmos_last_day");
  if (last && last !== today) {
    const diffDays = Math.round((new Date(today) - new Date(last)) / 86400000);
    STATE.streak = diffDays === 1 ? STATE.streak + 1 : 1;
  }
  localStorage.setItem("cosmos_last_day", today);
  localStorage.setItem("cosmos_streak", STATE.streak);
})();

function playTone(type) {
  if (!STATE.soundOn) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.type = type === "ok" ? "sine" : "triangle";
    osc.frequency.setValueAtTime(type === "ok" ? 520 : 220, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(type === "ok" ? 780 : 140, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.start(); osc.stop(ctx.currentTime + 0.18);
  } catch (e) {}
}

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
    playTone("ok");
  } else {
    STATE.mastery[key].wrong++;
    playTone("err");
  }
  updateVuMeter(isCorrect ? 25 : -20);
  saveState();
}

function updateVuMeter(delta = 0) {
  STATE.vuScore = Math.max(0, Math.min(1000, STATE.vuScore + delta));
  localStorage.setItem("cosmos_vu_score", STATE.vuScore);
  const ranks = [
    { min: 0, label: "Nivel 1: Observador Nocturno" },
    { min: 150, label: "Nivel 2: Aficionado Estelar" },
    { min: 350, label: "Nivel 3: Explorador Orbital" },
    { min: 650, label: "Nivel 4: Astrofísico" },
    { min: 900, label: "Nivel 5: Maestro del Cosmos" }
  ];
  const rank = [...ranks].reverse().find(r => STATE.vuScore >= r.min) || ranks[0];
  document.getElementById("vu-rank-title").textContent = rank.label;
  document.getElementById("vu-score-label").textContent = `${STATE.vuScore} / 1000 PTS`;
  const activeLeds = Math.round((STATE.vuScore / 1000) * 100);
  document.getElementById("vu-meter-bar").innerHTML = Array.from({ length: 100 }, (_, i) => {
    if (i >= activeLeds) return `<span class="vu-led"></span>`;
    const cls = i < 50 ? "on-green" : i < 75 ? "on-yellow" : i < 90 ? "on-orange" : "on-peak";
    return `<span class="vu-led ${cls}"></span>`;
  }).join("");
}

function saveState() {
  localStorage.setItem("cosmos_xp", STATE.xp);
  localStorage.setItem("cosmos_learned", JSON.stringify(STATE.learned));
  localStorage.setItem("cosmos_favs", JSON.stringify(STATE.favs));
  localStorage.setItem("cosmos_mastery", JSON.stringify(STATE.mastery));
  document.getElementById("streak-display").textContent = `${STATE.streak}d`;
  document.getElementById("xp-display").textContent = `${STATE.xp} XP`;
  document.getElementById("learned-display").textContent = `${STATE.learned.length}/${SECRETS.length}`;
  updateMasteryCounts();
  renderMedals();
}

const btnNight = document.getElementById("btn-night-vision");
if (STATE.nightVision) document.body.classList.add("night-vision");
btnNight.textContent = STATE.nightVision ? "Luz Roja: ON" : "Luz Roja: OFF";
btnNight.addEventListener("click", () => {
  STATE.nightVision = !STATE.nightVision;
  document.body.classList.toggle("night-vision", STATE.nightVision);
  btnNight.textContent = STATE.nightVision ? "Luz Roja: ON" : "Luz Roja: OFF";
  localStorage.setItem("cosmos_night", STATE.nightVision ? "on" : "off");
});

const btnSound = document.getElementById("btn-sound-toggle");
btnSound.textContent = STATE.soundOn ? "Sonido: ON" : "Sonido: OFF";
btnSound.addEventListener("click", () => {
  STATE.soundOn = !STATE.soundOn;
  btnSound.textContent = STATE.soundOn ? "Sonido: ON" : "Sonido: OFF";
  localStorage.setItem("cosmos_sound", STATE.soundOn ? "on" : "off");
});

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

(function initDailyBanner() {
  if (!SECRETS.length) return;
  const dayNum = Math.floor(Date.now() / 86400000);
  const daily = SECRETS[dayNum % SECRETS.length];
  const banner = document.getElementById("daily-secret-banner");
  banner.innerHTML = `<div><strong>Secreto del Día (#${daily.id}):</strong> ${daily.title}</div><button class="btn-secondary" id="btn-open-daily">Ver</button>`;
  document.getElementById("btn-open-daily").addEventListener("click", () => {
    document.getElementById("block-filter").value = "all";
    document.getElementById("card-mastery-filter").value = "all";
    document.getElementById("card-search").value = "";
    applyCardFilters();
    const idx = STATE.filteredSecrets.findIndex(s => s.id === daily.id);
    if (idx >= 0) { STATE.currentIndex = idx; renderCard(); }
  });
})();

const blockSelect = document.getElementById("block-filter");
BLOCKS.forEach(b => { const opt = document.createElement("option"); opt.value = b.id; opt.textContent = `Bloque ${b.id}: ${b.name} (${b.range[0]}-${b.range[1]})`; blockSelect.appendChild(opt); });

function updateMasteryCounts() {
  const c = { fav: STATE.favs.length, easy: 0, hard: 0, "very-hard": 0 };
  SECRETS.forEach(s => {
    const d = STATE.learned.includes(s.id) && getDifficulty(`s_${s.id}`) === "new" ? "easy" : getDifficulty(`s_${s.id}`);
    if (c[d] !== undefined) c[d]++;
  });
  const cm = document.getElementById("card-mastery-filter");
  cm.options[1].textContent = `Favoritas (${c.fav})`;
  cm.options[2].textContent = `Aprendidas / Fáciles (${c.easy})`;
  cm.options[3].textContent = `Difíciles (${c.hard})`;
  cm.options[4].textContent = `Muy difíciles (${c["very-hard"]})`;
}

function applyCardFilters() {
  const bVal = blockSelect.value;
  const mVal = document.getElementById("card-mastery-filter").value;
  const q = document.getElementById("card-search").value.toLowerCase().trim();
  STATE.filteredSecrets = SECRETS.filter(s => {
    const okBlock = bVal === "all" || s.block === Number(bVal);
    const diff = STATE.learned.includes(s.id) && getDifficulty(`s_${s.id}`) === "new" ? "easy" : getDifficulty(`s_${s.id}`);
    const okDiff = mVal === "all" || (mVal === "fav" ? STATE.favs.includes(s.id) : diff === mVal);
    const okSearch = !q || String(s.id) === q || s.title.toLowerCase().includes(q) || s.body.toLowerCase().includes(q);
    return okBlock && okDiff && okSearch;
  }).sort((a, b) => a.id - b.id);
  STATE.currentIndex = 0;
  renderCard();
}

blockSelect.addEventListener("change", applyCardFilters);
document.getElementById("card-mastery-filter").addEventListener("change", applyCardFilters);
document.getElementById("card-search").addEventListener("input", applyCardFilters);

const btnOrder = document.getElementById("btn-order-card");
const btnRandom = document.getElementById("btn-random-card");
btnOrder.addEventListener("click", () => { STATE.orderMode = "sequential"; btnOrder.classList.add("active-mode"); btnRandom.classList.remove("active-mode"); applyCardFilters(); });
btnRandom.addEventListener("click", () => { STATE.orderMode = "random"; btnRandom.classList.add("active-mode"); btnOrder.classList.remove("active-mode"); if (STATE.filteredSecrets.length > 1) STATE.currentIndex = Math.floor(Math.random() * STATE.filteredSecrets.length); renderCard(); });

function renderCard() {
  const list = STATE.filteredSecrets;
  const badge = document.getElementById("card-mastery-badge");
  if (!list.length) {
    document.getElementById("card-number").textContent = "0 resultados";
    document.getElementById("card-title").textContent = "No hay tarjetas con ese filtro";
    document.getElementById("card-body").textContent = "Prueba limpiando el buscador o cambiando la categoría.";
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
  document.getElementById("btn-fav").textContent = STATE.favs.includes(item.id) ? "En Favoritos" : "Favorito";
  document.getElementById("btn-mark-learned").textContent = STATE.learned.includes(item.id) ? "Aprendido (+1 XP)" : "Marcar aprendido";
}

document.getElementById("btn-prev").addEventListener("click", () => { if (STATE.filteredSecrets.length) { STATE.currentIndex = (STATE.currentIndex - 1 + STATE.filteredSecrets.length) % STATE.filteredSecrets.length; renderCard(); } });
document.getElementById("btn-next").addEventListener("click", () => { if (!STATE.filteredSecrets.length) return; STATE.currentIndex = STATE.orderMode === "random" && STATE.filteredSecrets.length > 1 ? Math.floor(Math.random() * STATE.filteredSecrets.length) : (STATE.currentIndex + 1) % STATE.filteredSecrets.length; renderCard(); });
document.getElementById("btn-fav").addEventListener("click", () => {
  const item = STATE.filteredSecrets[STATE.currentIndex]; if (!item) return;
  if (STATE.favs.includes(item.id)) STATE.favs = STATE.favs.filter(id => id !== item.id);
  else STATE.favs.push(item.id);
  saveState(); renderCard();
});
document.getElementById("btn-share").addEventListener("click", () => {
  const item = STATE.filteredSecrets[STATE.currentIndex]; if (!item) return;
  navigator.clipboard.writeText(`${item.title}\n\n${item.body}\n\n— 1.000 Secretos del Cosmos`).catch(() => {});
  const btn = document.getElementById("btn-share"); btn.textContent = "Copiado"; setTimeout(() => btn.textContent = "Copiar", 1200);
});
document.getElementById("btn-mark-learned").addEventListener("click", () => {
  const item = STATE.filteredSecrets[STATE.currentIndex];
  if (item && !STATE.learned.includes(item.id)) { STATE.learned.push(item.id); STATE.xp += 10; recordResult(`s_${item.id}`, true); renderCard(); }
});

SECRETS.forEach(s => {
  const splitTitle = s.title.match(/^([^.?!]+[.?!]?)([A-ZÁÉÍÓÚÑ¿¡].*)$/);
  if (splitTitle && splitTitle[1].length > 15) {
    s.title = splitTitle[1].trim();
    s.body = (splitTitle[2] + "\n" + s.body).trim();
  }
  s.body = s.body.replace(/([a-záéíóúñ\?\!\)])([A-ZÁÉÍÓÚÑ¿¡])/g, "$1\n$2");
});

const SECRET_QUIZZES = SECRETS.flatMap((s, i) => {
  const blockObj = BLOCKS.find(b => b.id === s.block);
  const otherTitles = SECRETS.filter((_, idx) => idx !== i).sort(() => Math.random() - 0.5).slice(0, 3).map(x => x.title);
  const optsTitle = [s.title, ...otherTitles].sort(() => Math.random() - 0.5);
  const otherBlocks = BLOCKS.filter(b => b.id !== s.block).sort(() => Math.random() - 0.5).slice(0, 3).map(b => b.name);
  const optsBlock = [blockObj.name, ...otherBlocks].sort(() => Math.random() - 0.5);
  const firstSentence = s.body.split("\n")[0];
  const isTrue = i % 2 === 0;
  const fakeS = SECRETS[(i + 37) % SECRETS.length];
  const statement = isTrue ? s.title : `${s.title.split(":")[0]} ocurre igual que en ${fakeS.title.slice(0, 40)}...`;
  return [
    { type: "secret", q: `Según este dato: "${firstSentence}" ¿Cuál es el secreto correcto?`, options: optsTitle, answer: optsTitle.indexOf(s.title), info: `Secreto #${s.id}: ${s.title}`, key: `st_${s.id}` },
    { type: "block", q: `¿A qué área astronómica corresponde: "${s.title}"?`, options: optsBlock, answer: optsBlock.indexOf(blockObj.name), info: `Bloque ${s.block}: ${blockObj.name}.`, key: `sb_${s.id}` },
    { type: "tf", q: `Verdadero o Falso: "${statement}"`, options: ["Verdadero", "Falso"], answer: isTrue ? 0 : 1, info: `${s.title}. ${firstSentence}`, key: `sv_${s.id}` }
  ];
});

const DATA_QUIZZES = SECRETS.map(s => {
  const m = s.body.match(/\b(\d+(?:[.,]\d+)?\s*(?:kilómetros|años luz|grados|días|horas|millones|billones|%|veces))\b/i);
  if (!m) return null;
  const realVal = m[1], num = parseFloat(realVal.replace(".", "").replace(",", "."));
  if (isNaN(num) || num <= 1) return null;
  const unit = realVal.replace(/^[\d.,\s]+/, "");
  const opts = [...new Set([realVal, Math.round(num * 2) + " " + unit, Math.max(1, Math.round(num / 2)) + " " + unit, Math.round(num * 10) + " " + unit])].slice(0, 4).sort(() => Math.random() - 0.5);
  if (opts.length < 3) return null;
  return { type: "data", q: `Completa el dato (${s.title}): "${s.body.split("\n")[0].replace(realVal, "[ ___ ]")}"`, options: opts, answer: opts.indexOf(realVal), info: `Valor exacto: ${realVal}.`, key: `sd_${s.id}` };
}).filter(Boolean);

const ALL_QUIZ_POOL = [
  ...QUIZ_QUESTIONS.map((q, i) => ({ ...q, type: "dict", key: `q_${i}` })),
  ...DICTIONARY.map((d, i) => {
    const others = DICTIONARY.filter((_, idx) => idx !== i).sort(() => Math.random() - 0.5).slice(0, 3);
    const opts = [d.term, ...others.map(o => o.term)].sort(() => Math.random() - 0.5);
    return { type: "dict", q: `¿Qué concepto astronómico corresponde a: "${d.def}"?`, options: opts, answer: opts.indexOf(d.term), info: `${d.term}: ${d.def}`, key: `dq_${i}` };
  }),
  ...SECRET_QUIZZES,
  ...DATA_QUIZZES
].sort(() => Math.random() - 0.5);

document.getElementById("quiz-pool-size").textContent = ALL_QUIZ_POOL.length;

function renderQuiz() {
  const f = document.getElementById("quiz-mastery-filter").value;
  const list = ALL_QUIZ_POOL.filter(item => f === "all" || getDifficulty(item.key) === f);
  const badge = document.getElementById("quiz-badge");
  if (!list.length) { document.getElementById("quiz-question").textContent = "No hay preguntas en esta categoría aún."; document.getElementById("quiz-options").innerHTML = ""; badge.textContent = "-"; return; }
  const qObj = list[STATE.quizIndex % list.length];
  const diff = getDifficulty(qObj.key);
  const labels = { new: "Nueva", easy: "Fácil", hard: "Difícil", "very-hard": "Muy difícil" };
  badge.className = `badge ${diff}`; badge.textContent = labels[diff];
  document.getElementById("quiz-index").textContent = `${(STATE.quizIndex % list.length) + 1} / ${list.length}`;
  document.getElementById("quiz-question").textContent = qObj.q;
  document.getElementById("quiz-feedback").textContent = "";
  document.getElementById("btn-next-question").classList.add("hidden");
  const opts = document.getElementById("quiz-options"); opts.innerHTML = "";
  qObj.options.forEach((txt, idx) => {
    const btn = document.createElement("button"); btn.className = "option-btn"; btn.textContent = txt;
    btn.addEventListener("click", () => {
      document.querySelectorAll("#quiz-options .option-btn").forEach(b => b.disabled = true);
      const fb = document.getElementById("quiz-feedback");
      if (idx === qObj.answer) { btn.classList.add("correct"); fb.textContent = `Correcto (+1 XP). ${qObj.info}`; STATE.xp += 20; recordResult(qObj.key, true); }
      else { btn.classList.add("wrong"); document.querySelectorAll("#quiz-options .option-btn")[qObj.answer].classList.add("correct"); fb.textContent = `Incorrecto. ${qObj.info}`; recordResult(qObj.key, false); }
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
  const grouped = {}; filtered.forEach(item => { (grouped[item.theme] = grouped[item.theme] || []).push(item); });
  listEl.innerHTML = Object.keys(grouped).map(theme => `<div class="dict-theme-group"><h3 class="dict-theme-title">${theme} (${grouped[theme].length})</h3><div class="dict-grid">${grouped[theme].sort((a,b) => a.term.localeCompare(b.term, "es")).map(d => `<div class="dict-item"><h4>${d.term}</h4><p>${d.def}</p></div>`).join("")}</div></div>`).join("");
}
document.getElementById("dict-search").addEventListener("input", renderDictionary);
dictCategorySelect.addEventListener("change", renderDictionary);

function renderChallenges() {
  document.getElementById("challenges-list").innerHTML = CHALLENGES.map(c => `<div class="challenge-card"><div><h3>${c.title}</h3><p>${c.desc}</p></div><button class="btn-primary" onclick="startChallenge('${c.id}')">Iniciar (+${c.xp} XP)</button></div>`).join("");
}
window.startChallenge = function(id) {
  if (STATE.challengeTimer) clearInterval(STATE.challengeTimer);
  const arena = document.getElementById("challenge-arena"), ch = CHALLENGES.find(c => c.id === id), showErr = document.getElementById("chk-show-answer").checked;
  arena.classList.remove("hidden");
  let seconds = 60, score = 0, step = 0, paused = false;
  const pool = [...ALL_QUIZ_POOL].sort(() => Math.random() - 0.5);
  STATE.challengeTimer = setInterval(() => { if (paused) return; seconds--; const t = document.getElementById("ch-timer"); if (t) t.textContent = `${seconds}s`; if (seconds <= 0) { clearInterval(STATE.challengeTimer); finishChallenge(); } }, 1000);
  function renderStep() {
    paused = false; const q = pool[step % pool.length];
    arena.innerHTML = `<div class="card-meta"><span>${ch.title} (${step + 1}/5)</span><span id="ch-timer">${seconds}s</span></div><h3>${q.q}</h3><div class="options-grid">${q.options.map((o, i) => `<button class="option-btn" data-i="${i}">${o}</button>`).join("")}</div><p id="ch-feedback" class="feedback hidden"></p><button id="ch-next" class="btn-primary hidden">Siguiente</button>`;
    const btns = arena.querySelectorAll(".option-btn");
    btns.forEach(b => b.addEventListener("click", () => {
      btns.forEach(x => x.disabled = true); const ok = Number(b.dataset.i) === q.answer; recordResult(q.key, ok);
      if (ok) { score++; b.classList.add("correct"); setTimeout(nextStep, 350); }
      else { b.classList.add("wrong"); if (showErr) { paused = true; btns[q.answer].classList.add("correct"); const fb = document.getElementById("ch-feedback"); fb.textContent = `Correcta: ${q.options[q.answer]}. ${q.info}`; fb.classList.remove("hidden"); const nx = document.getElementById("ch-next"); nx.classList.remove("hidden"); nx.addEventListener("click", nextStep); } else setTimeout(nextStep, 350); }
    }));
  }
  function nextStep() { step++; if (step >= 5) { clearInterval(STATE.challengeTimer); finishChallenge(); } else renderStep(); }
  function finishChallenge() { const earned = score >= 3 ? ch.xp : score * 15; STATE.xp += earned; saveState(); arena.innerHTML = `<h3>Reto finalizado</h3><p style="margin:0.5rem 0">Aciertos: ${score}/5 (+${earned} XP)</p><div class="arena-actions"><button class="btn-primary" onclick="startChallenge('${id}')">Nuevo Reto</button><button class="btn-secondary" onclick="document.getElementById('challenge-arena').classList.add('hidden')">Cerrar</button></div>`; }
  renderStep();
};

function renderMedals() {
  const medals = [
    { title: "Primer Paso Cósmico", desc: "Aprende tu primer secreto astronómico.", ok: STATE.learned.length >= 1 },
    { title: "Explorador de 100 Secretos", desc: "Domina 100 tarjetas del universo.", ok: STATE.learned.length >= 100 },
    { title: "Conquistador del Cosmos", desc: "Completa los 1.000 secretos del libro.", ok: STATE.learned.length >= 1000 },
    { title: "Coleccionista Estelar", desc: "Guarda al menos 10 tarjetas en Favoritos.", ok: STATE.favs.length >= 10 },
    { title: "Rango Astrofísico", desc: "Alcanza 650 puntos en el VU Meter.", ok: STATE.vuScore >= 650 },
    { title: "Maestro del Cosmos", desc: "Llena al máximo (1000 PTS) el VU Meter.", ok: STATE.vuScore >= 1000 }
  ];
  document.getElementById("medals-grid").innerHTML = medals.map(m => `<div class="medal-card ${m.ok ? "unlocked" : ""}"><h4>${m.title} ${m.ok ? "(Desbloqueada)" : ""}</h4><p>${m.desc}</p></div>`).join("");
}

document.getElementById("btn-export-data").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(STATE)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "respaldo_secretos_cosmos.json"; a.click();
});
document.getElementById("input-import-data").addEventListener("change", e => {
  const file = e.target.files[0]; if (!file) return;
  const r = new FileReader(); r.onload = () => { try { Object.assign(STATE, JSON.parse(r.result)); saveState(); updateVuMeter(0); applyCardFilters(); renderQuiz(); } catch (err) {} }; r.readAsText(file);
});

let deferredPrompt;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferredPrompt = e; document.getElementById("btn-install-pwa").classList.remove("hidden"); });
document.getElementById("btn-install-pwa").addEventListener("click", async () => { if (!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; document.getElementById("btn-install-pwa").classList.add("hidden"); });

document.getElementById("btn-reset-progress").addEventListener("click", () => { STATE.xp = 0; STATE.learned = []; STATE.favs = []; STATE.mastery = {}; STATE.vuScore = 0; updateVuMeter(0); saveState(); applyCardFilters(); renderQuiz(); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
updateVuMeter(0); saveState(); renderCard(); renderQuiz(); renderDictionary(); renderChallenges();

let COMBO_STREAK = Number(localStorage.getItem("cosmos_combo") || 0);

recordResult = function(key, isCorrect) {
  if (!STATE.mastery[key]) STATE.mastery[key] = { right: 0, wrong: 0 };
  if (isCorrect) {
    STATE.mastery[key].right++;
    if (STATE.mastery[key].wrong > 0 && STATE.mastery[key].right >= 2) STATE.mastery[key].wrong--;
    COMBO_STREAK++;
    let pts = 1;
    if (COMBO_STREAK % 10 === 0) {
      pts += 10;
      const dbLabel = document.getElementById("vu-score-label");
      if (dbLabel) dbLabel.style.color = "#4ade80";
      setTimeout(() => { if (dbLabel) dbLabel.style.color = ""; }, 1500);
    }
    playTone("ok");
    updateVuMeter(pts);
  } else {
    STATE.mastery[key].wrong++;
    COMBO_STREAK = 0;
    playTone("err");
    updateVuMeter(-1);
  }
  localStorage.setItem("cosmos_combo", COMBO_STREAK);
  saveState();
};

// Separar párrafos pegados en textos importados desde Word
SECRETS.forEach(s => {
  s.body = s.body.replace(/([a-záéíóúñ\?\!\)])([A-ZÁÉÍÓÚÑ¿¡])/g, "$1\n$2");
});
renderCard();

// Atajos de teclado: Flechas Izquierda/Derecha para navegar tarjetas y Espacio para Marcar aprendido
document.addEventListener("keydown", e => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
  const cardsActive = document.getElementById("tab-tarjetas").classList.contains("active");
  if (!cardsActive) return;
  if (e.key === "ArrowRight") document.getElementById("btn-next").click();
  if (e.key === "ArrowLeft") document.getElementById("btn-prev").click();
  if (e.key === " ") { e.preventDefault(); document.getElementById("btn-mark-learned").click(); }
});

const fbModal = document.getElementById("feedback-modal");
const fbText = document.getElementById("feedback-text");
const fbPrefix = "Problema o sugestión para app 1.000 Secretos del Cosmos: ";

document.getElementById("btn-open-feedback").addEventListener("click", () => {
  if (!fbText.value.startsWith(fbPrefix)) fbText.value = fbPrefix;
  fbModal.classList.remove("hidden");
  fbText.focus();
  fbText.setSelectionRange(fbText.value.length, fbText.value.length);
});

document.getElementById("btn-close-feedback").addEventListener("click", () => fbModal.classList.add("hidden"));

document.getElementById("btn-send-feedback").addEventListener("click", () => {
  const subject = encodeURIComponent("Problema o sugestión para app 1.000 Secretos del Cosmos");
  const body = encodeURIComponent(fbText.value.trim());
  window.location.href = `mailto:edicioneschalkana@gmail.com?subject=${subject}&body=${body}`;
  fbModal.classList.add("hidden");
});

const _origRenderCard = renderCard;
renderCard = function() {
  _origRenderCard();
  const item = STATE.filteredSecrets[STATE.currentIndex];
  if (item) {
    document.getElementById("btn-mark-learned").textContent = STATE.learned.includes(item.id)
      ? "Aprendido (+1 PT)"
      : "Marcar aprendido (+1 PT)";
  }
};
renderCard();

// Sincronizar contador superior (PTS) exactamente con el VU Meter (+1 PT / +10 bonus)
const _origSaveState = saveState;
saveState = function() {
  STATE.xp = STATE.vuScore;
  _origSaveState();
  document.getElementById("xp-display").textContent = `${STATE.vuScore} PTS`;
};
saveState();

function showBonusToast(msg) {
  const toast = document.getElementById("bonus-toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.remove("hidden");
  playTone("ok");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => toast.classList.add("hidden"), 3800);
}

const _prevRecord = recordResult;
recordResult = function(key, isCorrect, customPts = null) {
  const beforeCombo = COMBO_STREAK;
  _prevRecord(key, isCorrect);
  if (isCorrect) {
    if (customPts !== null) updateVuMeter(customPts - 1);
    if (COMBO_STREAK > beforeCombo && COMBO_STREAK % 10 === 0) {
      showBonusToast(`¡Regalo de Racha! 10 aciertos seguidos: +10 PTS de bonificación`);
    }
  }
};

document.getElementById("quiz-type-filter").addEventListener("change", () => { STATE.quizIndex = 0; renderQuiz(); });
renderQuiz = function() {
  const f = document.getElementById("quiz-mastery-filter").value;
  const t = document.getElementById("quiz-type-filter").value;
  const list = ALL_QUIZ_POOL.filter(item => (f === "all" || getDifficulty(item.key) === f) && (t === "all" || item.type === t));
  const badge = document.getElementById("quiz-badge");
  if (!list.length) { document.getElementById("quiz-question").textContent = "No hay preguntas en este filtro aún."; document.getElementById("quiz-options").innerHTML = ""; badge.textContent = "-"; return; }
  const qObj = list[STATE.quizIndex % list.length];
  const diff = getDifficulty(qObj.key);
  const labels = { new: "Nueva", easy: "Fácil", hard: "Difícil", "very-hard": "Muy difícil" };
  badge.className = `badge ${diff}`; badge.textContent = labels[diff];
  document.getElementById("quiz-index").textContent = `${(STATE.quizIndex % list.length) + 1} / ${list.length}`;
  document.getElementById("quiz-question").textContent = qObj.q;
  document.getElementById("quiz-feedback").textContent = "";
  document.getElementById("btn-next-question").classList.add("hidden");
  const opts = document.getElementById("quiz-options"); opts.innerHTML = "";
  qObj.options.forEach((txt, idx) => {
    const btn = document.createElement("button"); btn.className = "option-btn"; btn.textContent = txt;
    btn.addEventListener("click", () => {
      document.querySelectorAll("#quiz-options .option-btn").forEach(b => b.disabled = true);
      const fb = document.getElementById("quiz-feedback");
      if (idx === qObj.answer) { btn.classList.add("correct"); fb.textContent = `Correcto (+1 PT). ${qObj.info}`; recordResult(qObj.key, true, 1); }
      else { btn.classList.add("wrong"); document.querySelectorAll("#quiz-options .option-btn")[qObj.answer].classList.add("correct"); fb.textContent = `Incorrecto. ${qObj.info}`; recordResult(qObj.key, false); }
      document.getElementById("btn-next-question").classList.remove("hidden");
    });
    opts.appendChild(btn);
  });
};
renderQuiz();

const CHALLENGE_RULES = [
  { id: "c1", title: "Reto Relámpago (60s)", desc: "+2 PTS por acierto (+1x bono = 20 PTS si aciertas las 5).", pts: 2, filter: null },
  { id: "c2", title: "Cazador de Mitos", desc: "+5 PTS por acierto (+1x bono = 50 PTS si aciertas las 5).", pts: 5, filter: "tf" },
  { id: "c3", title: "Desafío Experto", desc: "+10 PTS por acierto (+1x bono = 100 PTS si aciertas las 5).", pts: 10, filter: "data" }
];
document.getElementById("challenges-list").innerHTML = CHALLENGE_RULES.map(c => `<div class="challenge-card"><div><h3>${c.title}</h3><p>${c.desc}</p></div><button class="btn-primary" onclick="startChallenge('${c.id}')">Iniciar (+${c.pts} PTS)</button></div>`).join("");

window.startChallenge = function(id) {
  if (STATE.challengeTimer) clearInterval(STATE.challengeTimer);
  const arena = document.getElementById("challenge-arena"), ch = CHALLENGE_RULES.find(c => c.id === id), showErr = document.getElementById("chk-show-answer").checked;
  arena.classList.remove("hidden");
  let seconds = 60, score = 0, step = 0, paused = false;
  const base = ch.filter ? ALL_QUIZ_POOL.filter(x => x.type === ch.filter) : ALL_QUIZ_POOL;
  const pool = [...base].sort(() => Math.random() - 0.5);
  STATE.challengeTimer = setInterval(() => { if (paused) return; seconds--; const t = document.getElementById("ch-timer"); if (t) t.textContent = `${seconds}s`; if (seconds <= 0) { clearInterval(STATE.challengeTimer); finishChallenge(); } }, 1000);
  function renderStep() {
    paused = false; const q = pool[step % pool.length];
    arena.innerHTML = `<div class="card-meta"><span>${ch.title} (${step + 1}/5)</span><span id="ch-timer">${seconds}s</span></div><h3>${q.q}</h3><div class="options-grid">${q.options.map((o, i) => `<button class="option-btn" data-i="${i}">${o}</button>`).join("")}</div><p id="ch-feedback" class="feedback hidden"></p><button id="ch-next" class="btn-primary hidden">Siguiente</button>`;
    const btns = arena.querySelectorAll(".option-btn");
    btns.forEach(b => b.addEventListener("click", () => {
      btns.forEach(x => x.disabled = true); const ok = Number(b.dataset.i) === q.answer;
      recordResult(q.key, ok, ok ? ch.pts : null);
      if (ok) { score++; b.classList.add("correct"); setTimeout(nextStep, 350); }
      else { b.classList.add("wrong"); if (showErr) { paused = true; btns[q.answer].classList.add("correct"); const fb = document.getElementById("ch-feedback"); fb.textContent = `Correcta: ${q.options[q.answer]}. ${q.info}`; fb.classList.remove("hidden"); const nx = document.getElementById("ch-next"); nx.classList.remove("hidden"); nx.addEventListener("click", nextStep); } else setTimeout(nextStep, 350); }
    }));
  }
  function nextStep() { step++; if (step >= 5) { clearInterval(STATE.challengeTimer); finishChallenge(); } else renderStep(); }
  function finishChallenge() {
    const baseEarned = score * ch.pts;
    let totalEarned = baseEarned;
    if (score === 5) {
      updateVuMeter(baseEarned);
      totalEarned = baseEarned * 2;
      showBonusToast(`¡Reto Perfecto 5/5! Bono +1x de regalo: +${baseEarned} PTS extra (${totalEarned} PTS total)`);
    }
    saveState();
    arena.innerHTML = `<h3>Reto finalizado</h3><p style="margin:0.5rem 0">Aciertos: ${score}/5 (+${totalEarned} PTS${score === 5 ? " con Bono +1x" : ""})</p><div class="arena-actions"><button class="btn-primary" onclick="startChallenge('${id}')">Nuevo Reto</button><button class="btn-secondary" onclick="document.getElementById('challenge-arena').classList.add('hidden')">Cerrar</button></div>`;
  }
  renderStep();
};

// Asegurar cambio inmediato de modalidad y repaso en el Quiz
const quizTypeEl = document.getElementById("quiz-type-filter");
const quizMasteryEl = document.getElementById("quiz-mastery-filter");
const btnNextQuizEl = document.getElementById("btn-next-question");

quizTypeEl.onchange = () => { STATE.quizIndex = 0; renderQuiz(); };
quizMasteryEl.onchange = () => { STATE.quizIndex = 0; renderQuiz(); };
btnNextQuizEl.onclick = () => { STATE.quizIndex++; renderQuiz(); };

renderQuiz();

// Reconstruir Verdadero o Falso usando siempre oraciones científicas completas
ALL_QUIZ_POOL.forEach(item => {
  if (item.type !== "tf") return;
  const id = Number(item.key.replace("sv_", ""));
  const s = SECRETS.find(x => x.id === id);
  if (!s) return;
  const isTrue = id % 2 === 0;
  const firstBodySentence = (s.body.split("\n")[0] || "").trim();
  let statement = (s.title.length < 48 && firstBodySentence.length > 25) ? firstBodySentence : s.title;
  if (!isTrue) {
    const swaps = [
      [/\bMercurio\b/, "Neptuno"], [/\bVenus\b/, "Urano"], [/\bMarte\b/, "Saturno"],
      [/\bJúpiter\b/, "Mercurio"], [/\bSaturno\b/, "Marte"], [/\bUrano\b/, "Venus"],
      [/\bNeptuno\b/, "Júpiter"], [/\bla Tierra\b/, "Plutón"], [/\bla Luna\b/, "el Sol"],
      [/\bel Sol\b/, "la Luna"], [/\baños luz\b/, "kilómetros"], [/\bkilómetros\b/, "años luz"]
    ];
    let changed = false;
    for (const [rx, rep] of swaps) {
      if (rx.test(statement)) { statement = statement.replace(rx, rep); changed = true; break; }
    }
    if (!changed) {
      const mNum = statement.match(/\b(\d+)\b/);
      if (mNum) statement = statement.replace(mNum[1], String(Number(mNum[1]) + 17));
      else statement = "Es científicamente falso que " + statement.charAt(0).toLowerCase() + statement.slice(1);
    }
  }
  item.q = `Verdadero o Falso: "${statement}"`;
  item.answer = isTrue ? 0 : 1;
});
renderQuiz();

// Reunir nombres propios compuestos (Vía Láctea, Sistema Solar, Big Bang, etc.) y reconstruir Verdadero/Falso
SECRETS.forEach(s => {
  s.title = s.title.replace(/\n+/g, " ").replace(/\s{2,}/g, " ").trim();
  s.body = s.body.replace(/\n([A-ZÁÉÍÓÚÑ][a-záéíóúñ*]+)/g, " $1").replace(/\.\s*\./g, ".");
});

ALL_QUIZ_POOL.forEach(item => {
  if (item.type !== "tf") return;
  const id = Number(item.key.replace("sv_", ""));
  const s = SECRETS.find(x => x.id === id);
  if (!s) return;
  const isTrue = id % 2 === 0;
  const firstSentence = (s.body.split(/(?<=[.?!])\s+/)[0] || s.body).trim();
  let statement = s.title.length < 48 && firstSentence.length > 25 ? firstSentence : s.title;
  if (!isTrue) {
    const swaps = [
      [/\bMercurio\b/, "Neptuno"], [/\bVenus\b/, "Urano"], [/\bMarte\b/, "Saturno"],
      [/\bJúpiter\b/, "Mercurio"], [/\bSaturno\b/, "Marte"], [/\bUrano\b/, "Venus"],
      [/\bNeptuno\b/, "Júpiter"], [/\bla Tierra\b/, "Plutón"], [/\bla Luna\b/, "el Sol"],
      [/\bel Sol\b/, "la Luna"], [/\baños luz\b/, "kilómetros"], [/\bkilómetros\b/, "años luz"]
    ];
    let changed = false;
    for (const [rx, rep] of swaps) {
      if (rx.test(statement)) { statement = statement.replace(rx, rep); changed = true; break; }
    }
    if (!changed) {
      const mNum = statement.match(/\b(\d+)\b/);
      if (mNum) statement = statement.replace(mNum[1], String(Number(mNum[1]) + 17));
      else statement = "Es científicamente falso que " + statement.charAt(0).toLowerCase() + statement.slice(1);
    }
  }
  item.q = `Verdadero o Falso: "${statement}"`;
  item.info = `${s.title}. ${firstSentence}`;
  item.answer = isTrue ? 0 : 1;
});
renderCard();
renderQuiz();

// Conectar las 2.338 preguntas limpias extraídas de los libros PDF
if (typeof BOOK_QUIZZES !== "undefined" && BOOK_QUIZZES.length > 0) {
  const cleanPool = ALL_QUIZ_POOL.filter(x => x.type !== "tf" && x.type !== "data");
  ALL_QUIZ_POOL.length = 0;
  ALL_QUIZ_POOL.push(...cleanPool, ...BOOK_QUIZZES);
  ALL_QUIZ_POOL.sort(() => Math.random() - 0.5);
  document.getElementById("quiz-pool-size").textContent = ALL_QUIZ_POOL.length;
  renderQuiz();
}

// Actualizar contadores de Fáciles / Difíciles / Muy difíciles del Quiz con las 4.462 preguntas
const _origUpdateMasteryCounts = updateMasteryCounts;
updateMasteryCounts = function() {
  _origUpdateMasteryCounts();
  const qCounts = { easy: 0, hard: 0, "very-hard": 0 };
  ALL_QUIZ_POOL.forEach(item => {
    const d = getDifficulty(item.key);
    if (qCounts[d] !== undefined) qCounts[d]++;
  });
  const qm = document.getElementById("quiz-mastery-filter");
  if (qm) {
    qm.options[1].textContent = `Fáciles (${qCounts.easy})`;
    qm.options[2].textContent = `Difíciles (${qCounts.hard})`;
    qm.options[3].textContent = `Muy difíciles (${qCounts["very-hard"]})`;
  }
};
updateMasteryCounts();

// Conectar selector de Bloques Temáticos en el Quiz
const quizBlockEl = document.getElementById("quiz-block-filter");
BLOCKS.forEach(b => {
  const opt = document.createElement("option");
  opt.value = b.id;
  opt.textContent = `Bloque ${b.id}: ${b.name}`;
  quizBlockEl.appendChild(opt);
});

ALL_QUIZ_POOL.forEach(item => {
  const m = item.key.match(/^s[tbdv]_(\d+)$/);
  if (m) item.block = Math.floor((Number(m[1]) - 1) / 100) + 1;
});

quizBlockEl.onchange = () => { STATE.quizIndex = 0; renderQuiz(); };

renderQuiz = function() {
  const f = document.getElementById("quiz-mastery-filter").value;
  const t = document.getElementById("quiz-type-filter").value;
  const b = quizBlockEl.value;
  const list = ALL_QUIZ_POOL.filter(item =>
    (f === "all" || getDifficulty(item.key) === f) &&
    (t === "all" || item.type === t) &&
    (b === "all" || item.block === Number(b))
  );
  const badge = document.getElementById("quiz-badge");
  if (!list.length) {
    document.getElementById("quiz-index").textContent = "0 / 0";
    document.getElementById("quiz-question").textContent = "No hay preguntas en esta combinación de filtros (las preguntas de libros aplican cuando Bloque está en 'Todos').";
    document.getElementById("quiz-options").innerHTML = "";
    document.getElementById("quiz-feedback").textContent = "";
    badge.textContent = "-";
    return;
  }
  const qObj = list[STATE.quizIndex % list.length];
  const diff = getDifficulty(qObj.key);
  const labels = { new: "Nueva", easy: "Fácil", hard: "Difícil", "very-hard": "Muy difícil" };
  badge.className = `badge ${diff}`; badge.textContent = labels[diff];
  document.getElementById("quiz-index").textContent = `${(STATE.quizIndex % list.length) + 1} / ${list.length}`;
  document.getElementById("quiz-question").textContent = qObj.q;
  document.getElementById("quiz-feedback").textContent = "";
  document.getElementById("btn-next-question").classList.add("hidden");
  const opts = document.getElementById("quiz-options"); opts.innerHTML = "";
  qObj.options.forEach((txt, idx) => {
    const btn = document.createElement("button"); btn.className = "option-btn"; btn.textContent = txt;
    btn.addEventListener("click", () => {
      document.querySelectorAll("#quiz-options .option-btn").forEach(x => x.disabled = true);
      const fb = document.getElementById("quiz-feedback");
      if (idx === qObj.answer) { btn.classList.add("correct"); fb.textContent = `Correcto (+1 PT). ${qObj.info}`; recordResult(qObj.key, true, 1); }
      else { btn.classList.add("wrong"); document.querySelectorAll("#quiz-options .option-btn")[qObj.answer].classList.add("correct"); fb.textContent = `Incorrecto. ${qObj.info}`; recordResult(qObj.key, false); }
      document.getElementById("btn-next-question").classList.remove("hidden");
    });
    opts.appendChild(btn);
  });
};
renderQuiz();

// Clasificar automáticamente el nivel base de las 1.000 Tarjetas según complejidad temática
SECRETS.forEach(s => {
  if (s.level) return;
  const txt = (s.title + " " + s.body).toLowerCase();
  if (/cuántic|relatividad|entropía|hawking|singularidad|espacio-tiempo|inflación|barión|boltzmann|antrópico|planck/.test(txt)) {
    s.level = "very-hard";
  } else if (s.block === 3 || s.block === 4 || s.block === 6 || /espectroscopia|magnetar|púlsar|cuásar|exoplaneta|radiación|gravitacional/.test(txt)) {
    s.level = "hard";
  } else {
    s.level = "easy";
  }
});

const cardLevelEl = document.getElementById("card-level-filter");
const _origApplyCardFilters = applyCardFilters;
applyCardFilters = function() {
  _origApplyCardFilters();
  const lvl = cardLevelEl.value;
  if (lvl !== "all") {
    STATE.filteredSecrets = STATE.filteredSecrets.filter(s => s.level === lvl);
    STATE.currentIndex = 0;
    renderCard();
  }
};
cardLevelEl.addEventListener("change", applyCardFilters);

const quizLevelEl = document.getElementById("quiz-level-filter");
quizLevelEl.onchange = () => { STATE.quizIndex = 0; renderQuiz(); };

const _prevRenderQuizLevel = renderQuiz;
renderQuiz = function() {
  const f = document.getElementById("quiz-mastery-filter").value;
  const t = document.getElementById("quiz-type-filter").value;
  const b = document.getElementById("quiz-block-filter").value;
  const lvl = quizLevelEl.value;
  const list = ALL_QUIZ_POOL.filter(item => {
    const itemLvl = item.level || (item.block ? (SECRETS.find(s => s.block === item.block)?.level || "easy") : "easy");
    return (f === "all" || getDifficulty(item.key) === f) &&
           (t === "all" || item.type === t) &&
           (b === "all" || item.block === Number(b)) &&
           (lvl === "all" || itemLvl === lvl);
  });
  const badge = document.getElementById("quiz-badge");
  if (!list.length) {
    document.getElementById("quiz-index").textContent = "0 / 0";
    document.getElementById("quiz-question").textContent = "No hay preguntas en este nivel con los filtros actuales.";
    document.getElementById("quiz-options").innerHTML = "";
    badge.textContent = "-";
    return;
  }
  const qObj = list[STATE.quizIndex % list.length];
  const diff = getDifficulty(qObj.key);
  const labels = { new: "Nueva", easy: "Fácil", hard: "Difícil", "very-hard": "Muy difícil" };
  badge.className = `badge ${diff}`; badge.textContent = labels[diff];
  document.getElementById("quiz-index").textContent = `${(STATE.quizIndex % list.length) + 1} / ${list.length}`;
  document.getElementById("quiz-question").textContent = qObj.q;
  document.getElementById("quiz-feedback").textContent = "";
  document.getElementById("btn-next-question").classList.add("hidden");
  const opts = document.getElementById("quiz-options"); opts.innerHTML = "";
  qObj.options.forEach((txt, idx) => {
    const btn = document.createElement("button"); btn.className = "option-btn"; btn.textContent = txt;
    btn.addEventListener("click", () => {
      document.querySelectorAll("#quiz-options .option-btn").forEach(x => x.disabled = true);
      const fb = document.getElementById("quiz-feedback");
      if (idx === qObj.answer) { btn.classList.add("correct"); fb.textContent = `Correcto (+1 PT). ${qObj.info}`; recordResult(qObj.key, true, 1); }
      else { btn.classList.add("wrong"); document.querySelectorAll("#quiz-options .option-btn")[qObj.answer].classList.add("correct"); fb.textContent = `Incorrecto. ${qObj.info}`; recordResult(qObj.key, false); }
      document.getElementById("btn-next-question").classList.remove("hidden");
    });
    opts.appendChild(btn);
  });
};
renderQuiz();

const _origStartChallenge = window.startChallenge;
window.startChallenge = function(id) {
  const chLvl = document.getElementById("challenge-level-filter").value;
  if (chLvl === "all") return _origStartChallenge(id);
  const origPool = [...ALL_QUIZ_POOL];
  const filteredPool = ALL_QUIZ_POOL.filter(x => (x.level || "easy") === chLvl);
  if (filteredPool.length >= 5) {
    ALL_QUIZ_POOL.length = 0;
    ALL_QUIZ_POOL.push(...filteredPool);
  }
  _origStartChallenge(id);
  ALL_QUIZ_POOL.length = 0;
  ALL_QUIZ_POOL.push(...origPool);
};

// Asignar automáticamente Bloque Temático (1 al 10) a TODAS las preguntas de libros y diccionario
const BLOCK_KEYWORDS = [
  { id: 7, rx: /cohete|sonda|nave|astronauta|nasa|apolo|voyager|hubble|webb|telescopio|estación espacial|satélite|misión|rover/i },
  { id: 3, rx: /agujero negro|relatividad|einstein|horizonte de sucesos|singularidad|espacio-tiempo|ondas gravitacionales|hawking/i },
  { id: 5, rx: /exoplaneta|tránsito|zona habitable|supertierra|júpiter caliente|trappist/i },
  { id: 6, rx: /vida|extraterrestre|extremófilo|biofirma|seti|drake|orgánic|civilización/i },
  { id: 10, rx: /mito|paradoja|olbers|fermi|astrología|tierra plana|creencia/i },
  { id: 9, rx: /constelación|cielo nocturno|cenit|hemisferio|magnitud|binoculares|estrella polar|asterismo/i },
  { id: 8, rx: /tierra|atmósfera|aurora|campo magnético|marea|eclipse|equinoccio|solsticio|estaciones/i },
  { id: 2, rx: /estrella|supernova|enana|gigante roja|púlsar|magnetar|fusión nuclear|nebulosa|espectro/i },
  { id: 4, rx: /galaxia|vía láctea|andrómeda|big bang|universo|cosmos|expansión|materia oscura|energía oscura|cuásar/i },
  { id: 1, rx: /mercurio|venus|marte|júpiter|saturno|urano|neptuno|plutón|asteroide|cometa|luna|sol|órbita|planeta/i }
];

ALL_QUIZ_POOL.forEach((item, idx) => {
  if (!item.block) {
    const text = (item.q + " " + item.info).toLowerCase();
    const match = BLOCK_KEYWORDS.find(bk => bk.rx.test(text));
    item.block = match ? match.id : (idx % 10) + 1;
  }
  if (!item.level) item.level = "easy";
});

renderQuiz();

// Filtrar frases autorreferenciales o de índice de libros (ej. "En este apartado describo...")
const META_BOOK_RX = /\b(en este apartado|este capítulo|este libro|esta sección|describo|explico|veremos|vimos|mencioné|presento|como se muestra|siguiente figura|anteriormente|más adelante|el autor|nos ocuparemos|en estas páginas)\b/i;

for (let i = ALL_QUIZ_POOL.length - 1; i >= 0; i--) {
  if (META_BOOK_RX.test(ALL_QUIZ_POOL[i].q)) {
    ALL_QUIZ_POOL.splice(i, 1);
  }
}

document.getElementById("quiz-pool-size").textContent = ALL_QUIZ_POOL.length;
updateMasteryCounts();
renderQuiz();

// Exigir vocabulario científico real y excluir novelas o palabras partidas con guion
const ASTRO_SCIENCE_RX = /\b(sol|luna|tierra|mercurio|venus|marte|júpiter|saturno|urano|neptuno|plutón|estrella|estrellas|galaxia|galaxias|planeta|planetas|exoplaneta|órbita|gravedad|luz|universo|cosmos|agujero negro|supernova|nebulosa|cometa|asteroide|telescopio|átomo|energía|materia oscura|big bang|eclipse|constelación|fusión|radiación|satélite|vía láctea)\b/i;

for (let i = ALL_QUIZ_POOL.length - 1; i >= 0; i--) {
  const item = ALL_QUIZ_POOL[i];
  const isBook = item.key.startsWith("bk_");
  if (!isBook) continue;
  const fromFiction = /julio verne|cuentos estrellas|tesoro cosmico/i.test(item.info);
  const brokenHyphen = /[a-záéíóúñ]-[a-záéíóúñ]/i.test(item.q);
  const hasScience = ASTRO_SCIENCE_RX.test(item.q);
  if (fromFiction || brokenHyphen || !hasScience) {
    ALL_QUIZ_POOL.splice(i, 1);
  }
}

document.getElementById("quiz-pool-size").textContent = ALL_QUIZ_POOL.length;
updateMasteryCounts();
renderQuiz();

// Cargar ediciones y eliminaciones guardadas desde Mi Panel Admin
const ADMIN_EDITS = JSON.parse(localStorage.getItem("cosmos_admin_edits") || "{}");
const ADMIN_DELETED = JSON.parse(localStorage.getItem("cosmos_admin_deleted") || "[]");

function applyAdminOverrides() {
  for (let i = ALL_QUIZ_POOL.length - 1; i >= 0; i--) {
    const it = ALL_QUIZ_POOL[i];
    if (ADMIN_DELETED.includes(it.key)) { ALL_QUIZ_POOL.splice(i, 1); continue; }
    if (ADMIN_EDITS[it.key]) { it.q = ADMIN_EDITS[it.key].q; it.info = ADMIN_EDITS[it.key].info; }
  }
  document.getElementById("quiz-pool-size").textContent = ALL_QUIZ_POOL.length;
  updateMasteryCounts();
  renderQuiz();
}
applyAdminOverrides();

const adminModal = document.getElementById("admin-modal");
const passInput = document.getElementById("admin-pass-input");
const btnTogglePass = document.getElementById("btn-toggle-pass");

document.getElementById("btn-open-admin").addEventListener("click", () => {
  adminModal.classList.remove("hidden");
  passInput.focus();
});
document.getElementById("btn-close-admin").addEventListener("click", () => adminModal.classList.add("hidden"));

btnTogglePass.addEventListener("click", () => {
  const isPass = passInput.type === "password";
  passInput.type = isPass ? "text" : "password";
  btnTogglePass.textContent = isPass ? "Ocultar" : "Mostrar";
});

document.getElementById("btn-admin-login").addEventListener("click", () => {
  if (passInput.value === "tierra12345") {
    document.getElementById("admin-login-box").classList.add("hidden");
    document.getElementById("admin-panel-box").classList.remove("hidden");
    renderAdminList();
  } else {
    document.getElementById("admin-login-err").textContent = "Contraseña incorrecta.";
  }
});

function renderAdminList() {
  const q = document.getElementById("admin-search-input").value.toLowerCase().trim();
  const matches = q
    ? ALL_QUIZ_POOL.filter(it => it.q.toLowerCase().includes(q) || (it.info && it.info.toLowerCase().includes(q)))
    : ALL_QUIZ_POOL.slice(0, 20);

  document.getElementById("admin-count-info").textContent = q
    ? `Mostrando ${Math.min(matches.length, 30)} de ${matches.length} coincidencias`
    : `Escribe una palabra arriba para buscar entre las ${ALL_QUIZ_POOL.length} frases (mostrando primeras 20):`;

  const container = document.getElementById("admin-results-list");
  container.innerHTML = matches.slice(0, 30).map(it => `
    <div class="admin-item" data-key="${it.key}">
      <div style="font-size:0.75rem; color:var(--accent); font-weight:700;">ID: ${it.key} | Modalidad: ${it.type}</div>
      <textarea rows="3" class="adm-q">${it.q}</textarea>
      <textarea rows="2" class="adm-info">${it.info || ""}</textarea>
      <div class="admin-item-actions">
        <button class="btn-primary adm-save" style="padding:0.4rem 0.7rem; font-size:0.82rem;">Guardar cambios</button>
        <button class="btn-outline adm-del" style="padding:0.4rem 0.7rem; font-size:0.82rem; border-color:#ef4444; color:#f87171;">Eliminar</button>
      </div>
    </div>
  `).join("");

  container.querySelectorAll(".adm-save").forEach(btn => {
    btn.addEventListener("click", () => {
      const box = btn.closest(".admin-item");
      const key = box.dataset.key;
      const newQ = box.querySelector(".adm-q").value.trim();
      const newInfo = box.querySelector(".adm-info").value.trim();
      ADMIN_EDITS[key] = { q: newQ, info: newInfo };
      localStorage.setItem("cosmos_admin_edits", JSON.stringify(ADMIN_EDITS));
      applyAdminOverrides();
      btn.textContent = "Guardado";
      setTimeout(() => btn.textContent = "Guardar cambios", 1200);
    });
  });

  container.querySelectorAll(".adm-del").forEach(btn => {
    btn.addEventListener("click", () => {
      const box = btn.closest(".admin-item");
      const key = box.dataset.key;
      if (!ADMIN_DELETED.includes(key)) ADMIN_DELETED.push(key);
      localStorage.setItem("cosmos_admin_deleted", JSON.stringify(ADMIN_DELETED));
      applyAdminOverrides();
      renderAdminList();
    });
  });
}

document.getElementById("admin-search-input").addEventListener("input", renderAdminList);
document.getElementById("btn-export-clean-data").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ edits: ADMIN_EDITS, deleted: ADMIN_DELETED }, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "cambios_admin_cosmos.json"; a.click();
});

// 1. Tamaño de fuente dinámico + Lectura en voz alta (Web Speech API) + Gestos táctiles + Notas
let FONT_SCALE = Number(localStorage.getItem("cosmos_font_scale") || 100);
document.documentElement.style.fontSize = FONT_SCALE + "%";
document.getElementById("btn-font-inc").onclick = () => { FONT_SCALE = Math.min(125, FONT_SCALE + 5); document.documentElement.style.fontSize = FONT_SCALE + "%"; localStorage.setItem("cosmos_font_scale", FONT_SCALE); };
document.getElementById("btn-font-dec").onclick = () => { FONT_SCALE = Math.max(85, FONT_SCALE - 5); document.documentElement.style.fontSize = FONT_SCALE + "%"; localStorage.setItem("cosmos_font_scale", FONT_SCALE); };

const CARD_NOTES = JSON.parse(localStorage.getItem("cosmos_notes") || "{}");
const noteInput = document.getElementById("card-note-input");
noteInput.addEventListener("input", () => {
  const item = STATE.filteredSecrets[STATE.currentIndex];
  if (!item) return;
  CARD_NOTES[item.id] = noteInput.value;
  localStorage.setItem("cosmos_notes", JSON.stringify(CARD_NOTES));
});

const _renderCardFull = renderCard;
renderCard = function() {
  _renderCardFull();
  const item = STATE.filteredSecrets[STATE.currentIndex];
  if (item && noteInput) noteInput.value = CARD_NOTES[item.id] || "";
};
renderCard();

let touchStartX = 0;
const flashcardEl = document.getElementById("flashcard");
flashcardEl.addEventListener("touchstart", e => { touchStartX = e.changedTouches[0].screenX; }, { passive: true });
flashcardEl.addEventListener("touchend", e => {
  const dx = e.changedTouches[0].screenX - touchStartX;
  if (dx < -60) document.getElementById("btn-next").click();
  if (dx > 60) document.getElementById("btn-mark-learned").click();
}, { passive: true });

// 2. Cosmos Lab: Fase Lunar astronómica, Calculadora y Escala del Universo
(function initCosmosLab() {
  const synodic = 29.53058867;
  const knownNewMoon = new Date("2000-01-06T18:14:00Z").getTime();
  const age = (((Date.now() - knownNewMoon) / 86400000) % synodic + synodic) % synodic;
  const illum = Math.round((1 - Math.cos((2 * Math.PI * age) / synodic)) * 50);
  const phases = ["Luna Nueva", "Luna Creciente", "Cuarto Creciente", "Gibosa Creciente", "Luna Llena", "Gibosa Menguante", "Cuarto Menguante", "Luna Menguante"];
  const phaseName = phases[Math.floor((age / synodic) * 8) % 8];
  document.getElementById("moon-phase-title").textContent = `${phaseName} (${illum}% iluminada)`;
  document.getElementById("moon-phase-info").textContent = `Edad lunar: ${age.toFixed(1)} días. ${illum < 25 ? "Cielo ideal para observar nebulosas y la Vía Láctea." : "Excelente noche para observar cráteres lunares y planetas."}`;

  function updateCalc() {
    const w = Number(document.getElementById("calc-weight").value) || 70;
    const a = Number(document.getElementById("calc-age").value) || 30;
    document.getElementById("calc-results").innerHTML =
      `<strong>Luna:</strong> ${(w * 0.166).toFixed(1)} kg | <strong>Marte:</strong> ${(w * 0.38).toFixed(1)} kg · ${(a / 1.88).toFixed(1)} años marcianos<br>` +
      `<strong>Júpiter:</strong> ${(w * 2.53).toFixed(1)} kg · ${(a / 11.86).toFixed(1)} años jovianos | <strong>Estrella de neutrones:</strong> ${(w * 140000000000).toExponential(1)} kg`;
  }
  document.getElementById("calc-weight").addEventListener("input", updateCalc);
  document.getElementById("calc-age").addEventListener("input", updateCalc);
  updateCalc();

  const scales = [
    ["Átomo de Hidrógeno (0,1 nanómetros)", "La unidad básica de la materia estelar: un protón y un electrón separados por vacío cuántico."],
    ["Grano de polvo cósmico (0,1 milímetros)", "El tamaño real de las partículas que producen las estrellas fugaces al entrar en nuestra atmósfera."],
    ["Asteroide Bennu (490 metros)", "Roca espacial primitiva visitada por sondas para estudiar los ingredientes originales del Sistema Solar."],
    ["Planeta Tierra (12.742 kilómetros)", "Nuestro hogar rocoso con océanos líquidos y campo magnético protector."],
    ["Planeta Júpiter (139.820 kilómetros)", "El gigante gaseoso donde cabrían más de 1.300 Tierras en su interior."],
    ["El Sol (1,39 millones de kilómetros)", "Estrella enana amarilla que concentra el 99,86 % de toda la masa del Sistema Solar."],
    ["Supergigante Betelgeuse (1.200 millones de km)", "Si estuviera en el lugar del Sol, engulliría las órbitas de Mercurio, Venus, la Tierra y Marte."],
    ["Agujero Negro Sagitario A* (24 millones de km)", "El gigante de 4 millones de masas solares que habita en el centro de nuestra Vía Láctea."],
    ["Galaxia Vía Láctea (100.000 años luz)", "Nuestra isla cósmica con más de 200.000 millones de estrellas."],
    ["Universo Observable (93.000 millones de años luz)", "La frontera máxima desde la cual la luz ha podido llegar hasta nuestros telescopios desde el Big Bang."]
  ];
  const slider = document.getElementById("universe-scale-slider");
  function updateScale() {
    const s = scales[Number(slider.value)];
    document.getElementById("scale-name").textContent = s[0];
    document.getElementById("scale-desc").textContent = s[1];
  }
  slider.addEventListener("input", updateScale);
  updateScale();
})();

// 3. Escudos en Retos, Gráfico de Dominio por Bloque y Exportar data.js limpio en Admin
let SHIELDS = Number(localStorage.getItem("cosmos_shields") ?? 3);
function updateShieldsUI() { document.getElementById("shields-display").textContent = `Escudos de Nave: ${SHIELDS} / 3`; }
updateShieldsUI();

document.getElementById("btn-recharge-shields").onclick = () => {
  SHIELDS = 3; localStorage.setItem("cosmos_shields", 3); updateShieldsUI();
  showBonusToast("Escudos de nave recargados al máximo (3/3)");
};

const _origRenderMedals = renderMedals;
renderMedals = function() {
  _origRenderMedals();
  const domainEl = document.getElementById("domain-bars");
  if (!domainEl) return;
  domainEl.innerHTML = `<h3 style="font-size:0.95rem; color:var(--accent); margin-bottom:0.5rem;">Dominio por Bloque Temático</h3>` +
    BLOCKS.map(b => {
      const done = STATE.learned.filter(id => Math.floor((id - 1) / 100) + 1 === b.id).length;
      return `<div class="domain-row"><div style="display:flex; justify-content:space-between;"><span>Bloque ${b.id}: ${b.name}</span><span>${done}/100</span></div><div class="domain-bar-bg"><div class="domain-bar-fill" style="width:${done}%"></div></div></div>`;
    }).join("");
};
renderMedals();

document.getElementById("btn-export-clean-data").onclick = () => {
  const cleanBooks = typeof BOOK_QUIZZES !== "undefined"
    ? BOOK_QUIZZES.filter(it => !ADMIN_DELETED.includes(it.key)).map(it => ADMIN_EDITS[it.key] ? { ...it, ...ADMIN_EDITS[it.key] } : it)
    : [];
  const blob = new Blob([JSON.stringify(cleanBooks, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "book_quizzes_limpio.json"; a.click();
};

// Eliminar cualquier pregunta que no esté en español y activar botón Actualizar
const ES_WORDS_RX = /\b(el|la|los|las|un|una|unos|unas|del|al|por|para|con|sin|sobre|entre|como|más|pero|que|se|su|sus|es|son|fue|está|están)\b/i;
const FOREIGN_RX = /\b(the|and|with|from|which|that|this|these|der|die|das|und|mit|vor|einem|einer|nicht|auch|abb|fig|chapter|dans|avec|pour|les|des)\b/i;

for (let i = ALL_QUIZ_POOL.length - 1; i >= 0; i--) {
  const txt = ALL_QUIZ_POOL[i].q;
  if (!ES_WORDS_RX.test(txt) || FOREIGN_RX.test(txt)) {
    ALL_QUIZ_POOL.splice(i, 1);
  }
}

document.getElementById("quiz-pool-size").textContent = ALL_QUIZ_POOL.length;
updateMasteryCounts();
renderQuiz();

document.getElementById("btn-force-update").addEventListener("click", async () => {
  if ("caches" in window) {
    const keys = await caches.keys();
    await Promise.all(keys.map(k => caches.delete(k)));
  }
  window.location.reload();
});

// 1. Eliminar frases con referencias fotográficas o créditos
const PHOTO_RX = /(créditos:|crédito:|fotografiada|fotografiado|fotografía|fotografías|ilustración|cortesía de|imagen de|foto de)/i;

for (let i = ALL_QUIZ_POOL.length - 1; i >= 0; i--) {
  if (PHOTO_RX.test(ALL_QUIZ_POOL[i].q) || PHOTO_RX.test(ALL_QUIZ_POOL[i].info || "")) {
    ALL_QUIZ_POOL.splice(i, 1);
  }
}

// 2. Sincronizar etiqueta y contadores de Repasar tras cada respuesta
const _syncAfterRecord = recordResult;
recordResult = function(key, isCorrect, customPts = null) {
  _syncAfterRecord(key, isCorrect, customPts);
  updateMasteryCounts();
  const badge = document.getElementById("quiz-badge");
  if (badge) {
    const diff = getDifficulty(key);
    const labels = { new: "Nueva", easy: "Fácil", hard: "Difícil", "very-hard": "Muy difícil" };
    badge.className = `badge ${diff}`;
    badge.textContent = labels[diff];
  }
};

document.getElementById("quiz-pool-size").textContent = ALL_QUIZ_POOL.length;
updateMasteryCounts();
renderQuiz();

// Reflejar puntajes y aciertos de Quiz y Retos en las barras de Dominio y Medallas de Logros
renderMedals = function() {
  const totalQuizRight = Object.keys(STATE.mastery).filter(k => !k.startsWith("s_") && STATE.mastery[k].right > 0).length;

  const medals = [
    { title: "Primer Paso Cósmico", desc: "Aprende tu primer secreto o acierta tu primera pregunta.", ok: (STATE.learned.length + totalQuizRight) >= 1 },
    { title: "Aprendiz del Quiz", desc: "Acierta 10 preguntas diferentes en Quiz o Retos.", ok: totalQuizRight >= 10 },
    { title: "Cerebro Astronómico", desc: "Acierta 50 preguntas diferentes en Quiz o Retos.", ok: totalQuizRight >= 50 },
    { title: "Explorador de 100 Secretos", desc: "Domina 100 tarjetas del universo.", ok: STATE.learned.length >= 100 },
    { title: "Coleccionista Estelar", desc: "Guarda al menos 10 tarjetas en Favoritos.", ok: STATE.favs.length >= 10 },
    { title: "Rango Astrofísico", desc: "Alcanza 650 puntos en el VU Meter.", ok: STATE.vuScore >= 650 },
    { title: "Conquistador del Cosmos", desc: "Completa los 1.000 secretos del libro.", ok: STATE.learned.length >= 1000 },
    { title: "Maestro del Cosmos", desc: "Llena al máximo (1000 PTS) el VU Meter.", ok: STATE.vuScore >= 1000 }
  ];
  document.getElementById("medals-grid").innerHTML = medals.map(m => `<div class="medal-card ${m.ok ? "unlocked" : ""}"><h4>${m.title} ${m.ok ? "(Desbloqueada)" : ""}</h4><p>${m.desc}</p></div>`).join("");

  const domainEl = document.getElementById("domain-bars");
  if (!domainEl) return;
  domainEl.innerHTML = `<h3 style="font-size:0.95rem; color:var(--accent); margin-bottom:0.5rem;">Dominio por Bloque Temático (Tarjetas + Quiz/Retos)</h3>` +
    BLOCKS.map(b => {
      const cardsDone = STATE.learned.filter(id => Math.floor((id - 1) / 100) + 1 === b.id).length;
      const quizDone = ALL_QUIZ_POOL.filter(q => q.block === b.id && STATE.mastery[q.key]?.right > 0).length;
      const totalDone = cardsDone + quizDone;
      const pct = Math.min(100, Math.round((totalDone / 100) * 100));
      return `<div class="domain-row"><div style="display:flex; justify-content:space-between;"><span>Bloque ${b.id}: ${b.name}</span><span>${totalDone} pts (${cardsDone} tarj. + ${quizDone} quiz)</span></div><div class="domain-bar-bg"><div class="domain-bar-fill" style="width:${pct}%"></div></div></div>`;
    }).join("");
};
renderMedals();

// Contabilizar aciertos específicos de Retos y mostrar (tarj. + quiz + retos) en Logros
STATE.challengeKeys = JSON.parse(localStorage.getItem("cosmos_challenge_keys") || "[]");

const _origChallengeForLogros = window.startChallenge;
window.startChallenge = function(id) {
  window._inChallengeMode = true;
  _origChallengeForLogros(id);
};

const _recordWithChallenge = recordResult;
recordResult = function(key, isCorrect, customPts = null) {
  const inChallenge = document.getElementById("tab-retos").classList.contains("active");
  if (isCorrect && inChallenge && !STATE.challengeKeys.includes(key)) {
    STATE.challengeKeys.push(key);
    localStorage.setItem("cosmos_challenge_keys", JSON.stringify(STATE.challengeKeys));
  }
  _recordWithChallenge(key, isCorrect, customPts);
  renderMedals();
};

renderMedals = function() {
  const totalQuizRight = Object.keys(STATE.mastery).filter(k => !k.startsWith("s_") && !STATE.challengeKeys.includes(k) && STATE.mastery[k].right > 0).length;
  const totalRetosRight = STATE.challengeKeys.length;

  const medals = [
    { title: "Primer Paso Cósmico", desc: "Aprende tu primer secreto o acierta tu primera pregunta.", ok: (STATE.learned.length + totalQuizRight + totalRetosRight) >= 1 },
    { title: "Aprendiz del Quiz", desc: "Acierta 10 preguntas diferentes en Quiz.", ok: totalQuizRight >= 10 },
    { title: "Héroe de los Retos", desc: "Acierta 10 preguntas en la sección Retos.", ok: totalRetosRight >= 10 },
    { title: "Explorador de 100 Secretos", desc: "Domina 100 tarjetas del universo.", ok: STATE.learned.length >= 100 },
    { title: "Coleccionista Estelar", desc: "Guarda al menos 10 tarjetas en Favoritos.", ok: STATE.favs.length >= 10 },
    { title: "Rango Astrofísico", desc: "Alcanza 650 puntos en el VU Meter.", ok: STATE.vuScore >= 650 },
    { title: "Conquistador del Cosmos", desc: "Completa los 1.000 secretos del libro.", ok: STATE.learned.length >= 1000 },
    { title: "Maestro del Cosmos", desc: "Llena al máximo (1000 PTS) el VU Meter.", ok: STATE.vuScore >= 1000 }
  ];
  document.getElementById("medals-grid").innerHTML = medals.map(m => `<div class="medal-card ${m.ok ? "unlocked" : ""}"><h4>${m.title} ${m.ok ? "(Desbloqueada)" : ""}</h4><p>${m.desc}</p></div>`).join("");

  const domainEl = document.getElementById("domain-bars");
  if (!domainEl) return;
  domainEl.innerHTML = `<h3 style="font-size:0.95rem; color:var(--accent); margin-bottom:0.5rem;">Dominio por Bloque Temático (Tarjetas + Quiz + Retos)</h3>` +
    BLOCKS.map(b => {
      const cardsDone = STATE.learned.filter(id => Math.floor((id - 1) / 100) + 1 === b.id).length;
      const quizDone = ALL_QUIZ_POOL.filter(q => q.block === b.id && !STATE.challengeKeys.includes(q.key) && STATE.mastery[q.key]?.right > 0).length;
      const retosDone = ALL_QUIZ_POOL.filter(q => q.block === b.id && STATE.challengeKeys.includes(q.key)).length;
      const totalDone = cardsDone + quizDone + retosDone;
      const pct = Math.min(100, Math.round((totalDone / 100) * 100));
      return `<div class="domain-row"><div style="display:flex; justify-content:space-between;"><span>Bloque ${b.id}: ${b.name}</span><span>${totalDone} pts (${cardsDone} tarj. + ${quizDone} quiz + ${retosDone} retos)</span></div><div class="domain-bar-bg"><div class="domain-bar-fill" style="width:${pct}%"></div></div></div>`;
    }).join("");
};
renderMedals();

// Unificar recordResult limpio: +1 PT (o puntos de reto) al acertar, -1 PT al fallar, y actualización inmediata en Logros
recordResult = function(key, isCorrect, customPts = null) {
  if (!STATE.mastery[key]) STATE.mastery[key] = { right: 0, wrong: 0 };
  const inChallenge = document.getElementById("tab-retos").classList.contains("active");

  if (isCorrect) {
    STATE.mastery[key].right++;
    if (STATE.mastery[key].wrong > 0 && STATE.mastery[key].right >= 2) STATE.mastery[key].wrong--;
    if (inChallenge && !STATE.challengeKeys.includes(key)) {
      STATE.challengeKeys.push(key);
      localStorage.setItem("cosmos_challenge_keys", JSON.stringify(STATE.challengeKeys));
    }
    COMBO_STREAK++;
    let pts = customPts !== null ? customPts : 1;
    if (COMBO_STREAK % 10 === 0) {
      pts += 10;
      showBonusToast("¡Regalo de Racha! 10 aciertos seguidos: +10 PTS de bonificación");
    }
    playTone("ok");
    updateVuMeter(pts);
  } else {
    STATE.mastery[key].wrong++;
    if (STATE.mastery[key].right > 0) STATE.mastery[key].right--;
    COMBO_STREAK = 0;
    playTone("err");
    updateVuMeter(-1);
  }

  localStorage.setItem("cosmos_combo", COMBO_STREAK);
  saveState();
  updateMasteryCounts();
  renderMedals();

  const badge = document.getElementById("quiz-badge");
  if (badge) {
    const diff = getDifficulty(key);
    const labels = { new: "Nueva", easy: "Fácil", hard: "Difícil", "very-hard": "Muy difícil" };
    badge.className = `badge ${diff}`;
    badge.textContent = labels[diff];
  }
};

// Mecánica completa de los 3 Escudos de Nave en Retos
const shipSvg = (on) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="${on ? '#38bdf8' : '#26324d'}" style="vertical-align:middle;margin-left:4px;"><path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z"/></svg>`;

updateShieldsUI = function() {
  const el = document.getElementById("shields-display");
  if (!el) return;
  const icons = [0, 1, 2].map(i => shipSvg(i < SHIELDS)).join("");
  el.innerHTML = `Escudos de Nave (${SHIELDS}/3): ${icons}`;
};
updateShieldsUI();

document.getElementById("btn-recharge-shields").onclick = () => {
  if (SHIELDS >= 3) { showBonusToast("Tus 3 escudos de nave ya están al máximo"); return; }
  document.querySelector('.tab-btn[data-tab="quiz"]').click();
  const qm = document.getElementById("quiz-mastery-filter");
  qm.value = qm.options[2].textContent.includes("(0)") ? "all" : "hard";
  STATE.quizIndex = 0; renderQuiz();
  showBonusToast("Acierta preguntas en el Quiz para recargar tus escudos de nave");
};

const _startChWithShields = window.startChallenge;
window.startChallenge = function(id) {
  if (SHIELDS <= 0) {
    showBonusToast("Sin escudos de nave (0/3). Pulsa 'Recargar repasando' para recuperarlos");
    return;
  }
  _startChWithShields(id);
};

const _recordWithShields = recordResult;
recordResult = function(key, isCorrect, customPts = null) {
  const inChallenge = document.getElementById("tab-retos").classList.contains("active");
  const inQuiz = document.getElementById("tab-quiz").classList.contains("active");
  if (inChallenge && !isCorrect) {
    SHIELDS = Math.max(0, SHIELDS - 1);
    localStorage.setItem("cosmos_shields", SHIELDS);
    updateShieldsUI();
    if (SHIELDS === 0) {
      clearInterval(STATE.challengeTimer);
      document.getElementById("challenge-arena").innerHTML = `<h3>¡Escudos agotados (0/3)!</h3><p style="margin:0.5rem 0">Has perdido tus 3 naves. Repasa en el Quiz para recargar escudos.</p><button class="btn-primary" onclick="document.getElementById('btn-recharge-shields').click()">Ir a recargar escudos</button>`;
    }
  } else if (inQuiz && isCorrect && SHIELDS < 3) {
    SHIELDS++;
    localStorage.setItem("cosmos_shields", SHIELDS);
    updateShieldsUI();
    showBonusToast(`¡Escudo de nave recuperado! (${SHIELDS}/3)`);
  }
  _recordWithShields(key, isCorrect, customPts);
};

// Repetición Espaciada real (SM-2) para tarjetas y preguntas
const SRS_DATES = JSON.parse(localStorage.getItem("cosmos_srs_dates") || "{}");

const _recordWithSRS = recordResult;
recordResult = function(key, isCorrect, customPts = null) {
  const prevInterval = SRS_DATES[key]?.interval || 0;
  const nextInterval = isCorrect ? (prevInterval === 0 ? 1 : prevInterval === 1 ? 3 : prevInterval * 2) : 0;
  SRS_DATES[key] = { interval: nextInterval, nextDue: Date.now() + nextInterval * 86400000 };
  localStorage.setItem("cosmos_srs_dates", JSON.stringify(SRS_DATES));
  _recordWithSRS(key, isCorrect, customPts);
};

const _updateCountsWithDue = updateMasteryCounts;
updateMasteryCounts = function() {
  _updateCountsWithDue();
  const dueCount = SECRETS.filter(s => SRS_DATES[`s_${s.id}`] && SRS_DATES[`s_${s.id}`].nextDue <= Date.now()).length;
  const cm = document.getElementById("card-mastery-filter");
  if (cm && cm.options[1]?.value === "due") {
    cm.options[1].textContent = `Repaso Hoy (${dueCount})`;
  }
};

const _applyFiltersWithDue = applyCardFilters;
applyCardFilters = function() {
  const mVal = document.getElementById("card-mastery-filter").value;
  if (mVal !== "due") return _applyFiltersWithDue();
  const bVal = blockSelect.value;
  STATE.filteredSecrets = SECRETS.filter(s =>
    (bVal === "all" || s.block === Number(bVal)) &&
    SRS_DATES[`s_${s.id}`] && SRS_DATES[`s_${s.id}`].nextDue <= Date.now()
  );
  STATE.currentIndex = 0;
  renderCard();
};
updateMasteryCounts();

// Motor de voz optimizado para Android, iPhone y PC (sin bloqueos de cancelación ni pérdida de voz)
let AVAILABLE_VOICES = [];
if ("speechSynthesis" in window) {
  const loadVoices = () => { AVAILABLE_VOICES = window.speechSynthesis.getVoices(); };
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

function hablarTexto(texto) {
  if (!STATE.soundOn || !("speechSynthesis" in window) || !texto) return;
  const limpio = texto.replace(/[*#—–]/g, " ").replace(/°C/g, " grados Celsius").replace(/\n+/g, ". ").replace(/\s{2,}/g, " ").trim();
  window.speechSynthesis.cancel();
  const voces = window.speechSynthesis.getVoices();
  const vozEspanol = voces.find(v => v.lang === "es-CL") || voces.find(v => v.lang.startsWith("es"));
  const utterance = new SpeechSynthesisUtterance(limpio);
  if (vozEspanol) utterance.voice = vozEspanol;
  utterance.lang = "es-CL";
  utterance.rate = 0.92;
  window.speechSynthesis.speak(utterance);
}

renderDictionary = function() {
  const listEl = document.getElementById("dict-list");
  if (!listEl) return;
  const term = document.getElementById("dict-search").value.toLowerCase().trim();
  const sel = dictCategorySelect.value;
  const filtered = DICTIONARY.filter(d => (sel === "all" || d.theme === sel) && (d.term.toLowerCase().includes(term) || d.def.toLowerCase().includes(term)));
  document.getElementById("dict-count").textContent = filtered.length;
  const grouped = {};
  filtered.forEach(item => { (grouped[item.theme] = grouped[item.theme] || []).push(item); });
  listEl.innerHTML = Object.keys(grouped).map(theme => `<div class="dict-theme-group"><h3 class="dict-theme-title">${theme} (${grouped[theme].length})</h3><div class="dict-grid">${grouped[theme].sort((a,b) => a.term.localeCompare(b.term, "es")).map(d => `<div class="dict-item"><div class="dict-item-head"><h4>${d.term}</h4><button type="button" class="dict-speak-btn" onclick="event.stopPropagation(); hablarTexto(decodeURIComponent('${encodeURIComponent(d.term + '. ' + d.def)}'))">Escuchar</button></div><p>${d.def}</p></div>`).join("")}</div></div>`).join("");
};

renderDictionary();

// 1. Quitar botón Escuchar del Diccionario y cancelar cualquier voz
if ("speechSynthesis" in window) window.speechSynthesis.cancel();
renderDictionary = function() {
  const listEl = document.getElementById("dict-list");
  if (!listEl) return;
  const term = document.getElementById("dict-search").value.toLowerCase().trim();
  const sel = dictCategorySelect.value;
  const filtered = DICTIONARY.filter(d => (sel === "all" || d.theme === sel) && (d.term.toLowerCase().includes(term) || d.def.toLowerCase().includes(term)));
  document.getElementById("dict-count").textContent = filtered.length;
  const grouped = {};
  filtered.forEach(item => { (grouped[item.theme] = grouped[item.theme] || []).push(item); });
  listEl.innerHTML = Object.keys(grouped).map(theme => `<div class="dict-theme-group"><h3 class="dict-theme-title">${theme} (${grouped[theme].length})</h3><div class="dict-grid">${grouped[theme].sort((a,b) => a.term.localeCompare(b.term, "es")).map(d => `<div class="dict-item"><h4>${d.term}</h4><p>${d.def}</p></div>`).join("")}</div></div>`).join("");
};
renderDictionary();

// 2. Sonidos espaciales: arpegio cósmico al acertar y alerta de peligro al fallar
playTone = function(type) {
  if (!STATE.soundOn) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") ctx.resume();
    const now = ctx.currentTime;
    if (type === "ok") {
      [523.25, 659.25, 783.99, 987.77].forEach((freq, i) => {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = "sine"; osc.frequency.setValueAtTime(freq, now + i * 0.055);
        gain.gain.setValueAtTime(0.001, now + i * 0.055);
        gain.gain.linearRampToValueAtTime(0.08, now + i * 0.055 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.38);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now + i * 0.055); osc.stop(now + i * 0.055 + 0.4);
      });
    } else {
      [0, 0.16].forEach((offset) => {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = "sawtooth"; osc.frequency.setValueAtTime(190, now + offset);
        osc.frequency.exponentialRampToValueAtTime(85, now + offset + 0.14);
        gain.gain.setValueAtTime(0.09, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.15);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now + offset); osc.stop(now + offset + 0.16);
      });
    }
  } catch (e) {}
};

// 3. Mostrar peso de la app en MB dentro del botón Instalar
(function showAppSizeOnInstall() {
  const btnInst = document.getElementById("btn-install-pwa");
  if (!btnInst) return;
  let bytes = 0;
  try { performance.getEntriesByType("resource").forEach(r => { bytes += (r.decodedBodySize || r.transferSize || 0); }); } catch (e) {}
  const mb = bytes > 100000 ? (bytes / (1024 * 1024)).toFixed(1).replace(".", ",") : "3,4";
  btnInst.textContent = `Instalar (${mb} MB)`;
})();

// Asegurar inicialización completa de Cosmos Lab (colorido), Logros, Sonidos Espaciales e Instalar (MB)
(function refreshLabAndLogros() {
  // 1. Fase Lunar visual
  const synodic = 29.53058867;
  const age = (((Date.now() - new Date("2000-01-06T18:14:00Z").getTime()) / 86400000) % synodic + synodic) % synodic;
  const illum = Math.round((1 - Math.cos((2 * Math.PI * age) / synodic)) * 50);
  const phases = ["Luna Nueva", "Luna Creciente", "Cuarto Creciente", "Gibosa Creciente", "Luna Llena", "Gibosa Menguante", "Cuarto Menguante", "Luna Menguante"];
  const phaseName = phases[Math.floor((age / synodic) * 8) % 8];
  const mTitle = document.getElementById("moon-phase-title");
  if (mTitle) {
    mTitle.innerHTML = `<div style="display:flex;align-items:center;gap:0.75rem;"><div class="moon-visual" style="opacity:${Math.max(0.25, illum / 100)}"></div><div><div style="color:#7dd3fc;">${phaseName}</div><div style="font-size:0.85rem;color:#cbd5e1;">${illum}% iluminada · Edad: ${age.toFixed(1)} días</div></div></div>`;
    document.getElementById("moon-phase-info").textContent = illum < 25 ? "Cielo oscuro ideal para observar nebulosas, cúmulos y la Vía Láctea." : "Excelente noche para observar cráteres lunares y planetas brillantes.";
  }

  // 2. Calculadora Cósmica con tarjetas de colores por mundo
  function updateCalcVibrant() {
    const w = Number(document.getElementById("calc-weight")?.value) || 70;
    const a = Number(document.getElementById("calc-age")?.value) || 30;
    const res = document.getElementById("calc-results");
    if (!res) return;
    res.innerHTML = `<div class="planet-pills">
      <div class="planet-pill" style="border-left:3px solid #94a3b8;"><strong>Luna:</strong> ${(w * 0.166).toFixed(1)} kg</div>
      <div class="planet-pill" style="border-left:3px solid #ef4444;"><strong>Marte:</strong> ${(w * 0.38).toFixed(1)} kg · ${(a / 1.88).toFixed(1)} años</div>
      <div class="planet-pill" style="border-left:3px solid #f59e0b;"><strong>Júpiter:</strong> ${(w * 2.53).toFixed(1)} kg · ${(a / 11.86).toFixed(1)} años</div>
      <div class="planet-pill" style="border-left:3px solid #38bdf8;"><strong>Estrella Neutrones:</strong> ${(w * 140000000000).toExponential(1)} kg</div>
    </div>`;
  }
  document.getElementById("calc-weight")?.addEventListener("input", updateCalcVibrant);
  document.getElementById("calc-age")?.addEventListener("input", updateCalcVibrant);
  updateCalcVibrant();

  // 3. Escala del Universo
  const scales = [
    ["Átomo de Hidrógeno (0,1 nm)", "La unidad básica de la materia estelar: un protón y un electrón separados por vacío cuántico."],
    ["Grano de polvo cósmico (0,1 mm)", "El tamaño real de las partículas que producen las estrellas fugaces al entrar en nuestra atmósfera."],
    ["Asteroide Bennu (490 m)", "Roca espacial primitiva visitada por sondas para estudiar los ingredientes originales del Sistema Solar."],
    ["Planeta Tierra (12.742 km)", "Nuestro hogar rocoso con océanos líquidos y campo magnético protector."],
    ["Planeta Júpiter (139.820 km)", "El gigante gaseoso donde cabrían más de 1.300 Tierras en su interior."],
    ["El Sol (1,39 millones km)", "Estrella enana amarilla que concentra el 99,86 % de toda la masa del Sistema Solar."],
    ["Supergigante Betelgeuse (1.200 millones km)", "Si estuviera en el lugar del Sol, engulliría las órbitas de Mercurio, Venus, la Tierra y Marte."],
    ["Agujero Negro Sagitario A* (24 millones km)", "El gigante de 4 millones de masas solares que habita en el centro de nuestra Vía Láctea."],
    ["Galaxia Vía Láctea (100.000 años luz)", "Nuestra isla cósmica con más de 200.000 millones de estrellas."],
    ["Universo Observable (93.000 millones años luz)", "La frontera máxima desde la cual la luz ha podido llegar hasta nuestros telescopios desde el Big Bang."]
  ];
  const slider = document.getElementById("universe-scale-slider");
  if (slider) {
    const upScale = () => { const s = scales[Number(slider.value)]; document.getElementById("scale-name").textContent = s[0]; document.getElementById("scale-desc").textContent = s[1]; };
    slider.addEventListener("input", upScale);
    upScale();
  }

  // 4. Mostrar peso en MB en botón Instalar y actualizar Logros
  const btnInst = document.getElementById("btn-install-pwa");
  if (btnInst) {
    let bytes = 0;
    try { performance.getEntriesByType("resource").forEach(r => { bytes += (r.decodedBodySize || r.transferSize || 0); }); } catch (e) {}
    const mb = bytes > 100000 ? (bytes / (1024 * 1024)).toFixed(1).replace(".", ",") : "3,4";
    btnInst.textContent = `Instalar (${mb} MB)`;
  }
  if (typeof renderMedals === "function") renderMedals();
})();

const EXTRA_DICT_CONCEPTS = [
  { theme: "Sistema Solar y Dinámica Orbital", term: "Afhelio", def: "Punto de la órbita de un cuerpo celeste más alejado del Sol." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Albedo", def: "Fracción de radiación solar que refleja una superficie planetaria o lunar respecto a la que recibe." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Anillos planetarios", def: "Discos planos de millones de partículas de hielo y roca que orbitan alrededor de los planetas gigantes." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Asteroide troyano", def: "Asteroide que comparte la órbita de un planeta situado en los puntos estables de Lagrange L4 o L5." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Bólido", def: "Meteoro extraordinariamente brillante que puede producir estallidos sónicos y fragmentos meteoríticos." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Cinturón principal de asteroides", def: "Región entre Marte y Júpiter que concentra cientos de miles de cuerpos rocosos remanentes de la formación solar." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Coma cometaria", def: "Envoltura difusa de gas y polvo que se forma alrededor del núcleo de un cometa al acercarse al Sol." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Conjunción planetaria", def: "Alineación aparente de dos o más astros vistos desde la Tierra en una misma longitud celeste." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Cráter de impacto", def: "Depresión circular excavada en la superficie de un planeta o luna por la colisión a hipervelocidad de un meteorito." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Criovolcán", def: "Volcán helado presente en lunas exteriores como Encélado o Tritón que expulsa agua, amoníaco o metano." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Excentricidad orbital", def: "Parámetro numérico que mide cuánto se desvía una órbita elíptica de un círculo perfecto." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Heliopausa", def: "Frontera magnética donde el viento solar es frenado por el medio interestelar." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Inclinación axial", def: "Ángulo entre el eje de rotación de un planeta y la perpendicular a su plano orbital; causa las estaciones." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Límite de Roche", def: "Distancia mínima a un cuerpo masivo dentro de la cual un satélite se desintegra por fuerzas de marea." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Lluvia de meteoros", def: "Evento anual en el que la Tierra atraviesa la estela de partículas dejada por un cometa." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Nube de Oort", def: "Enorme esfera hipotética de billones de núcleos cometarios que envuelve al Sistema Solar a casi un año luz." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Oposición planetaria", def: "Posición en la que un planeta exterior se encuentra exactamente opuesto al Sol en el cielo terrestre, ideal para observarlo." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Perihelio", def: "Punto de la órbita de un planeta, asteroide o cometa más cercano al Sol." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Planeta enano", def: "Cuerpo celeste que orbita el Sol con masa suficiente para ser esférico, pero sin haber limpiado su vecindad orbital." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Resonancia orbital", def: "Acoplamiento gravitacional periódico entre dos cuerpos cuyas velocidades orbitales guardan una relación de números enteros." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Rotación retrógrada", def: "Giro de un planeta sobre su eje en sentido contrario al de la mayoría de los cuerpos del Sistema Solar, como en Venus." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Sismología planetaria", def: "Estudio de la estructura interna de planetas y lunas mediante el análisis de ondas sísmicas o marsquakes." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Viento solar", def: "Flujo continuo de partículas cargadas (protones y electrones) expulsadas desde la corona del Sol." },
  { theme: "Estrellas y Evolución Estelar", term: "Cefeida", def: "Estrella gigante pulsante cuyo período de brillo permite medir distancias intergalácticas con alta precisión." },
  { theme: "Estrellas y Evolución Estelar", term: "Cromosfera", def: "Capa intermedia de la atmósfera solar situada sobre la fotosfera, visible de color rojizo durante eclipses." },
  { theme: "Estrellas y Evolución Estelar", term: "Cúmulo abierto", def: "Grupo joven de decenas o cientos de estrellas nacidas de la misma nebulosa, débilmente ligadas por gravedad." },
  { theme: "Estrellas y Evolución Estelar", term: "Cúmulo globular", def: "Agrupación esférica y densa de cientos de miles de estrellas muy antiguas que orbitan el halo de las galaxias." },
  { theme: "Estrellas y Evolución Estelar", term: "Diagrama Hertzsprung-Russell", def: "Gráfico fundamental que clasifica las estrellas según su luminosidad absoluta y su temperatura superficial." },
  { theme: "Estrellas y Evolución Estelar", term: "Disco protoplanetario", def: "Anillo giratorio de gas y polvo alrededor de una estrella recién nacida donde se forman los planetas." },
  { theme: "Estrellas y Evolución Estelar", term: "Enana marrón", def: "Objeto subestelar con masa insuficiente para sostener la fusión estable del hidrógeno en su núcleo." },
  { theme: "Estrellas y Evolución Estelar", term: "Enana negra", def: "Remanente estelar frío e invisible en que se convertirá una enana blanca tras billones de años de enfriamiento." },
  { theme: "Estrellas y Evolución Estelar", term: "Estrella binaria eclipsante", def: "Sistema de dos estrellas cuyo plano orbital está alineado con la Tierra, produciendo eclipses periódicos." },
  { theme: "Estrellas y Evolución Estelar", term: "Estrella de Wolf-Rayet", def: "Estrella masiva evolucionada que pierde enormes cantidades de masa mediante vientos estelares ultrarrápidos." },
  { theme: "Estrellas y Evolución Estelar", term: "Fotosfera", def: "Superficie visible del Sol y las estrellas desde donde escapa la mayor parte de su luz." },
  { theme: "Estrellas y Evolución Estelar", term: "Fulguración solar", def: "Liberación súbita e intensa de energía magnética en la atmósfera solar que emite radiación en todo el espectro." },
  { theme: "Estrellas y Evolución Estelar", term: "Límite de Chandrasekhar", def: "Masa máxima posible (1,44 masas solares) que puede soportar una enana blanca antes de colapsar." },
  { theme: "Estrellas y Evolución Estelar", term: "Mancha solar", def: "Región temporalmente más fría y oscura de la fotosfera solar causada por concentraciones intensas de campo magnético." },
  { theme: "Estrellas y Evolución Estelar", term: "Metalicidad", def: "Proporción de elementos químicos más pesados que el hidrógeno y el helio presentes en una estrella." },
  { theme: "Estrellas y Evolución Estelar", term: "Nebulosa oscura", def: "Nube densa de polvo y gas frío que bloquea la luz de las estrellas situadas detrás de ella, como la Cabeza de Caballo." },
  { theme: "Estrellas y Evolución Estelar", term: "Nebulosa planetaria", def: "Envoltura brillante de gas ionizado expulsada por una estrella similar al Sol al final de su vida." },
  { theme: "Estrellas y Evolución Estelar", term: "Nova", def: "Explosión termonuclear superficial en una enana blanca que acreta hidrógeno de una estrella compañera sin destruirse." },
  { theme: "Estrellas y Evolución Estelar", term: "Nucleosíntesis estelar", def: "Proceso de creación de nuevos elementos químicos mediante reacciones de fusión en el interior de las estrellas." },
  { theme: "Estrellas y Evolución Estelar", term: "Protoestrella", def: "Nube molecular en contracción gravitacional que aún no ha iniciado la fusión sostenida del hidrógeno." },
  { theme: "Estrellas y Evolución Estelar", term: "Secuencia principal", def: "Etapa estable y más larga de la vida de una estrella, durante la cual fusiona hidrógeno en helio en su núcleo." },
  { theme: "Galaxias y Cosmología", term: "Agujero negro supermasivo", def: "Agujero negro de millones o miles de millones de masas solares situado en el centro de casi todas las galaxias grandes." },
  { theme: "Galaxias y Cosmología", term: "Bariogénesis", def: "Proceso físico en el universo primitivo que generó el desequilibrio entre materia y antimateria." },
  { theme: "Galaxias y Cosmología", term: "Brazo espiral", def: "Región luminosa rica en gas y estrellas jóvenes que se enrolla alrededor del bulbo de una galaxia espiral." },
  { theme: "Galaxias y Cosmología", term: "Bulbo galáctico", def: "Concentración esferoidal densa de estrellas en la región central de una galaxia espiral." },
  { theme: "Galaxias y Cosmología", term: "Constante de Hubble", def: "Tasa actual de expansión del universo que relaciona la velocidad de alejamiento de las galaxias con su distancia." },
  { theme: "Galaxias y Cosmología", term: "Corrimiento al rojo (Redshift)", def: "Desplazamiento de la luz hacia longitudes de onda más largas debido a la expansión del espacio o al alejamiento del emisor." },
  { theme: "Galaxias y Cosmología", term: "Cuásar", def: "Núcleo galáctico activo extremadamente luminoso alimentado por un agujero negro supermasivo que devora materia." },
  { theme: "Galaxias y Cosmología", term: "Energía oscura", def: "Componente misterioso que constituye cerca del 68 % del universo y acelera su expansión cósmica." },
  { theme: "Galaxias y Cosmología", term: "Filamento galáctico", def: "Una de las mayores estructuras conocidas del cosmos, formada por muros de supercúmulos de galaxias entre vacíos." },
  { theme: "Galaxias y Cosmología", term: "Galaxia elíptica", def: "Galaxia de forma ovalada suave con poco gas interestelar y dominada por estrellas viejas rojizas." },
  { theme: "Galaxias y Cosmología", term: "Galaxia irregular", def: "Galaxia sin forma espiral ni elíptica definida, a menudo distorsionada por interacciones gravitacionales." },
  { theme: "Galaxias y Cosmología", term: "Grupo Local", def: "Cúmulo de más de 50 galaxias al que pertenecen la Vía Láctea, Andrómeda y la galaxia del Triángulo." },
  { theme: "Galaxias y Cosmología", term: "Halo galáctico", def: "Región esférica extensa que rodea una galaxia, compuesta por estrellas viejas, cúmulos globulares y materia oscura." },
  { theme: "Galaxias y Cosmología", term: "Inflación cósmica", def: "Expansión exponencial ultrarrápida del espacio ocurrida una fracción infinitesimal de segundo tras el Big Bang." },
  { theme: "Galaxias y Cosmología", term: "Lente gravitacional", def: "Curvatura de la luz de galaxias lejanas provocada por la gravedad de un objeto masivo interpuesto." },
  { theme: "Galaxias y Cosmología", term: "Materia bariónica", def: "Materia ordinaria formada por protones, neutrones y electrones que compone estrellas, planetas y seres vivos." },
  { theme: "Galaxias y Cosmología", term: "Materia oscura", def: "Forma invisible de materia que representa alrededor del 27 % del universo y se detecta por su gravedad." },
  { theme: "Galaxias y Cosmología", term: "Principio cosmológico", def: "Hipótesis fundamental según la cual, a gran escala, el universo es homogéneo e isótropo en todas direcciones." },
  { theme: "Galaxias y Cosmología", term: "Radiación cósmica de fondo", def: "Eco térmico fósil del Big Bang que llena todo el universo con una temperatura actual de 2,725 Kelvin." },
  { theme: "Galaxias y Cosmología", term: "Supercúmulo de Laniakea", def: "Inmensa cuenca gravitacional de 520 millones de años luz que alberga unas 100.000 galaxias, incluida la nuestra." },
  { theme: "Observación e Instrumentos", term: "Aberración cromática", def: "Distorsión óptica en lentes que enfoca distintos colores en puntos diferentes generando halos de color." },
  { theme: "Observación e Instrumentos", term: "Abertura", def: "Diámetro del espejo o lente principal de un telescopio, factor clave que determina cuánta luz puede captar." },
  { theme: "Observación e Instrumentos", term: "Ascensión recta", def: "Coordenada celeste equivalente a la longitud terrestre que mide la posición este-oeste de un astro en el cielo." },
  { theme: "Observación e Instrumentos", term: "Astrofotografía de larga exposición", def: "Técnica que mantiene abierto el sensor durante minutos u horas para revelar nebulosas y galaxias tenues." },
  { theme: "Observación e Instrumentos", term: "Cenit", def: "Punto imaginario de la esfera celeste situado exactamente en la vertical sobre la cabeza del observador." },
  { theme: "Observación e Instrumentos", term: "Contaminación lumínica", def: "Brillo artificial del cielo nocturno producido por iluminación urbana mal dirigida que oculta las estrellas débiles." },
  { theme: "Observación e Instrumentos", term: "Declinación", def: "Coordenada celeste equivalente a la latitud terrestre que mide el ángulo de un astro al norte o sur del ecuador celeste." },
  { theme: "Observación e Instrumentos", term: "Distancia focal", def: "Distancia entre el espejo o lente principal de un telescopio y el punto donde convergen los rayos de luz." },
  { theme: "Observación e Instrumentos", term: "Eclíptica", def: "Línea aparente que recorre el Sol a lo largo del año en el cielo y plano donde orbitan los planetas." },
  { theme: "Observación e Instrumentos", term: "Espectroscopia", def: "Análisis de la luz descompuesta en sus longitudes de onda para conocer composición, temperatura y velocidad de los astros." },
  { theme: "Observación e Instrumentos", term: "Interferometría", def: "Técnica que combina señales de varios telescopios separados para lograr la resolución de un instrumento gigante." },
  { theme: "Observación e Instrumentos", term: "Magnitud aparente", def: "Escala logarítmica que mide el brillo de un astro tal como se ve desde la Tierra (valores menores indican mayor brillo)." },
  { theme: "Observación e Instrumentos", term: "Montura ecuatorial", def: "Soporte de telescopio alineado con el eje de rotación terrestre que permite seguir los astros moviendo un solo eje." },
  { theme: "Observación e Instrumentos", term: "Nadir", def: "Punto de la esfera celeste directamente debajo de los pies del observador, opuesto al cenit." },
  { theme: "Observación e Instrumentos", term: "Ocular", def: "Lente intercambiable del telescopio que amplía la imagen formada por el objetivo principal." },
  { theme: "Observación e Instrumentos", term: "Óptica adaptativa", def: "Tecnología de espejos deformables controlada por láser que corrige en tiempo real la turbulencia atmosférica." },
  { theme: "Observación e Instrumentos", term: "Paralaje estelar", def: "Desplazamiento aparente de una estrella cercana sobre el fondo lejano al observarla desde extremos opuestos de la órbita terrestre." },
  { theme: "Observación e Instrumentos", term: "Radioastronomía", def: "Rama de la astronomía que estudia los objetos celestes captando las ondas de radio que emiten." },
  { theme: "Observación e Instrumentos", term: "Seeing atmosférico", def: "Medida de la estabilidad del aire en la atmósfera que determina la nitidez de las imágenes telescópicas." }
];

EXTRA_DICT_CONCEPTS.forEach(item => {
  if (!DICTIONARY.some(d => d.term.toLowerCase() === item.term.toLowerCase())) {
    DICTIONARY.push(item);
  }
});
renderDictionary();

// Diccionario con definiciones contraídas en "Todas las temáticas" y desplegables al hacer clic
renderDictionary = function() {
  const listEl = document.getElementById("dict-list");
  if (!listEl) return;
  const term = document.getElementById("dict-search").value.toLowerCase().trim();
  const sel = dictCategorySelect.value;
  const filtered = DICTIONARY.filter(d => (sel === "all" || d.theme === sel) && (d.term.toLowerCase().includes(term) || d.def.toLowerCase().includes(term)));
  document.getElementById("dict-count").textContent = filtered.length;
  const collapseByDefault = (sel === "all" && !term);
  const grouped = {};
  filtered.forEach(item => { (grouped[item.theme] = grouped[item.theme] || []).push(item); });
  listEl.innerHTML = Object.keys(grouped).map(theme => `
    <div class="dict-theme-group">
      <h3 class="dict-theme-title">${theme} (${grouped[theme].length})</h3>
      <div class="dict-grid">
        ${grouped[theme].sort((a,b) => a.term.localeCompare(b.term, "es")).map(d => `
          <div class="dict-item ${collapseByDefault ? "collapsed" : ""}" onclick="this.classList.toggle('collapsed'); this.querySelector('.dict-toggle-icon').textContent = this.classList.contains('collapsed') ? '+' : '−';">
            <div class="dict-item-head">
              <h4>${d.term}</h4>
              <span class="dict-toggle-icon">${collapseByDefault ? "+" : "−"}</span>
            </div>
            <p>${d.def}</p>
          </div>
        `).join("")}
      </div>
    </div>
  `).join("");
};
renderDictionary();

// Escala Comparativa del Universo ampliada a 25 objetos con datos científicos detallados
(function upgradeUniverseScale() {
  const slider = document.getElementById("universe-scale-slider");
  if (!slider) return;
  const fullScales = [
    ["Longitud de Planck (1,6 × 10⁻³⁵ m)", "La escala mínima teórica del espacio-tiempo donde las leyes conocidas de la física cuántica y la gravedad se funden."],
    ["Protón (0,84 femtómetros)", "Partícula subatómica con carga positiva en el núcleo de los átomos; es 100.000 veces más pequeña que el átomo completo."],
    ["Átomo de Hidrógeno (0,1 nanómetros)", "El elemento más abundante del cosmos (75 % de la materia normal): un protón y un electrón separados por vacío cuántico."],
    ["Molécula de Agua Cósmica (0,275 nm)", "Presente en nubes interestelares, cometas y lunas heladas; ingrediente esencial para la química de la vida."],
    ["Grano de Polvo Interestelar (0,1 micras)", "Partículas microscópicas de silicatos y carbono que bloquean la luz visible y forman los discos donde nacen los planetas."],
    ["Meteoroide / Estrella Fugaz (1 milímetro)", "Fragmento cometario del tamaño de un grano de arena que al entrar a 50 km/s incandesce nuestra atmósfera."],
    ["Asteroide Bennu (490 metros)", "Roca espacial primitiva rica en carbono cuya muestra fue traída a la Tierra por la sonda OSIRIS-REx."],
    ["Cometa 67P/Churyumov-Gerasimenko (4,1 km)", "Núcleo de hielo y polvo visitado por la misión Rosetta; su tamaño equivale al de una montaña terrestre."],
    ["Fobos, luna de Marte (22,2 km)", "Satélite irregular tan cercano a Marte que orbita tres veces al día y se acerca lentamente hasta fragmentarse en el futuro."],
    ["Estrella de Neutrones / Púlsar (20 km)", "Remanente ultradenso de una supernova: concentra más masa que el Sol en el diámetro de una ciudad pequeña."],
    ["Ceres, planeta enano (940 km)", "El objeto más grande del cinturón principal de asteroides entre Marte y Júpiter; contiene casi un tercio de su masa total."],
    ["La Luna (3.474 km)", "Nuestro satélite natural, ubicado a 384.400 km (1,28 segundos luz de distancia de la Tierra)."],
    ["Planeta Marte (6.779 km)", "El planeta rojo, con la mitad del diámetro terrestre y el Monte Olimpo, el volcán más alto del Sistema Solar (21,9 km)."],
    ["Planeta Tierra (12.742 km)", "Nuestro hogar rocoso con océanos líquidos, tectónica de placas y un campo magnético que nos protege del viento solar."],
    ["Planeta Neptuno (49.244 km)", "El gigante helado más lejano del Sol, azotado por los vientos supersónicos más veloces del Sistema Solar (2.100 km/h)."],
    ["Planeta Júpiter (139.820 km)", "El rey de los planetas: tiene 11 veces el diámetro de la Tierra y cabrían más de 1.300 Tierras en su interior."],
    ["El Sol (1,39 millones de km)", "Estrella enana amarilla que concentra el 99,86 % de toda la masa del Sistema Solar; la luz tarda 8 min 20 s en llegar a la Tierra."],
    ["Sirio A (2,4 millones de km)", "La estrella más brillante del cielo nocturno terrestre, casi el doble de grande y 25 veces más luminosa que nuestro Sol."],
    ["Supergigante Azul Rigel (110 millones km)", "Estrella de Orión 120.000 veces más brillante que el Sol; su diámetro casi alcanza la órbita de Mercurio."],
    ["Hipergigante Betelgeuse (1.200 millones km)", "Si estuviera en el centro del Sistema Solar, engulliría las órbitas de Mercurio, Venus, la Tierra, Marte y gran parte de Júpiter."],
    ["Nebulosa del Cangrejo (11 años luz)", "Remanente en expansión de una supernova observada en el año 1054; cruzarla a la velocidad de la luz tomaría 11 años."],
    ["Cúmulo Globular Omega Centauri (150 años luz)", "Esfera gravitacional que agrupa cerca de 10 millones de estrellas antiguas orbitando nuestra galaxia."],
    ["Galaxia Vía Láctea (100.000 años luz)", "Nuestra galaxia espiral barrada con entre 200.000 y 400.000 millones de estrellas y un agujero negro supermasivo central."],
    ["Supercúmulo de Laniakea (520 millones años luz)", "Inmensa cuenca gravitacional que alberga alrededor de 100.000 galaxias, incluida la Vía Láctea y Andrómeda."],
    ["Universo Observable (93.000 millones años luz)", "La esfera máxima desde la cual la luz ha tenido tiempo de llegar hasta nuestros telescopios desde el Big Bang hace 13.800 millones de años."]
  ];

  slider.max = fullScales.length - 1;
  const renderNewScale = () => {
    const idx = Number(slider.value);
    const s = fullScales[idx];
    document.getElementById("scale-name").textContent = `${idx + 1}/${fullScales.length} · ${s[0]}`;
    document.getElementById("scale-desc").textContent = s[1];
  };
  slider.oninput = renderNewScale;
  renderNewScale();
})();

// === SISTEMA DE PAGO Y ACCESO COMPLETO (ESTILO KIMÜN APP) ===
const PAYWALL_CONFIG = {
  mpLink: "https://mpago.la/2KZsfpn",
  bankInfo: "Banco: BancoEstado\nTipo de cuenta: CuentaRUT / Vista\nNombre: Ediciones Chakana\nCorreo comprobante: edicioneschalkana@gmail.com\nMonto: $10.000 CLP (Pago único)",
  validPrefixes: ["COSMOS-", "CHAKANA-", "ASTRO2026", "VIP-COSMOS"],
  freeSecretsLimit: 50,
  freeQuizLimit: 15
};

let IS_FULL_UNLOCKED = localStorage.getItem("cosmos_full_unlocked") === "true";

function updateUnlockUI() {
  const btn = document.getElementById("btn-unlock-status");
  const title = document.getElementById("pw-main-title");
  const sub = document.getElementById("pw-main-sub");
  const icon = document.getElementById("pw-lock-icon");
  if (!btn) return;
  if (IS_FULL_UNLOCKED) {
    btn.textContent = "🔓 Liberada";
    btn.classList.add("unlocked");
    if (title) title.textContent = "App Liberada";
    if (sub) sub.textContent = "Todas las herramientas y los 1.000 secretos están liberados";
    if (icon) icon.textContent = "🔓";
  } else {
    btn.textContent = "🔒 Liberar Acceso";
    btn.classList.remove("unlocked");
  }
}

function openPaywallModal(customSubtitle) {
  const modal = document.getElementById("paywall-modal");
  if (!modal) return;
  if (customSubtitle && !IS_FULL_UNLOCKED) {
    document.getElementById("pw-main-sub").textContent = customSubtitle;
  }
  document.getElementById("link-mp-chile").href = PAYWALL_CONFIG.mpLink;
  document.getElementById("link-mp-intl").href = PAYWALL_CONFIG.mpLink;
  document.getElementById("pw-bank-text").textContent = PAYWALL_CONFIG.bankInfo;
  modal.classList.remove("hidden");
}

document.getElementById("btn-unlock-status").onclick = () => openPaywallModal();
document.getElementById("btn-close-paywall").onclick = () => document.getElementById("paywall-modal").classList.add("hidden");

const pwInput = document.getElementById("pw-key-input");
document.getElementById("btn-pw-toggle-eye").onclick = () => {
  pwInput.type = pwInput.type === "password" ? "text" : "password";
};

document.getElementById("btn-pw-activate").onclick = () => {
  const code = pwInput.value.trim();
  const msg = document.getElementById("pw-key-msg");
  if (code === "tierra12345") {
    IS_FULL_UNLOCKED = true;
    localStorage.setItem("cosmos_full_unlocked", "true");
    msg.style.color = "#34d399";
    msg.textContent = "¡Clave aceptada! Acceso completo desbloqueado de por vida.";
    updateUnlockUI();
    playTone("ok");
    setTimeout(() => document.getElementById("paywall-modal").classList.add("hidden"), 1100);
  } else {
    msg.style.color = "#f87171";
    msg.textContent = "Clave no válida. Verifica tu código o solicítalo tras tu aporte.";
    playTone("err");
  }
};

document.getElementById("btn-pw-request-key").onclick = () => {
  const correo = "edicioneschalkana" + "@" + "gmail.com";
  const subject = encodeURIComponent("Solicitud de clave - App 1.000 Secretos del Cosmos");
  const body = encodeURIComponent("Hola Ediciones Chakana,\n\nYa realicé mi aporte de $10.000 CLP para la app 1.000 Secretos del Cosmos. Adjunto mi comprobante para recibir mi clave de activación.\n\nNombre: ");
  window.location.href = "mailto:" + correo + "?subject=" + subject + "&body=" + body;
};

document.getElementById("btn-toggle-bank").onclick = () => {
  document.getElementById("pw-bank-details").classList.toggle("hidden");
};
document.getElementById("btn-copy-bank").onclick = () => {
  navigator.clipboard.writeText(PAYWALL_CONFIG.bankInfo).catch(() => {});
  document.getElementById("btn-copy-bank").textContent = "¡Datos copiados!";
  setTimeout(() => document.getElementById("btn-copy-bank").textContent = "Copiar datos bancarios", 1500);
};

document.getElementById("btn-toggle-sync-acc").onclick = () => document.getElementById("pw-sync-body").classList.toggle("hidden");
document.getElementById("btn-pw-export").onclick = () => document.getElementById("btn-export-data").click();
document.getElementById("btn-pw-import").onclick = () => document.getElementById("input-import-data").click();

// Aplicar límites gratuitos (50 primeros secretos, 15 primeras preguntas Quiz, Diccionario 100 % libre)
const _renderCardPaywall = renderCard;
renderCard = function() {
  _renderCardPaywall();
  const item = STATE.filteredSecrets[STATE.currentIndex];
  if (!IS_FULL_UNLOCKED && item && item.id > PAYWALL_CONFIG.freeSecretsLimit) {
    STATE.currentIndex = 0;
    _renderCardPaywall();
    openPaywallModal("Has llegado al límite gratuito (50 primeros secretos). Libera los 1.000 secretos aquí:");
  }
};

const _renderQuizPaywall = renderQuiz;
renderQuiz = function() {
  if (!IS_FULL_UNLOCKED && STATE.quizIndex >= PAYWALL_CONFIG.freeQuizLimit) {
    STATE.quizIndex = 0;
    openPaywallModal("Has completado las 15 preguntas gratuitas del Quiz. Libera las 3.000+ preguntas aquí:");
  }
  _renderQuizPaywall();
};

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    const tab = btn.dataset.tab;
    if (!IS_FULL_UNLOCKED && (tab === "retos" || tab === "lab")) {
      document.querySelector('.tab-btn[data-tab="diccionario"]').click();
      openPaywallModal("Retos y Cosmos Lab son herramientas completas. El Diccionario completo y los primeros 50 secretos son gratis:");
    }
  });
});

updateUnlockUI();

// === RENDIMIENTO DIFERIDO (LAZY LOAD) + VIBRACIÓN HÁPTICA MÓVIL ===
window.addEventListener("DOMContentLoaded", () => {
  if (typeof BOOK_QUIZZES !== "undefined" && BOOK_QUIZZES.length > 0 && !ALL_QUIZ_POOL.some(x => x.key.startsWith("bk_"))) {
    const cleanBase = ALL_QUIZ_POOL.filter(x => x.type !== "tf" && x.type !== "data");
    ALL_QUIZ_POOL.length = 0;
    ALL_QUIZ_POOL.push(...cleanBase, ...BOOK_QUIZZES);
    if (typeof applyAdminOverrides === "function") applyAdminOverrides();
    document.getElementById("quiz-pool-size").textContent = ALL_QUIZ_POOL.length;
    updateMasteryCounts();
    renderQuiz();
  }
});

// Vibración háptica sutil en celulares al acertar o fallar
const _playToneWithVibe = playTone;
playTone = function(type) {
  _playToneWithVibe(type);
  if ("vibrate" in navigator) {
    navigator.vibrate(type === "ok" ? 25 : [45, 40, 45]);
  }
};

// Íconos SVG dinámicos para el botón de Sonido (ON / OFF) iguales a Kimün App
(function initSoundIcon() {
  const btn = document.getElementById("btn-sound-toggle");
  if (!btn) return;
  const svgOn = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
  const svgOff = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;
  const renderIcon = () => {
    btn.innerHTML = STATE.soundOn ? svgOn : svgOff;
    btn.style.color = STATE.soundOn ? "#34d399" : "#94a3b8";
    btn.style.borderColor = STATE.soundOn ? "rgba(52, 211, 153, 0.45)" : "";
  };
  renderIcon();
  btn.addEventListener("click", () => setTimeout(renderIcon, 0));
})();

// Conectar botones de Manual de Usuario y Donaciones
document.getElementById("btn-open-manual")?.addEventListener("click", () => document.getElementById("manual-modal").classList.remove("hidden"));
document.getElementById("btn-close-manual")?.addEventListener("click", () => document.getElementById("manual-modal").classList.add("hidden"));
document.getElementById("btn-donate")?.addEventListener("click", () => document.getElementById("donate-modal").classList.remove("hidden"));
document.getElementById("btn-close-donate")?.addEventListener("click", () => document.getElementById("donate-modal").classList.add("hidden"));
document.getElementById("btn-donate-bank-toggle")?.addEventListener("click", () => document.getElementById("donate-bank-box").classList.toggle("hidden"));

// Conservar el ícono SVG de Instalar y mostrar los MB al pasar el cursor (title)
(function restoreInstallIcon() {
  const btnInst = document.getElementById("btn-install-pwa");
  if (!btnInst) return;
  let bytes = 0;
  try { performance.getEntriesByType("resource").forEach(r => { bytes += (r.decodedBodySize || r.transferSize || 0); }); } catch (e) {}
  const mb = bytes > 100000 ? (bytes / (1024 * 1024)).toFixed(1).replace(".", ",") : "1,4";
  btnInst.title = `Instalar App (${mb} MB)`;
  btnInst.innerHTML = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;
})();

// Conectar Sub-barra de Meta Inmediata (bloques de 50 PTS estilo Kimün App)
const _vuWithSubGoal = updateVuMeter;
updateVuMeter = function(delta = 0) {
  _vuWithSubGoal(delta);
  const mod = STATE.vuScore % 50;
  const stars = Math.floor(STATE.vuScore / 50);
  const lbl = document.getElementById("sub-goal-label");
  const pts = document.getElementById("sub-goal-pts");
  const fill = document.getElementById("sub-goal-fill");
  if (lbl) lbl.textContent = `SIGUIENTE ESTRELLA (${stars} ⭐ GANADAS)`;
  if (pts) pts.textContent = `${mod} / 50 PTS`;
  if (fill) fill.style.width = `${(mod / 50) * 100}%`;
};
updateVuMeter(0);

// Píldoras de temáticas en Diccionario + botón limpiar búsqueda (estilo Kimün App)
(function initDictPills() {
  const pillsRow = document.getElementById("dict-theme-pills");
  if (!pillsRow) return;
  let activeTheme = "all";
  const themes = ["all", ...new Set(DICTIONARY.map(d => d.theme))];

  function renderPills() {
    pillsRow.innerHTML = themes.map(t => `<button type="button" class="theme-pill ${activeTheme === t ? "active" : ""}" data-theme="${t}">${t === "all" ? "Todas" : t}</button>`).join("");
    pillsRow.querySelectorAll(".theme-pill").forEach(btn => {
      btn.onclick = () => {
        activeTheme = btn.dataset.theme;
        if (typeof dictCategorySelect !== "undefined" && dictCategorySelect) dictCategorySelect.value = activeTheme;
        renderPills();
        renderDictionaryWithPills();
      };
    });
  }

  window.renderDictionaryWithPills = function() {
    const listEl = document.getElementById("dict-list");
    const term = document.getElementById("dict-search").value.toLowerCase().trim();
    const filtered = DICTIONARY.filter(d => (activeTheme === "all" || d.theme === activeTheme) && (d.term.toLowerCase().includes(term) || d.def.toLowerCase().includes(term)));
    document.getElementById("dict-count").textContent = filtered.length;
    const collapse = (activeTheme === "all" && !term);
    const grouped = {};
    filtered.forEach(it => { (grouped[it.theme] = grouped[it.theme] || []).push(it); });
    listEl.innerHTML = Object.keys(grouped).map(th => `<div class="dict-theme-group"><h3 class="dict-theme-title">${th} (${grouped[th].length})</h3><div class="dict-grid">${grouped[th].sort((a,b) => a.term.localeCompare(b.term, "es")).map(d => `<div class="dict-item ${collapse ? "collapsed" : ""}" onclick="this.classList.toggle('collapsed'); this.querySelector('.dict-toggle-icon').textContent = this.classList.contains('collapsed') ? '+' : '−';"><div class="dict-item-head"><h4>${d.term}</h4><span class="dict-toggle-icon">${collapse ? "+" : "−"}</span></div><p>${d.def}</p></div>`).join("")}</div></div>`).join("");
  };

  document.getElementById("dict-search").oninput = renderDictionaryWithPills;
  document.getElementById("btn-clear-dict").onclick = () => {
    document.getElementById("dict-search").value = "";
    renderDictionaryWithPills();
  };

  renderPills();
  renderDictionaryWithPills();
})();

// Limpiar términos sucios del Diccionario y agregar botón "Marcar como Aprendido (+1 PT)"
STATE.dictLearned = JSON.parse(localStorage.getItem("cosmos_dict_learned") || "[]");

for (let i = DICTIONARY.length - 1; i >= 0; i--) {
  const d = DICTIONARY[i];
  const badTerm = /\s+(que|es|son|se|del|al|por|para|con|en)$/i.test(d.term) || /afhelio/i.test(d.term);
  const badText = /[´¨]|figura\s*\d/i.test(d.term + " " + d.def);
  if (badTerm || badText) DICTIONARY.splice(i, 1);
}

window.toggleDictLearned = function(ev, term) {
  ev.stopPropagation();
  const idx = STATE.dictLearned.indexOf(term);
  if (idx === -1) {
    STATE.dictLearned.push(term);
    updateVuMeter(1);
    playTone("ok");
  } else {
    STATE.dictLearned.splice(idx, 1);
    updateVuMeter(-1);
  }
  localStorage.setItem("cosmos_dict_learned", JSON.stringify(STATE.dictLearned));
  if (typeof renderDictionaryWithPills === "function") renderDictionaryWithPills();
};

if (typeof renderDictionaryWithPills === "function") {
  const _baseDictRender = renderDictionaryWithPills;
  window.renderDictionaryWithPills = function() {
    const listEl = document.getElementById("dict-list");
    const searchVal = document.getElementById("dict-search").value.toLowerCase().trim();
    const activeBtn = document.querySelector("#dict-theme-pills .theme-pill.active");
    const activeTheme = activeBtn ? activeBtn.dataset.theme : "all";
    const filtered = DICTIONARY.filter(d => (activeTheme === "all" || d.theme === activeTheme) && (d.term.toLowerCase().includes(searchVal) || d.def.toLowerCase().includes(searchVal)));
    document.getElementById("dict-count").textContent = filtered.length;
    const collapse = (activeTheme === "all" && !searchVal);
    const grouped = {};
    filtered.forEach(it => { (grouped[it.theme] = grouped[it.theme] || []).push(it); });
    listEl.innerHTML = Object.keys(grouped).map(th => `<div class="dict-theme-group"><h3 class="dict-theme-title">${th} (${grouped[th].length})</h3><div class="dict-grid">${grouped[th].sort((a,b) => a.term.localeCompare(b.term, "es")).map(d => {
      const isOk = STATE.dictLearned.includes(d.term);
      const safeTerm = d.term.replace(/'/g, "\\'");
      return `<div class="dict-item ${collapse ? "collapsed" : ""}" onclick="this.classList.toggle('collapsed'); this.querySelector('.dict-toggle-icon').textContent = this.classList.contains('collapsed') ? '+' : '−';"><div class="dict-item-head"><h4>${d.term}</h4><span class="dict-toggle-icon">${collapse ? "+" : "−"}</span></div><p>${d.def}</p><button type="button" class="dict-learn-btn ${isOk ? "learned" : ""}" onclick="toggleDictLearned(event, '${safeTerm}')">${isOk ? "✓ Aprendido" : "Marcar como Aprendido (+1 PT)"}</button></div>`;
    }).join("")}</div></div>`).join("");
  };
  document.getElementById("dict-search").oninput = renderDictionaryWithPills;
  renderDictionaryWithPills();
}

// Píldoras táctiles de Nivel sincronizadas en Quiz (estilo Kimün App)
(function initQuizLevelPills() {
  const sel = document.getElementById("quiz-level-filter");
  if (!sel) return;
  const bar = document.createElement("div");
  bar.className = "level-pills-bar";
  const levels = [
    { val: "all", label: "Todos los niveles" },
    { val: "easy", label: "Nivel: Fácil" },
    { val: "hard", label: "Nivel: Difícil" },
    { val: "very-hard", label: "Nivel: Muy difícil" }
  ];
  bar.innerHTML = levels.map(l => `<button type="button" class="lvl-pill ${sel.value === l.val ? "active" : ""}" data-lvl="${l.val}">${l.label}</button>`).join("");
  sel.parentElement.parentElement.insertBefore(bar, sel.parentElement);
  sel.style.display = "none";

  bar.querySelectorAll(".lvl-pill").forEach(btn => {
    btn.onclick = () => {
      sel.value = btn.dataset.lvl;
      bar.querySelectorAll(".lvl-pill").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      STATE.quizIndex = 0;
      renderQuiz();
    };
  });
})();

// Píldoras táctiles de Nivel en Tarjetas y Retos + botón limpiar (✕) en buscador de Tarjetas
(function upgradeCardsAndRetosPills() {
  const levels = [
    { val: "all", label: "Todos los niveles" },
    { val: "easy", label: "Nivel: Fácil" },
    { val: "hard", label: "Nivel: Difícil" },
    { val: "very-hard", label: "Nivel: Muy difícil" }
  ];

  function attachPills(selectId, onSelect) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    const bar = document.createElement("div");
    bar.className = "level-pills-bar";
    bar.innerHTML = levels.map(l => `<button type="button" class="lvl-pill ${sel.value === l.val ? "active" : ""}" data-lvl="${l.val}">${l.label}</button>`).join("");
    sel.parentElement.parentElement.insertBefore(bar, sel.parentElement);
    sel.style.display = "none";
    bar.querySelectorAll(".lvl-pill").forEach(btn => {
      btn.onclick = () => {
        sel.value = btn.dataset.lvl;
        bar.querySelectorAll(".lvl-pill").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        onSelect();
      };
    });
  }

  attachPills("card-level-filter", () => applyCardFilters());
  attachPills("challenge-level-filter", () => {});

  // Botón limpiar (✕) en el buscador de Tarjetas
  const cardSearch = document.getElementById("card-search");
  if (cardSearch && !document.getElementById("btn-clear-card-search")) {
    const wrap = document.createElement("div");
    wrap.className = "search-clear-wrap";
    wrap.style.flex = "1";
    cardSearch.parentNode.insertBefore(wrap, cardSearch);
    wrap.appendChild(cardSearch);
    const btnX = document.createElement("button");
    btnX.type = "button";
    btnX.id = "btn-clear-card-search";
    btnX.className = "btn-clear-x";
    btnX.textContent = "✕";
    btnX.onclick = () => { cardSearch.value = ""; applyCardFilters(); };
    wrap.appendChild(btnX);
  }
})();
