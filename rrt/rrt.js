(function (global) {
  'use strict';

  // Cassidy et al. (2016), Table 1: 55 RAI/SMART stages.
  // [premises, premise relations, premise direction, question relation, question direction, node distances]
  const STAGE_TABLE = [
    [1, 'same', 'F', 'mixed', 'M', [0]],
    [1, 'opposite', 'F', 'mixed', 'M', [0]],
    [2, 'both-same', 'F', 'same', 'F', [0, 1]],
    [2, 'both-same', 'F', 'same', 'B', [0, 1]],
    [2, 'both-same', 'F', 'same', 'M', [1]],
    [2, 'both-opposite', 'F', 'same', 'F', [0, 1]],
    [2, 'both-opposite', 'F', 'same', 'B', [0, 1]],
    [2, 'both-opposite', 'F', 'same', 'M', [1]],
    [2, 'both-same', 'F', 'mixed', 'M', [1]],
    [2, 'both-same', 'M', 'same', 'M', [1]],
    [2, 'both-same', 'M', 'opposite', 'M', [1]],
    [2, 'both-same', 'M', 'mixed', 'M', [1]],
    [2, 'both-opposite', 'F', 'mixed', 'M', [1]],
    [2, 'both-opposite', 'F', 'mixed', 'M', [0, 1]],
    [2, 'both-opposite', 'M', 'same', 'M', [0, 1]],
    [2, 'both-opposite', 'M', 'opposite', 'M', [0, 1]],
    [2, 'both-opposite', 'M', 'mixed', 'M', [0, 1]],
    [2, 'mixed', 'F', 'same', 'M', [1]],
    [2, 'mixed', 'F', 'opposite', 'M', [1]],
    [2, 'mixed', 'F', 'mixed', 'M', [0, 1]],
    [2, 'mixed', 'M', 'mixed', 'M', [0, 1]],
    [3, 'same', 'F', 'mixed', 'M', [1]],
    [3, 'same', 'F', 'mixed', 'M', [1, 2]],
    [3, 'opposite', 'F', 'mixed', 'M', [1]],
    [3, 'opposite', 'F', 'mixed', 'M', [1, 2]],
    [3, 'sso', 'F', 'mixed', 'M', [1]],
    [3, 'soo', 'F', 'mixed', 'M', [1, 2]],
    [3, 'oss', 'F', 'mixed', 'M', [1, 2]],
    [3, 'oos', 'F', 'mixed', 'M', [1, 2]],
    [1, 'more', 'F', 'mixed', 'M', [0]],
    [1, 'less', 'F', 'mixed', 'M', [0]],
    [2, 'both-more', 'F', 'more', 'F', [0, 1]],
    [2, 'both-more', 'F', 'more', 'M', [0, 1]],
    [2, 'both-more', 'F', 'less', 'M', [0, 1]],
    [2, 'both-more', 'F', 'mixed', 'M', [1]],
    [2, 'both-less', 'F', 'less', 'F', [1]],
    [2, 'both-less', 'F', 'less', 'M', [0, 1]],
    [2, 'both-less', 'F', 'more', 'M', [0, 1]],
    [2, 'both-less', 'F', 'mixed', 'M', [1]],
    [2, 'both-more', 'M', 'more', 'M', [0, 1]],
    [2, 'both-more', 'M', 'less', 'M', [0, 1]],
    [2, 'both-more', 'M', 'mixed', 'M', [1]],
    [2, 'both-less', 'M', 'less', 'M', [0, 1]],
    [2, 'both-less', 'M', 'more', 'M', [0, 1]],
    [2, 'both-less', 'M', 'mixed', 'M', [1]],
    [3, 'all-more', 'F', 'mixed', 'M', [0, 1]],
    [3, 'all-more', 'F', 'mixed', 'M', [1, 2]],
    [3, 'all-less', 'F', 'mixed', 'M', [0, 1]],
    [3, 'all-less', 'F', 'mixed', 'M', [1, 2]],
    [3, 'all-more', 'M', 'mixed', 'M', [1]],
    [3, 'all-more', 'M', 'mixed', 'M', [2]],
    [3, 'all-more', 'M', 'mixed', 'M', [0, 1, 2]],
    [3, 'all-less', 'M', 'mixed', 'M', [1]],
    [3, 'all-less', 'M', 'mixed', 'M', [2]],
    [3, 'all-less', 'M', 'mixed', 'M', [0, 1, 2]],
  ];

  const STAGES = STAGE_TABLE.map((row, i) => ({
    stage: i + 1,
    premises: row[0],
    premRel: row[1],
    premDir: row[2],
    qRel: row[3],
    qDir: row[4],
    nodes: row[5],
  }));
  const STAGE_COUNT = STAGES.length;
  const PASS_STREAK = 16;
  const TEST_TRIALS = 16;
  const ASSESSMENT_TOTAL = STAGE_COUNT;
  const MAX_STAGES_PER_DAY = 5;
  const FEEDBACK_MS = 1000;
  const MAX_RESPONSE_SEC = 30;

  const CONSONANTS = 'BCDFGHJKLMNPQRSTVWZ';
  const VOWELS = 'AEIOU';
  const WORD_PATTERNS = ['CVC', 'CVVC', 'CVCC', 'CCVC'];
  // shortcut: finite denylist only, not a full English lexicon; swap in a dictionary check if purity must be guaranteed.
  const ENGLISH_WORDS = new Set((
    'BAD BAG BAN BAR BAT BED BEE BEG BET BID BIG BIN BIT BOG BOW BOX BOY BUD BUG BUN BUS BUT BUY ' +
    'CAB CAD CAM CAN CAP CAR CAT COB COD COG CON COP COT COW CRY CUB CUD CUE CUP CUT DAB DAD DAM ' +
    'DAY DEN DEW DID DIE DIG DIM DIN DIP DOG DON DOT DRY DUB DUD DUE DUG DUN DUO DYE FAD FAN FAR ' +
    'FAT FED FEE FEW FIB FIG FIN FIR FIT FIX FLY FOB FOE FOG FOR FOX FRY FUN FUR GAB GAG GAP GAS ' +
    'GAY GEL GEM GET GIG GIN GOD GOT GUM GUN GUT GUY GYM HAD HAG HAM HAS HAT HAY HEM HEN HER HEW ' +
    'HID HIM HIP HIS HIT HOB HOG HOP HOT HOW HUB HUE HUG HUM HUT ICE ICY ILL IMP INK INN ION IRE ' +
    'IRK IVY JAB JAG JAM JAR JAW JAY JET JIG JOB JOG JOT JOY JUG JUT KEG KEN KEY KID KIN KIT LAB ' +
    'LAD LAG LAM LAP LAW LAX LAY LEA LED LEG LET LID LIE LIP LIT LOB LOG LOP LOT LOW LUG LYE MAD ' +
    'MAN MAP MAR MAT MAW MAX MAY MEN MET MEW MID MIX MOB MOD MOM MOP MOW MUD MUG MUM NAB NAG NAP ' +
    'NAY NET NEW NIB NIL NIP NIT NOD NOR NOT NOW NUB NUN NUT OAF OAK OAR OAT ODD ODE OFF OFT OHM ' +
    'OIL OLD ONE OPT ORB ORE OUR OUT OVA OWE OWL OWN PAD PAL PAN PAP PAR PAT PAW PAY PEA PEG PEN ' +
    'PEP PER PET PEW PIE PIG PIN PIT PLY POD POP POT POW PRO PRY PUB PUG PUN PUP PUS PUT RAG RAM ' +
    'RAN RAP RAT RAW RAY RED REP RIB RID RIG RIM RIP ROB ROD ROE ROT ROW RUB RUE RUG RUM RUN RUT ' +
    'RYE SAC SAD SAG SAP SAT SAW SAX SAY SEA SEE SET SEW SHE SHY SIN SIP SIR SIS SIT SIX SKI SKY ' +
    'SLY SOB SOD SON SOP SOT SOW SOY SPA SPY STY SUB SUE SUM SUN SUP TAB TAD TAG TAN TAP TAR TAT ' +
    'TAX TEA TED TEE TEN THE THY TIC TIE TIN TIP TOE TOG TOM TON TOO TOP TOT TOW TOY TRY TUB TUG ' +
    'TUN TWO URN USE VAN VAT VET VEX VIA VIE VOW WAD WAG WAR WAS WAX WAY WEB WED WEE WET WHO WHY ' +
    'WIG WIN WIT WIZ WOE WOK WON WOO WOW WRY YAK YAM YAP YAW YEA YEN YES YET YEW YIN YIP YON YOU ' +
    'ZAP ZEN ZIP ZIT ZOO ' +
    'BOOK COOK DOOR FOOD FOOT GOOD HOOD HOOK LOOK MOOD MOON POOL ROOM ROOT SOON TOOL WOOD WOOL ' +
    'BEEN DEEP FEEL FEET KEEP NEED PEER SEED SEEK SEEM TEEN WEEK BIRD CARD COLD COMB CORD CORK ' +
    'CORN COST CROP DARK DESK DISH DOCK DOLL DOWN DRAG DRAW DRIP DROP DRUM DUCK DUST EAST FACT ' +
    'FARM FAST FILM FIND FIRM FISH FIST FLAG FLAT FLIP FLOW FOLD FOLK FORK FORM FORT FROG FROM ' +
    'FULL FUND GIFT GIRL GLAD GOLD GOLF GRAB GRAY GRID GRIM GRIN GRIP GROW HALF HALL HAND HANG ' +
    'HARD HARM HAWK HELP HERB HERD HIGH HILL HINT HOLD HOOD HOPE HORN HOST HUNG HUNT HURT JUMP ' +
    'JUNK JUST KEPT KICK KILL KIND KING KISS KNEE KNEW KNIT KNOT KNOW LACK LAMP LAND LAST LAWN ' +
    'LEAD LEAF LEAN LEAP LEFT LEND LENS LESS LIFT LIMB LINK LIST LOAD LOAF LOAN LOCK LOFT LONG ' +
    'LOOP LORD LOSS LOST LOUD LUCK LUNG MAIL MAIN MANY MARK MASK MASS MAST MEAL MEAN MEAT MEET ' +
    'MELT MEND MESS MILD MILK MILL MIND MINT MISS MIST MONK MOSS MOST MUCH MUST NEAR NEAT NECK ' +
    'NEST NEWS NEXT NONE NORM NOTE PACK PAID PAIN PAIR PALM PARK PART PASS PAST PATH PEAK PICK ' +
    'PINK PLAN PLAY PLOT PLUG PLUS POLL POND POOR PORK PORT POST PRAY PREY PULL PUMP PUSH RACK ' +
    'RAIN RANK READ REAL REAR RENT REST RICH RING RISK ROAD ROCK ROLL ROOF ROPE RUSH SAID SAIL ' +
    'SALT SAND SCAR SEAL SEAT SELF SELL SEND SHIP SHOP SHOT SHOW SHUT SICK SIGN SILK SING SINK ' +
    'SKIN SLIP SLOW SNAP SNOW SOIL SOLD SOME SONG SORT SOUL SPIN SPOT STAR STAY STEM STEP STOP ' +
    'SUCH SUIT SWIM TALK TALL TANK TASK TEAM TEAR TELL TEND TENT TERM TEST TEXT THAN THAT THEM ' +
    'THEN THEY THIN THIS TILL TINY TOAD TOLL TOOK TOWN TRAY TREE TRIM TRIP TRUE TURN TWIN UPON ' +
    'USED USER VAST VERY VIEW WAIT WALK WALL WANT WARD WARM WASH WEAK WEAR WELL WENT WERE WEST ' +
    'WHAT WHEN WHIP WILD WILL WIND WING WISH WITH WOLF WORD WORE WORK WORM WORN WRAP YARD YEAH ' +
    'YEAR YOUR DAMN HELL CRAP SHIT FUCK PISS DICK COCK TITS CUNT SLUT NIGG'
  ).split(/\s+/));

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

  function getStage(stageNumber) {
    const def = STAGES[stageNumber - 1];
    if (!def || def.stage !== stageNumber) throw new Error(`unknown stage: ${stageNumber}`);
    return def;
  }

  function isOrderStage(def) {
    return def.premRel.indexOf('more') !== -1 || def.premRel.indexOf('less') !== -1;
  }

  function buildWord(pattern, rng) {
    let out = '';
    for (const ch of pattern) out += pick(rng, ch === 'C' ? CONSONANTS : VOWELS);
    return out;
  }

  function generateWord(rng = Math.random, used = new Set()) {
    for (let attempt = 0; attempt < 1000; attempt++) {
      const word = buildWord(pick(rng, WORD_PATTERNS), rng);
      if (!used.has(word) && !ENGLISH_WORDS.has(word)) {
        used.add(word);
        return word;
      }
    }
    throw new Error('unable to generate a unique nonsense word');
  }

  function premiseText(a, b, rel) {
    if (rel === 'same') return `${a} is the same as ${b}.`;
    if (rel === 'opposite') return `${a} is opposite to ${b}.`;
    return `${a} is ${rel} than ${b}.`;
  }

  function questionText(a, b, rel) {
    if (rel === 'same') return `Is ${a} the same as ${b}?`;
    if (rel === 'opposite') return `Is ${a} opposite to ${b}?`;
    return `Is ${a} ${rel} than ${b}?`;
  }

  function premiseRelations(def, rng) {
    const n = def.premises;
    if (isOrderStage(def)) {
      const base = def.premRel.indexOf('more') !== -1 ? 'more' : 'less';
      return Array.from({ length: n }, () => base);
    }
    const r = def.premRel;
    if (r === 'same') return Array.from({ length: n }, () => 'S');
    if (r === 'opposite') return Array.from({ length: n }, () => 'O');
    if (r === 'both-same') return ['S', 'S'];
    if (r === 'both-opposite') return ['O', 'O'];
    if (r === 'mixed') return rng() < 0.5 ? ['S', 'O'] : ['O', 'S'];
    if (r === 'sso') return ['S', 'S', 'O'];
    if (r === 'soo') return ['S', 'O', 'O'];
    if (r === 'oss') return ['O', 'S', 'S'];
    if (r === 'oos') return ['O', 'O', 'S'];
    throw new Error(`unknown premise relation: ${r}`);
  }

  function generateTrial(stageNumber, rng = Math.random, used = new Set()) {
    const def = getStage(stageNumber);
    const order = isOrderStage(def);
    const edges = premiseRelations(def, rng);
    const wordCount = def.premises + 1;
    const words = Array.from({ length: wordCount }, () => generateWord(rng, used));

    const statements = [];
    for (let i = 0; i < def.premises; i++) {
      let a = words[i];
      let b = words[i + 1];
      let rel = edges[i];
      if (def.premDir === 'M' && rng() < 0.5) {
        [a, b] = [b, a];
        if (rel === 'more') rel = 'less';
        else if (rel === 'less') rel = 'more';
      }
      const label = rel === 'S' ? 'same' : rel === 'O' ? 'opposite' : rel;
      statements.push({ a, b, rel: label, text: premiseText(a, b, label) });
    }
    if (def.premDir === 'M') shuffle(statements, rng);

    const allowedDistances = new Set(def.nodes.map((n) => n + 1));
    const pairs = [];
    for (let i = 0; i < wordCount; i++) {
      for (let j = i + 1; j < wordCount; j++) {
        if (allowedDistances.has(j - i)) pairs.push([i, j]);
      }
    }
    if (pairs.length === 0) throw new Error(`no valid node pair for stage ${stageNumber}`);
    const [a, b] = pick(rng, pairs);

    let qa = a;
    let qb = b;
    if (def.qDir === 'B' || (def.qDir === 'M' && rng() < 0.5)) {
      qa = b;
      qb = a;
    }
    const flipped = qa !== a;

    let derived;
    if (order) {
      const base = edges[0];
      derived = flipped ? (base === 'more' ? 'less' : 'more') : base;
    } else {
      let opposites = 0;
      for (let i = a; i < b; i++) if (edges[i] === 'O') opposites += 1;
      derived = opposites % 2 === 0 ? 'same' : 'opposite';
    }

    let qRel = def.qRel;
    if (qRel === 'mixed') {
      qRel = order ? pick(rng, ['more', 'less']) : pick(rng, ['same', 'opposite']);
    }
    const expected = derived === qRel ? 'YES' : 'NO';

    return {
      stage: def.stage,
      premises: statements.map((s) => s.text),
      question: questionText(words[qa], words[qb], qRel),
      expected,
      relationType: order ? 'order' : 'same-opposite',
      query: { a: qa, b: qb, relation: qRel, distance: b - a },
      edges: edges.slice(),
      words: words.slice(),
    };
  }

  function generateBlock(stageNumber, count = TEST_TRIALS, rng = Math.random, used = new Set()) {
    if (!Number.isInteger(count) || count < 1) throw new Error('count must be a positive integer');
    const trials = [];
    for (let i = 0; i < count; i++) trials.push(generateTrial(stageNumber, rng, used));
    return trials;
  }

  function generateAssessment(rng = Math.random, used = new Set()) {
    const trials = [];
    for (let stage = 1; stage <= STAGE_COUNT; stage++) trials.push(generateTrial(stage, rng, used));
    return trials;
  }

  function scoreTrials(trials, responses = []) {
    let correct = 0;
    trials.forEach((trial, i) => {
      const entry = responses[i];
      const raw = typeof entry === 'string' ? entry : entry && entry.response;
      const response = raw === 'YES' || raw === 'NO' ? raw : null;
      if (response === trial.expected) correct += 1;
    });
    const total = trials.length;
    return {
      total,
      correct,
      errors: total - correct,
      accuracy: total === 0 ? 0 : correct / total,
    };
  }

  function newSession(stage = 1) {
    getStage(stage);
    return { stage, phase: 'training', streak: 0, testIndex: 0, testCorrect: 0 };
  }

  // Applies one answer. Events: 'test-start', 'passed', 'failed', or null.
  function applyAnswer(session, correct) {
    const state = { ...session };
    let event = null;
    if (state.phase === 'training') {
      state.streak = correct ? state.streak + 1 : 0;
      if (state.streak >= PASS_STREAK) {
        state.streak = 0;
        state.phase = 'test';
        state.testIndex = 0;
        state.testCorrect = 0;
        event = 'test-start';
      }
    } else if (state.phase === 'test') {
      state.testIndex += 1;
      if (correct) state.testCorrect += 1;
      if (state.testIndex >= TEST_TRIALS) {
        if (state.testCorrect === TEST_TRIALS) {
          state.phase = 'passed';
          event = 'passed';
        } else {
          state.phase = 'training';
          state.streak = 0;
          state.testIndex = 0;
          state.testCorrect = 0;
          event = 'failed';
        }
      }
    }
    return { state, event };
  }

  // McGloughlin et al.: 1 ticket per stage for 1-10, 2 for 11-20, ... 5 for 41+.
  function ticketsForStage(stage) {
    if (!Number.isInteger(stage) || stage < 1 || stage > STAGE_COUNT) throw new Error(`unknown stage: ${stage}`);
    return Math.min(5, Math.floor((stage - 1) / 10) + 1);
  }

  function passStage(progress = {}) {
    const stage = progress.stage || 1;
    getStage(stage);
    const stagesToday = (progress.stagesToday || 0) + 1;
    const points = (progress.points || 0) + ticketsForStage(stage);
    const finishedAll = stage >= STAGE_COUNT;
    return {
      stage: finishedAll ? STAGE_COUNT : stage + 1,
      stagesToday,
      points,
      tickets: ticketsForStage(stage),
      finishedAll,
      dailyCapReached: stagesToday >= MAX_STAGES_PER_DAY,
    };
  }

  const api = {
    STAGES,
    STAGE_COUNT,
    PASS_STREAK,
    TEST_TRIALS,
    ASSESSMENT_TOTAL,
    MAX_STAGES_PER_DAY,
    FEEDBACK_MS,
    MAX_RESPONSE_SEC,
    ticketsForStage,
    generateWord,
    generateTrial,
    generateBlock,
    generateAssessment,
    scoreTrials,
    newSession,
    applyAnswer,
    passStage,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    return;
  }

  // Browser UI
  const $ = (id) => global.document.getElementById(id);
  const t = (es, pt, en) => global.I18N.t(es, pt, en);
  const STORE_KEY = 'rrt-v1';
  let store;
  let usedWords;
  let ctx = null;
  let sessionStats = null;
  let audioCtx = null;

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function freshStore() {
    return {
      stage: 1,
      day: todayKey(),
      stagesToday: 0,
      points: 0,
      completedAll: false,
      usedWords: [],
      history: [],
      assessments: [],
    };
  }

  function freshSessionStats() {
    return { trials: 0, correct: 0, stagesPassed: 0, testsFailed: 0, pointsEarned: 0, logged: false, started: Date.now() };
  }

  function loadStore() {
    const base = freshStore();
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return base;
      return {
        stage: Number.isInteger(raw.stage) && raw.stage >= 1 && raw.stage <= STAGE_COUNT ? raw.stage : 1,
        day: typeof raw.day === 'string' ? raw.day : base.day,
        stagesToday: Number.isInteger(raw.stagesToday) && raw.stagesToday >= 0 ? raw.stagesToday : 0,
        points: Number.isFinite(raw.points) && raw.points >= 0 ? raw.points : 0,
        completedAll: Boolean(raw.completedAll),
        usedWords: Array.isArray(raw.usedWords) ? raw.usedWords.filter((w) => typeof w === 'string') : [],
        history: Array.isArray(raw.history) ? raw.history.slice(-50) : [],
        assessments: Array.isArray(raw.assessments) ? raw.assessments.slice(-50) : [],
      };
    } catch (_) {
      return base;
    }
  }

  function saveStore() {
    store.usedWords = Array.from(usedWords);
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch (_) {}
  }

  function syncDay() {
    const today = todayKey();
    if (store.day !== today) {
      store.day = today;
      store.stagesToday = 0;
      saveStore();
    }
  }

  function readTimeLimit() {
    let seconds = Number($('timeLimit').value);
    if (!Number.isFinite(seconds)) seconds = MAX_RESPONSE_SEC;
    seconds = Math.min(60, Math.max(5, Math.round(seconds)));
    $('timeLimit').value = String(seconds);
    return seconds * 1000;
  }

  function renderHistory() {
    const lines = [];
    const completed = store.completedAll ? ` · ${t('entrenamiento completado', 'treinamento concluído', 'training completed')}` : '';
    lines.push(t(
      `Etapa actual: ${store.stage}/${STAGE_COUNT}${completed} · Puntos: ${store.points} · Etapas nuevas hoy: ${store.stagesToday}/${MAX_STAGES_PER_DAY}`,
      `Etapa atual: ${store.stage}/${STAGE_COUNT}${completed} · Pontos: ${store.points} · Etapas novas hoje: ${store.stagesToday}/${MAX_STAGES_PER_DAY}`,
      `Current stage: ${store.stage}/${STAGE_COUNT}${completed} · Points: ${store.points} · New stages today: ${store.stagesToday}/${MAX_STAGES_PER_DAY}`
    ));
    if (store.history.length) {
      lines.push(t('Últimas sesiones:', 'Últimas sessões:', 'Recent sessions:'));
      store.history.slice(-5).reverse().forEach((h) => {
        const date = typeof h.date === 'string' ? h.date.slice(0, 10) : '—';
        lines.push(t(
          `- ${date}: etapa ${h.stage}, ${h.stagesPassed} superadas, ${h.testsFailed} pruebas fallidas, ${h.trials} ensayos`,
          `- ${date}: etapa ${h.stage}, ${h.stagesPassed} concluídas, ${h.testsFailed} provas não superadas, ${h.trials} ensaios`,
          `- ${date}: stage ${h.stage}, ${h.stagesPassed} passed, ${h.testsFailed} failed tests, ${h.trials} trials`
        ));
      });
    }
    if (store.assessments.length) {
      const last = store.assessments[store.assessments.length - 1];
      lines.push(t(
        `Última evaluación RAI: ${last.correct}/${last.total} (${(last.accuracy * 100).toFixed(1)}%)`,
        `Última avaliação RAI: ${last.correct}/${last.total} (${(last.accuracy * 100).toFixed(1)}%)`,
        `Last RAI assessment: ${last.correct}/${last.total} (${(last.accuracy * 100).toFixed(1)}%)`
      ));
    }
    $('history').textContent = lines.join('\n');
  }

  function endSession() {
    if (!sessionStats || sessionStats.logged || sessionStats.trials === 0) return;
    store.history.push({
      date: new Date().toISOString(),
      stage: store.stage,
      stagesPassed: sessionStats.stagesPassed,
      testsFailed: sessionStats.testsFailed,
      trials: sessionStats.trials,
      points: sessionStats.pointsEarned,
      minutes: Math.max(1, Math.round((Date.now() - sessionStats.started) / 60000)),
    });
    sessionStats.logged = true;
    saveStore();
  }

  function clearTimers() {
    if (!ctx) return;
    if (ctx.timerId) {
      clearInterval(ctx.timerId);
      ctx.timerId = null;
    }
    if (ctx.feedbackId) {
      clearTimeout(ctx.feedbackId);
      ctx.feedbackId = null;
    }
  }

  function updateStats() {
    const stageLabel = store.completedAll ? `${store.stage}/${STAGE_COUNT} ✓` : `${store.stage}/${STAGE_COUNT}`;
    $('stageNum').textContent = stageLabel;
    $('pointsStat').textContent = String(store.points);
    if (ctx && ctx.mode === 'training') {
      const phase = ctx.session.phase;
      $('streakStat').textContent = phase === 'training' ? `${ctx.session.streak}/${PASS_STREAK}` : '—';
      $('testStat').textContent = phase === 'test'
        ? `${ctx.session.testIndex}/${TEST_TRIALS}`
        : phase === 'passed' ? `${TEST_TRIALS}/${TEST_TRIALS}` : '—';
    } else if (ctx && ctx.mode === 'assessment') {
      $('streakStat').textContent = '—';
      $('testStat').textContent = `${ctx.assessIndex}/${ASSESSMENT_TOTAL}`;
    } else {
      $('streakStat').textContent = '—';
      $('testStat').textContent = '—';
    }
  }

  function renderBar(total, count) {
    const html = [];
    for (let i = 0; i < total; i++) html.push(`<span${i < count ? ' class="on"' : ''}></span>`);
    $('progressBar').innerHTML = html.join('');
  }

  function setChoicesEnabled(enabled) {
    for (const id of ['choiceLeft', 'choiceRight']) {
      const btn = $(id);
      btn.disabled = !enabled;
    }
  }

  function setChoice(btn, answer) {
    btn.textContent = answer;
    btn.dataset.answer = answer;
    btn.classList.toggle('yes', answer === 'YES');
    btn.classList.toggle('no', answer === 'NO');
  }

  function showFeedback(correct) {
    const el = $('feedback');
    el.textContent = correct ? 'Correct' : 'Wrong';
    el.className = `feedback ${correct ? 'ok' : 'danger'}`;
    el.hidden = false;
  }

  function hideFeedback() {
    const el = $('feedback');
    el.hidden = true;
    el.textContent = '';
    el.className = 'feedback';
  }

  function playCorrectBeep() {
    try {
      const Audio = global.AudioContext || global.webkitAudioContext;
      if (!Audio) return;
      audioCtx = audioCtx || new Audio();
      if (audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.frequency.value = 880;
      gain.gain.value = 0.05;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.08);
    } catch (_) {}
  }

  function updateTimerDisplay(remaining) {
    const secs = Math.max(0, Math.ceil(remaining / 1000));
    const timer = $('timer');
    timer.textContent = `${secs} s`;
    const warnMs = Math.min(10000, ctx.limitMs / 3);
    timer.classList.toggle('urgent', remaining <= warnMs);
  }

  function stopTimer() {
    if (ctx && ctx.timerId) {
      clearInterval(ctx.timerId);
      ctx.timerId = null;
    }
  }

  function startTimer() {
    stopTimer();
    if (!ctx) return;
    ctx.deadline = Date.now() + ctx.limitMs;
    updateTimerDisplay(ctx.limitMs);
    ctx.timerId = setInterval(() => {
      if (!ctx) return;
      const remaining = ctx.deadline - Date.now();
      if (remaining <= 0) {
        stopTimer();
        submitAnswer(null);
      } else {
        updateTimerDisplay(remaining);
      }
    }, 100);
  }

  function currentTrial() {
    if (!ctx) return null;
    if (ctx.mode === 'assessment') return ctx.assessmentTrials[ctx.assessIndex];
    if (ctx.session.phase === 'test' || ctx.session.phase === 'passed') {
      return ctx.testTrials[ctx.session.testIndex];
    }
    return ctx.trial;
  }

  function renderTrial(trial, title, barTotal, barCount, progressLabel) {
    $('taskTitle').textContent = title;
    $('progressLabel').textContent = progressLabel;
    renderBar(barTotal, barCount);
    $('premises').innerHTML = trial.premises.map((p) => `<p class="premise">${p}</p>`).join('');
    $('question').textContent = trial.question;
    const yesLeft = Math.random() < 0.5;
    setChoice($('choiceLeft'), yesLeft ? 'YES' : 'NO');
    setChoice($('choiceRight'), yesLeft ? 'NO' : 'YES');
    ctx.accepting = true;
    setChoicesEnabled(true);
    updateStats();
    startTimer();
  }

  function showTask() {
    document.querySelector('.app').classList.add('is-training');
    $('setup').hidden = true;
    $('summary').hidden = true;
    $('task').hidden = false;
  }

  function showSetup() {
    document.querySelector('.app').classList.remove('is-training');
    clearTimers();
    ctx = null;
    hideFeedback();
    setChoicesEnabled(false);
    $('summary').hidden = true;
    $('task').hidden = true;
    $('setup').hidden = false;
    updateStats();
    renderHistory();
  }

  function showSummary(title, bodyHtml, nextLabel, nextAction, homeLabel, homeAction) {
    document.querySelector('.app').classList.remove('is-training');
    clearTimers();
    if (ctx) {
      ctx.accepting = false;
      setChoicesEnabled(false);
    }
    hideFeedback();
    $('setup').hidden = true;
    $('task').hidden = true;
    $('summary').hidden = false;
    $('summaryTitle').textContent = title;
    $('summaryBody').innerHTML = bodyHtml;
    const next = $('next');
    const home = $('home');
    if (nextLabel && nextAction) {
      next.textContent = nextLabel;
      next.hidden = false;
      next.onclick = nextAction;
    } else {
      next.hidden = true;
      next.onclick = null;
    }
    if (homeLabel && homeAction) {
      home.textContent = homeLabel;
      home.hidden = false;
      home.onclick = homeAction;
    } else {
      home.hidden = true;
      home.onclick = null;
    }
  }

  function renderTrainingTrial() {
    ctx.trial = generateTrial(store.stage, Math.random, usedWords);
    saveStore();
    const title = t(`Entrenamiento · Etapa ${store.stage}`, `Treinamento · Etapa ${store.stage}`, `Training · Stage ${store.stage}`);
    const label = t(
      `Racha de aciertos: ${ctx.session.streak}/${PASS_STREAK} (16 seguidos para pasar a la prueba)`,
      `Sequência de acertos: ${ctx.session.streak}/${PASS_STREAK} (16 seguidos para passar à prova)`,
      `Correct streak: ${ctx.session.streak}/${PASS_STREAK} (16 in a row to move on to the test)`
    );
    renderTrial(ctx.trial, title, PASS_STREAK, ctx.session.streak, label);
  }

  function renderTestTrial() {
    const trial = ctx.testTrials[ctx.session.testIndex];
    const title = t(
      `Prueba · Etapa ${store.stage} · Ensayo ${ctx.session.testIndex + 1}/${TEST_TRIALS}`,
      `Prova · Etapa ${store.stage} · Ensaio ${ctx.session.testIndex + 1}/${TEST_TRIALS}`,
      `Test · Stage ${store.stage} · Trial ${ctx.session.testIndex + 1}/${TEST_TRIALS}`
    );
    const label = t(
      `Prueba sin retroalimentación: ${ctx.session.testIndex}/${TEST_TRIALS} respondidos (se exigen los 16 correctos)`,
      `Prova sem feedback: ${ctx.session.testIndex}/${TEST_TRIALS} respondidos (são exigidos os 16 corretos)`,
      `Test without feedback: ${ctx.session.testIndex}/${TEST_TRIALS} answered (all 16 must be correct)`
    );
    renderTrial(trial, title, TEST_TRIALS, ctx.session.testIndex, label);
  }

  function renderAssessmentTrial() {
    const trial = ctx.assessmentTrials[ctx.assessIndex];
    const title = t(
      `Evaluación RAI · Ítem ${ctx.assessIndex + 1}/${ASSESSMENT_TOTAL}`,
      `Avaliação RAI · Item ${ctx.assessIndex + 1}/${ASSESSMENT_TOTAL}`,
      `RAI Assessment · Item ${ctx.assessIndex + 1}/${ASSESSMENT_TOTAL}`
    );
    const label = t(
      `Un ensayo por cada una de las 55 etapas, sin retroalimentación: ${ctx.assessIndex}/${ASSESSMENT_TOTAL}`,
      `Um ensaio por cada uma das 55 etapas, sem feedback: ${ctx.assessIndex}/${ASSESSMENT_TOTAL}`,
      `One trial for each of the 55 stages, without feedback: ${ctx.assessIndex}/${ASSESSMENT_TOTAL}`
    );
    renderTrial(trial, title, ASSESSMENT_TOTAL, ctx.assessIndex, label);
  }

  function beginTraining() {
    ctx = {
      mode: 'training',
      session: newSession(store.stage),
      trial: null,
      testTrials: null,
      accepting: false,
      timerId: null,
      feedbackId: null,
      limitMs: readTimeLimit(),
      deadline: 0,
    };
    hideFeedback();
    showTask();
    renderTrainingTrial();
  }

  function startTrainingSession() {
    syncDay();
    if (store.completedAll) {
      showSummary(
        t('Entrenamiento completado', 'Treinamento concluído', 'Training completed'),
        t(
          `<p>Has superado las ${STAGE_COUNT} etapas de SMART. Puedes reiniciar el progreso desde la pantalla inicial.</p>`,
          `<p>Você superou as ${STAGE_COUNT} etapas do SMART. Pode reiniciar o progresso na tela inicial.</p>`,
          `<p>You have passed all ${STAGE_COUNT} SMART stages. You can reset your progress from the start screen.</p>`
        ),
        t('Volver al inicio', 'Voltar ao início', 'Back to home'),
        showSetup,
        null,
        null
      );
      return;
    }
    if (store.stagesToday >= MAX_STAGES_PER_DAY) {
      showSummary(
        t('Límite diario alcanzado', 'Limite diário atingido', 'Daily limit reached'),
        t(
          `<p>Ya has superado ${MAX_STAGES_PER_DAY} etapas nuevas hoy. El estudio limita a 5 etapas nuevas por día para favorecer la consolidación; vuelve mañana.</p>`,
          `<p>Você já superou ${MAX_STAGES_PER_DAY} etapas novas hoje. O estudo limita a 5 etapas novas por dia para favorecer a consolidação; volte amanhã.</p>`,
          `<p>You have already passed ${MAX_STAGES_PER_DAY} new stages today. The study limits you to 5 new stages per day to support consolidation; come back tomorrow.</p>`
        ),
        t('Volver al inicio', 'Voltar ao início', 'Back to home'),
        showSetup,
        null,
        null
      );
      return;
    }
    sessionStats = freshSessionStats();
    beginTraining();
  }

  function finishTestPassed() {
    const passedStage = store.stage;
    const result = passStage({
      stage: store.stage,
      stagesToday: store.stagesToday,
      points: store.points,
    });
    store.stage = result.stage;
    store.stagesToday = result.stagesToday;
    store.points = result.points;
    if (result.finishedAll) store.completedAll = true;
    sessionStats.stagesPassed += 1;
    sessionStats.pointsEarned += result.tickets;
    saveStore();
    updateStats();

    if (result.finishedAll) {
      endSession();
      showSummary(
        t('¡Entrenamiento completado!', 'Treinamento concluído!', 'Training completed!'),
        t(
          `<p>Has superado la etapa ${passedStage} y completado las ${STAGE_COUNT} etapas de SMART.</p><p>Puntos totales: <strong>${store.points}</strong>.</p>`,
          `<p>Você superou a etapa ${passedStage} e concluiu as ${STAGE_COUNT} etapas do SMART.</p><p>Pontos totais: <strong>${store.points}</strong>.</p>`,
          `<p>You have passed stage ${passedStage} and completed all ${STAGE_COUNT} SMART stages.</p><p>Total points: <strong>${store.points}</strong>.</p>`
        ),
        t('Volver al inicio', 'Voltar ao início', 'Back to home'),
        showSetup,
        null,
        null
      );
      return;
    }

    if (result.dailyCapReached) {
      endSession();
      showSummary(
        t('Límite diario alcanzado', 'Limite diário atingido', 'Daily limit reached'),
        t(
          `<p>Etapa ${passedStage} superada. Has ganado <strong>${result.tickets}</strong> ${result.tickets === 1 ? 'punto' : 'puntos'}.</p><p>Has completado las ${MAX_STAGES_PER_DAY} etapas nuevas permitidas por día. El progreso queda guardado; vuelve mañana para continuar con la etapa <strong>${store.stage}</strong>.</p>`,
          `<p>Etapa ${passedStage} superada. Você ganhou <strong>${result.tickets}</strong> ${result.tickets === 1 ? 'ponto' : 'pontos'}.</p><p>Você concluiu as ${MAX_STAGES_PER_DAY} etapas novas permitidas por dia. O progresso fica salvo; volte amanhã para continuar na etapa <strong>${store.stage}</strong>.</p>`,
          `<p>Stage ${passedStage} passed. You earned <strong>${result.tickets}</strong> ${result.tickets === 1 ? 'point' : 'points'}.</p><p>You have completed the ${MAX_STAGES_PER_DAY} new stages allowed per day. Your progress is saved; come back tomorrow to continue with stage <strong>${store.stage}</strong>.</p>`
        ),
        t('Volver al inicio', 'Voltar ao início', 'Back to home'),
        showSetup,
        null,
        null
      );
      return;
    }

    showSummary(
      t(`Etapa ${passedStage} superada`, `Etapa ${passedStage} superada`, `Stage ${passedStage} passed`),
      t(
        `<p>Prueba de ${TEST_TRIALS} ensayos superada. Has ganado <strong>${result.tickets}</strong> ${result.tickets === 1 ? 'punto' : 'puntos'}.</p><p>Próxima etapa: <strong>${store.stage}</strong>. Etapas nuevas hoy: ${store.stagesToday}/${MAX_STAGES_PER_DAY}. Puntos totales: ${store.points}.</p>`,
        `<p>Prova de ${TEST_TRIALS} ensaios superada. Você ganhou <strong>${result.tickets}</strong> ${result.tickets === 1 ? 'ponto' : 'pontos'}.</p><p>Próxima etapa: <strong>${store.stage}</strong>. Etapas novas hoje: ${store.stagesToday}/${MAX_STAGES_PER_DAY}. Pontos totais: ${store.points}.</p>`,
        `<p>Test of ${TEST_TRIALS} trials passed. You earned <strong>${result.tickets}</strong> ${result.tickets === 1 ? 'point' : 'points'}.</p><p>Next stage: <strong>${store.stage}</strong>. New stages today: ${store.stagesToday}/${MAX_STAGES_PER_DAY}. Total points: ${store.points}.</p>`
      ),
      t(`Continuar con la etapa ${store.stage}`, `Continuar com a etapa ${store.stage}`, `Continue with stage ${store.stage}`),
      () => beginTraining(),
      t('Terminar sesión', 'Encerrar sessão', 'Finish session'),
      () => {
        endSession();
        showSetup();
      }
    );
  }

  function finishTestFailed() {
    sessionStats.testsFailed += 1;
    showSummary(
      t('Prueba no superada', 'Prova não superada', 'Test not passed'),
      t(
        `<p>La prueba exige acertar los ${TEST_TRIALS} ensayos. Vuelves al entrenamiento de la etapa <strong>${store.stage}</strong> con la racha reiniciada.</p>`,
        `<p>A prova exige acertar os ${TEST_TRIALS} ensaios. Você volta ao treinamento da etapa <strong>${store.stage}</strong> com a sequência reiniciada.</p>`,
        `<p>The test requires all ${TEST_TRIALS} trials to be correct. You return to training stage <strong>${store.stage}</strong> with the streak reset.</p>`
      ),
      t('Reintentar entrenamiento', 'Tentar treinamento novamente', 'Retry training'),
      () => beginTraining(),
      t('Terminar sesión', 'Encerrar sessão', 'Finish session'),
      () => {
        endSession();
        showSetup();
      }
    );
  }

  function handleTrainingAnswer(correct) {
    const before = ctx.session.phase;
    const { state, event } = applyAnswer(ctx.session, correct);
    ctx.session = state;
    updateStats();

    if (before === 'training') {
      showFeedback(correct);
      setChoicesEnabled(false);
      ctx.accepting = false;
      if (correct) playCorrectBeep();
      ctx.feedbackId = setTimeout(() => {
        ctx.feedbackId = null;
        hideFeedback();
        if (event === 'test-start') {
          ctx.testTrials = generateBlock(store.stage, TEST_TRIALS, Math.random, usedWords);
          saveStore();
          renderTestTrial();
        } else {
          renderTrainingTrial();
        }
      }, FEEDBACK_MS);
      return;
    }

    // Test phase: no corrective feedback.
    setChoicesEnabled(false);
    ctx.accepting = false;
    if (event === 'passed') {
      finishTestPassed();
    } else if (event === 'failed') {
      finishTestFailed();
    } else {
      renderTestTrial();
    }
  }

  function finishAssessment() {
    const correct = ctx.correct;
    const total = ASSESSMENT_TOTAL;
    const accuracy = correct / total;
    store.assessments.push({
      date: new Date().toISOString(),
      correct,
      total,
      accuracy,
      minutes: Math.max(1, Math.round((Date.now() - ctx.started) / 60000)),
    });
    saveStore();
    ctx = null;
    showSummary(
      t('Evaluación RAI completada', 'Avaliação RAI concluída', 'RAI assessment completed'),
      t(
        `<p>Aciertos: <strong>${correct}/${total}</strong> (${(accuracy * 100).toFixed(1)}%).</p><p>La evaluación no otorga puntos ni modifica tu etapa de entrenamiento; el resultado queda en el historial.</p>`,
        `<p>Acertos: <strong>${correct}/${total}</strong> (${(accuracy * 100).toFixed(1)}%).</p><p>A avaliação não dá pontos nem altera sua etapa de treinamento; o resultado fica no histórico.</p>`,
        `<p>Correct: <strong>${correct}/${total}</strong> (${(accuracy * 100).toFixed(1)}%).</p><p>The assessment awards no points and does not change your training stage; the result is kept in the history.</p>`
      ),
      t('Volver al inicio', 'Voltar ao início', 'Back to home'),
      showSetup,
      null,
      null
    );
  }

  function handleAssessmentAnswer(correct) {
    if (correct) ctx.correct += 1;
    ctx.assessIndex += 1;
    updateStats();
    if (ctx.assessIndex >= ASSESSMENT_TOTAL) {
      finishAssessment();
    } else {
      renderAssessmentTrial();
    }
  }

  function submitAnswer(answer) {
    if (!ctx || !ctx.accepting) return;
    if (ctx.mode !== 'assessment' && ctx.session.phase !== 'training' && ctx.session.phase !== 'test') return;
    ctx.accepting = false;
    stopTimer();
    const trial = currentTrial();
    if (!trial) return;
    const correct = answer !== null && answer === trial.expected;
    if (ctx.mode === 'training') {
      sessionStats.trials += 1;
      if (correct) sessionStats.correct += 1;
      handleTrainingAnswer(correct);
    } else {
      handleAssessmentAnswer(correct);
    }
  }

  function startAssessment() {
    syncDay();
    ctx = {
      mode: 'assessment',
      assessmentTrials: generateAssessment(Math.random, usedWords),
      assessIndex: 0,
      correct: 0,
      accepting: false,
      timerId: null,
      feedbackId: null,
      limitMs: readTimeLimit(),
      deadline: 0,
      started: Date.now(),
    };
    saveStore();
    hideFeedback();
    showTask();
    renderAssessmentTrial();
  }

  function abortTask() {
    if (!ctx) return;
    const mode = ctx.mode;
    clearTimers();
    hideFeedback();
    setChoicesEnabled(false);
    ctx.accepting = false;
    if (mode === 'training') endSession();
    ctx = null;
    showSetup();
  }

  function resetProgress() {
    if (!global.confirm(t('¿Borrar la etapa, los puntos, el historial y las palabras usadas?', 'Apagar a etapa, os pontos, o histórico e as palavras usadas?', 'Delete the stage, points, history and used words?'))) return;
    clearTimers();
    try {
      localStorage.removeItem(STORE_KEY);
    } catch (_) {}
    store = freshStore();
    usedWords = new Set();
    saveStore();
    showSetup();
  }

  function init() {
    store = loadStore();
    usedWords = new Set(store.usedWords);
    syncDay();

    $('start').addEventListener('click', () => {
      const mode = $('mode').value;
      readTimeLimit();
      if (mode === 'assessment') startAssessment();
      else startTrainingSession();
    });
    $('abort').addEventListener('click', abortTask);
    $('reset').addEventListener('click', resetProgress);
    $('choiceLeft').addEventListener('click', (event) => submitAnswer(event.currentTarget.dataset.answer));
    $('choiceRight').addEventListener('click', (event) => submitAnswer(event.currentTarget.dataset.answer));
    $('mode').addEventListener('change', renderHistory);
    $('timeLimit').addEventListener('change', readTimeLimit);

    showSetup();
  }

  init();
})(typeof window !== 'undefined' ? window : globalThis);
