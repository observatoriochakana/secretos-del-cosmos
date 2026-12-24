/* === 1. ESTADO GLOBAL, VU METER Y SONIDOS ESPACIALES === */
const STATE = {
  learned: JSON.parse(localStorage.getItem("cosmos_learned") || "[]"),
  dictLearned: JSON.parse(localStorage.getItem("cosmos_dict_learned") || "[]"),
  favs: JSON.parse(localStorage.getItem("cosmos_favs") || "[]"),
  mastery: JSON.parse(localStorage.getItem("cosmos_mastery") || "{}"),
  challengeKeys: JSON.parse(localStorage.getItem("cosmos_challenge_keys") || "[]"),
  srsDates: JSON.parse(localStorage.getItem("cosmos_srs_dates") || "{}"),
  notes: JSON.parse(localStorage.getItem("cosmos_notes") || "{}"),
  vuScore: Number(localStorage.getItem("cosmos_vu") || 0),
  shields: Number(localStorage.getItem("cosmos_shields") ?? 3),
  combo: Number(localStorage.getItem("cosmos_combo") || 0),
  soundOn: localStorage.getItem("cosmos_sound") !== "false",
  unlocked: localStorage.getItem("cosmos_full_unlocked") === "true",
  filteredSecrets: [...SECRETS],
  currentIndex: 0,
  quizIndex: 0,
  challengeTimer: null
};

const ALL_QUIZ_POOL = [...QUIZ_QUESTIONS];

function saveState() {
  localStorage.setItem("cosmos_learned", JSON.stringify(STATE.learned));
  localStorage.setItem("cosmos_dict_learned", JSON.stringify(STATE.dictLearned));
  localStorage.setItem("cosmos_favs", JSON.stringify(STATE.favs));
  localStorage.setItem("cosmos_mastery", JSON.stringify(STATE.mastery));
  localStorage.setItem("cosmos_challenge_keys", JSON.stringify(STATE.challengeKeys));
  localStorage.setItem("cosmos_srs_dates", JSON.stringify(STATE.srsDates));
  localStorage.setItem("cosmos_vu", STATE.vuScore);
  localStorage.setItem("cosmos_shields", STATE.shields);
  localStorage.setItem("cosmos_combo", STATE.combo);
}

function playTone(type) {
  if ("vibrate" in navigator) navigator.vibrate(type === "ok" ? 25 : [45, 40, 45]);
  if (!STATE.soundOn) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") ctx.resume();
    const now = ctx.currentTime;
    if (type === "ok") {
      [523.25, 659.25, 783.99, 987.77].forEach((f, i) => {
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = "sine"; osc.frequency.setValueAtTime(f, now + i * 0.055);
        g.gain.setValueAtTime(0.001, now + i * 0.055);
        g.gain.linearRampToValueAtTime(0.08, now + i * 0.055 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.38);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now + i * 0.055); osc.stop(now + i * 0.055 + 0.4);
      });
    } else {
      [0, 0.16].forEach(off => {
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = "sawtooth"; osc.frequency.setValueAtTime(190, now + off);
        osc.frequency.exponentialRampToValueAtTime(85, now + off + 0.14);
        g.gain.setValueAtTime(0.09, now + off);
        g.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.15);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now + off); osc.stop(now + off + 0.16);
      });
    }
  } catch (e) {}
}

function showBonusToast(msg) {
  let t = document.getElementById("cosmos-toast");
  if (!t) {
    t = document.createElement("div"); t.id = "cosmos-toast";
    t.style.cssText = "position:fixed;top:16px;left:50%;transform:translateX(-50%);background:#0284c7;color:#fff;padding:0.6rem 1.1rem;border-radius:999px;font-weight:700;font-size:0.85rem;z-index:9999;box-shadow:0 8px 25px rgba(0,0,0,0.5);";
    document.body.appendChild(t);
  }
  t.textContent = msg; t.style.display = "block";
  clearTimeout(t._timer); t._timer = setTimeout(() => t.style.display = "none", 2600);
}

/* === 2. VU METER, SUB-BARRA DE 50 PTS Y PROGRESO === */
function initVuMeter() {
  const bar = document.getElementById("vu-meter-bar");
  if (!bar) return;
  bar.innerHTML = Array.from({ length: 100 }, (_, i) => {
    const cls = i < 55 ? "green" : i < 80 ? "yellow" : i < 92 ? "orange" : "red";
    return `<div class="vu-seg ${cls}" data-idx="${i}"></div>`;
  }).join("");
}

function updateVuMeter(delta = 0) {
  STATE.vuScore = Math.max(0, Math.min(1000, STATE.vuScore + delta));
  const lit = Math.floor(STATE.vuScore / 10);
  document.querySelectorAll(".vu-seg").forEach((s, i) => s.classList.toggle("on", i < lit));
  const ranks = ["Nivel 1: Observador Nocturno", "Nivel 2: Explorador Orbital", "Nivel 3: Cazador de Estrellas", "Nivel 4: Astrofísico Estelar", "Nivel 5: Maestro del Cosmos"];
  const rIdx = STATE.vuScore >= 850 ? 4 : STATE.vuScore >= 650 ? 3 : STATE.vuScore >= 400 ? 2 : STATE.vuScore >= 150 ? 1 : 0;
  document.getElementById("vu-rank-title").textContent = ranks[rIdx];
  document.getElementById("vu-score-label").textContent = `${STATE.vuScore} / 1000 PTS`;
  const xpEl = document.getElementById("xp-display"); if (xpEl) xpEl.textContent = `${STATE.vuScore} PTS`;
  const lrEl = document.getElementById("learned-display"); if (lrEl) lrEl.textContent = `${STATE.learned.length}/1000`;

  const mod = STATE.vuScore % 50, stars = Math.floor(STATE.vuScore / 50);
  document.getElementById("sub-goal-label").textContent = `SIGUIENTE ESTRELLA (${stars} ⭐ GANADAS)`;
  document.getElementById("sub-goal-pts").textContent = `${mod} / 50 PTS`;
  document.getElementById("sub-goal-fill").style.width = `${(mod / 50) * 100}%`;
  saveState();
}

function getDifficulty(key) {
  const m = STATE.mastery[key];
  if (m && (m.right > 0 || m.wrong > 0)) {
    if (m.wrong >= 2) return "very-hard";
    if (m.wrong === 1) return "hard";
    return "easy";
  }
  const q = ALL_QUIZ_POOL.find(x => x.key === key);
  return q?.level || "new";
}

function recordResult(key, isCorrect, customPts = null) {
  if (!STATE.mastery[key]) STATE.mastery[key] = { right: 0, wrong: 0 };
  const inChallenge = document.getElementById("tab-retos").classList.contains("active");
  const inQuiz = document.getElementById("tab-quiz").classList.contains("active");
  const prevInt = STATE.srsDates[key]?.interval || 0;
  const nextInt = isCorrect ? (prevInt === 0 ? 1 : prevInt === 1 ? 3 : prevInt * 2) : 0;
  STATE.srsDates[key] = { interval: nextInt, nextDue: Date.now() + nextInt * 86400000 };

  if (isCorrect) {
    STATE.mastery[key].right++;
    if (STATE.mastery[key].wrong > 0 && STATE.mastery[key].right >= 2) STATE.mastery[key].wrong--;
    if (inChallenge && !STATE.challengeKeys.includes(key)) STATE.challengeKeys.push(key);
    if (inQuiz && STATE.shields < 3) { STATE.shields++; updateShieldsUI(); showBonusToast(`¡Escudo recuperado! (${STATE.shields}/3)`); }
    STATE.combo++;
    let pts = customPts !== null ? customPts : 1;
    if (STATE.combo % 10 === 0) { pts += 10; showBonusToast("¡Racha de 10 aciertos! +10 PTS extra"); }
    playTone("ok"); updateVuMeter(pts);
  } else {
    STATE.mastery[key].wrong++;
    if (STATE.mastery[key].right > 0) STATE.mastery[key].right--;
    if (inChallenge) { STATE.shields = Math.max(0, STATE.shields - 1); updateShieldsUI(); }
    STATE.combo = 0; playTone("err"); updateVuMeter(-1);
  }
  saveState(); updateMasteryCounts(); renderMedals();
}

/* === 3. TARJETAS DE 1.000 SECRETOS === */
SECRETS.forEach(s => {
  s.title = s.title.replace(/\n+/g, " ").trim();
  s.body = s.body.replace(/\n([A-ZÁÉÍÓÚÑ][a-záéíóúñ*]+)/g, " $1").replace(/\.\s*\./g, ".");
  const t = (s.title + " " + s.body).toLowerCase();
  s.level = /cuántic|relatividad|entropía|hawking|singularidad|espacio-tiempo|inflación|planck/.test(t) ? "very-hard"
    : (s.block === 3 || s.block === 4 || s.block === 6 || /espectroscopia|magnetar|púlsar|cuásar|exoplaneta/.test(t)) ? "hard" : "easy";
});

function updateMasteryCounts() {
  const due = SECRETS.filter(s => STATE.srsDates[`s_${s.id}`]?.nextDue <= Date.now()).length;
  const easyC = SECRETS.filter(s => getDifficulty(`s_${s.id}`) === "easy").length;
  const hardC = SECRETS.filter(s => getDifficulty(`s_${s.id}`) === "hard").length;
  const vhardC = SECRETS.filter(s => getDifficulty(`s_${s.id}`) === "very-hard").length;
  const cm = document.getElementById("card-mastery-filter");
  if (cm && cm.options.length >= 6) {
    cm.options[1].textContent = `Repaso Hoy (${due})`;
    cm.options[2].textContent = `Favoritas (${STATE.favs.length})`;
    cm.options[3].textContent = `Aprendidas / Fáciles (${easyC})`;
    cm.options[4].textContent = `Difíciles (${hardC})`;
    cm.options[5].textContent = `Muy difíciles (${vhardC})`;
  }
  const qm = document.getElementById("quiz-mastery-filter");
  if (qm && qm.options.length >= 4) {
    qm.options[1].textContent = `Fáciles (${ALL_QUIZ_POOL.filter(x => getDifficulty(x.key) === "easy").length})`;
    qm.options[2].textContent = `Difíciles (${ALL_QUIZ_POOL.filter(x => getDifficulty(x.key) === "hard").length})`;
    qm.options[3].textContent = `Muy difíciles (${ALL_QUIZ_POOL.filter(x => getDifficulty(x.key) === "very-hard").length})`;
  }
}

function applyCardFilters() {
  const b = document.getElementById("block-filter").value;
  const l = document.getElementById("card-level-filter").value;
  const m = document.getElementById("card-mastery-filter").value;
  const q = document.getElementById("card-search").value.toLowerCase().trim();
  if (/^\d+$/.test(q) && Number(q) >= 1 && Number(q) <= 1000) {
    STATE.filteredSecrets = [...SECRETS];
    STATE.currentIndex = Number(q) - 1;
    return renderCard();
  }
  STATE.filteredSecrets = SECRETS.filter(s => {
    const okB = b === "all" || s.block === Number(b);
    const okL = l === "all" || s.level === l;
    const okQ = !q || s.title.toLowerCase().includes(q) || s.body.toLowerCase().includes(q);
    const okM = m === "all" ? true : m === "fav" ? STATE.favs.includes(s.id)
      : m === "due" ? (STATE.srsDates[`s_${s.id}`]?.nextDue <= Date.now()) : getDifficulty(`s_${s.id}`) === m;
    return okB && okL && okQ && okM;
  });
  STATE.currentIndex = 0; renderCard();
}

function renderCard() {
  const item = STATE.filteredSecrets[STATE.currentIndex];
  if (!item) {
    document.getElementById("card-title").textContent = "Sin coincidencias en este filtro";
    document.getElementById("card-body").textContent = "Prueba cambiar el nivel, bloque o término de búsqueda.";
    return;
  }
  if (!STATE.unlocked && item.id > 50) {
    STATE.currentIndex = 0; renderCard();
    return openPaywallModal("Has llegado al límite gratuito (50 primeros secretos). Libera los 1.000 secretos aquí:");
  }
  const blk = BLOCKS.find(x => x.id === item.block);
  document.getElementById("card-number").textContent = `Secreto #${item.id}`;
  document.getElementById("card-category").textContent = blk ? blk.name : "";
  document.getElementById("card-title").textContent = item.title;
  document.getElementById("card-body").textContent = item.body;
  const diff = getDifficulty(`s_${item.id}`);
  const badge = document.getElementById("card-mastery-badge");
  const labels = { new: "Sin clasificar", easy: "Aprendido / Fácil", hard: "Difícil", "very-hard": "Muy difícil" };
  badge.className = `badge ${diff}`; badge.textContent = labels[diff];
  const isOk = STATE.learned.includes(item.id);
  document.getElementById("btn-mark-learned").textContent = isOk ? "✓ Aprendido" : "Aprendido (+1 PT)";
  document.getElementById("btn-fav").textContent = STATE.favs.includes(item.id) ? "★ Favorito" : "Favorito";
  document.getElementById("card-note-input").value = STATE.notes[item.id] || "";
}

/* === 4. QUIZ INFINITO, DICCIONARIO Y RETOS === */
const BLOCK_RX = [
  { id: 7, rx: /cohete|sonda|nave|astronauta|nasa|apolo|voyager|hubble|webb|telescopio|estación|satélite|misión|rover/i },
  { id: 3, rx: /agujero negro|relatividad|einstein|horizonte|singularidad|espacio-tiempo|gravitacional|hawking/i },
  { id: 5, rx: /exoplaneta|tránsito|zona habitable|supertierra|trappist/i },
  { id: 6, rx: /vida|extraterrestre|extremófilo|biofirma|seti|drake|civilización/i },
  { id: 10, rx: /mito|paradoja|olbers|fermi|astrología|tierra plana/i },
  { id: 9, rx: /constelación|cielo nocturno|cenit|hemisferio|magnitud|binoculares|estrella polar/i },
  { id: 8, rx: /tierra|atmósfera|aurora|campo magnético|marea|eclipse|equinoccio|solsticio/i },
  { id: 2, rx: /estrella|supernova|enana|gigante roja|púlsar|magnetar|fusión|nebulosa|espectro/i },
  { id: 4, rx: /galaxia|vía láctea|andrómeda|big bang|universo|cosmos|expansión|materia oscura|energía oscura|cuásar/i },
  { id: 1, rx: /mercurio|venus|marte|júpiter|saturno|urano|neptuno|plutón|asteroide|cometa|luna|sol|órbita|planeta/i }
];

function hydrateQuizPool() {
  const adminEdits = JSON.parse(localStorage.getItem("cosmos_admin_edits") || "{}");
  const adminDel = JSON.parse(localStorage.getItem("cosmos_admin_deleted") || "[]");
  const base = QUIZ_QUESTIONS.filter(x => x.type !== "tf" && x.type !== "data");
  const books = typeof BOOK_QUIZZES !== "undefined" ? BOOK_QUIZZES : [];
  ALL_QUIZ_POOL.length = 0;
  [...base, ...books].forEach((rawIt, idx) => {
    const key = rawIt.key || `q_auto_${idx}`;
    if (adminDel.includes(key)) return;
    if (/[´¨]|créditos:|fotografiada|fotografía|ilustración|cortesía de|imagen de|foto de/i.test((rawIt.q || "") + (rawIt.info || ""))) return;
    const item = adminEdits[key] ? { ...rawIt, ...adminEdits[key], key } : { ...rawIt, key };
    const m = item.key.match(/^s[tbdv]_(\d+)$/);
    if (m) item.block = Math.floor((Number(m[1]) - 1) / 100) + 1;
    if (!item.block) {
      const f = BLOCK_RX.find(b => b.rx.test((item.q || "") + " " + (item.info || "")));
      item.block = f ? f.id : (idx % 10) + 1;
    }
    if (!item.level) item.level = "easy";
    ALL_QUIZ_POOL.push(item);
  });

  document.getElementById("quiz-pool-size").textContent = ALL_QUIZ_POOL.length;
  updateMasteryCounts(); renderQuiz(); renderMedals();
}

function renderQuiz() {
  if (!STATE.unlocked && STATE.quizIndex >= 15) {
    STATE.quizIndex = 0;
    openPaywallModal("Has completado las 15 preguntas gratuitas del Quiz. Libera las 3.000+ preguntas aquí:");
  }
  const f = document.getElementById("quiz-mastery-filter").value;
  const t = document.getElementById("quiz-type-filter").value;
  const b = document.getElementById("quiz-block-filter").value;
  const l = document.getElementById("quiz-level-filter").value;
  const list = ALL_QUIZ_POOL.filter(it => (f === "all" || getDifficulty(it.key) === f) && (t === "all" || it.type === t) && (b === "all" || it.block === Number(b)) && (l === "all" || it.level === l));
  const badge = document.getElementById("quiz-badge");
  if (!list.length) {
    document.getElementById("quiz-index").textContent = "0 / 0";
    document.getElementById("quiz-question").textContent = "No hay preguntas con esta combinación de filtros.";
    document.getElementById("quiz-options").innerHTML = ""; badge.textContent = "-"; return;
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
    btn.onclick = () => {
      opts.querySelectorAll(".option-btn").forEach(x => x.disabled = true);
      const fb = document.getElementById("quiz-feedback");
      if (idx === qObj.answer) { btn.classList.add("correct"); fb.textContent = `Correcto (+1 PT). ${qObj.info}`; recordResult(qObj.key, true, 1); }
      else { btn.classList.add("wrong"); opts.querySelectorAll(".option-btn")[qObj.answer].classList.add("correct"); fb.textContent = `Incorrecto. ${qObj.info}`; recordResult(qObj.key, false); }
      badge.className = `badge ${getDifficulty(qObj.key)}`; badge.textContent = labels[getDifficulty(qObj.key)];
      document.getElementById("btn-next-question").classList.remove("hidden");
    };
    opts.appendChild(btn);
  });
}

function updateShieldsUI() {
  const el = document.getElementById("shields-display");
  if (!el) return;
  const ship = on => `<svg width="17" height="17" viewBox="0 0 24 24" fill="${on ? '#38bdf8' : '#26324d'}" style="vertical-align:middle;margin-left:3px;"><path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z"/></svg>`;
  el.innerHTML = `Escudos (${STATE.shields}/3): ${[0, 1, 2].map(i => ship(i < STATE.shields)).join("")}`;
}

/* === 5. DICCIONARIO, RETOS, COSMOS LAB Y LOGROS === */
for (let i = DICTIONARY.length - 1; i >= 0; i--) {
  if (/\s+(que|es|son|se|del|al|por|para|con|en)$/i.test(DICTIONARY[i].term) || /[´¨]|figura\s*\d|afhelio|rectangulo/i.test(DICTIONARY[i].term + " " + DICTIONARY[i].def)) {
    DICTIONARY.splice(i, 1);
  }
}

let ACTIVE_DICT_THEME = "all";
function renderDictionary() {
  const pillsRow = document.getElementById("dict-theme-pills");
  const themes = ["all", ...new Set(DICTIONARY.map(d => d.theme))];
  pillsRow.innerHTML = themes.map(t => `<button type="button" class="theme-pill ${ACTIVE_DICT_THEME === t ? "active" : ""}" data-theme="${t}">${t === "all" ? "Todas" : t}</button>`).join("");
  pillsRow.querySelectorAll(".theme-pill").forEach(b => b.onclick = () => { ACTIVE_DICT_THEME = b.dataset.theme; renderDictionary(); });

  const q = document.getElementById("dict-search").value.toLowerCase().trim();
  const filtered = DICTIONARY.filter(d => (ACTIVE_DICT_THEME === "all" || d.theme === ACTIVE_DICT_THEME) && (d.term.toLowerCase().includes(q) || d.def.toLowerCase().includes(q)));
  document.getElementById("dict-count").textContent = filtered.length;
  const collapse = ACTIVE_DICT_THEME === "all" && !q;
  const grouped = {};
  filtered.forEach(it => { (grouped[it.theme] = grouped[it.theme] || []).push(it); });
  document.getElementById("dict-list").innerHTML = Object.keys(grouped).map(th => `<div class="dict-theme-group"><h3 class="dict-theme-title">${th} (${grouped[th].length})</h3><div class="dict-grid">${grouped[th].sort((a,b) => a.term.localeCompare(b.term, "es")).map(d => {
    const ok = STATE.dictLearned.includes(d.term), safe = d.term.replace(/'/g, "\\'");
    return `<div class="dict-item ${collapse ? "collapsed" : ""}" onclick="this.classList.toggle('collapsed');this.querySelector('.dict-toggle-icon').textContent=this.classList.contains('collapsed')?'+':'−';"><div class="dict-item-head"><h4>${d.term}</h4><span class="dict-toggle-icon">${collapse ? "+" : "−"}</span></div><p>${d.def}</p><button type="button" class="dict-learn-btn ${ok ? "learned" : ""}" onclick="toggleDictTerm(event,'${safe}')">${ok ? "✓ Aprendido" : "Marcar como Aprendido (+1 PT)"}</button></div>`;
  }).join("")}</div></div>`).join("");
}

window.toggleDictTerm = (ev, term) => {
  ev.stopPropagation();
  const idx = STATE.dictLearned.indexOf(term);
  if (idx === -1) { STATE.dictLearned.push(term); updateVuMeter(1); playTone("ok"); }
  else { STATE.dictLearned.splice(idx, 1); updateVuMeter(-1); }
  renderDictionary();
};

CHALLENGES.splice(0, CHALLENGES.length,
  { id: 1, name: "Reto Relámpago (60s)", desc: "+2 PTS por acierto (+1x bono = 20 PTS si aciertas las 5).", pts: 2, secs: 60 },
  { id: 2, name: "Cazador de Mitos", desc: "+5 PTS por acierto (+1x bono = 50 PTS si aciertas las 5).", pts: 5, secs: 90 },
  { id: 3, name: "Desafío Experto", desc: "+10 PTS por acierto (+1x bono = 100 PTS si aciertas las 5).", pts: 10, secs: 120 }
);

window.startChallenge = function(id) {
  if (STATE.shields <= 0) return showBonusToast("Sin escudos (0/3). Pulsa 'Recargar repasando'");
  const ch = CHALLENGES.find(c => c.id === id);
  const lvl = document.getElementById("challenge-level-filter").value;
  const pool = ALL_QUIZ_POOL.filter(x => lvl === "all" || x.level === lvl);
  const qs = [...(pool.length >= 5 ? pool : ALL_QUIZ_POOL)].sort(() => Math.random() - 0.5).slice(0, 5);
  let step = 0, hits = 0, left = ch.secs;
  clearInterval(STATE.challengeTimer);
  const arena = document.getElementById("challenge-arena"); arena.classList.remove("hidden");

  const renderStep = () => {
    if (STATE.shields <= 0) { clearInterval(STATE.challengeTimer); arena.innerHTML = `<h3>¡Escudos agotados (0/3)!</h3><p style="margin:0.5rem 0">Repasa en el Quiz para recargar tus escudos.</p><button class="btn-primary" onclick="document.getElementById('btn-recharge-shields').click()">Recargar escudos</button>`; return; }
    if (step >= 5) {
      clearInterval(STATE.challengeTimer);
      const bonus = hits === 5 ? hits * ch.pts : 0;
      if (bonus) updateVuMeter(bonus);
      arena.innerHTML = `<h3>¡Reto finalizado!</h3><p style="margin:0.5rem 0">Aciertos: <strong>${hits}/5</strong> · Puntos ganados: <strong>+${hits * ch.pts + bonus} PTS</strong></p>`;
      return;
    }
    const q = qs[step];
    arena.innerHTML = `<div class="card-meta"><span>${ch.name} (${step + 1}/5)</span><span id="ch-timer">⏱ ${left}s</span></div><h3 style="margin-bottom:0.7rem;">${q.q}</h3><div class="options-grid">${q.options.map((o, i) => `<button class="option-btn" data-i="${i}">${o}</button>`).join("")}</div><p id="ch-fb" class="quiz-feedback"></p>`;
    arena.querySelectorAll(".option-btn").forEach(b => b.onclick = () => {
      arena.querySelectorAll(".option-btn").forEach(x => x.disabled = true);
      const ok = Number(b.dataset.i) === q.answer;
      if (ok) { b.classList.add("correct"); hits++; recordResult(q.key, true, ch.pts); }
      else {
        b.classList.add("wrong"); arena.querySelectorAll(".option-btn")[q.answer].classList.add("correct");
        if (document.getElementById("chk-show-answer").checked) document.getElementById("ch-fb").textContent = q.info;
        recordResult(q.key, false);
      }
      setTimeout(() => { step++; renderStep(); }, ok ? 750 : 1800);
    });
  };
  STATE.challengeTimer = setInterval(() => { left--; const el = document.getElementById("ch-timer"); if (el) el.textContent = `⏱ ${left}s`; if (left <= 0) { clearInterval(STATE.challengeTimer); step = 5; renderStep(); } }, 1000);
  renderStep();
};

function renderMedals() {
  const qOk = Object.keys(STATE.mastery).filter(k => !k.startsWith("s_") && !STATE.challengeKeys.includes(k) && STATE.mastery[k].right > 0).length;
  const rOk = STATE.challengeKeys.length;
  const medals = [
    { title: "Primer Paso Cósmico", desc: "Aprende tu primer secreto o acierta tu primera pregunta.", ok: (STATE.learned.length + qOk + rOk) >= 1 },
    { title: "Aprendiz del Quiz", desc: "Acierta 10 preguntas en Quiz.", ok: qOk >= 10 },
    { title: "Héroe de los Retos", desc: "Acierta 10 preguntas en Retos.", ok: rOk >= 10 },
    { title: "Explorador de 100 Secretos", desc: "Domina 100 tarjetas del universo.", ok: STATE.learned.length >= 100 },
    { title: "Coleccionista Estelar", desc: "Guarda 10 tarjetas en Favoritos.", ok: STATE.favs.length >= 10 },
    { title: "Rango Astrofísico", desc: "Alcanza 650 PTS en el VU Meter.", ok: STATE.vuScore >= 650 },
    { title: "Conquistador del Cosmos", desc: "Completa los 1.000 secretos.", ok: STATE.learned.length >= 1000 },
    { title: "Maestro del Cosmos", desc: "Llena al máximo (1000 PTS) el VU Meter.", ok: STATE.vuScore >= 1000 }
  ];
  document.getElementById("medals-grid").innerHTML = medals.map(m => `<div class="medal-card ${m.ok ? "unlocked" : ""}"><h4>${m.title} ${m.ok ? "(Desbloqueada)" : ""}</h4><p>${m.desc}</p></div>`).join("");
  document.getElementById("domain-bars").innerHTML = `<h3 style="font-size:0.95rem;color:var(--accent);margin-bottom:0.5rem;">Dominio por Bloque Temático (Tarjetas + Quiz + Retos)</h3>` + BLOCKS.map(b => {
    const cD = STATE.learned.filter(id => Math.floor((id - 1) / 100) + 1 === b.id).length;
    const qD = ALL_QUIZ_POOL.filter(q => q.block === b.id && !STATE.challengeKeys.includes(q.key) && STATE.mastery[q.key]?.right > 0).length;
    const rD = ALL_QUIZ_POOL.filter(q => q.block === b.id && STATE.challengeKeys.includes(q.key)).length;
    const tot = cD + qD + rD;
    return `<div class="domain-row"><div style="display:flex;justify-content:space-between;"><span>Bloque ${b.id}: ${b.name}</span><span>${tot} pts (${cD} tarj. + ${qD} quiz + ${rD} retos)</span></div><div class="domain-bar-bg"><div class="domain-bar-fill" style="width:${Math.min(100, tot)}%"></div></div></div>`;
  }).join("");
}

/* === 6. COSMOS LAB, PÍLDORAS DE NIVEL, PAYWALL Y ARRANQUE === */
function openPaywallModal(sub) {
  const mpUrl = "https://mpago.la/" + "2iVUkB9";
  if (sub && !STATE.unlocked) document.getElementById("pw-main-sub").textContent = sub;
  document.getElementById("link-mp-chile").href = mpUrl;
  document.getElementById("link-mp-intl").href = mpUrl;
  document.getElementById("pw-bank-text").textContent = "Banco: BancoEstado\nTipo de cuenta: CuentaRUT / Vista\nNombre: Ediciones Chakana\nCorreo comprobante: edicioneschalkana@gmail.com\nMonto: $10.000 CLP (Pago único)";
  document.getElementById("paywall-modal").classList.remove("hidden");
}

const donateLink = document.querySelector("#donate-modal a");
if (donateLink) donateLink.href = "https://link.mercadopago.cl/edicioneschakana2026";

function updateUnlockUI() {
  const b = document.getElementById("btn-unlock-status");
  b.textContent = STATE.unlocked ? "🔓 Liberada" : "🔒 Liberar Acceso";
  b.classList.toggle("unlocked", STATE.unlocked);
  if (STATE.unlocked) {
    document.getElementById("pw-main-title").textContent = "App Liberada";
    document.getElementById("pw-lock-icon").textContent = "🔓";
  }
}

function initCosmosLab() {
  const syn = 29.53058867, age = (((Date.now() - new Date("2000-01-06T18:14:00Z").getTime()) / 86400000) % syn + syn) % syn;
  const illum = Math.round((1 - Math.cos((2 * Math.PI * age) / syn)) * 50);
  const ph = ["Luna Nueva", "Luna Creciente", "Cuarto Creciente", "Gibosa Creciente", "Luna Llena", "Gibosa Menguante", "Cuarto Menguante", "Luna Menguante"][Math.floor((age / syn) * 8) % 8];
  document.getElementById("moon-phase-title").innerHTML = `<div style="display:flex;align-items:center;gap:0.75rem;"><div class="moon-visual" style="opacity:${Math.max(0.25, illum / 100)}"></div><div><div style="color:#7dd3fc;">${ph}</div><div style="font-size:0.85rem;color:#cbd5e1;">${illum}% iluminada · Edad: ${age.toFixed(1)} días</div></div></div>`;
  document.getElementById("moon-phase-info").textContent = illum < 25 ? "Cielo oscuro ideal para observar nebulosas y la Vía Láctea." : "Excelente noche para observar cráteres lunares y planetas.";

  const upCalc = () => {
    const w = Number(document.getElementById("calc-weight").value) || 70, a = Number(document.getElementById("calc-age").value) || 30;
    document.getElementById("calc-results").innerHTML = `<div class="planet-pills"><div class="planet-pill" style="border-left:3px solid #94a3b8;"><strong>Luna:</strong> ${(w * 0.166).toFixed(1)} kg</div><div class="planet-pill" style="border-left:3px solid #ef4444;"><strong>Marte:</strong> ${(w * 0.38).toFixed(1)} kg · ${(a / 1.88).toFixed(1)} años</div><div class="planet-pill" style="border-left:3px solid #f59e0b;"><strong>Júpiter:</strong> ${(w * 2.53).toFixed(1)} kg · ${(a / 11.86).toFixed(1)} años</div><div class="planet-pill" style="border-left:3px solid #38bdf8;"><strong>Estrella Neutrones:</strong> ${(w * 140000000000).toExponential(1)} kg</div></div>`;
  };
  document.getElementById("calc-weight").oninput = upCalc; document.getElementById("calc-age").oninput = upCalc; upCalc();

  const scales = [
    ["Longitud de Planck (1,6 × 10⁻³⁵ m)", "Escala mínima teórica del espacio-tiempo donde física cuántica y gravedad se funden."],
    ["Átomo de Hidrógeno (0,1 nm)", "El elemento más abundante del cosmos (75 % de la materia normal)."],
    ["Grano de Polvo Cósmico (0,1 mm)", "Partículas cometarias que producen estrellas fugaces al entrar en la atmósfera."],
    ["Asteroide Bennu (490 m)", "Roca espacial primitiva visitada por la sonda OSIRIS-REx."],
    ["Estrella de Neutrones (20 km)", "Concentra más masa que el Sol en el diámetro de una ciudad pequeña."],
    ["La Luna (3.474 km)", "Nuestro satélite natural, a 384.400 km (1,28 segundos luz)."],
    ["Planeta Tierra (12.742 km)", "Nuestro hogar rocoso con océanos líquidos y campo magnético protector."],
    ["Planeta Júpiter (139.820 km)", "El gigante gaseoso donde cabrían más de 1.300 Tierras."],
    ["El Sol (1,39 millones km)", "Concentra el 99,86 % de toda la masa del Sistema Solar."],
    ["Hipergigante Betelgeuse (1.200 millones km)", "Engulliría las órbitas de Mercurio, Venus, Tierra y Marte."],
    ["Nebulosa del Cangrejo (11 años luz)", "Remanente en expansión de una supernova observada en el año 1054."],
    ["Galaxia Vía Láctea (100.000 años luz)", "Nuestra isla cósmica con más de 200.000 millones de estrellas."],
    ["Supercúmulo de Laniakea (520 millones años luz)", "Cuenca gravitacional que alberga unas 100.000 galaxias."],
    ["Universo Observable (93.000 millones años luz)", "Frontera máxima desde donde la luz ha llegado desde el Big Bang."]
  ];
  const sl = document.getElementById("universe-scale-slider"); sl.max = scales.length - 1;
  const upSc = () => { const i = Number(sl.value); document.getElementById("scale-name").textContent = `${i + 1}/${scales.length} · ${scales[i][0]}`; document.getElementById("scale-desc").textContent = scales[i][1]; };
  sl.oninput = upSc; upSc();
}

window.addEventListener("DOMContentLoaded", () => {
  const on = (id, ev, fn) => { const el = document.getElementById(id); if (el) el[ev] = fn; };
  initVuMeter(); updateVuMeter(0); updateShieldsUI(); updateUnlockUI(); initCosmosLab();

  BLOCKS.forEach(b => {
    const bf = document.getElementById("block-filter"), qf = document.getElementById("quiz-block-filter");
    if (bf) bf.innerHTML += `<option value="${b.id}">Bloque ${b.id}: ${b.name} (${b.range})</option>`;
    if (qf) qf.innerHTML += `<option value="${b.id}">Bloque ${b.id}: ${b.name}</option>`;
  });
  const chList = document.getElementById("challenges-list");
  if (chList) chList.innerHTML = CHALLENGES.map(c => `<div class="challenge-card"><h3>${c.name}</h3><p>${c.desc}</p><button class="btn-primary" onclick="startChallenge(${c.id})">Iniciar (+${c.pts} PTS)</button></div>`).join("");

  [["card-level-filter", applyCardFilters], ["quiz-level-filter", () => { STATE.quizIndex = 0; renderQuiz(); }], ["challenge-level-filter", () => {}]].forEach(([id, fn]) => {
    const sel = document.getElementById(id); if (!sel) return;
    const bar = document.createElement("div"); bar.className = "level-pills-bar";
    bar.innerHTML = [["all", "Todos los niveles"], ["easy", "Nivel: Fácil"], ["hard", "Nivel: Difícil"], ["very-hard", "Nivel: Muy difícil"]].map(([v, l]) => `<button type="button" class="lvl-pill ${sel.value === v ? "active" : ""}" data-lvl="${v}">${l}</button>`).join("");
    sel.parentElement.parentElement.insertBefore(bar, sel.parentElement); sel.style.display = "none";
    bar.querySelectorAll(".lvl-pill").forEach(b => b.onclick = () => { sel.value = b.dataset.lvl; bar.querySelectorAll(".lvl-pill").forEach(x => x.classList.remove("active")); b.classList.add("active"); fn(); });
  });

  document.querySelectorAll(".tab-btn").forEach(btn => btn.onclick = () => {
    const tab = btn.dataset.tab;
    if (!STATE.unlocked && (tab === "retos" || tab === "lab")) return openPaywallModal("Retos y Cosmos Lab son herramientas completas. El Diccionario y los primeros 50 secretos son gratis:");
    document.querySelectorAll(".tab-btn, .tab-panel").forEach(el => el.classList.remove("active"));
    btn.classList.add("active"); document.getElementById(`tab-${tab}`)?.classList.add("active");
  });

  const daily = SECRETS[new Date().getDate() % SECRETS.length];
  const dPrev = document.getElementById("daily-secret-preview");
  if (dPrev) dPrev.textContent = `Secreto del Día (#${daily.id}): ${daily.title}`;
  on("btn-open-daily", "onclick", () => { STATE.filteredSecrets = [...SECRETS]; STATE.currentIndex = daily.id - 1; renderCard(); });
  on("btn-prev", "onclick", () => { STATE.currentIndex = (STATE.currentIndex - 1 + STATE.filteredSecrets.length) % STATE.filteredSecrets.length; renderCard(); });
  on("btn-next", "onclick", () => { STATE.currentIndex = (STATE.currentIndex + 1) % STATE.filteredSecrets.length; renderCard(); });
  on("btn-fav", "onclick", () => { const it = STATE.filteredSecrets[STATE.currentIndex]; if (!it) return; const i = STATE.favs.indexOf(it.id); i === -1 ? STATE.favs.push(it.id) : STATE.favs.splice(i, 1); saveState(); updateMasteryCounts(); renderCard(); });
  on("btn-mark-learned", "onclick", () => { const it = STATE.filteredSecrets[STATE.currentIndex]; if (!it) return; if (!STATE.learned.includes(it.id)) { STATE.learned.push(it.id); recordResult(`s_${it.id}`, true, 1); } renderCard(); });
  on("btn-share", "onclick", () => { const it = STATE.filteredSecrets[STATE.currentIndex]; if (it) { navigator.clipboard.writeText(`${it.title}: ${it.body}`).catch(() => {}); showBonusToast("Secreto copiado"); } });
  on("card-note-input", "oninput", e => { const it = STATE.filteredSecrets[STATE.currentIndex]; if (it) { STATE.notes[it.id] = e.target.value; localStorage.setItem("cosmos_notes", JSON.stringify(STATE.notes)); } });
  on("block-filter", "onchange", applyCardFilters); on("card-mastery-filter", "onchange", applyCardFilters); on("card-search", "oninput", applyCardFilters);
  on("btn-order-card", "onclick", () => { STATE.filteredSecrets.sort((a, b) => a.id - b.id); STATE.currentIndex = 0; renderCard(); });
  on("btn-random-card", "onclick", () => { STATE.currentIndex = Math.floor(Math.random() * STATE.filteredSecrets.length); renderCard(); });
  on("quiz-block-filter", "onchange", () => { STATE.quizIndex = 0; renderQuiz(); });
  on("quiz-type-filter", "onchange", () => { STATE.quizIndex = 0; renderQuiz(); });
  on("quiz-mastery-filter", "onchange", () => { STATE.quizIndex = 0; renderQuiz(); });
  on("btn-next-question", "onclick", () => { STATE.quizIndex++; renderQuiz(); });
  on("dict-search", "oninput", renderDictionary);
  on("btn-clear-dict", "onclick", () => { const ds = document.getElementById("dict-search"); if (ds) ds.value = ""; renderDictionary(); });
  on("btn-recharge-shields", "onclick", () => { if (STATE.shields >= 3) return showBonusToast("Tus 3 escudos están completos"); document.querySelector('.tab-btn[data-tab="quiz"]')?.click(); });

  let fScale = Number(localStorage.getItem("cosmos_font_scale") || 100); document.documentElement.style.fontSize = fScale + "%";
  on("btn-font-inc", "onclick", () => { fScale = Math.min(125, fScale + 5); document.documentElement.style.fontSize = fScale + "%"; localStorage.setItem("cosmos_font_scale", fScale); });
  on("btn-font-dec", "onclick", () => { fScale = Math.max(85, fScale - 5); document.documentElement.style.fontSize = fScale + "%"; localStorage.setItem("cosmos_font_scale", fScale); });
  const sBtn = document.getElementById("btn-sound-toggle");
  const drawSound = () => { if (!sBtn) return; sBtn.innerHTML = STATE.soundOn ? `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>` : `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`; sBtn.style.color = STATE.soundOn ? "#34d399" : "#94a3b8"; };
  drawSound(); on("btn-sound-toggle", "onclick", () => { STATE.soundOn = !STATE.soundOn; saveState(); drawSound(); });
  on("btn-night-vision", "onclick", e => { const x = document.body.classList.toggle("night-vision"); e.target.textContent = x ? "Luz Roja: ON" : "Luz Roja: OFF"; });
  on("btn-force-update", "onclick", async () => { if ("caches" in window) { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } location.reload(); });
  on("btn-unlock-status", "onclick", () => openPaywallModal());
  on("btn-close-paywall", "onclick", () => document.getElementById("paywall-modal")?.classList.add("hidden"));
  on("btn-pw-toggle-eye", "onclick", () => { const i = document.getElementById("pw-key-input"); if (i) i.type = i.type === "password" ? "text" : "password"; });
  on("btn-pw-activate", "onclick", () => { if (document.getElementById("pw-key-input")?.value.trim() === "tierra12345") { STATE.unlocked = true; localStorage.setItem("cosmos_full_unlocked", "true"); updateUnlockUI(); playTone("ok"); document.getElementById("paywall-modal")?.classList.add("hidden"); } else { const m = document.getElementById("pw-key-msg"); if (m) m.textContent = "Clave no válida."; playTone("err"); } });
  on("btn-pw-request-key", "onclick", () => { const c = "edicioneschalkana" + "@" + "gmail.com"; location.href = "mailto:" + c + "?subject=" + encodeURIComponent("Solicitud clave - 1.000 Secretos del Cosmos"); });
  on("btn-toggle-bank", "onclick", () => document.getElementById("pw-bank-details")?.classList.toggle("hidden"));
  on("btn-open-manual", "onclick", () => document.getElementById("manual-modal")?.classList.remove("hidden"));
  on("btn-close-manual", "onclick", () => document.getElementById("manual-modal")?.classList.add("hidden"));
  on("btn-donate", "onclick", () => document.getElementById("donate-modal")?.classList.remove("hidden"));
  on("btn-close-donate", "onclick", () => document.getElementById("donate-modal")?.classList.add("hidden"));
  on("btn-open-admin", "onclick", () => document.getElementById("admin-modal")?.classList.remove("hidden"));
  on("btn-close-admin", "onclick", () => document.getElementById("admin-modal")?.classList.add("hidden"));
  on("btn-admin-login", "onclick", () => { if (document.getElementById("admin-pass-input")?.value === "tierra12345") { document.getElementById("admin-login-box")?.classList.add("hidden"); document.getElementById("admin-panel-box")?.classList.remove("hidden"); } });
  on("btn-reset-progress", "onclick", () => { if (confirm("¿Reiniciar todo tu progreso?")) { localStorage.clear(); location.reload(); } });

  applyCardFilters(); renderDictionary(); hydrateQuizPool();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
});

  // Restaurar buscador/edición de Mi Panel Admin, copia bancaria, sincronización y Swipe móvil
  on("btn-copy-bank", "onclick", () => {
    navigator.clipboard.writeText(document.getElementById("pw-bank-text")?.textContent || "").catch(() => {});
    const b = document.getElementById("btn-copy-bank"); if (b) { b.textContent = "¡Datos copiados!"; setTimeout(() => b.textContent = "Copiar datos bancarios", 1500); }
  });
  on("btn-toggle-sync-acc", "onclick", () => document.getElementById("pw-sync-body")?.classList.toggle("hidden"));
  on("btn-pw-export", "onclick", () => document.getElementById("btn-export-data")?.click());
  on("btn-pw-import", "onclick", () => document.getElementById("input-import-data")?.click());

  function renderAdminList() {
    const q = (document.getElementById("admin-search-input")?.value || "").toLowerCase().trim();
    const list = q ? ALL_QUIZ_POOL.filter(x => x.q.toLowerCase().includes(q) || (x.info || "").toLowerCase().includes(q)) : ALL_QUIZ_POOL.slice(0, 15);
    const infoEl = document.getElementById("admin-count-info");
    if (infoEl) infoEl.textContent = q ? `Mostrando ${Math.min(list.length, 25)} de ${list.length} resultados` : `Busca entre ${ALL_QUIZ_POOL.length} frases:`;
    const box = document.getElementById("admin-results-list");
    if (!box) return;
    box.innerHTML = list.slice(0, 25).map(it => `<div class="admin-item" data-key="${it.key}"><small style="color:var(--accent);">${it.key}</small><textarea rows="2" class="adm-q">${it.q}</textarea><textarea rows="2" class="adm-info">${it.info || ""}</textarea><div class="admin-item-actions"><button class="btn-primary adm-save" style="padding:0.35rem 0.65rem;font-size:0.8rem;">Guardar</button><button class="btn-outline adm-del" style="padding:0.35rem 0.65rem;font-size:0.8rem;color:#f87171;">Eliminar</button></div></div>`).join("");
    box.querySelectorAll(".adm-save").forEach(b => b.onclick = () => {
      const card = b.closest(".admin-item"), edits = JSON.parse(localStorage.getItem("cosmos_admin_edits") || "{}");
      edits[card.dataset.key] = { q: card.querySelector(".adm-q").value.trim(), info: card.querySelector(".adm-info").value.trim() };
      localStorage.setItem("cosmos_admin_edits", JSON.stringify(edits)); hydrateQuizPool(); showBonusToast("Frase guardada");
    });
    box.querySelectorAll(".adm-del").forEach(b => b.onclick = () => {
      const card = b.closest(".admin-item"), del = JSON.parse(localStorage.getItem("cosmos_admin_deleted") || "[]");
      if (!del.includes(card.dataset.key)) del.push(card.dataset.key);
      localStorage.setItem("cosmos_admin_deleted", JSON.stringify(del)); hydrateQuizPool(); renderAdminList();
    });
  }
  on("btn-admin-login", "onclick", () => { if (document.getElementById("admin-pass-input")?.value === "tierra12345") { document.getElementById("admin-login-box")?.classList.add("hidden"); document.getElementById("admin-panel-box")?.classList.remove("hidden"); renderAdminList(); } });
  on("admin-search-input", "oninput", renderAdminList);

  let touchX = 0; const fc = document.getElementById("flashcard");
  if (fc) {
    fc.addEventListener("touchstart", e => { touchX = e.changedTouches[0].screenX; }, { passive: true });
    fc.addEventListener("touchend", e => { const dx = e.changedTouches[0].screenX - touchX; if (dx < -60) document.getElementById("btn-next")?.click(); if (dx > 60) document.getElementById("btn-mark-learned")?.click(); }, { passive: true });
  }

  // Sumar 35 conceptos astronómicos limpios extraídos de los 6 libros básicos
[
  { theme: "Sistema Solar y Dinámica Orbital", term: "Asteroides Cercanos (NEA)", def: "Asteroides cuyas órbitas se aproximan a menos de 1,3 Unidades Astronómicas del Sol, acercándose a la Tierra." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Cinturón de Kuiper", def: "Región en forma de disco más allá de la órbita de Neptuno (entre 30 y 50 UA) poblada por miles de cuerpos helados y planetas enanos." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "División de Cassini", def: "Brecha oscura de 4.800 km de ancho que separa los anillos principales A y B de Saturno, causada por resonancia con la luna Mimas." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Elongación", def: "Separación angular aparente entre un planeta interior (Mercurio o Venus) y el Sol vista desde la Tierra." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Libración lunar", def: "Ligero balanceo aparente de la Luna que nos permite observar desde la Tierra hasta un 59 % de su superficie total." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Luz cenicienta", def: "Tenue resplandor visible en la parte oscura de la Luna creciente, producido por la luz solar reflejada desde la Tierra." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Mes draconítico", def: "Tiempo que tarda la Luna en pasar dos veces consecutivas por el mismo nodo de su órbita (27 días, 5 horas y 5 minutos)." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Mes sinódico", def: "Intervalo entre dos fases lunares idénticas consecutivas, como de Luna Nueva a Luna Nueva (29 días, 12 horas y 44 minutos)." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Nutación", def: "Pequeño movimiento periódico de vaivén del eje terrestre superpuesto a la precesión, con un ciclo de 18,6 años." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Precesión de los equinoccios", def: "Lento bamboleo cónico del eje de rotación de la Tierra causado por la gravedad del Sol y la Luna, con un período de 25.765 años." },
  { theme: "Sistema Solar y Dinámica Orbital", term: "Terminador", def: "Línea móvil que separa el hemisferio iluminado del hemisferio en sombra de la Luna o de un planeta." },
  { theme: "Estrellas y Evolución Estelar", term: "Astrosismología", def: "Ciencia que estudia la estructura interna de las estrellas analizando las oscilaciones y vibraciones de su superficie." },
  { theme: "Estrellas y Evolución Estelar", term: "Enana roja", def: "Estrella pequeña, fría y poco masiva de la secuencia principal que consume su hidrógeno tan despacio que vive billones de años." },
  { theme: "Estrellas y Evolución Estelar", term: "Estrella T Tauri", def: "Estrella muy joven rodeada aún por restos de su nube molecular y disco protoplanetario antes de entrar en la secuencia principal." },
  { theme: "Estrellas y Evolución Estelar", term: "Eyección de masa coronal", def: "Expulsión masiva de miles de millones de toneladas de plasma magnetizado desde la corona del Sol hacia el espacio." },
  { theme: "Estrellas y Evolución Estelar", term: "Heliosismología", def: "Rama de la física solar que investiga el interior del Sol mediante las ondas acústicas que recorren su superficie." },
  { theme: "Estrellas y Evolución Estelar", term: "Lucero del alba", def: "Nombre popular que recibe un planeta brillante (habitualmente Venus) cuando es visible al este antes del amanecer." },
  { theme: "Estrellas y Evolución Estelar", term: "Objeto Herbig-Haro", def: "Nebulosidad brillante producida cuando chorros de gas expulsados por una estrella recién nacida chocan contra el medio interestelar." },
  { theme: "Estrellas y Evolución Estelar", term: "Protuberancia solar", def: "Enorme bucle de gas relativamente frío suspendido sobre la fotosfera solar por intensos campos magnéticos." },
  { theme: "Galaxias y Cosmología", term: "Arqueoastronomía", def: "Disciplina que estudia cómo las civilizaciones antiguas observaban, comprendían y alineaban sus monumentos con los astros." },
  { theme: "Galaxias y Cosmología", term: "Candela estándar", def: "Objeto astronómico de luminosidad intrínseca conocida (como las Cefeidas o supernovas Ia) usado para medir distancias cósmicas." },
  { theme: "Galaxias y Cosmología", term: "Radio de Schwarzschild", def: "Radio crítico al que debe comprimirse una masa para que su velocidad de escape iguale a la velocidad de la luz, formando un agujero negro." },
  { theme: "Galaxias y Cosmología", term: "Región H II", def: "Nube brillante de gas hidrógeno ionizado por estrellas jóvenes y calientes donde se forman nuevas generaciones estelares." },
  { theme: "Observación e Instrumentos", term: "Almucantarat", def: "Círculo imaginario de la esfera celeste paralelo al horizonte del observador." },
  { theme: "Observación e Instrumentos", term: "Anillo de diamantes", def: "Destello espectacular visible justo antes o después de la totalidad de un eclipse solar cuando el último rayo de Sol brilla tras un valle lunar." },
  { theme: "Observación e Instrumentos", term: "Asterismo", def: "Figura reconocible formada por estrellas brillantes (como el Carro de la Osa Mayor) que no constituye una de las 88 constelaciones oficiales." },
  { theme: "Observación e Instrumentos", term: "Catálogo Messier", def: "Lista clásica de 110 objetos brillantes del cielo profundo (galaxias, nebulosas y cúmulos) compilada por Charles Messier." },
  { theme: "Observación e Instrumentos", term: "Círculo meridiano", def: "Telescopio de alta precisión montado en el eje este-oeste para medir el instante exacto en que los astros cruzan el meridiano local." },
  { theme: "Observación e Instrumentos", term: "Escala de Danjon", def: "Escala del 0 al 4 que clasifica el brillo y coloración de la Luna durante un eclipse lunar total." },
  { theme: "Observación e Instrumentos", term: "Estrella circumpolar", def: "Estrella situada tan cerca del polo celeste que nunca se oculta bajo el horizonte del observador a lo largo de toda la noche." },
  { theme: "Observación e Instrumentos", term: "Filtro H-alfa", def: "Filtro óptico de banda muy estrecha que aísla la luz roja emitida por el hidrógeno para observar protuberancias y filamentos solares." },
  { theme: "Observación e Instrumentos", term: "Gnomon", def: "Varilla vertical clavada en el suelo cuya sombra permite medir la altura del Sol y determinar el mediodía verdadero." },
  { theme: "Observación e Instrumentos", term: "Perlas de Baily", def: "Puntos luminosos en el borde lunar durante un eclipse total de Sol causados por la luz solar que pasa entre las montañas de la Luna." },
  { theme: "Observación e Instrumentos", term: "Planisferio celeste", def: "Mapa estelar circular giratorio ajustable a la fecha y hora que muestra las constelaciones visibles en el cielo." },
  { theme: "Observación e Instrumentos", term: "Prisma de Porro", def: "Sistema de prismas en zigzag usado en prismáticos astronómicos que ofrece imágenes brillantes y mayor sensación de relieve." }
].forEach(c => {
  if (!DICTIONARY.some(d => d.term.toLowerCase() === c.term.toLowerCase())) DICTIONARY.push(c);
});
if (typeof renderDictionary === "function") renderDictionary();
if (typeof hydrateQuizPool === "function") hydrateQuizPool();

// === CALENDARIO MENSUAL, GUÍA DE OBSERVACIÓN SUR, POSTAL VISUAL Y ATENUADOR ===
(function initAdvancedCosmosFeatures() {
  // 1. Calendario Celeste automático según el mes actual
  const monthlyEvents = [
    ["Enero · Cuadrántidas y Perihelio", "Lluvia de meteoros Cuadrántidas (3-4 ene). La Tierra alcanza su punto más cercano al Sol y Orión brilla en lo alto del cielo nocturno."],
    ["Febrero · Cúmulos del Sur", "Temporada ideal en el Hemisferio Sur para observar Sirio, Canopus, la Nebulosa de Orión y la Gran Nube de Magallanes."],
    ["Marzo · Equinoccio de Otoño", "Equinoccio alrededor del 20 de marzo: el día y la noche duran exactamente 12 horas en todo el planeta."],
    ["Abril · Líridas y Cruz del Sur", "Lluvia de meteoros Líridas (22 abr). La Cruz del Sur y el Saco de Carbón alcanzan su mejor altura nocturna."],
    ["Mayo · Eta Acuáridas", "Lluvia de meteoros Eta Acuáridas (5-6 may), originada por los restos del cometa Halley, muy favorable desde el Hemisferio Sur."],
    ["Junio · Solsticio y Centro Galáctico", "Solsticio de invierno austral (21 jun): la noche más larga del año y el núcleo brillante de la Vía Láctea pasa por el cenit."],
    ["Julio · Delta Acuáridas", "Lluvia de meteoros Delta Acuáridas del Sur (finales de julio) junto a los cúmulos globulares Omega Centauri y 47 Tucanae."],
    ["Agosto · Perseidas", "Famosa lluvia de meteoros Perseidas (12-13 ago) y excelente visibilidad de Saturno y sus anillos."],
    ["Septiembre · Equinoccio de Primavera", "Equinoccio (22-23 sep) y máxima visibilidad de la Galaxia de Andrómeda y el cúmulo de las Pléyades hacia la medianoche."],
    ["Octubre · Oriónidas", "Lluvia de meteoros Oriónidas (21-22 oct), también procedente del cometa Halley, con meteoros rápidos y brillantes."],
    ["Noviembre · Leónidas", "Lluvia de meteoros Leónidas (17-18 nov) y regreso de las constelaciones estivales del Hemisferio Sur."],
    ["Diciembre · Gemínidas y Solsticio", "Lluvia de meteoros Gemínidas (13-14 dic, hasta 120 meteoros/hora) y Solsticio de verano austral el 21 de diciembre."]
  ];
  const mIdx = new Date().getMonth();
  const calTitle = document.getElementById("cal-event-title");
  if (calTitle) {
    calTitle.textContent = monthlyEvents[mIdx][0];
    document.getElementById("cal-event-desc").textContent = monthlyEvents[mIdx][1];
  }

  // 2. Guía interactiva de observación del Hemisferio Sur
  const guides = [
    "Busca las cuatro estrellas brillantes en forma de rombo sobre la Vía Láctea austral. Prolongando su eje mayor 4,5 veces hacia abajo encontrarás el Polo Sur Celeste; a su izquierda brillan Alfa y Beta Centauri.",
    "En noches sin Luna, mira hacia Escorpio y Sagitario para ver el bulbo central de la Vía Láctea. Hacia el sur verás dos manchas nubosas separadas: son las Nubes de Magallanes, galaxias satélite a 160.000 años luz.",
    "Apunta tus binoculares 10x50 hacia el Joyero (NGC 4755) junto a la Cruz del Sur, la Nebulosa de Carina o las cuatro lunas galileanas de Júpiter alineadas como pequeños puntos luminosos."
  ];
  const gSel = document.getElementById("sky-guide-select");
  if (gSel) {
    const upGuide = () => { document.getElementById("sky-guide-body").textContent = guides[Number(gSel.value)]; };
    gSel.onchange = upGuide; upGuide();
  }

  // 3. Atenuador de brillo nocturno para observación con telescopio
  const dimmer = document.getElementById("night-dimmer");
  if (dimmer) {
    dimmer.oninput = () => { document.body.style.filter = dimmer.value < 100 ? `brightness(${dimmer.value}%)` : ""; };
  }
})();

// 4. Generador de Postal Visual PNG descargable desde cada tarjeta
document.getElementById("btn-postcard")?.addEventListener("click", () => {
  const item = STATE.filteredSecrets[STATE.currentIndex];
  if (!item) return;
  const canvas = document.createElement("canvas");
  canvas.width = 1080; canvas.height = 1080;
  const ctx = canvas.getContext("2d");

  // Fondo degradado cósmico + estrellas
  const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
  grad.addColorStop(0, "#070b14"); grad.addColorStop(0.5, "#111b36"); grad.addColorStop(1, "#0b132b");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1080, 1080);
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = `rgba(255,255,255,${(i % 5 + 2) * 0.12})`;
    ctx.beginPath(); ctx.arc((i * 197) % 1080, (i * 313) % 1080, (i % 2) + 1, 0, Math.PI * 2); ctx.fill();
  }

  // Marco luminoso
  ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 4; ctx.strokeRect(54, 54, 972, 972);
  ctx.fillStyle = "#38bdf8"; ctx.font = "bold 28px system-ui, sans-serif";
  ctx.fillText(`SECRETO DEL COSMOS #${item.id}`, 95, 135);

  // Título
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 46px system-ui, sans-serif";
  const wrapText = (txt, x, y, maxW, lineH) => {
    const words = txt.split(" "); let line = "", curY = y;
    words.forEach(w => {
      const test = line + w + " ";
      if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line.trim(), x, curY); line = w + " "; curY += lineH; }
      else line = test;
    });
    ctx.fillText(line.trim(), x, curY);
    return curY + lineH;
  };
  let nextY = wrapText(item.title, 95, 220, 890, 58) + 25;

  // Cuerpo
  ctx.fillStyle = "#cbd5e1"; ctx.font = "33px system-ui, sans-serif";
  wrapText(item.body, 95, nextY, 890, 48);

  // Sello institucional inferior
  ctx.fillStyle = "#fbbf24"; ctx.font = "bold 26px system-ui, sans-serif";
  ctx.fillText("1.000 SECRETOS DEL COSMOS · EDICIONES CHAKANA · VALLE DE ELQUI", 95, 975);

  const link = document.createElement("a");
  link.download = `secreto-cosmos-${item.id}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  showBonusToast("¡Postal astronómica descargada en PNG!");
});

// Garantizar funcionamiento del Atenuador Nocturno (capa real) y del botón Postal PNG
(function fixDimmerAndPostcard() {
  // 1. Capa real de atenuación nocturna (compatible con Luz Roja ON/OFF)
  let overlay = document.getElementById("night-dim-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "night-dim-overlay";
    overlay.style.cssText = "position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:9990;transition:opacity 0.12s ease;";
    document.body.appendChild(overlay);
  }
  document.addEventListener("input", e => {
    if (e.target && e.target.id === "night-dimmer") {
      const val = Number(e.target.value);
      overlay.style.opacity = ((100 - val) / 100).toFixed(2);
    }
  });

  // 2. Descarga directa de Postal PNG al pulsar "Postal"
  document.addEventListener("click", e => {
    const btn = e.target.closest("#btn-postcard");
    if (!btn) return;
    const item = STATE.filteredSecrets[STATE.currentIndex];
    if (!item) return;

    const canvas = document.createElement("canvas");
    canvas.width = 1080; canvas.height = 1080;
    const ctx = canvas.getContext("2d");

    const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
    grad.addColorStop(0, "#070b14"); grad.addColorStop(0.5, "#111b36"); grad.addColorStop(1, "#0b132b");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 1080, 1080);
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = `rgba(255,255,255,${(i % 5 + 2) * 0.12})`;
      ctx.beginPath(); ctx.arc((i * 197) % 1080, (i * 313) % 1080, (i % 2) + 1, 0, Math.PI * 2); ctx.fill();
    }

    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 4; ctx.strokeRect(54, 54, 972, 972);
    ctx.fillStyle = "#38bdf8"; ctx.font = "bold 28px system-ui, sans-serif";
    ctx.fillText(`SECRETO DEL COSMOS #${item.id}`, 95, 135);

    const wrapText = (txt, x, y, maxW, lineH) => {
      const words = txt.split(" "); let line = "", curY = y;
      words.forEach(w => {
        const test = line + w + " ";
        if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line.trim(), x, curY); line = w + " "; curY += lineH; }
        else line = test;
      });
      ctx.fillText(line.trim(), x, curY);
      return curY + lineH;
    };

    ctx.fillStyle = "#ffffff"; ctx.font = "bold 46px system-ui, sans-serif";
    const nextY = wrapText(item.title, 95, 220, 890, 58) + 25;
    ctx.fillStyle = "#cbd5e1"; ctx.font = "33px system-ui, sans-serif";
    wrapText(item.body, 95, nextY, 890, 48);

    ctx.fillStyle = "#fbbf24"; ctx.font = "bold 25px system-ui, sans-serif";
    ctx.fillText("1.000 SECRETOS DEL COSMOS · EDICIONES CHAKANA · VALLE DE ELQUI", 95, 975);

    const link = document.createElement("a");
    link.download = `secreto-cosmos-${item.id}.png`;
    link.href = canvas.toDataURL("image/png");
    document.body.appendChild(link);
    link.click();
    link.remove();
    showBonusToast("¡Postal astronómica descargada en PNG!");
  });
})();
