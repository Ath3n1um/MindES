(function (global) {
  'use strict';

  const NUMERALS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
  const SCRIPTS = ['arabic', 'roman'];

  // Ma et al. (2020), Table 1: 10 difficulty levels from 1200 ms down to 300 ms.
  const DIFFICULTY_MS = [1200, 1100, 1000, 900, 800, 700, 600, 500, 400, 300];
  const TRAINING_LEVELS = [1, 2];
  const EVALUATION_LEVELS = [3, 4];
  const FIXATION_MS = 500;
  // The study does not give an exposure time for the level 3-4 evaluation; 2500 ms is used.
  const EVAL_MS = 2500;
  const MAX_ERRORS = 3;
  const MAX_FAILS = 3;

  const RULES = {
    1: {
      name: 'Formato físico',
      namePt: 'Formato físico',
      nameEn: 'Physical format',
      prompt: '¿Ambos números tienen el mismo formato físico? Pulsa J si ambos son arábigos o ambos son romanos; pulsa F si mezclan formatos.',
      promptPt: 'Ambos os números têm o mesmo formato físico? Pressione J se ambos forem arábicos ou ambos forem romanos; pressione F se misturarem formatos.',
      promptEn: 'Do both numbers have the same physical format? Press J if both are Arabic or both are Roman; press F if they mix formats.',
    },
    2: {
      name: 'Significado',
      namePt: 'Significado',
      nameEn: 'Meaning',
      prompt: '¿Ambos números representan el mismo número? Pulsa J si tienen el mismo significado; pulsa F si son distintos.',
      promptPt: 'Ambos os números representam o mesmo número? Pressione J se tiverem o mesmo significado; pressione F se forem diferentes.',
      promptEn: 'Do both numbers represent the same number? Press J if they have the same meaning; press F if they are different.',
    },
    3: {
      name: 'Paridad (mismo formato)',
      namePt: 'Paridade (mesmo formato)',
      nameEn: 'Parity (same format)',
      prompt: '¿Ambos números tienen la misma paridad? Pulsa J si los dos son pares o los dos son impares; pulsa F si uno es par y el otro impar.',
      promptPt: 'Ambos os números têm a mesma paridade? Pressione J se os dois forem pares ou os dois forem ímpares; pressione F se um for par e o outro ímpar.',
      promptEn: 'Do both numbers have the same parity? Press J if both are even or both are odd; press F if one is even and the other is odd.',
    },
    4: {
      name: 'Paridad (formatos mixtos)',
      namePt: 'Paridade (formatos mistos)',
      nameEn: 'Parity (mixed formats)',
      prompt: '¿Ambos números tienen la misma paridad? Pulsa J si los dos son pares o los dos son impares; pulsa F si uno es par y el otro impar.',
      promptPt: 'Ambos os números têm a mesma paridade? Pressione J se os dois forem pares ou os dois forem ímpares; pressione F se um for par e o outro ímpar.',
      promptEn: 'Do both numbers have the same parity? Press J if both are even or both are odd; press F if one is even and the other is odd.',
    },
  };

  function randInt(rng, limit) {
    return Math.floor(rng() * limit);
  }

  function pick(rng, items) {
    return items[randInt(rng, items.length)];
  }

  function shuffle(items, rng) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = randInt(rng, i + 1);
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  function otherScript(script) {
    return script === 'arabic' ? 'roman' : 'arabic';
  }

  function makeToken(script, value) {
    return {
      script,
      value,
      text: (script === 'arabic' ? NUMERALS : ROMAN)[value - 1],
    };
  }

  function randomTrial(rule, expected, rng) {
    const wantJ = expected === 'J';
    let sa;
    let sb;
    let va;
    let vb;

    if (rule === 1) {
      sa = pick(rng, SCRIPTS);
      sb = wantJ ? sa : otherScript(sa);
      va = 1 + randInt(rng, 9);
      vb = 1 + randInt(rng, 9);
      if (wantJ && va === vb) vb = (vb % 9) + 1;
    } else if (rule === 2) {
      if (wantJ) {
        va = 1 + randInt(rng, 9);
        vb = va;
        sa = pick(rng, SCRIPTS);
        sb = otherScript(sa);
      } else {
        va = 1 + randInt(rng, 9);
        do {
          vb = 1 + randInt(rng, 9);
        } while (vb === va);
        sa = pick(rng, SCRIPTS);
        sb = pick(rng, SCRIPTS);
      }
    } else {
      sa = pick(rng, SCRIPTS);
      sb = rule === 3 ? sa : otherScript(sa);
      if (wantJ) {
        const parity = randInt(rng, 2);
        const pool = parity === 0 ? [2, 4, 6, 8] : [1, 3, 5, 7, 9];
        const ia = randInt(rng, pool.length);
        let ib = randInt(rng, pool.length - 1);
        if (ib >= ia) ib++;
        va = pool[ia];
        vb = pool[ib];
      } else {
        const parity = randInt(rng, 2);
        const aPool = parity === 0 ? [2, 4, 6, 8] : [1, 3, 5, 7, 9];
        const bPool = parity === 0 ? [1, 3, 5, 7, 9] : [2, 4, 6, 8];
        va = pick(rng, aPool);
        vb = pick(rng, bPool);
      }
    }

    let a = makeToken(sa, va);
    let b = makeToken(sb, vb);
    if (rng() < 0.5) [a, b] = [b, a];

    const holds = rule === 1
      ? a.script === b.script
      : rule === 2
        ? a.value === b.value
        : a.value % 2 === b.value % 2;

    return { rule, a, b, expected: holds ? 'J' : 'F' };
  }

  function uniqueTrial(rule, expected, rng, used) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const trial = randomTrial(rule, expected, rng);
      const key = `${rule}|${trial.a.text}|${trial.b.text}`;
      if (!used.has(key)) {
        used.add(key);
        return trial;
      }
    }
    return randomTrial(rule, expected, rng);
  }

  // Wang et al. (2017) / Ma et al. (2020): 32 trials per block, 16 per rule,
  // half conforming to the rule. `perLevel` is the number of trials per rule.
  function generateBlock(levels = TRAINING_LEVELS, perLevel = 16, rng = Math.random) {
    if (!Array.isArray(levels) || levels.length === 0) {
      throw new Error('levels must be a non-empty array');
    }
    if (!Number.isInteger(perLevel) || perLevel < 2 || perLevel % 2 !== 0) {
      throw new Error('perLevel must be an even integer >= 2');
    }

    const used = new Set();
    const all = [];
    for (const level of levels) {
      if (!RULES[level]) throw new Error(`unknown rule level: ${level}`);
      const half = perLevel / 2;
      for (let i = 0; i < half; i++) all.push(uniqueTrial(level, 'J', rng, used));
      for (let i = 0; i < half; i++) all.push(uniqueTrial(level, 'F', rng, used));
    }
    return shuffle(all, rng);
  }

  // Accuracy counts correct responses over all trials; mean RT uses correct responses only.
  function scoreTrials(trials, responses = []) {
    let correct = 0;
    let wrong = 0;
    let omissions = 0;
    let rtSum = 0;
    let rtCount = 0;

    trials.forEach((trial, i) => {
      const entry = responses[i] || {};
      const response = entry.response === 'J' || entry.response === 'F' ? entry.response : null;
      if (!response) {
        omissions++;
        return;
      }
      if (response === trial.expected) {
        correct++;
        if (Number.isFinite(entry.rt)) {
          rtSum += entry.rt;
          rtCount++;
        }
      } else {
        wrong++;
      }
    });

    const total = trials.length;
    const errors = wrong + omissions;
    return {
      total,
      correct,
      wrong,
      omissions,
      errors,
      accuracy: total ? correct / total : 0,
      meanRt: rtCount ? rtSum / rtCount : null,
      rtCount,
    };
  }

  // <=3 errors advances one exposure level; >=4 errors is retried. Three consecutive
  // failed attempts drop one level (initial attempt + two retraining opportunities).
  function nextDifficulty(level, fails, errors) {
    const current = Math.min(DIFFICULTY_MS.length, Math.max(1, Math.floor(level) || 1));
    const prevFails = Math.max(0, Math.floor(fails) || 0);

    if (errors <= MAX_ERRORS) {
      const next = Math.min(DIFFICULTY_MS.length, current + 1);
      return { level: next, fails: 0, passed: true, change: next > current ? 'up' : 'same' };
    }

    const nextFails = prevFails + 1;
    if (nextFails >= MAX_FAILS) {
      const next = Math.max(1, current - 1);
      return { level: next, fails: 0, passed: false, change: next < current ? 'down' : 'same' };
    }
    return { level: current, fails: nextFails, passed: false, change: 'retry' };
  }

  const api = {
    NUMERALS,
    ROMAN,
    RULES,
    DIFFICULTY_MS,
    TRAINING_LEVELS,
    EVALUATION_LEVELS,
    FIXATION_MS,
    EVAL_MS,
    MAX_ERRORS,
    MAX_FAILS,
    generateBlock,
    scoreTrials,
    nextDifficulty,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    return;
  }

  /* ---------- Browser UI ---------- */

  const $ = (id) => document.getElementById(id);
  const t = (es, pt, en) => global.I18N.t(es, pt, en);
  const STORE_KEY = 'posner-v1';
  const DEFAULT_OPPORTUNITIES = 10;
  const MAX_OPPORTUNITIES = 20;

  let store = loadStore();
  let ctx = null;
  let runId = 0;
  let timers = [];

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function freshStore() {
    return {
      level: 1,
      day: todayKey(),
      attemptsToday: 0,
      fails: 0,
      dayCorrect: 0,
      dayTrials: 0,
      dayRtSum: 0,
      dayRtCount: 0,
      dayMs: 0,
      sessions: [],
      evaluations: [],
    };
  }

  function loadStore() {
    const base = freshStore();
    try {
      const data = JSON.parse(localStorage.getItem(STORE_KEY));
      if (!data || typeof data !== 'object') return base;
      return {
        level: clamp(Math.floor(Number(data.level)) || 1, 1, DIFFICULTY_MS.length),
        day: typeof data.day === 'string' ? data.day : base.day,
        attemptsToday: Math.max(0, Math.floor(Number(data.attemptsToday)) || 0),
        fails: clamp(Math.floor(Number(data.fails)) || 0, 0, MAX_FAILS - 1),
        dayCorrect: Math.max(0, Math.floor(Number(data.dayCorrect)) || 0),
        dayTrials: Math.max(0, Math.floor(Number(data.dayTrials)) || 0),
        dayRtSum: Number(data.dayRtSum) || 0,
        dayRtCount: Math.max(0, Math.floor(Number(data.dayRtCount)) || 0),
        dayMs: Math.max(0, Number(data.dayMs) || 0),
        sessions: Array.isArray(data.sessions) ? data.sessions : [],
        evaluations: Array.isArray(data.evaluations) ? data.evaluations : [],
      };
    } catch (_) {
      return base;
    }
  }

  function saveStore() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch (_) {}
  }

  function syncDay() {
    const today = todayKey();
    if (store.day === today) return;
    store.day = today;
    store.attemptsToday = 0;
    store.fails = 0;
    store.dayCorrect = 0;
    store.dayTrials = 0;
    store.dayRtSum = 0;
    store.dayRtCount = 0;
    store.dayMs = 0;
    saveStore();
  }

  function currentOpportunities() {
    const value = parseInt($('opportunities').value, 10);
    return clamp(Number.isFinite(value) ? value : DEFAULT_OPPORTUNITIES, 1, MAX_OPPORTUNITIES);
  }

  function clearTimers() {
    timers.forEach((id) => clearTimeout(id));
    timers = [];
  }

  function after(ms, fn) {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  }

  function cancelRun() {
    runId++;
    clearTimers();
    setKeysEnabled(false);
  }

  function setKeysEnabled(enabled) {
    $('keyJ').disabled = !enabled;
    $('keyF').disabled = !enabled;
  }

  function setModeFields() {
    $('opportunitiesField').hidden = $('mode').value !== 'training';
  }

  function resetStatsDisplay() {
    $('level').textContent = String(store.level);
    $('opportunity').textContent = '—';
    $('trial').textContent = '—';
    $('errors').textContent = '—';
  }

  function renderHistory() {
    const sessions = store.sessions;
    const evaluations = store.evaluations;
    const best = sessions.reduce((bestLevel, s) => Math.max(bestLevel, s.finalLevel || 1), store.level);
    const totalBlocks = sessions.reduce((sum, s) => sum + (s.blocks || 0), 0);
    const parts = [
      t(`Nivel actual: ${store.level} (${DIFFICULTY_MS[store.level - 1]} ms)`, `Nível atual: ${store.level} (${DIFFICULTY_MS[store.level - 1]} ms)`, `Current level: ${store.level} (${DIFFICULTY_MS[store.level - 1]} ms)`),
      t(`Oportunidades hoy: ${store.attemptsToday}/${currentOpportunities()}`, `Oportunidades hoje: ${store.attemptsToday}/${currentOpportunities()}`, `Opportunities today: ${store.attemptsToday}/${currentOpportunities()}`),
      t(`Sesiones completadas: ${sessions.length}`, `Sessões concluídas: ${sessions.length}`, `Completed sessions: ${sessions.length}`),
      t(`Bloques totales: ${totalBlocks}`, `Blocos totais: ${totalBlocks}`, `Total blocks: ${totalBlocks}`),
      t(`Mejor nivel: ${best}`, `Melhor nível: ${best}`, `Best level: ${best}`),
    ];
    if (evaluations.length) {
      const last = evaluations[evaluations.length - 1];
      const rt = Number.isFinite(last.meanRt) ? ` · ${t('TR medio', 'TR médio', 'Mean RT')} ${Math.round(last.meanRt)} ms` : '';
      parts.push(t(`Última evaluación: ${Math.round((last.accuracy || 0) * 100)} %${rt}`, `Última avaliação: ${Math.round((last.accuracy || 0) * 100)} %${rt}`, `Last assessment: ${Math.round((last.accuracy || 0) * 100)} %${rt}`));
    }
    let text = parts.join(' · ');
    if (sessions.length) {
      const lastFive = sessions.slice(-5).map((s) => {
        const rt = Number.isFinite(s.meanRt) ? `${Math.round(s.meanRt)} ms` : '—';
        return t(
          `${s.date}: nivel final ${s.finalLevel} · ${Math.round((s.accuracy || 0) * 100)} % · TR ${rt}`,
          `${s.date}: nível final ${s.finalLevel} · ${Math.round((s.accuracy || 0) * 100)} % · TR ${rt}`,
          `${s.date}: final level ${s.finalLevel} · ${Math.round((s.accuracy || 0) * 100)} % · RT ${rt}`
        );
      });
      text += `\n${t('Últimas sesiones:', 'Últimas sessões:', 'Recent sessions:')}\n${lastFive.join('\n')}`;
    }
    $('history').textContent = text;
  }

  function updateRunningStats() {
    if (!ctx) return;
    $('level').textContent = ctx.mode === 'training'
      ? `${ctx.level} · ${ctx.durationMs} ms`
      : t('Niveles 3–4', 'Níveis 3–4', 'Levels 3–4');
    $('opportunity').textContent = ctx.mode === 'training'
      ? `${store.attemptsToday + 1}/${ctx.opportunities}`
      : (ctx.practice ? t('Práctica', 'Prática', 'Practice') : t('Principal', 'Principal', 'Main'));
    $('trial').textContent = `${Math.min(ctx.index + 1, ctx.trials.length)}/${ctx.trials.length}`;
    $('errors').textContent = ctx.mode === 'training'
      ? `${ctx.errors}/${MAX_ERRORS}`
      : String(ctx.errors);
  }

  function showTaskPanel() {
    document.querySelector('.app').classList.add('is-training');
    $('setup').hidden = true;
    $('summary').hidden = true;
    $('task').hidden = false;
    $('abort').hidden = false;
  }

  function beginTrainingSession() {
    syncDay();
    const opportunities = currentOpportunities();
    if (store.attemptsToday >= opportunities) {
      showSummary(
        t('Sesión diaria completada', 'Sessão diária concluída', 'Daily session completed'),
        t(
          `<p>Ya completaste las ${store.attemptsToday} oportunidades de hoy. Vuelve mañana para continuar en el nivel ${store.level} (${DIFFICULTY_MS[store.level - 1]} ms) o reinicia el progreso.</p>`,
          `<p>Você já completou as ${store.attemptsToday} oportunidades de hoje. Volte amanhã para continuar no nível ${store.level} (${DIFFICULTY_MS[store.level - 1]} ms) ou reinicie o progresso.</p>`,
          `<p>You have already completed today's ${store.attemptsToday} opportunities. Come back tomorrow to continue at level ${store.level} (${DIFFICULTY_MS[store.level - 1]} ms) or reset your progress.</p>`
        ),
        t('Volver al inicio', 'Voltar ao início', 'Back to start'),
        showSetup,
        null,
        null
      );
      return;
    }

    cancelRun();
    const level = store.level;
    const trials = generateBlock(TRAINING_LEVELS, 16);
    ctx = {
      mode: 'training',
      level,
      durationMs: DIFFICULTY_MS[level - 1],
      opportunities,
      trials,
      responses: Array(trials.length).fill(null),
      index: 0,
      errors: 0,
      phase: 'rule',
      practice: false,
      started: Date.now(),
    };
    showTaskPanel();
    renderRulePhase();
  }

  function beginEvaluation(practice) {
    cancelRun();
    const trials = generateBlock(EVALUATION_LEVELS, practice ? 8 : 16);
    ctx = {
      mode: 'evaluation',
      practice,
      level: null,
      durationMs: EVAL_MS,
      opportunities: null,
      trials,
      responses: Array(trials.length).fill(null),
      index: 0,
      errors: 0,
      phase: 'rule',
      started: Date.now(),
    };
    showTaskPanel();
    renderRulePhase();
  }

  function beginSession() {
    syncDay();
    if ($('mode').value === 'training') {
      beginTrainingSession();
    } else {
      beginEvaluation(true);
    }
  }

  function renderRulePhase() {
    if (!ctx) return;
    ctx.phase = 'rule';
    setKeysEnabled(false);
    updateRunningStats();
    const trial = ctx.trials[ctx.index];
    const rule = RULES[trial.rule];
    $('stage').innerHTML =
      `<div class="rule-tag">${t('Regla', 'Regra', 'Rule')} ${trial.rule} · ${t(rule.name, rule.namePt, rule.nameEn)}</div>` +
      `<p class="rule-detail">${t(rule.prompt, rule.promptPt, rule.promptEn)}</p>`;
    $('continueBtn').hidden = false;
  }

  function continueFromRule() {
    if (!ctx || ctx.phase !== 'rule') return;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    ctx.phase = 'fixation';
    $('continueBtn').hidden = true;
    $('stage').innerHTML = `<span class="fixation" aria-label="${t('Cruz de fijación', 'Cruz de fixação', 'Fixation cross')}">+</span>`;
    setKeysEnabled(false);
    const myRun = runId;
    after(FIXATION_MS, () => {
      if (myRun !== runId || !ctx || ctx.phase !== 'fixation') return;
      showStimulus();
    });
  }

  function showStimulus() {
    if (!ctx) return;
    ctx.phase = 'stimulus';
    const trial = ctx.trials[ctx.index];
    $('stage').innerHTML =
      `<div class="pair"><span>${trial.a.text}</span><span class="sep">—</span><span>${trial.b.text}</span></div>`;
    ctx.stimStarted = performance.now();
    setKeysEnabled(true);
    updateRunningStats();
    const myRun = runId;
    ctx.windowTimer = after(ctx.durationMs, () => {
      if (myRun !== runId || !ctx || ctx.phase !== 'stimulus') return;
      submitResponse(null, null);
    });
  }

  function respond(answer) {
    if (!ctx || ctx.phase !== 'stimulus') return;
    const rt = Math.max(0, Math.round(performance.now() - ctx.stimStarted));
    submitResponse(answer, rt);
  }

  function submitResponse(answer, rt) {
    if (!ctx || ctx.phase !== 'stimulus') return;
    clearTimeout(ctx.windowTimer);
    const trial = ctx.trials[ctx.index];
    const valid = answer === 'J' || answer === 'F';
    ctx.responses[ctx.index] = valid ? { response: answer, rt } : { response: null, rt: null };
    if (!valid || answer !== trial.expected) ctx.errors++;
    ctx.phase = 'between';
    setKeysEnabled(false);
    ctx.index++;
    if (ctx.index >= ctx.trials.length) {
      finishBlock();
    } else {
      renderRulePhase();
    }
  }

  function statsHtml(stats) {
    const rt = stats.meanRt == null ? '—' : `${Math.round(stats.meanRt)} ms`;
    return t(
      `<p>Ensayos: <strong>${stats.total}</strong> · Aciertos: <strong class="ok">${stats.correct}</strong> · ` +
        `Errores: <strong class="danger">${stats.errors}</strong> (${stats.wrong} incorrectos, ${stats.omissions} sin respuesta) · ` +
        `Precisión: <strong>${Math.round(stats.accuracy * 100)} %</strong> · ` +
        `TR medio de aciertos: <strong>${rt}</strong></p>`,
      `<p>Ensaios: <strong>${stats.total}</strong> · Acertos: <strong class="ok">${stats.correct}</strong> · ` +
        `Erros: <strong class="danger">${stats.errors}</strong> (${stats.wrong} incorretos, ${stats.omissions} sem resposta) · ` +
        `Precisão: <strong>${Math.round(stats.accuracy * 100)} %</strong> · ` +
        `TR médio dos acertos: <strong>${rt}</strong></p>`,
      `<p>Trials: <strong>${stats.total}</strong> · Correct: <strong class="ok">${stats.correct}</strong> · ` +
        `Errors: <strong class="danger">${stats.errors}</strong> (${stats.wrong} incorrect, ${stats.omissions} unanswered) · ` +
        `Accuracy: <strong>${Math.round(stats.accuracy * 100)} %</strong> · ` +
        `Mean RT of correct responses: <strong>${rt}</strong></p>`
    );
  }

  function showSummary(title, bodyHtml, nextLabel, nextAction, homeLabel, homeAction) {
    document.querySelector('.app').classList.remove('is-training');
    $('task').hidden = true;
    $('summary').hidden = false;
    $('abort').hidden = true;
    $('summaryTitle').textContent = title;
    $('summaryBody').innerHTML = bodyHtml;

    const nextBtn = $('next');
    const homeBtn = $('home');
    nextBtn.hidden = !nextLabel;
    if (nextLabel) {
      nextBtn.textContent = nextLabel;
      nextBtn.onclick = nextAction;
    }
    homeBtn.hidden = !homeLabel;
    if (homeLabel) {
      homeBtn.textContent = homeLabel;
      homeBtn.onclick = homeAction;
    }
    resetStatsDisplay();
    renderHistory();
  }

  function finishBlock() {
    const finished = ctx;
    ctx = null;
    setKeysEnabled(false);
    clearTimers();
    const stats = scoreTrials(finished.trials, finished.responses);
    if (finished.mode === 'training') {
      finishTrainingBlock(finished, stats);
    } else {
      finishEvaluationBlock(finished, stats);
    }
  }

  function finishTrainingBlock(finished, stats) {
    const beforeLevel = store.level;
    const transition = nextDifficulty(store.level, store.fails, stats.errors);
    store.level = transition.level;
    store.fails = transition.fails;
    store.attemptsToday++;
    store.dayCorrect += stats.correct;
    store.dayTrials += stats.total;
    if (stats.meanRt != null) {
      store.dayRtSum += stats.meanRt * stats.rtCount;
      store.dayRtCount += stats.rtCount;
    }

    store.dayMs = (store.dayMs || 0) + Math.max(0, Date.now() - finished.started);
    const dayDone = store.attemptsToday >= finished.opportunities;
    if (dayDone) {
      store.sessions.push({
        date: todayKey(),
        finalLevel: store.level,
        blocks: store.attemptsToday,
        accuracy: store.dayTrials ? store.dayCorrect / store.dayTrials : 0,
        meanRt: store.dayRtCount ? store.dayRtSum / store.dayRtCount : null,
        minutes: Math.max(1, Math.round(store.dayMs / 60000)),
      });
    }
    saveStore();

    let message;
    if (transition.passed) {
      message = transition.change === 'up'
        ? t(
            `≤ ${MAX_ERRORS} errores: subes al nivel ${transition.level} (${DIFFICULTY_MS[transition.level - 1]} ms).`,
            `≤ ${MAX_ERRORS} erros: você sobe para o nível ${transition.level} (${DIFFICULTY_MS[transition.level - 1]} ms).`,
            `≤ ${MAX_ERRORS} errors: you move up to level ${transition.level} (${DIFFICULTY_MS[transition.level - 1]} ms).`
          )
        : t(
            `≤ ${MAX_ERRORS} errores: ya estabas en el nivel máximo (${DIFFICULTY_MS[transition.level - 1]} ms).`,
            `≤ ${MAX_ERRORS} erros: você já estava no nível máximo (${DIFFICULTY_MS[transition.level - 1]} ms).`,
            `≤ ${MAX_ERRORS} errors: you were already at the maximum level (${DIFFICULTY_MS[transition.level - 1]} ms).`
          );
    } else if (transition.change === 'retry') {
      message = t(
        `Más de ${MAX_ERRORS} errores: repites el nivel ${transition.level} (${DIFFICULTY_MS[transition.level - 1]} ms). Fallo consecutivo ${transition.fails}/${MAX_FAILS}.`,
        `Mais de ${MAX_ERRORS} erros: você repete o nível ${transition.level} (${DIFFICULTY_MS[transition.level - 1]} ms). Falha consecutiva ${transition.fails}/${MAX_FAILS}.`,
        `More than ${MAX_ERRORS} errors: you repeat level ${transition.level} (${DIFFICULTY_MS[transition.level - 1]} ms). Consecutive failure ${transition.fails}/${MAX_FAILS}.`
      );
    } else if (transition.change === 'down') {
      message = t(
        `Tercer fallo consecutivo en el nivel ${beforeLevel}: bajas al nivel ${transition.level} (${DIFFICULTY_MS[transition.level - 1]} ms).`,
        `Terceira falha consecutiva no nível ${beforeLevel}: você desce para o nível ${transition.level} (${DIFFICULTY_MS[transition.level - 1]} ms).`,
        `Third consecutive failure at level ${beforeLevel}: you move down to level ${transition.level} (${DIFFICULTY_MS[transition.level - 1]} ms).`
      );
    } else {
      message = t(
        `Tercer fallo consecutivo en el nivel ${beforeLevel} (mínimo): permaneces en el nivel ${transition.level} (${DIFFICULTY_MS[transition.level - 1]} ms).`,
        `Terceira falha consecutiva no nível ${beforeLevel} (mínimo): você permanece no nível ${transition.level} (${DIFFICULTY_MS[transition.level - 1]} ms).`,
        `Third consecutive failure at level ${beforeLevel} (minimum): you stay at level ${transition.level} (${DIFFICULTY_MS[transition.level - 1]} ms).`
      );
    }

    const progressLine = dayDone
      ? t(
          `<p>Sesión diaria completada: ${store.attemptsToday} oportunidades. Nivel final registrado: <strong>${store.level}</strong>.</p>`,
          `<p>Sessão diária concluída: ${store.attemptsToday} oportunidades. Nível final registrado: <strong>${store.level}</strong>.</p>`,
          `<p>Daily session completed: ${store.attemptsToday} opportunities. Final level recorded: <strong>${store.level}</strong>.</p>`
        )
      : t(
          `<p>Oportunidades de hoy: ${store.attemptsToday}/${finished.opportunities}.</p>`,
          `<p>Oportunidades de hoje: ${store.attemptsToday}/${finished.opportunities}.</p>`,
          `<p>Today's opportunities: ${store.attemptsToday}/${finished.opportunities}.</p>`
        );

    const body = `<p>${message}</p>${statsHtml(stats)}${progressLine}`;
    if (dayDone) {
      showSummary(t('Sesión diaria completada', 'Sessão diária concluída', 'Daily session completed'), body, t('Volver al inicio', 'Voltar ao início', 'Back to start'), showSetup, null, null);
    } else {
      showSummary(
        t(`Oportunidad ${store.attemptsToday}/${finished.opportunities} completada`, `Oportunidade ${store.attemptsToday}/${finished.opportunities} concluída`, `Opportunity ${store.attemptsToday}/${finished.opportunities} completed`),
        body,
        t(`Siguiente oportunidad (nivel ${store.level})`, `Próxima oportunidade (nível ${store.level})`, `Next opportunity (level ${store.level})`),
        beginTrainingSession,
        t('Terminar sesión', 'Encerrar sessão', 'End session'),
        showSetup
      );
    }
  }

  function finishEvaluationBlock(finished, stats) {
    if (finished.practice) {
      showSummary(
        t('Práctica completada', 'Prática concluída', 'Practice completed'),
        t(
          `<p>Práctica completada (no cuenta para el resultado).</p>${statsHtml(stats)}`,
          `<p>Prática concluída (não conta para o resultado).</p>${statsHtml(stats)}`,
          `<p>Practice completed (does not count toward the result).</p>${statsHtml(stats)}`
        ),
        t('Comenzar evaluación (32 ensayos)', 'Começar avaliação (32 ensaios)', 'Start assessment (32 trials)'),
        () => beginEvaluation(false),
        t('Volver al inicio', 'Voltar ao início', 'Back to start'),
        showSetup
      );
      return;
    }

    store.evaluations.push({
      date: new Date().toISOString(),
      accuracy: stats.accuracy,
      meanRt: stats.meanRt,
      correct: stats.correct,
      errors: stats.errors,
      total: stats.total,
      minutes: Math.max(1, Math.round((Date.now() - finished.started) / 60000)),
    });
    saveStore();
    showSummary(
      t('Evaluación completada', 'Avaliação concluída', 'Assessment completed'),
      t(
        `<p>Evaluación de recuperación a largo plazo (niveles 3 y 4):</p>${statsHtml(stats)}<p>Resultado guardado en el historial.</p>`,
        `<p>Avaliação de recuperação de longo prazo (níveis 3 e 4):</p>${statsHtml(stats)}<p>Resultado salvo no histórico.</p>`,
        `<p>Long-term memory retrieval assessment (levels 3 and 4):</p>${statsHtml(stats)}<p>Result saved in history.</p>`
      ),
      t('Volver al inicio', 'Voltar ao início', 'Back to start'),
      showSetup,
      null,
      null
    );
  }

  function abortBlock() {
    if (!ctx) return;
    ctx = null;
    cancelRun();
    showSetup();
  }

  function showSetup() {
    document.querySelector('.app').classList.remove('is-training');
    ctx = null;
    cancelRun();
    $('task').hidden = true;
    $('summary').hidden = true;
    $('setup').hidden = false;
    $('abort').hidden = true;
    setModeFields();
    resetStatsDisplay();
    renderHistory();
  }

  function resetProgress() {
    if (!window.confirm(t('¿Borrar el nivel, las sesiones y las evaluaciones guardadas?', 'Apagar o nível, as sessões e as avaliações salvas?', 'Delete the saved level, sessions, and assessments?'))) return;
    try {
      localStorage.removeItem(STORE_KEY);
    } catch (_) {}
    store = freshStore();
    saveStore();
    showSetup();
  }

  function init() {
    store = loadStore();
    syncDay();

    $('start').addEventListener('click', beginSession);
    $('abort').addEventListener('click', abortBlock);
    $('continueBtn').addEventListener('click', continueFromRule);
    $('keyJ').addEventListener('click', () => respond('J'));
    $('keyF').addEventListener('click', () => respond('F'));
    $('reset').addEventListener('click', resetProgress);
    $('mode').addEventListener('change', () => {
      setModeFields();
      renderHistory();
    });
    $('opportunities').addEventListener('change', renderHistory);

    document.addEventListener('keydown', (event) => {
      if (!ctx || event.repeat) return;
      if (event.target && event.target.matches && event.target.matches('input, select, textarea')) return;
      const key = event.key.toLowerCase();
      if (event.code === 'Space' || key === ' ') {
        if (ctx.phase === 'rule') {
          event.preventDefault();
          continueFromRule();
        }
      } else if (ctx.phase === 'stimulus' && (key === 'j' || key === 'f')) {
        event.preventDefault();
        respond(key === 'j' ? 'J' : 'F');
      }
    });

    showSetup();
  }

  init();
})(typeof window !== 'undefined' ? window : globalThis);
