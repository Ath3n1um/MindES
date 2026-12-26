const assert = require('node:assert/strict');
const { generateBlock, scoreBlock, nextLevel, LETTERS } = require('./n-back.js');

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

for (const n of [1, 2, 3, 5]) {
  const rng = seeded(n * 97);
  const block = generateBlock(n, rng);

  assert.equal(block.locations.length, 20 + n);
  assert.equal(block.letters.length, 20 + n);
  assert.equal(block.targets.length, 20 + n);

  let vis = 0, aud = 0, both = 0;
  for (let i = 0; i < block.targets.length; i++) {
    const { vis: tVis, aud: tAud } = block.targets[i];
    if (i < n) assert.deepEqual({ vis: tVis, aud: tAud }, { vis: false, aud: false });
    if (tVis) vis++;
    if (tAud) aud++;
    if (tVis && tAud) both++;

    const locMatch = i >= n && block.locations[i] === block.locations[i - n];
    const audMatch = i >= n && block.letters[i] === block.letters[i - n];
    assert.equal(locMatch, tVis, `location target mismatch at trial ${i}, n=${n}`);
    assert.equal(audMatch, tAud, `letter target mismatch at trial ${i}, n=${n}`);
    assert.ok(block.locations[i] >= 0 && block.locations[i] < 8);
    assert.ok(LETTERS.includes(block.letters[i]));
  }
  assert.equal(vis, 6);
  assert.equal(aud, 6);
  assert.equal(both, 2);
}

for (const [mode, active, inactive] of [['visual', 'vis', 'aud'], ['auditory', 'aud', 'vis']]) {
  for (const n of [1, 3]) {
    const block = generateBlock(n, seeded(n * 131 + active.length), undefined, mode);
    const count = { vis: 0, aud: 0 };
    for (let i = 0; i < block.targets.length; i++) {
      const t = block.targets[i];
      assert.equal(t[inactive], false, `${mode}: inactive target at ${i}`);
      if (t[active]) count[active]++;
      if (i >= n) {
        const locMatch = block.locations[i] === block.locations[i - n];
        const audMatch = block.letters[i] === block.letters[i - n];
        assert.equal(locMatch, t.vis, `${mode}: location target mismatch at ${i}`);
        assert.equal(audMatch, t.aud, `${mode}: letter target mismatch at ${i}`);
      }
    }
    assert.equal(count[active], 6, `${mode}: expected 6 targets`);
  }
}
assert.throws(() => generateBlock(1, seeded(1), undefined, 'mixed'), /unknown mode/);

const block = {
  targets: [
    { vis: false, aud: false },
    { vis: true, aud: false },
    { vis: false, aud: true },
    { vis: true, aud: true },
  ],
};
const stats = scoreBlock(block, [
  { vis: true, aud: false },
  { vis: true, aud: false },
  { vis: false, aud: true },
  { vis: true, aud: true },
]);
assert.deepEqual(
  { hits: stats.vis.hits, misses: stats.vis.misses, falseAlarms: stats.vis.falseAlarms, correctRejections: stats.vis.correctRejections, errors: stats.vis.errors },
  { hits: 2, misses: 0, falseAlarms: 1, correctRejections: 1, errors: 1 }
);
assert.equal(stats.vis.accuracy, 0.75);
assert.deepEqual(
  { hits: stats.aud.hits, misses: stats.aud.misses, falseAlarms: stats.aud.falseAlarms, errors: stats.aud.errors },
  { hits: 2, misses: 0, falseAlarms: 0, errors: 0 }
);
assert.equal(stats.aud.accuracy, 1);

const mod = (errors, accuracy) => ({ vis: { errors, accuracy }, aud: { errors, accuracy } });
assert.equal(nextLevel(2, mod(2, 0.9)), 3);
assert.equal(nextLevel(2, mod(3, 0.85)), 2);
assert.equal(nextLevel(2, mod(5, 0.75)), 2);
assert.equal(nextLevel(2, mod(6, 0.7)), 1);
assert.equal(nextLevel(1, mod(6, 0.7)), 1);
assert.equal(nextLevel(2, { vis: { errors: 0, accuracy: 1 }, aud: { errors: 6, accuracy: 0.7 } }), 1);
assert.equal(nextLevel(2, mod(0, 0.91), 'accuracy'), 3);
assert.equal(nextLevel(2, mod(0, 0.9), 'accuracy'), 2);
assert.equal(nextLevel(2, mod(0, 0.7), 'accuracy'), 2);
assert.equal(nextLevel(2, mod(0, 0.69), 'accuracy'), 1);
assert.equal(nextLevel(1, mod(0, 0.69), 'accuracy'), 1);

console.log('ok');
