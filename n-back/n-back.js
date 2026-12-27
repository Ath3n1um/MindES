(function (global) {
  'use strict';

  const LOCATIONS = 8;
  const LETTERS = ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T'];
  const ISI_MS = 2500;

  function emptyModality() {
    return { hits: 0, misses: 0, falseAlarms: 0, correctRejections: 0, errors: 0, accuracy: 0 };
  }

  function pickOther(limit, exclude, rng) {
    let value;
    do {
      value = Math.floor(rng() * limit);
    } while (value === exclude);
    return value;
  }

  function shuffle(items, rng) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  const MODES = ['both', 'visual', 'auditory'];

  // Target plan from Jaeggi et al. (2008): 6 visual and 6 auditory targets per block,
  // 4 of each in only one modality and 2 simultaneous in both. Single-modality modes
  // keep 6 targets of the active modality and no targets of the inactive one.
  function generateBlock(n, rng = Math.random, trials = 20 + n, mode = 'both') {
    if (!Number.isInteger(n) || n < 1) throw new Error('n must be an integer >= 1');
    if (trials - n < 10) throw new Error('block too short for target plan');
    if (!MODES.includes(mode)) throw new Error(`unknown mode: ${mode}`);

    const slots = shuffle(Array.from({ length: trials - n }, (_, i) => i + n), rng);
    const both = new Set(mode === 'both' ? slots.slice(0, 2) : []);
    const visOnly = new Set(mode === 'visual' ? slots.slice(0, 6) : mode === 'both' ? slots.slice(2, 6) : []);
    const audOnly = new Set(mode === 'auditory' ? slots.slice(0, 6) : mode === 'both' ? slots.slice(6, 10) : []);

    const locationIdx = [];
    const letterIdx = [];
    const targets = [];

    for (let i = 0; i < trials; i++) {
      const hasPrev = i >= n;
      const prevLoc = hasPrev ? locationIdx[i - n] : null;
      const prevLet = hasPrev ? letterIdx[i - n] : null;

      let loc;
      let letIdx;
      let tVis = false;
      let tAud = false;

      if (both.has(i)) {
        loc = prevLoc;
        letIdx = prevLet;
        tVis = tAud = true;
      } else if (visOnly.has(i)) {
        loc = prevLoc;
        letIdx = pickOther(LETTERS.length, prevLet, rng);
        tVis = true;
      } else if (audOnly.has(i)) {
        loc = pickOther(LOCATIONS, prevLoc, rng);
        letIdx = prevLet;
        tAud = true;
      } else {
        loc = hasPrev ? pickOther(LOCATIONS, prevLoc, rng) : Math.floor(rng() * LOCATIONS);
        letIdx = hasPrev ? pickOther(LETTERS.length, prevLet, rng) : Math.floor(rng() * LETTERS.length);
      }

      locationIdx.push(loc);
      letterIdx.push(letIdx);
      targets.push({ vis: tVis, aud: tAud });
    }

    return {
      n,
      mode,
      locations: locationIdx,
      letters: letterIdx.map((i) => LETTERS[i]),
      targets,
    };
  }

  function addResult(mod, isTarget, responded) {
    if (isTarget && responded) mod.hits++;
    else if (isTarget) mod.misses++;
    else if (responded) mod.falseAlarms++;
    else mod.correctRejections++;
  }

  function scoreBlock(block, responses) {
    const vis = emptyModality();
    const aud = emptyModality();
    const total = block.targets.length;

    block.targets.forEach((target, i) => {
      const response = responses[i] || {};
      addResult(vis, target.vis, !!response.vis);
      addResult(aud, target.aud, !!response.aud);
    });

    [vis, aud].forEach((mod) => {
      mod.errors = mod.misses + mod.falseAlarms;
      mod.accuracy = (mod.hits + mod.correctRejections) / total;
    });

    return { vis, aud, trials: total };
  }

  // Error rule (Jaeggi 2008; Rudebeck 2012): <3 errors in both modalities -> n+1,
  // >5 errors in either modality -> n-1. Accuracy rule (Tayeri 2016): >90% -> n+1,
  // <70% -> n-1. Otherwise n stays the same; minimum n is 1.
  function nextLevel(n, stats, rule = 'errors') {
    if (rule === 'accuracy') {
      if (stats.vis.accuracy > 0.9 && stats.aud.accuracy > 0.9) return n + 1;
      if (stats.vis.accuracy < 0.7 || stats.aud.accuracy < 0.7) return Math.max(1, n - 1);
      return n;
    }
    if (stats.vis.errors < 3 && stats.aud.errors < 3) return n + 1;
    if (stats.vis.errors > 5 || stats.aud.errors > 5) return Math.max(1, n - 1);
    return n;
  }

  const api = { LOCATIONS, LETTERS, ISI_MS, MODES, generateBlock, scoreBlock, nextLevel };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    return;
  }

  /* ---------- Browser UI ---------- */

  const $ = (id) => document.getElementById(id);
  const t = (es, pt, en) => global.I18N.t(es, pt, en);
  const STORE_KEY = 'nback-v1';
  const rules = new Set(['errors', 'accuracy']);
  const modes = { both: 1, visual: 1, auditory: 1 };

  let store = loadStore();
  let cells = [];
  let session = null;
  let currentBlock = null;
  let currentResponses = [];
  let currentTrial = 0;
  let accepting = false;
  let stimTimer = null;
  let nextTimer = null;

  function loadStore() {
    try {
      const data = JSON.parse(localStorage.getItem(STORE_KEY));
      if (data && typeof data.level === 'number' && Array.isArray(data.sessions)) return data;
    } catch (_) {}
    return { level: 1, sessions: [] };
  }

  function saveStore() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch (_) {}
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function addModality(acc, mod) {
    acc.hits += mod.hits;
    acc.misses += mod.misses;
    acc.falseAlarms += mod.falseAlarms;
    acc.correctRejections += mod.correctRejections;
    acc.errors += mod.errors;
  }

  function buildBoard() {
    const board = $('board');
    const order = [0, 1, 2, 3, -1, 4, 5, 6, 7];
    order.forEach((pos) => {
      const el = document.createElement('div');
      if (pos === -1) {
        el.className = 'center';
        el.setAttribute('aria-hidden', 'true');
      } else {
        el.className = 'cell';
        el.dataset.pos = String(pos);
        el.setAttribute('aria-hidden', 'true');
        cells[pos] = el;
      }
      board.appendChild(el);
    });
  }

  function speak(text) {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const lang = global.I18N.get();
      utterance.lang = lang === 'pt' ? 'pt-BR' : lang === 'en' ? 'en-US' : 'es-ES';
      utterance.rate = 1.15;
      window.speechSynthesis.speak(utterance);
    } catch (_) {}
  }

  function setTraining(on) {
    document.querySelector('.app').classList.toggle('is-training', on);
  }

  function applyMode(mode) {
    $('keyVis').hidden = mode === 'auditory';
    $('keyAud').hidden = mode === 'visual';
    $('keys').classList.toggle('single', mode !== 'both');
    $('board').hidden = mode === 'auditory';
  }

  function renderHistory() {
    const sessions = store.sessions;
    const minutes = sessions.reduce((sum, s) => sum + (s.minutes || 0), 0);
    const best = sessions.reduce((bestN, s) => Math.max(bestN, s.maxN || 1), store.level || 1);
    $('sessions').textContent = String(sessions.length);
    $('history').textContent = t(
      `Nivel actual: ${store.level} · Sesiones: ${sessions.length} · Minutos entrenados: ${minutes} · Mejor N: ${best}`,
      `Nível atual: ${store.level} · Sessões: ${sessions.length} · Minutos treinados: ${minutes} · Melhor N: ${best}`,
      `Current level: ${store.level} · Sessions: ${sessions.length} · Minutes trained: ${minutes} · Best N: ${best}`
    );
  }

  function updateRunningStats() {
    $('level').textContent = String(session.level);
    $('block').textContent = `${Math.min(session.blocksDone + 1, session.blocks)}/${session.blocks}`;
  }

  function beginSession() {
    if (session) return;
    const blocks = clamp(parseInt($('blocks').value, 10) || 20, 1, 30);
    const stimMs = clamp(parseInt($('stim').value, 10) || 500, 200, 2000);
    const rule = rules.has($('rule').value) ? $('rule').value : 'errors';
    const mode = $('mode').value in modes ? $('mode').value : 'both';
    const startN = Math.max(1, Math.floor(store.level) || 1);

    session = {
      rule,
      mode,
      blocks,
      stimMs,
      startN,
      level: startN,
      maxN: startN,
      blocksDone: 0,
      trials: 0,
      vis: emptyModality(),
      aud: emptyModality(),
      started: Date.now(),
    };

    $('setup').hidden = true;
    $('summary').hidden = true;
    $('task').hidden = false;
    $('abort').hidden = false;
    setTraining(true);
    applyMode(mode);
    updateRunningStats();
    runBlock();
  }

  function runBlock() {
    if (!session) return;
    currentBlock = generateBlock(session.level, Math.random, undefined, session.mode);
    currentResponses = currentBlock.targets.map(() => ({ vis: false, aud: false }));
    currentTrial = 0;
    $('trial').textContent = `1/${currentBlock.targets.length}`;
    updateRunningStats();
    scheduleTrial();
  }

  function scheduleTrial() {
    if (!session) return;
    if (currentTrial >= currentBlock.targets.length) {
      endBlock();
      return;
    }

    const trial = currentTrial;
    const cell = cells[currentBlock.locations[trial]];
    $('trial').textContent = `${trial + 1}/${currentBlock.targets.length}`;

    if (session.mode !== 'auditory') cell.classList.add('lit');
    if (session.mode !== 'visual') speak(currentBlock.letters[trial]);
    accepting = true;

    stimTimer = setTimeout(() => cell.classList.remove('lit'), session.stimMs);
    nextTimer = setTimeout(() => {
      if (!session) return;
      accepting = false;
      currentTrial++;
      scheduleTrial();
    }, session.stimMs + ISI_MS);
  }

  function respond(kind) {
    if (!session || !accepting) return;
    if (kind === 'vis' && session.mode === 'auditory') return;
    if (kind === 'aud' && session.mode === 'visual') return;
    const response = currentResponses[currentTrial];
    if (!response || response[kind]) return;
    response[kind] = true;

    const button = kind === 'vis' ? $('keyVis') : $('keyAud');
    button.classList.add('pressed');
    clearTimeout(button._pressTimer);
    button._pressTimer = setTimeout(() => button.classList.remove('pressed'), 140);
  }

  function endBlock() {
    accepting = false;
    const block = currentBlock;
    const stats = scoreBlock(block, currentResponses);
    const nextN = nextLevel(block.n, stats, session.rule);

    session.blocksDone++;
    session.trials += stats.trials;
    addModality(session.vis, stats.vis);
    addModality(session.aud, stats.aud);
    session.level = nextN;
    session.maxN = Math.max(session.maxN, nextN);
    store.level = nextN;
    saveStore();
    updateRunningStats();
    showBlockSummary(block.n, stats, nextN);
  }

  function modalityRow(label, mod) {
    const pct = Math.round(mod.accuracy * 100);
    return `<tr><td>${label}</td><td class="ok">${mod.hits}</td><td>${mod.misses}</td>` +
      `<td>${mod.falseAlarms}</td><td class="danger">${mod.errors}</td><td>${pct}%</td></tr>`;
  }

  function modalityRows(mode, stats) {
    const rows = [];
    if (mode !== 'auditory') rows.push(modalityRow(t('Posición (A)', 'Posição (A)', 'Position (A)'), stats.vis));
    if (mode !== 'visual') rows.push(modalityRow(t('Letra (L)', 'Letra (L)', 'Letter (L)'), stats.aud));
    return rows.join('');
  }

  function showBlockSummary(n, stats, nextN) {
    $('task').hidden = true;
    $('summary').hidden = false;
    setTraining(false);
    $('summaryTitle').textContent = t(
      `Bloque ${session.blocksDone}/${session.blocks} completado`,
      `Bloco ${session.blocksDone}/${session.blocks} concluído`,
      `Block ${session.blocksDone}/${session.blocks} completed`
    );
    $('summaryBody').innerHTML =
      t(
        `<p>Nivel entrenado: <strong>N = ${n}</strong> → siguiente nivel: <strong>N = ${nextN}</strong></p>`,
        `<p>Nível treinado: <strong>N = ${n}</strong> → próximo nível: <strong>N = ${nextN}</strong></p>`,
        `<p>Trained level: <strong>N = ${n}</strong> → next level: <strong>N = ${nextN}</strong></p>`
      ) +
      `<table><thead><tr><th>${t('Modalidad', 'Modalidade', 'Modality')}</th><th>${t('Aciertos', 'Acertos', 'Correct')}</th><th>${t('Omisiones', 'Omissões', 'Misses')}</th><th>${t('Falsas alarmas', 'Falsos alarmes', 'False alarms')}</th><th>${t('Errores', 'Erros', 'Errors')}</th><th>${t('Precisión', 'Precisão', 'Accuracy')}</th></tr></thead>` +
      `<tbody>${modalityRows(session.mode, stats)}</tbody></table>`;

    const more = session.blocksDone < session.blocks;
    const nextBtn = $('next');
    const stopBtn = $('stop');
    nextBtn.textContent = more
      ? t(`Siguiente bloque (N = ${nextN})`, `Próximo bloco (N = ${nextN})`, `Next block (N = ${nextN})`)
      : t('Finalizar sesión', 'Encerrar sessão', 'Finish session');
    nextBtn.onclick = more
      ? () => {
          $('summary').hidden = true;
          $('task').hidden = false;
          setTraining(true);
          runBlock();
        }
      : finishSession;
    stopBtn.hidden = !more;
    stopBtn.onclick = finishSession;
  }

  function sessionSummaryHtml() {
    const total = session.trials;
    const withAcc = (mod) => ({
      ...mod,
      accuracy: total ? (mod.hits + mod.correctRejections) / total : 0,
    });
    const minutes = Math.max(1, Math.round((Date.now() - session.started) / 60000));
    return t(
      `<p>Bloques: <strong>${session.blocksDone}</strong> · Nivel inicial: <strong>N = ${session.startN}</strong> · Mejor N: <strong>${session.maxN}</strong> · Duración: <strong>${minutes} min</strong></p>`,
      `<p>Blocos: <strong>${session.blocksDone}</strong> · Nível inicial: <strong>N = ${session.startN}</strong> · Melhor N: <strong>${session.maxN}</strong> · Duração: <strong>${minutes} min</strong></p>`,
      `<p>Blocks: <strong>${session.blocksDone}</strong> · Starting level: <strong>N = ${session.startN}</strong> · Best N: <strong>${session.maxN}</strong> · Duration: <strong>${minutes} min</strong></p>`
    ) +
      `<table><thead><tr><th>${t('Modalidad', 'Modalidade', 'Modality')}</th><th>${t('Aciertos', 'Acertos', 'Correct')}</th><th>${t('Omisiones', 'Omissões', 'Misses')}</th><th>${t('Falsas alarmas', 'Falsos alarmes', 'False alarms')}</th><th>${t('Errores', 'Erros', 'Errors')}</th><th>${t('Precisión', 'Precisão', 'Accuracy')}</th></tr></thead>` +
      `<tbody>${modalityRows(session.mode, { vis: withAcc(session.vis), aud: withAcc(session.aud) })}</tbody></table>`;
  }

  function finishSession() {
    if (!session) return;
    const done = session;
    const minutes = Math.max(1, Math.round((Date.now() - done.started) / 60000));

    if (done.blocksDone > 0) {
      store.sessions.push({
        date: new Date().toISOString(),
        blocks: done.blocksDone,
        mode: done.mode,
        startN: done.startN,
        maxN: done.maxN,
        endN: done.level,
        accuracy: 1 - (done.vis.errors + done.aud.errors) / (2 * done.trials),
        minutes,
      });
      saveStore();
    }

    $('task').hidden = true;
    $('summary').hidden = false;
    setTraining(false);
    $('summaryTitle').textContent = done.blocksDone > 0
      ? t('Sesión completada', 'Sessão concluída', 'Session completed')
      : t('Sesión detenida', 'Sessão interrompida', 'Session stopped');
    $('summaryBody').innerHTML = done.blocksDone > 0
      ? sessionSummaryHtml()
      : t('<p>No se completó ningún bloque.</p>', '<p>Nenhum bloco foi concluído.</p>', '<p>No block was completed.</p>');

    session = null;
    accepting = false;
    $('abort').hidden = true;
    $('next').textContent = t('Volver al inicio', 'Voltar ao início', 'Back to start');
    $('next').onclick = showSetup;
    $('stop').hidden = true;
    renderHistory();
  }

  function abortSession() {
    if (!session) return;
    clearTimeout(stimTimer);
    clearTimeout(nextTimer);
    cells.forEach((cell) => cell.classList.remove('lit'));
    finishSession();
  }

  function showSetup() {
    setTraining(false);
    $('task').hidden = true;
    $('summary').hidden = true;
    $('abort').hidden = true;
    $('setup').hidden = false;
    $('level').textContent = String(store.level);
    $('block').textContent = '—';
    $('trial').textContent = '—';
    renderHistory();
  }

  function init() {
    buildBoard();
    $('start').addEventListener('click', beginSession);
    $('abort').addEventListener('click', abortSession);
    $('keyVis').addEventListener('click', () => respond('vis'));
    $('keyAud').addEventListener('click', () => respond('aud'));

    document.addEventListener('keydown', (event) => {
      if (event.repeat || !session) return;
      if (event.target && event.target.matches && event.target.matches('input, select, textarea')) return;
      const key = event.key.toLowerCase();
      if (key === 'a') {
        event.preventDefault();
        respond('vis');
      } else if (key === 'l') {
        event.preventDefault();
        respond('aud');
      }
    });

    showSetup();
  }

  init();
})(typeof window !== 'undefined' ? window : globalThis);
