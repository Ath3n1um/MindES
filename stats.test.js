const assert = require('node:assert/strict');
const { KEYS, build } = require('./stats.js');

assert.deepEqual(KEYS, { nback: 'nback-v1', posner: 'posner-v1', rrt: 'rrt-v1', cct: 'cct-v1' });

const empty = build(null);
assert.deepEqual(empty.map((t) => t.id), ['nback', 'posner', 'rrt', 'cct']);
assert.equal(empty[0].level, 1);
assert.equal(empty[0].accuracy, null);
assert.equal(empty[0].time, null);
assert.equal(empty[0].trend, null);
assert.deepEqual(empty[0].series, []);
assert.equal(empty[1].time, null);
assert.equal(empty[2].points, 0);
assert.equal(empty[3].isi, 3000);
assert.equal(empty[3].accuracy, null);
assert.equal(empty[3].time, null);

const summary = build({
  nback: {
    level: 3,
    sessions: [
      { date: '2026-01-01T10:00:00.000Z', startN: 1, maxN: 2, endN: 2, accuracy: 0.8, minutes: 12 },
      { date: '2026-01-02T10:00:00.000Z', startN: 2, maxN: 3, endN: 3, accuracy: 0.9, minutes: 15 },
    ],
  },
  posner: {
    level: 4,
    sessions: [
      { date: '2026-01-01', finalLevel: 2, accuracy: 0.75, minutes: 8 },
      { date: '2026-01-02', finalLevel: 3, accuracy: 0.88, minutes: 9 },
    ],
    evaluations: [{ date: '2026-01-03T10:00:00.000Z', accuracy: 0.7, minutes: 5 }],
  },
  rrt: {
    stage: 12,
    points: 21,
    completedAll: false,
    history: [
      { date: '2026-01-01T10:00:00.000Z', stage: 10, stagesPassed: 2, minutes: 14 },
      { date: '2026-01-02T10:00:00.000Z', stage: 12, stagesPassed: 2, minutes: 16 },
    ],
    assessments: [{ date: '2026-01-03T10:00:00.000Z', accuracy: 0.65, minutes: 11 }],
  },
  cct: {
    isi: 2600,
    sessions: [
      { date: '2026-01-01T10:00:00.000Z', medianIsi: 2800, accuracy: 0.7, minutes: 14 },
      { date: '2026-01-02T10:00:00.000Z', medianIsi: 2600, accuracy: 0.8, minutes: 15 },
    ],
    evaluations: [{ date: '2026-01-03T10:00:00.000Z', accuracy: 0.65, minutes: 7 }],
  },
});

const [nback, posner, rrt, cct] = summary;
assert.equal(nback.level, 3);
assert.equal(nback.best, 3);
assert.equal(nback.accuracy, 0.9);
assert.equal(nback.time, 27);
assert.equal(nback.trend, 1);
assert.equal(nback.sessions, 2);

assert.equal(posner.level, 4);
assert.equal(posner.ms, 900);
assert.equal(posner.best, 4);
assert.equal(posner.accuracy, 0.88);
assert.equal(posner.time, 22);
assert.equal(posner.trend, 1);
assert.equal(posner.evaluations, 1);

assert.equal(rrt.level, 12);
assert.equal(rrt.best, 12);
assert.equal(rrt.accuracy, 0.65);
assert.equal(rrt.time, 41);
assert.equal(rrt.trend, 2);
assert.equal(rrt.points, 21);
assert.equal(rrt.series.length, 2);

assert.equal(cct.isi, 2600);
assert.equal(cct.level, 2600);
assert.equal(cct.accuracy, 0.8);
assert.equal(cct.time, 36);
assert.equal(cct.trend, 10);
assert.equal(cct.sessions, 2);
assert.equal(cct.evaluations, 1);
assert.deepEqual(cct.series.map((p) => p.value), [70, 80]);

// Old records without minutes show no time instead of zero, and null data stays missing.
const old = build({
  posner: {
    level: 2,
    sessions: [{ date: '2026-01-01', finalLevel: 2, accuracy: null, minutes: null }, null],
  },
});
assert.equal(old[1].time, null);
assert.equal(old[1].accuracy, null);
assert.equal(old[1].series.length, 1);
assert.deepEqual(build({ nback: { sessions: [null] } })[0].series, []);

console.log('ok');
