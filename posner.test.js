const assert = require('node:assert/strict');
const {
  NUMERALS,
  CHINESE,
  DIFFICULTY_MS,
  generateBlock,
  scoreTrials,
  nextDifficulty,
} = require('./posner.js');

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function tokenText(token) {
  return (token.script === 'arabic' ? NUMERALS : CHINESE)[token.value - 1];
}

function checkBlock(levels, perLevel, seed) {
  const block = generateBlock(levels, perLevel, seeded(seed));
  assert.equal(block.length, levels.length * perLevel);

  for (const level of levels) {
    const trials = block.filter((t) => t.rule === level);
    assert.equal(trials.length, perLevel);
    assert.equal(trials.filter((t) => t.expected === 'J').length, perLevel / 2);
    assert.equal(trials.filter((t) => t.expected === 'F').length, perLevel / 2);

    for (const trial of trials) {
      const { a, b } = trial;
      assert.ok(a.value >= 1 && a.value <= 9);
      assert.ok(b.value >= 1 && b.value <= 9);
      assert.equal(a.text, tokenText(a));
      assert.equal(b.text, tokenText(b));

      let condition;
      if (level === 1) {
        condition = a.script === b.script;
      } else if (level === 2) {
        condition = a.value === b.value;
      } else {
        condition = a.value % 2 === b.value % 2;
      }

      const formatOk = level === 1
        ? true
        : level === 2
          ? (!condition || a.script !== b.script)
          : level === 3
            ? a.script === b.script
            : a.script !== b.script;

      assert.ok(formatOk, `level ${level} format violated: ${JSON.stringify(trial)}`);
      assert.equal(trial.expected, condition ? 'J' : 'F', `expected mismatch at level ${level}`);
    }
  }

  return block;
}

checkBlock([1, 2], 16, 11);
checkBlock([1, 2], 16, 2026);
checkBlock([3, 4], 16, 33);
checkBlock([3, 4], 8, 44);

assert.deepEqual(DIFFICULTY_MS, [1200, 1100, 1000, 900, 800, 700, 600, 500, 400, 300]);

const trials = [
  { expected: 'J' },
  { expected: 'F' },
  { expected: 'J' },
  { expected: 'F' },
];
const stats = scoreTrials(trials, [
  { response: 'J', rt: 400 },
  { response: 'F', rt: 600 },
  { response: 'F', rt: 300 },
  null,
]);
assert.deepEqual(
  {
    total: stats.total,
    correct: stats.correct,
    wrong: stats.wrong,
    omissions: stats.omissions,
    errors: stats.errors,
    rtCount: stats.rtCount,
  },
  { total: 4, correct: 2, wrong: 1, omissions: 1, errors: 2, rtCount: 2 }
);
assert.equal(stats.accuracy, 0.5);
assert.equal(stats.meanRt, 500);

const noCorrect = scoreTrials(trials, [{ response: 'F' }, { response: 'J' }, null, null]);
assert.equal(noCorrect.meanRt, null);
assert.equal(noCorrect.accuracy, 0);

// Ma et al. (2020): <=3 errors advances; >=4 errors retries twice, third failure drops.
let state = nextDifficulty(2, 2, 3);
assert.deepEqual(state, { level: 3, fails: 0, passed: true, change: 'up' });
state = nextDifficulty(10, 0, 0);
assert.deepEqual(state, { level: 10, fails: 0, passed: true, change: 'same' });
state = nextDifficulty(2, 0, 4);
assert.deepEqual(state, { level: 2, fails: 1, passed: false, change: 'retry' });
state = nextDifficulty(2, 1, 4);
assert.deepEqual(state, { level: 2, fails: 2, passed: false, change: 'retry' });
state = nextDifficulty(2, 2, 4);
assert.deepEqual(state, { level: 1, fails: 0, passed: false, change: 'down' });
state = nextDifficulty(1, 2, 4);
assert.deepEqual(state, { level: 1, fails: 0, passed: false, change: 'same' });

console.log('ok');
