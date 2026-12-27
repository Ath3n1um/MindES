(function (global) {
  'use strict';

  const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const RESPONSE_VALUES = Array.from({ length: 18 }, (_, i) => i + 1);
  const ADAPT_STREAK = 4;
  const ADAPT_STEP = 100;
  // The studies do not fix bounds for the adaptive ISI; these keep the task runnable.
  // shortcut: fixed 500-5000 ms bounds, revisit if a source defines limits.
  const MIN_ISI = 500;
  const MAX_ISI = 5000;
  const DEFAULT_ISI = 3000;
  const TRAINING_BLOCKS = 3;
  const TRAINING_TRIALS = 120;
  const BREAK_MS = 30000;
  // Vand den Bergh / MS Booster: 3 blocks of 60 trials at 3000, 2000 and 1500 ms.
  const EVAL_BLOCKS = [
    { isi: 3000, trials: 60 },
    { isi: 2000, trials: 60 },
    { isi: 1500, trials: 60 },
  ];
  const CALIBRATION_THRESHOLD = 0.51;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function roundIsi(value) {
    return clamp(Math.round(value / 100) * 100, MIN_ISI, MAX_ISI);
  }

  function generateSequence(length, rng = Math.random) {
    if (!Number.isInteger(length) || length < 1) {
      throw new Error('length must be a positive integer');
    }
    const sequence = [];
    for (let i = 0; i < length; i++) {
      sequence.push(DIGITS[Math.floor(rng() * DIGITS.length)]);
    }
    return sequence;
  }

  // The first digit has no response; each later digit is paired with the previous one.
  function scoreBlock(sequence, responses = []) {
    let correct = 0;
    let wrong = 0;
    let missed = 0;
    let total = 0;
    for (let i = 1; i < sequence.length; i++) {
      total++;
      const response = responses[i];
      if (response == null) {
        missed++;
      } else if (Number(response) === sequence[i - 1] + sequence[i]) {
        correct++;
      } else {
        wrong++;
      }
    }
    return {
      total,
      correct,
      wrong,
      missed,
      errors: wrong + missed,
      accuracy: total ? correct / total : 0,
    };
  }

  function startAdaptive(isi = DEFAULT_ISI) {
    return {
      isi: roundIsi(Number.isFinite(Number(isi)) ? Number(isi) : DEFAULT_ISI),
      correctStreak: 0,
      errorStreak: 0,
    };
  }

  // Four consecutive correct responses speed up by 100 ms; four errors or misses slow down by 100 ms.
  function adapt(state, correct) {
    let { isi, correctStreak, errorStreak } = state;
    if (correct) {
      correctStreak++;
      errorStreak = 0;
      if (correctStreak >= ADAPT_STREAK) {
        isi = Math.max(MIN_ISI, isi - ADAPT_STEP);
        correctStreak = 0;
      }
    } else {
      errorStreak++;
      correctStreak = 0;
      if (errorStreak >= ADAPT_STREAK) {
        isi = Math.min(MAX_ISI, isi + ADAPT_STEP);
        errorStreak = 0;
      }
    }
    return { isi, correctStreak, errorStreak };
  }

  // MS Booster Preprint: baseline PASAT accuracy sets the first adaptive ISI.
  function initialIsiFromPasat(blocks) {
    const accuracyAt = (ms) => {
      const value = blocks && blocks[ms];
      return Number.isFinite(value) ? value : 0;
    };
    if (accuracyAt(3000) < CALIBRATION_THRESHOLD) return 4000;
    if (accuracyAt(2000) < CALIBRATION_THRESHOLD) return 3500;
    if (accuracyAt(1500) < CALIBRATION_THRESHOLD) return 2500;
    return 2000;
  }

  function median(values) {
    const clean = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
    if (!clean.length) return null;
    const mid = Math.floor(clean.length / 2);
    return clean.length % 2 ? clean[mid] : (clean[mid - 1] + clean[mid]) / 2;
  }

  const api = {
    DIGITS,
    RESPONSE_VALUES,
    MIN_ISI,
    MAX_ISI,
    DEFAULT_ISI,
    TRAINING_BLOCKS,
    TRAINING_TRIALS,
    BREAK_MS,
    EVAL_BLOCKS,
    CALIBRATION_THRESHOLD,
    generateSequence,
    scoreBlock,
    startAdaptive,
    adapt,
    initialIsiFromPasat,
    median,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    return;
  }

  /* ---------- Browser UI ---------- */

  const $ = (id) => document.getElementById(id);
  const t = (es, pt, en) => global.I18N.t(es, pt, en);
  const STORE_KEY = 'cct-v1';
  const synth = global.speechSynthesis;
  const canSpeak = typeof global.SpeechSynthesisUtterance === 'function' && !!synth;

  let store = loadStore();
  let ctx = null;
  let runId = 0;
  let timers = [];
  let pendingTens = false;

  function freshStore() {
    return { isi: DEFAULT_ISI, sessions: [], evaluations: [] };
  }

  function loadStore() {
    const base = freshStore();
    try {
      const data = JSON.parse(localStorage.getItem(STORE_KEY));
      if (!data || typeof data !== 'object') return base;
      return {
        isi: roundIsi(Number(data.isi) || DEFAULT_ISI),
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

  function clearTimers() {
    timers.forEach((id) => clearTimeout(id));
    timers = [];
  }

  function after(ms, fn) {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  }

  function stopSpeech() {
    if (synth) {
      try { synth.cancel(); } catch (_) {}
    }
  }

  function cancelRun() {
    runId++;
    clearTimers();
    stopSpeech();
    setResponsesEnabled(false);
    $('skipBreak').hidden = true;
  }

  function setResponsesEnabled(enabled) {
    $('responses').querySelectorAll('button').forEach((button) => {
      button.disabled = !enabled;
    });
  }

  function resetStatsDisplay() {
    $('isi').textContent = `${store.isi} ms`;
    $('block').textContent = '—';
    $('trial').textContent = '—';
    $('accuracy').textContent = '—';
  }

  function updateStats() {
    if (!ctx) return;
    const block = ctx.blocks[ctx.blockIndex];
    const interval = ctx.mode === 'training' ? ctx.adapt.isi : block.isi;
    $('isi').textContent = `${interval} ms`;
    $('block').textContent = `${ctx.blockIndex + 1}/${ctx.blocks.length}`;
    $('trial').textContent = `${Math.min(ctx.digitIndex + 1, ctx.sequence.length)}/${ctx.sequence.length}`;
    $('accuracy').textContent = ctx.totals.total
      ? `${Math.round((ctx.totals.correct / ctx.totals.total) * 100)} %`
      : '—';
  }

  function renderHistory() {
    const parts = [
      t(`ISI inicial: ${store.isi} ms`, `ISI inicial: ${store.isi} ms`, `Starting ISI: ${store.isi} ms`),
      t(`Sesiones completadas: ${store.sessions.length}`, `Sessões concluídas: ${store.sessions.length}`, `Completed sessions: ${store.sessions.length}`),
      t(`Evaluaciones: ${store.evaluations.length}`, `Avaliações: ${store.evaluations.length}`, `Assessments: ${store.evaluations.length}`),
    ];
    let text = parts.join(' · ');
    if (store.sessions.length) {
      const lastFive = store.sessions.slice(-5).map((s) => {
        const date = String(s.date || '').slice(0, 10) || '—';
        return t(
          `${date}: ISI mediana ${s.medianIsi} ms · ${Math.round((s.accuracy || 0) * 100)} % (${s.correct}/${s.total})`,
          `${date}: ISI mediana ${s.medianIsi} ms · ${Math.round((s.accuracy || 0) * 100)} % (${s.correct}/${s.total})`,
          `${date}: median ISI ${s.medianIsi} ms · ${Math.round((s.accuracy || 0) * 100)} % (${s.correct}/${s.total})`
        );
      });
      text += `\n${t('Últimas sesiones:', 'Últimas sessões:', 'Recent sessions:')}\n${lastFive.join('\n')}`;
    }
    if (store.evaluations.length) {
      const last = store.evaluations[store.evaluations.length - 1];
      text += `\n${t(
        `Última evaluación: ${Math.round((last.accuracy || 0) * 100)} % · ISI calibrado ${last.calibratedIsi} ms`,
        `Última avaliação: ${Math.round((last.accuracy || 0) * 100)} % · ISI calibrado ${last.calibratedIsi} ms`,
        `Latest assessment: ${Math.round((last.accuracy || 0) * 100)} % · calibrated ISI ${last.calibratedIsi} ms`
      )}`;
    }
    $('history').textContent = text;
  }

  function showTaskPanel() {
    document.querySelector('.app').classList.add('is-training');
    $('setup').hidden = true;
    $('summary').hidden = true;
    $('task').hidden = false;
    $('abort').hidden = false;
  }

  function beginRun(mode) {
    cancelRun();
    const blocks = mode === 'training'
      ? Array.from({ length: TRAINING_BLOCKS }, () => ({ trials: TRAINING_TRIALS }))
      : EVAL_BLOCKS.map((b) => ({ ...b }));
    ctx = {
      mode,
      blocks,
      blockIndex: 0,
      adapt: startAdaptive(store.isi),
      startIsi: store.isi,
      isiLog: [],
      totals: { total: 0, correct: 0, wrong: 0, missed: 0 },
      evalResults: [],
      started: Date.now(),
      phase: 'running',
      digitIndex: 0,
      sequence: [],
      responses: [],
      answered: false,
      expected: null,
      currentInterval: 0,
    };
    showTaskPanel();
    startBlock();
  }

  function startBlock() {
    if (!ctx) return;
    $('skipBreak').hidden = true;
    const block = ctx.blocks[ctx.blockIndex];
    ctx.sequence = generateSequence(block.trials);
    ctx.responses = Array(block.trials).fill(null);
    ctx.digitIndex = 0;
    ctx.answered = false;
    ctx.expected = null;
    ctx.phase = 'running';
    presentDigit();
  }

  function speakDigit(digit, onEnd) {
    if (!canSpeak) {
      onEnd();
      return;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      onEnd();
    };
    try {
      if (synth.speaking || synth.pending) synth.cancel();
      const utterance = new global.SpeechSynthesisUtterance(String(digit));
      const lang = global.I18N.get();
      utterance.lang = lang === 'pt' ? 'pt-BR' : lang === 'en' ? 'en-US' : 'es-ES';
      utterance.rate = 1;
      utterance.onend = finish;
      utterance.onerror = finish;
      synth.speak(utterance);
      // Some browsers never fire onend when audio is blocked or no voice is loaded.
      after(1500, finish);
    } catch (_) {
      finish();
    }
  }

  function presentDigit() {
    if (!ctx) return;
    const block = ctx.blocks[ctx.blockIndex];
    const digit = ctx.sequence[ctx.digitIndex];
    ctx.answered = false;
    ctx.expected = ctx.digitIndex > 0 ? ctx.sequence[ctx.digitIndex - 1] + digit : null;
    pendingTens = false;
    ctx.currentInterval = ctx.mode === 'training' ? ctx.adapt.isi : block.isi;
    setResponsesEnabled(ctx.expected != null);

    const stage = $('stage');
    stage.classList.remove('correct');
    stage.classList.toggle('wrong', Boolean(ctx.nextWrongFlash));
    ctx.nextWrongFlash = false;
    stage.innerHTML = `<div class="digit">${digit}</div>`;
    updateStats();

    const myRun = runId;
    let timerDone = false;
    let speechDone = false;
    let fired = false;
    const fire = () => {
      if (fired) return;
      fired = true;
      if (myRun !== runId || !ctx || ctx.phase !== 'running') return;
      tick();
    };
    const maybeFire = () => {
      if (timerDone && speechDone) fire();
    };
    after(ctx.currentInterval, () => {
      timerDone = true;
      maybeFire();
    });
    speakDigit(digit, () => {
      speechDone = true;
      maybeFire();
    });
  }

  function respond(value) {
    if (!ctx || ctx.phase !== 'running' || ctx.answered || ctx.expected == null) return;
    pendingTens = false;
    ctx.answered = true;
    ctx.responses[ctx.digitIndex] = value;
    const correct = value === ctx.expected;
    const stage = $('stage');
    stage.classList.remove('correct', 'wrong');
    stage.classList.add(correct ? 'correct' : 'wrong');
    stage.innerHTML = `<div class="digit">${correct ? '✓' : '✗'}</div>`;
    setResponsesEnabled(false);
  }

  function tick() {
    if (!ctx) return;
    let missed = false;
    if (ctx.digitIndex > 0) {
      const correct = ctx.answered && ctx.responses[ctx.digitIndex] === ctx.expected;
      if (!ctx.answered) {
        ctx.responses[ctx.digitIndex] = null;
        missed = true;
      }
      if (ctx.mode === 'training') {
        ctx.isiLog.push(ctx.currentInterval);
        ctx.adapt = adapt(ctx.adapt, correct);
      }
      ctx.totals.total++;
      if (ctx.answered) {
        if (correct) ctx.totals.correct++;
        else ctx.totals.wrong++;
      } else {
        ctx.totals.missed++;
      }
    }
    ctx.nextWrongFlash = missed;
    ctx.digitIndex++;
    if (ctx.digitIndex >= ctx.sequence.length) finishBlock();
    else presentDigit();
  }

  function finishBlock() {
    if (!ctx) return;
    setResponsesEnabled(false);
    stopSpeech();
    if (ctx.mode === 'evaluation') {
      const block = ctx.blocks[ctx.blockIndex];
      const stats = scoreBlock(ctx.sequence, ctx.responses);
      ctx.evalResults.push({ isi: block.isi, ...stats });
    }
    ctx.blockIndex++;
    if (ctx.blockIndex >= ctx.blocks.length) {
      finishRun();
      return;
    }
    if (ctx.mode === 'training') showBreak();
    else {
      updateStats();
      startBlock();
    }
  }

  function showBreak() {
    if (!ctx) return;
    ctx.phase = 'break';
    $('stage').classList.remove('correct', 'wrong');
    $('stage').innerHTML = '<div class="break-text"></div>';
    $('skipBreak').hidden = false;
    const text = $('stage').querySelector('.break-text');
    const ends = Date.now() + BREAK_MS;
    const myRun = runId;
    function renderBreak() {
      if (myRun !== runId || !ctx || ctx.phase !== 'break') return;
      const remaining = Math.max(0, Math.ceil((ends - Date.now()) / 1000));
      text.textContent = t(`Descanso: ${remaining} s`, `Descanso: ${remaining} s`, `Break: ${remaining} s`);
      if (remaining > 0) after(250, renderBreak);
    }
    renderBreak();
    after(BREAK_MS, () => {
      if (myRun !== runId || !ctx || ctx.phase !== 'break') return;
      startBlock();
    });
  }

  function skipBreak() {
    if (!ctx || ctx.phase !== 'break') return;
    clearTimers();
    startBlock();
  }

  function statsHtml(stats) {
    return t(
      `<p>Respuestas correctas: <strong class="ok">${stats.correct}</strong> · Errores: <strong class="danger">${stats.wrong}</strong> · ` +
        `Sin respuesta: <strong>${stats.missed}</strong> · Total: <strong>${stats.total}</strong> · ` +
        `Precisión: <strong>${Math.round(stats.accuracy * 100)} %</strong></p>`,
      `<p>Respostas corretas: <strong class="ok">${stats.correct}</strong> · Erros: <strong class="danger">${stats.wrong}</strong> · ` +
        `Sem resposta: <strong>${stats.missed}</strong> · Total: <strong>${stats.total}</strong> · ` +
        `Precisão: <strong>${Math.round(stats.accuracy * 100)} %</strong></p>`,
      `<p>Correct responses: <strong class="ok">${stats.correct}</strong> · Errors: <strong class="danger">${stats.wrong}</strong> · ` +
        `No response: <strong>${stats.missed}</strong> · Total: <strong>${stats.total}</strong> · ` +
        `Accuracy: <strong>${Math.round(stats.accuracy * 100)} %</strong></p>`
    );
  }

  function showSummary(title, bodyHtml) {
    document.querySelector('.app').classList.remove('is-training');
    $('task').hidden = true;
    $('summary').hidden = false;
    $('abort').hidden = true;
    $('summaryTitle').textContent = title;
    $('summaryBody').innerHTML = bodyHtml;
    $('home').hidden = false;
    $('home').textContent = t('Volver al inicio', 'Voltar ao início', 'Back to start');
    $('home').onclick = showSetup;
    resetStatsDisplay();
    renderHistory();
  }

  function finishRun() {
    const finished = ctx;
    ctx = null;
    cancelRun();
    const accuracy = finished.totals.total ? finished.totals.correct / finished.totals.total : 0;
    const minutes = Math.max(1, Math.round((Date.now() - finished.started) / 60000));
    const stats = { ...finished.totals, accuracy };

    if (finished.mode === 'training') {
      const medianIsi = roundIsi(median(finished.isiLog) ?? finished.startIsi);
      store.sessions.push({
        date: new Date().toISOString(),
        startIsi: finished.startIsi,
        medianIsi,
        finalIsi: finished.adapt.isi,
        ...stats,
        minutes,
      });
      store.isi = medianIsi;
      saveStore();
      showSummary(
        t('Sesión aPASAT completada', 'Sessão aPASAT concluída', 'aPASAT session completed'),
        `${statsHtml(stats)}${t(
          `<p>ISI inicial: <strong>${finished.startIsi} ms</strong> · ISI mediana: <strong>${medianIsi} ms</strong> · ` +
            `ISI final: <strong>${finished.adapt.isi} ms</strong>.</p><p>La próxima sesión empieza a <strong>${store.isi} ms</strong>.</p>`,
          `<p>ISI inicial: <strong>${finished.startIsi} ms</strong> · ISI mediana: <strong>${medianIsi} ms</strong> · ` +
            `ISI final: <strong>${finished.adapt.isi} ms</strong>.</p><p>A próxima sessão começa a <strong>${store.isi} ms</strong>.</p>`,
          `<p>Starting ISI: <strong>${finished.startIsi} ms</strong> · Median ISI: <strong>${medianIsi} ms</strong> · ` +
            `Final ISI: <strong>${finished.adapt.isi} ms</strong>.</p><p>The next session starts at <strong>${store.isi} ms</strong>.</p>`
        )}`
      );
      return;
    }

    const blocks = {};
    finished.evalResults.forEach((r) => { blocks[r.isi] = r.accuracy; });
    const calibrated = initialIsiFromPasat(blocks);
    store.evaluations.push({
      date: new Date().toISOString(),
      results: finished.evalResults.map((r) => ({ isi: r.isi, accuracy: r.accuracy, correct: r.correct, total: r.total })),
      accuracy,
      calibratedIsi: calibrated,
      minutes,
    });
    store.isi = calibrated;
    saveStore();
    const lines = finished.evalResults.map((r) => t(
      `<li>${r.isi} ms: <strong>${Math.round(r.accuracy * 100)} %</strong> (${r.correct}/${r.total})</li>`,
      `<li>${r.isi} ms: <strong>${Math.round(r.accuracy * 100)} %</strong> (${r.correct}/${r.total})</li>`,
      `<li>${r.isi} ms: <strong>${Math.round(r.accuracy * 100)} %</strong> (${r.correct}/${r.total})</li>`
    )).join('');
    showSummary(
      t('Evaluación PASAT completada', 'Avaliação PASAT concluída', 'PASAT assessment completed'),
      `${statsHtml(stats)}<ul>${lines}</ul>${t(
        `<p>ISI inicial calibrado para el entrenamiento: <strong>${calibrated} ms</strong>.</p>`,
        `<p>ISI inicial calibrado para o treinamento: <strong>${calibrated} ms</strong>.</p>`,
        `<p>Starting ISI calibrated for training: <strong>${calibrated} ms</strong>.</p>`
      )}`
    );
  }

  function abortRun() {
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
    resetStatsDisplay();
    renderHistory();
  }

  function resetProgress() {
    if (!window.confirm(t('¿Borrar el ISI, las sesiones y las evaluaciones guardadas?', 'Apagar o ISI, as sessões e as avaliações salvas?', 'Delete the saved ISI, sessions and assessments?'))) return;
    try {
      localStorage.removeItem(STORE_KEY);
    } catch (_) {}
    store = freshStore();
    saveStore();
    showSetup();
  }

  function init() {
    store = loadStore();
    const grid = $('responses');
    RESPONSE_VALUES.forEach((value) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'key';
      button.dataset.value = String(value);
      button.textContent = String(value);
      button.disabled = true;
      button.addEventListener('click', () => respond(value));
      grid.appendChild(button);
    });
    $('startTraining').addEventListener('click', () => beginRun('training'));
    $('startEval').addEventListener('click', () => beginRun('evaluation'));
    $('abort').addEventListener('click', abortRun);
    $('skipBreak').addEventListener('click', skipBreak);
    $('reset').addEventListener('click', resetProgress);
    document.addEventListener('keydown', (event) => {
      if (!ctx || ctx.phase !== 'running' || ctx.answered || ctx.expected == null) return;
      if (event.target && event.target.matches && event.target.matches('input, select, textarea')) return;
      const key = event.key.toLowerCase();
      if (pendingTens && /^[0-8]$/.test(key)) {
        event.preventDefault();
        respond(10 + Number(key));
        return;
      }
      pendingTens = key === '1';
      if (pendingTens) {
        event.preventDefault();
        return;
      }
      const value = /^[2-9]$/.test(key)
        ? Number(key)
        : /^[a-i]$/.test(key) ? key.charCodeAt(0) - 'a'.charCodeAt(0) + 10 : null;
      if (value == null) return;
      event.preventDefault();
      respond(value);
    });
    showSetup();
  }

  init();
})(typeof window !== 'undefined' ? window : globalThis);
