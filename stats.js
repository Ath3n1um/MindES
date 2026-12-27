(function (global) {
  'use strict';

  const KEYS = { nback: 'nback-v1', posner: 'posner-v1', rrt: 'rrt-v1', cct: 'cct-v1' };
  // Keep in sync with DIFFICULTY_MS in posner/posner.js.
  const POSNER_MS = [1200, 1100, 1000, 900, 800, 700, 600, 500, 400, 300];
  // Keep in sync with STAGE_COUNT in rrt/rrt.js.
  const RRT_STAGES = 55;
  const CHART_POINTS = 12;

  function list(value) {
    return Array.isArray(value) ? value.filter((x) => x && typeof x === 'object') : [];
  }

  function num(value, fallback) {
    if (value == null || value === '') return fallback;
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function sum(entries, pick) {
    return entries.reduce((total, entry) => total + num(pick(entry), 0), 0);
  }

  function last(entries) {
    return entries.length ? entries[entries.length - 1] : null;
  }

  function accuracyOf(entry) {
    const value = entry && num(entry.accuracy, NaN);
    return Number.isFinite(value) ? value : null;
  }

  function timeOf(entries) {
    const hasMinutes = entries.some((e) => e.minutes != null && Number.isFinite(Number(e.minutes)));
    return hasMinutes ? Math.round(sum(entries, (e) => e.minutes)) : null;
  }

  function trendOf(values) {
    const clean = values.filter((v) => Number.isFinite(v));
    if (clean.length < 2) return null;
    return clean[clean.length - 1] - clean[clean.length - 2];
  }

  function seriesOf(entries, pickValue) {
    return entries.slice(-CHART_POINTS).map((entry) => ({
      label: typeof entry.date === 'string' ? entry.date.slice(0, 10) : '—',
      value: num(pickValue(entry), 0),
    }));
  }

  function buildNback(raw) {
    const data = raw && typeof raw === 'object' ? raw : {};
    const sessions = list(data.sessions);
    const latest = last(sessions);
    const levels = sessions.map((s) => num(s.endN, num(s.maxN, 1)));
    const level = Math.max(1, Math.floor(num(data.level, 1)));
    return {
      id: 'nback',
      level,
      best: Math.max(level, ...sessions.map((s) => num(s.maxN, 1))),
      accuracy: accuracyOf(latest),
      time: timeOf(sessions),
      trend: trendOf(levels),
      sessions: sessions.length,
      series: seriesOf(sessions, (s) => num(s.endN, num(s.maxN, 1))),
    };
  }

  function buildPosner(raw) {
    const data = raw && typeof raw === 'object' ? raw : {};
    const sessions = list(data.sessions);
    const evaluations = list(data.evaluations);
    const level = Math.min(10, Math.max(1, Math.floor(num(data.level, 1))));
    const accuracies = sessions.length ? sessions : evaluations;
    const latest = last(accuracies);
    const levels = sessions.map((s) => num(s.finalLevel, 1));
    return {
      id: 'posner',
      level,
      ms: POSNER_MS[level - 1],
      best: Math.max(level, ...sessions.map((s) => num(s.finalLevel, 1))),
      accuracy: accuracyOf(latest),
      time: timeOf(sessions.concat(evaluations)),
      trend: trendOf(levels),
      sessions: sessions.length,
      evaluations: evaluations.length,
      series: seriesOf(sessions, (s) => num(s.finalLevel, 1)),
    };
  }

  function buildRrt(raw) {
    const data = raw && typeof raw === 'object' ? raw : {};
    const history = list(data.history);
    const assessments = list(data.assessments);
    const stage = Math.min(RRT_STAGES, Math.max(1, Math.floor(num(data.stage, 1))));
    const stages = history.map((h) => num(h.stage, 1));
    return {
      id: 'rrt',
      level: stage,
      maxLevel: RRT_STAGES,
      best: Math.max(stage, ...stages),
      accuracy: accuracyOf(last(assessments)),
      time: timeOf(history.concat(assessments)),
      trend: trendOf(stages),
      sessions: history.length,
      assessments: assessments.length,
      points: Math.max(0, num(data.points, 0)),
      completed: Boolean(data.completedAll),
      series: seriesOf(history, (h) => num(h.stage, 1)),
    };
  }

  function buildCct(raw) {
    const data = raw && typeof raw === 'object' ? raw : {};
    const sessions = list(data.sessions);
    const evaluations = list(data.evaluations);
    const isi = Math.min(5000, Math.max(500, Math.round(num(data.isi, 3000) / 100) * 100));
    const latest = last(sessions);
    const accuracies = sessions.map((s) => Math.round(num(s.accuracy, 0) * 100));
    return {
      id: 'cct',
      level: isi,
      isi,
      accuracy: accuracyOf(latest),
      time: timeOf(sessions.concat(evaluations)),
      trend: trendOf(accuracies),
      sessions: sessions.length,
      evaluations: evaluations.length,
      series: seriesOf(sessions, (s) => Math.round(num(s.accuracy, 0) * 100)),
    };
  }

  function build(raw) {
    const data = raw && typeof raw === 'object' ? raw : {};
    return [buildNback(data.nback), buildPosner(data.posner), buildRrt(data.rrt), buildCct(data.cct)];
  }

  const api = { KEYS, build };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    return;
  }

  /* ---------- Browser UI ---------- */

  const doc = global.document;
  const t = (es, pt, en) => global.I18N.t(es, pt, en);

  function read(key) {
    try {
      const value = JSON.parse(global.localStorage.getItem(key));
      return value && typeof value === 'object' ? value : null;
    } catch (_) {
      return null;
    }
  }

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[ch]);
  }

  function pct(value) {
    return value == null ? '—' : `${Math.round(value * 100)} %`;
  }

  function minutes(value) {
    return value == null ? '—' : `${value} min`;
  }

  function trendHtml(value) {
    if (value == null) return '—';
    if (value === 0) return '<span class="trend">→ 0</span>';
    const dir = value > 0 ? 'up' : 'down';
    const sign = value > 0 ? '+' : '';
    const arrow = value > 0 ? '↑' : '↓';
    return `<span class="trend ${dir}">${arrow} ${sign}${value}</span>`;
  }

  function metric(label, value) {
    return `<div class="metric"><span>${esc(label)}</span><strong>${value}</strong></div>`;
  }

  function chartHtml(series, labelText) {
    if (!series.length) return `<p class="hint">${esc(t('Sin sesiones registradas.', 'Nenhuma sessão registrada.', 'No sessions recorded.'))}</p>`;
    const max = Math.max(1, ...series.map((p) => p.value));
    const bars = series.map((p) => {
      const height = Math.max(4, Math.round((p.value / max) * 100));
      return `<span class="bar" style="height:${height}%" title="${esc(p.label)}: ${p.value}"></span>`;
    }).join('');
    const first = series[0].label;
    const last = series[series.length - 1].label;
    const values = series.map((p) => `${p.label}: ${p.value}`).join(' · ');
    return `<div class="chart" role="img" aria-label="${esc(labelText)}">${bars}</div>` +
      `<div class="chart-labels"><span>${esc(first)}</span><span>${esc(last)}</span></div>` +
      `<p class="chart-values">${esc(values)}</p>`;
  }

  function toolHtml(tool) {
    const isNback = tool.id === 'nback';
    const isPosner = tool.id === 'posner';
    const isCct = tool.id === 'cct';
    const name = isNback
      ? t('N-back dual', 'N-back dual', 'Dual N-back')
      : isPosner
        ? t('Posner adaptativo', 'Posner adaptativo', 'Adaptive Posner')
        : isCct
          ? t('aPASAT (control cognitivo)', 'aPASAT (controle cognitivo)', 'aPASAT (cognitive control)')
          : t('Razonamiento relacional (RRT / SMART)', 'Raciocínio relacional (RRT / SMART)', 'Relational reasoning (RRT / SMART)');
    const levelText = isNback
      ? `N = ${tool.level}`
      : isPosner
        ? `${tool.level} · ${tool.ms} ms`
        : isCct
          ? `ISI ${tool.isi} ms`
          : `${tool.level}/${tool.maxLevel}${tool.completed ? ' ✓' : ''}`;
    const metrics = [
      metric(t('Tiempo', 'Tempo', 'Time'), minutes(tool.time)),
      metric(t('Precisión', 'Precisão', 'Accuracy'), pct(tool.accuracy)),
      metric(t('Nivel', 'Nível', 'Level'), esc(levelText)),
      metric(t('Tendencia', 'Tendência', 'Trend'), trendHtml(tool.trend)),
      metric(isPosner || isCct ? t('Evaluaciones', 'Avaliações', 'Assessments') : t('Sesiones', 'Sessões', 'Sessions'), String(isPosner || isCct ? tool.evaluations : tool.sessions)),
      isNback
        ? metric(t('Mejor N', 'Melhor N', 'Best N'), String(tool.best))
        : isPosner
          ? metric(t('Mejor nivel', 'Melhor nível', 'Best level'), String(tool.best))
          : isCct
            ? metric(t('Sesiones', 'Sessões', 'Sessions'), String(tool.sessions))
            : metric(t('Puntos', 'Pontos', 'Points'), String(tool.points)),
    ].join('');
    const chartLabel = isNback
      ? t('Progreso de nivel N-back', 'Progresso de nível N-back', 'N-back level progress')
      : isPosner
        ? t('Progreso de nivel Posner', 'Progresso de nível Posner', 'Posner level progress')
        : isCct
          ? t('Precisión por sesión aPASAT', 'Precisão por sessão aPASAT', 'aPASAT accuracy per session')
          : t('Progreso de etapa RRT', 'Progresso de etapa RRT', 'RRT stage progress');
    return `<section class="panel tool">
      <h2>${esc(name)}</h2>
      <div class="metrics">${metrics}</div>
      ${chartHtml(tool.series, chartLabel)}
    </section>`;
  }

  function render() {
    const raw = {
      nback: read(KEYS.nback),
      posner: read(KEYS.posner),
      rrt: read(KEYS.rrt),
      cct: read(KEYS.cct),
    };
    const tools = build(raw);
    doc.getElementById('tools').innerHTML = tools.map(toolHtml).join('');
  }

  render();
})(typeof window !== 'undefined' ? window : globalThis);
