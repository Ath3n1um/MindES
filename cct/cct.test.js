const assert = require('node:assert/strict');
const {
  MIN_ISI,
  MAX_ISI,
  DEFAULT_ISI,
  EVAL_BLOCKS,
  generateSequence,
  scoreBlock,
  startAdaptive,
  adapt,
  initialIsiFromPasat,
  median,
} = require('./cct.js');

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

for (const seed of [1, 7, 2026]) {
  const sequence = generateSequence(200, seeded(seed));
  assert.equal(sequence.length, 200);
  for (const digit of sequence) {
    assert.ok(Number.isInteger(digit) && digit >= 1 && digit <= 9);
  }
}
assert.throws(() => generateSequence(0), /positive integer/);

const scored = scoreBlock([3, 5, 2, 9, 4], [null, 8, 7, null, 13]);
assert.deepEqual(scored, {
  total: 4,
  correct: 3,
  wrong: 0,
  missed: 1,
  errors: 1,
  accuracy: 0.75,
});

const wrong = scoreBlock([1, 1, 1], [null, 3, 2]);
assert.deepEqual(
  { total: wrong.total, correct: wrong.correct, wrong: wrong.wrong, missed: wrong.missed, errors: wrong.errors },
  { total: 2, correct: 1, wrong: 1, missed: 0, errors: 1 }
);
assert.equal(scoreBlock([5], []).accuracy, 0);

assert.deepEqual(startAdaptive(), { isi: DEFAULT_ISI, correctStreak: 0, errorStreak: 0 });
assert.deepEqual(startAdaptive(99999), { isi: MAX_ISI, correctStreak: 0, errorStreak: 0 });
assert.deepEqual(startAdaptive(1), { isi: MIN_ISI, correctStreak: 0, errorStreak: 0 });

let state = startAdaptive(3000);
state = adapt(state, true);
state = adapt(state, true);
state = adapt(state, true);
assert.equal(state.isi, 3000);
state = adapt(state, true);
assert.deepEqual(state, { isi: 2900, correctStreak: 0, errorStreak: 0 });

state = adapt(state, false);
state = adapt(state, false);
state = adapt(state, false);
assert.equal(state.isi, 2900);
state = adapt(state, false);
assert.deepEqual(state, { isi: 3000, correctStreak: 0, errorStreak: 0 });

let floor = startAdaptive(MIN_ISI);
for (let i = 0; i < 4; i++) floor = adapt(floor, true);
assert.equal(floor.isi, MIN_ISI);
let ceiling = startAdaptive(MAX_ISI);
for (let i = 0; i < 4; i++) ceiling = adapt(ceiling, false);
assert.equal(ceiling.isi, MAX_ISI);

// MS Booster Preprint: baseline PASAT block accuracy sets the starting ISI.
assert.equal(initialIsiFromPasat({ 3000: 0.4, 2000: 0.8, 1500: 0.8 }), 4000);
assert.equal(initialIsiFromPasat({ 3000: 0.6, 2000: 0.4, 1500: 0.8 }), 3500);
assert.equal(initialIsiFromPasat({ 3000: 0.6, 2000: 0.6, 1500: 0.5 }), 2500);
assert.equal(initialIsiFromPasat({ 3000: 0.51, 2000: 0.51, 1500: 0.51 }), 2000);
assert.equal(initialIsiFromPasat({}), 4000);

assert.deepEqual(EVAL_BLOCKS, [
  { isi: 3000, trials: 60 },
  { isi: 2000, trials: 60 },
  { isi: 1500, trials: 60 },
]);

assert.equal(median([]), null);
assert.equal(median([3000]), 3000);
assert.equal(median([3000, 2900, 2800]), 2900);
assert.equal(median([3000, 2900]), 2950);

console.log('ok');
