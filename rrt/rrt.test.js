const assert = require('assert');
const rrt = require('./rrt.js');

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const CUES = {
  'the same as': 'same',
  'opposite to': 'opposite',
  'more than': 'more',
  'less than': 'less',
};

function evaluateTextTrial(trial) {
  const premiseRe = /^([A-Z]+) is (the same as|opposite to|more than|less than) ([A-Z]+)\.$/;
  const questionRe = /^Is ([A-Z]+) (the same as|opposite to|more than|less than) ([A-Z]+)\?$/;
  const premises = trial.premises.map((line) => {
    const m = premiseRe.exec(line);
    assert.ok(m, `unparseable premise: ${line}`);
    return { a: m[1], rel: CUES[m[2]], b: m[3] };
  });
  const qm = questionRe.exec(trial.question);
  assert.ok(qm, `unparseable question: ${trial.question}`);
  const qa = qm[1];
  const qRel = CUES[qm[2]];
  const qb = qm[3];
  const family = qRel === 'same' || qRel === 'opposite' ? 'same' : 'order';
  const nodes = new Set([qa, qb]);
  for (const p of premises) {
    nodes.add(p.a);
    nodes.add(p.b);
    const pFamily = p.rel === 'same' || p.rel === 'opposite' ? 'same' : 'order';
    assert.strictEqual(pFamily, family, 'premise and question families should match');
  }

  let expected;
  if (family === 'same') {
    const graph = new Map();
    for (const n of nodes) graph.set(n, []);
    for (const p of premises) {
      const parity = p.rel === 'opposite' ? 1 : 0;
      graph.get(p.a).push([p.b, parity]);
      graph.get(p.b).push([p.a, parity]);
    }
    const queue = [[qa, 0]];
    const seen = new Map([[qa, 0]]);
    while (queue.length) {
      const [node, parity] = queue.shift();
      for (const [next, edgeParity] of graph.get(node)) {
        if (!seen.has(next)) {
          seen.set(next, parity ^ edgeParity);
          queue.push([next, parity ^ edgeParity]);
        }
      }
    }
    assert.ok(seen.has(qb), 'question relata should be connected by premises');
    const derived = seen.get(qb) === 1 ? 'opposite' : 'same';
    expected = derived === qRel ? 'YES' : 'NO';
  } else {
    const greater = new Map();
    for (const n of nodes) greater.set(n, []);
    for (const p of premises) {
      if (p.rel === 'more') greater.get(p.a).push(p.b);
      else greater.get(p.b).push(p.a);
    }
    const reachable = (from, to) => {
      const stack = [from];
      const seen = new Set([from]);
      while (stack.length) {
        const n = stack.pop();
        for (const next of greater.get(n)) {
          if (!seen.has(next)) {
            seen.add(next);
            stack.push(next);
          }
        }
      }
      return seen.has(to);
    };
    const qaMore = reachable(qa, qb);
    const qbMore = reachable(qb, qa);
    assert.ok(!(qaMore && qbMore), 'order premises should be acyclic');
    assert.ok(qaMore || qbMore, 'question relata should be comparable');
    expected = (qRel === 'more' ? qaMore : qbMore) ? 'YES' : 'NO';
  }
  assert.strictEqual(trial.expected, expected, `text semantics mismatch for stage ${trial.stage}: ${trial.premises.join(' ')} ${trial.question}`);
}

// Stage table invariants
assert.strictEqual(rrt.STAGE_COUNT, 55);
assert.strictEqual(rrt.STAGES.length, 55);
assert.strictEqual(rrt.PASS_STREAK, 16);
assert.strictEqual(rrt.TEST_TRIALS, 16);
assert.strictEqual(rrt.MAX_STAGES_PER_DAY, 5);
assert.strictEqual(rrt.ASSESSMENT_TOTAL, 55);
assert.deepStrictEqual(rrt.STAGES[21], {
  stage: 22, premises: 3, premRel: 'same', premDir: 'F', qRel: 'mixed', qDir: 'M', nodes: [1],
});
assert.deepStrictEqual(rrt.STAGES[51], {
  stage: 52, premises: 3, premRel: 'all-more', premDir: 'M', qRel: 'mixed', qDir: 'M', nodes: [0, 1, 2],
});

// Word generation: unique, 3-4 uppercase letters, never a duplicate
{
  const used = new Set();
  const rng = makeRng(11);
  for (let i = 0; i < 500; i++) {
    const word = rrt.generateWord(rng, used);
    assert.match(word, /^[A-Z]{3,4}$/);
  }
  assert.strictEqual(used.size, 500);
}

// Every stage: shapes, directions, distances, family, textual semantics and global uniqueness
{
  const used = new Set();
  const rng = makeRng(2026);
  for (const def of rrt.STAGES) {
    const family = def.stage <= 29 ? 'same' : 'order';
    for (let i = 0; i < 18; i++) {
      const trial = rrt.generateTrial(def.stage, rng, used);
      assert.strictEqual(trial.stage, def.stage);
      assert.strictEqual(trial.premises.length, def.premises);
      assert.strictEqual(trial.relationType, family === 'same' ? 'same-opposite' : 'order');
      assert.strictEqual(trial.words.length, def.premises + 1);
      assert.strictEqual(new Set(trial.words).size, trial.words.length, 'words must be unique within a trial');
      for (const w of trial.words) {
        assert.match(w, /^[A-Z]{3,4}$/);
        assert.ok(used.has(w), 'generated trial must use the shared unique word pool');
      }

      // Premise direction and adjacency
      const premiseWords = trial.premises.map((line) => line.match(/^([A-Z]+) is /)[1]);
      const adjacentPairs = new Set(trial.words.slice(0, -1).map((w, idx) => [w, trial.words[idx + 1]].sort().join('-')));
      if (def.premDir === 'F') {
        for (let p = 0; p < def.premises; p++) {
          assert.ok(trial.premises[p].startsWith(`${trial.words[p]} is `), `forward premise order in stage ${def.stage}`);
        }
      } else {
        for (const line of trial.premises) {
          const wordsInLine = line.match(/[A-Z]{3,4}/g);
          assert.strictEqual(wordsInLine.length, 2, 'each premise mentions exactly two words');
          assert.ok(adjacentPairs.has(wordsInLine.slice().sort().join('-')), 'mixed premises must still connect adjacent nodes');
        }
        assert.strictEqual(premiseWords.length, def.premises);
      }

      // Query relation and orientation
      if (def.qRel !== 'mixed') assert.strictEqual(trial.query.relation, def.qRel);
      else if (family === 'same') assert.ok(['same', 'opposite'].includes(trial.query.relation));
      else assert.ok(['more', 'less'].includes(trial.query.relation));

      const allowed = new Set(def.nodes.map((n) => n + 1));
      assert.ok(allowed.has(trial.query.distance), `distance ${trial.query.distance} not allowed at stage ${def.stage}`);
      if (def.qDir === 'F') assert.ok(trial.query.a < trial.query.b, `forward question at stage ${def.stage}`);
      if (def.qDir === 'B') assert.ok(trial.query.a > trial.query.b, `backward question at stage ${def.stage}`);

      evaluateTextTrial(trial);
    }
  }
}

// Concrete relational examples from the paper's notation
{
  const trial = {
    stage: 29,
    premises: [
      'KEC is opposite to QIY.',
      'QIY is opposite to TEV.',
      'TEV is the same as SUL.',
    ],
    question: 'Is TEV opposite to KEC?',
    expected: 'NO',
  };
  evaluateTextTrial(trial);

  const order = {
    stage: 51,
    premises: [
      'TOR is more than MIK.',
      'LAQ is less than SEY.',
      'SEY is less than MIK.',
    ],
    question: 'Is LAQ more than TOR?',
    expected: 'NO',
  };
  evaluateTextTrial(order);
}

// Blocks and assessment: lengths, stage order, unique words
{
  const used = new Set();
  const rng = makeRng(77);
  const block = rrt.generateBlock(27, 16, rng, used);
  assert.strictEqual(block.length, 16);
  for (const trial of block) assert.strictEqual(trial.stage, 27);

  const assessmentUsed = new Set();
  const assessment = rrt.generateAssessment(makeRng(88), assessmentUsed);
  assert.strictEqual(assessment.length, 55);
  assessment.forEach((trial, i) => assert.strictEqual(trial.stage, i + 1));
  assert.strictEqual(assessmentUsed.size, new Set(assessment.flatMap((t) => t.words)).size);

  assert.throws(() => rrt.generateBlock(1, 0));
  assert.throws(() => rrt.generateTrial(56));
  assert.throws(() => rrt.generateTrial(0));
}

// Scoring
{
  const trials = [{ expected: 'YES' }, { expected: 'NO' }, { expected: 'YES' }];
  assert.deepStrictEqual(rrt.scoreTrials(trials, ['YES', 'YES', null]), {
    total: 3, correct: 1, errors: 2, accuracy: 1 / 3,
  });
  assert.deepStrictEqual(rrt.scoreTrials(trials, [{ response: 'YES' }, { response: 'NO' }, { response: 'YES' }]), {
    total: 3, correct: 3, errors: 0, accuracy: 1,
  });
}

// Session state machine: streak, test start, pass and fail
{
  let state = rrt.newSession(1);
  for (let i = 0; i < 15; i++) {
    const out = rrt.applyAnswer(state, true);
    state = out.state;
    assert.strictEqual(out.event, null);
    assert.strictEqual(state.phase, 'training');
    assert.strictEqual(state.streak, i + 1);
  }
  let out = rrt.applyAnswer(state, false);
  assert.strictEqual(out.state.streak, 0, 'wrong answer resets streak');
  assert.strictEqual(out.state.phase, 'training');

  // rebuild to 15 and trigger test
  state = rrt.newSession(3);
  for (let i = 0; i < 15; i++) state = rrt.applyAnswer(state, true).state;
  out = rrt.applyAnswer(state, true);
  assert.strictEqual(out.event, 'test-start');
  assert.strictEqual(out.state.phase, 'test');
  assert.strictEqual(out.state.streak, 0);
  assert.strictEqual(out.state.testIndex, 0);
  assert.strictEqual(out.state.testCorrect, 0);
  state = out.state;
  for (let i = 0; i < 16; i++) {
    out = rrt.applyAnswer(state, true);
    state = out.state;
    if (i < 15) {
      assert.strictEqual(out.event, null);
      assert.strictEqual(state.phase, 'test');
    }
  }
  assert.strictEqual(out.event, 'passed');
  assert.strictEqual(state.phase, 'passed');
  assert.strictEqual(state.testIndex, 16);
  assert.strictEqual(state.testCorrect, 16);

  // Failing test: 15 correct and 1 wrong; returns to training at same stage
  state = { stage: 7, phase: 'test', streak: 0, testIndex: 0, testCorrect: 0 };
  let failEvent = null;
  for (let i = 0; i < 16; i++) {
    out = rrt.applyAnswer(state, i !== 4);
    state = out.state;
    if (i < 15) assert.strictEqual(out.event, null);
    else failEvent = out.event;
  }
  assert.strictEqual(failEvent, 'failed');
  assert.strictEqual(state.phase, 'training');
  assert.strictEqual(state.stage, 7);
  assert.strictEqual(state.streak, 0);
  assert.strictEqual(state.testIndex, 0);
  assert.strictEqual(state.testCorrect, 0);
}

// Stage progression, tickets and daily cap
{
  assert.strictEqual(rrt.ticketsForStage(1), 1);
  assert.strictEqual(rrt.ticketsForStage(10), 1);
  assert.strictEqual(rrt.ticketsForStage(11), 2);
  assert.strictEqual(rrt.ticketsForStage(21), 3);
  assert.strictEqual(rrt.ticketsForStage(31), 4);
  assert.strictEqual(rrt.ticketsForStage(41), 5);
  assert.strictEqual(rrt.ticketsForStage(55), 5);

  let res = rrt.passStage({ stage: 1, stagesToday: 0, points: 0 });
  assert.deepStrictEqual(res, {
    stage: 2, stagesToday: 1, points: 1, tickets: 1, finishedAll: false, dailyCapReached: false,
  });
  res = rrt.passStage({ stage: 10, stagesToday: 4, points: 9 });
  assert.strictEqual(res.stage, 11);
  assert.strictEqual(res.tickets, 1);
  assert.strictEqual(res.points, 10);
  assert.strictEqual(res.stagesToday, 5);
  assert.strictEqual(res.dailyCapReached, true);
  assert.strictEqual(res.finishedAll, false);

  res = rrt.passStage({ stage: 55, stagesToday: 2, points: 200 });
  assert.strictEqual(res.stage, 55);
  assert.strictEqual(res.tickets, 5);
  assert.strictEqual(res.points, 205);
  assert.strictEqual(res.finishedAll, true);
  assert.strictEqual(res.dailyCapReached, false);
}

console.log('ok');
