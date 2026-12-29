// Offline checks against the release. Inject time control only in a test copy,
// so physics, map generation, rewards and save logic stay identical to play.
const fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
process.chdir(path.resolve(__dirname, '..'));
const lab = '.impeccable/verify-'+process.pid+'.html';
fs.mkdirSync('.impeccable',{recursive:true});
process.on('exit',()=>fs.rmSync(lab,{force:true}));
const hook = `
window.check = {
  drive(n) {
    startLevel(n); botOn = true;
    let buttons = 0, guard = 0;
    while (state === 'playing' && guard++ < 30000) {
      if (pulseCooldown <= 0 && elapsed > 1 && elapsed % 1 < .1) { gravityPulse(); buttons++; }
      botDrive(); updatePlaying(1 / 60); updateFalling(1 / 60); swirlTime += 1 / 60;
    }
    return { n, state, buttons, time: +elapsed.toFixed(2), left: +timeLeft.toFixed(1), star: save.stars[n] || 0,
      r: +hole.rTarget.toFixed(2), goal: levelInfo.goal, timeLimit: levelInfo.time, objects: objects.length,
      cameraType: camera.type, fov: +camera.fov.toFixed(1), crowd: humans.length, arenaN: levelInfo.N };
  },
  starFor(n, mode) {
    startLevel(n);
    const par = LEVELS[n - 1].par;
    elapsed = mode === 'p3' ? par - 0.05 : mode === 'p2' ? par * 1.2 : par * 1.5;
    timeLeft = LEVELS[n - 1].time - elapsed;
    onLevelWon();
    return save.stars[n] || 0;
  },
  view() { return { view: viewMode, yaw: +yaw.toFixed(3), pitch: +camPitch.toFixed(3), fov: +camera.fov.toFixed(1) }; },
  level(n) { return { par: LEVELS[n - 1].par, time: LEVELS[n - 1].time, goal: LEVELS[n - 1].goal }; },
  finishSoon() { queuedConfirm = true; return state; },
  timeout(n) { startLevel(n); timeLeft = .005; updatePlaying(.01); return state; },
  dailyTimeout() { startDaily(); timeLeft = .005; updatePlaying(.01); return state; },
  dailyInfo() { return { mode, daily: !!curCfg.daily, seed: curCfg.seed }; },
  rush() {
    startRush(); botOn = true;
    const start = { ...save.stars };
    let ticks = 0;
    while (state === 'playing' && ticks++ < 20000) {
      if (pulseCooldown <= 0) gravityPulse();
      botDrive(); updatePlaying(1 / 60); updateFalling(1 / 60);
    }
    return { ticks, state, round, timeLeft: +timeLeft.toFixed(2), score, totalEaten, maxChain, best: save.rushBest,
      stable: JSON.stringify(start) === JSON.stringify(save.stars) };
  },
  taxi() {
    startRush();
    const o = objects.find(o => o.type === 'taxi'); const old = timeLeft;
    swallow(o, objects.indexOf(o)); const cab = timeLeft - old;
    for (let i = 1; i < 8; i++) { const item = objects.find(o => o.type !== 'taxi' && o.r < .55); swallow(item, objects.indexOf(item)); }
    return { cab, chain: +(timeLeft - old - cab).toFixed(2) };
  },
  rivalDrive(opts) {
    startRival(opts); botOn = true;
    let guard = 0;
    const N = levelInfo.N, goal = levelInfo.goal, timeLimit = levelInfo.time, players = rivalCfg.count + 1;
    while (state === 'playing' && guard++ < 40000) {
      if (pulseCooldown <= 0 && elapsed > 1 && elapsed % 1 < .1) gravityPulse();
      botDrive(); updatePlaying(1 / 60); updateFalling(1 / 60); swirlTime += 1 / 60;
    }
    return { N, goal, timeLimit, players, state, elapsed: +elapsed.toFixed(1), left: +timeLeft.toFixed(1), score, totalEaten,
      resolved: rivalResolved, rivalCount: rivals.length, runXp, rows: document.querySelectorAll('#standings .standing').length,
      objectsLeft: objects.length, fmt: rivalCfg.format, diff: rivalCfg.difficulty, count: rivalCfg.count };
  },
  crowdChase(n) {
    startLevel(n); botOn = false; let guard = 0;
    while (state === 'playing' && guard++ < 6000) {
      let target = null, bd = 1e9;
      for (const h of humans) if (['walk', 'panic', 'return'].includes(h.state)) {
        const d = Math.hypot(h.x - hole.x, h.z - hole.z); if (d < bd) { bd = d; target = h; }
      }
      if (target) { const d = bd || 1; input.x = (target.x - hole.x) / d; input.y = (target.z - hole.z) / d; } else { input.x = input.y = 0; }
      updatePlaying(1 / 60); updateFalling(1 / 60); updateCrowd(1 / 60); swirlTime += 1 / 60;
    }
    const states = {};
    for (const h of humans) states[h.state] = (states[h.state] || 0) + 1;
    return { state, elapsed: +elapsed.toFixed(1), crowdPanics, crowd: humans.length, states, bubbles: document.querySelectorAll('.screamBubble').length };
  },
  audio() {
    unlockAudio(); sfx.scream(.05, 0, 1); sfx.horn(.03, 0); sfx.levelUp(2); sfx.story(); sfx.pulse(); sfx.tumble(); sfx.xpTick();
    return { ctx: actx ? actx.state : null };
  },
  profile() {
    const p = profileFromXp(save.xp || 0);
    return { xp: save.xp || 0, level: p.level, rank: rankForLevel(p.level).name, skins: unlockedSkins(p.level).map(s => s.id),
      stories: totalStoriesUnlocked(), chapters: TOTAL_STORY_CHAPTERS };
  }
};`;
fs.writeFileSync(lab, fs.readFileSync('index.html', 'utf8').replace('// TEST_HOOK', () => hook));
(async () => {
  const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-swiftshader'] });
  let errors = [];
  const page = async (url, opts = {}) => {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true, ...opts });
    p.on('pageerror', e => { console.error('PAGEERROR', e); errors.push(e.message); });
    p.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
    p.on('console', m => { if (m.type() === 'error') { console.error('CONSOLE', m.text().slice(0, 500)); errors.push(m.text()); } });
    await p.goto(url);
    return p;
  };
  const labUrl = pathToFileURL(path.resolve(lab)).href, fileUrl = pathToFileURL(path.resolve('index.html')).href;
  const waitFrames = (p, n = 2) => p.evaluate(n => new Promise(r => { function next() { if (--n <= 0) r(); else requestAnimationFrame(next); } requestAnimationFrame(next); }), n);
  try {
    /* ---------- main progression, campaign, rush, UI flows ---------- */
    const p = await page(labUrl);
    await p.evaluate(() => { __HC.save.muted = true; __HC.save.rumble = false; });
    const home = await p.evaluate(() => ({
      title: document.title, menu: Array.from(document.querySelectorAll('#mainMenu .choice span')).map(e => e.textContent),
      info: __HC.info, prof: check.profile()
    }));
    assert.equal(home.info.cameraType, 'PerspectiveCamera');
    assert.equal(home.info.levelCount, 200);
    assert.equal(home.info.worldCount, 25);
    assert.deepEqual(home.menu, ['Play campaign', 'Chaos Mode', 'Daily Challenge', 'Rival Arena', 'Score Rush', 'City Below', 'Level select', 'Story Journal', 'How to play', 'Settings']);
    assert.equal(home.info.view, '2.5d');
    console.log('Home', home.menu.join(' | '), '· view', home.info.view);

    // Audio hooks and real-time crowd behaviour
    console.log('Audio', await p.evaluate(() => check.audio()));
    const crowd = await p.evaluate(() => check.crowdChase(1));
    console.log('Crowd', crowd);
    assert(crowd.crowd >= 18 && crowd.crowdPanics > 0, 'citizens should panic and tumble');
    await p.evaluate(() => __HC.goHome());

    // Level 1 clear: XP, unlock, result panel, new style notification
    const first = await p.evaluate(() => check.drive(1));
    assert.equal(first.star, 3); assert(first.cameraType === 'PerspectiveCamera');
    await p.waitForFunction(() => __HC.info.state === 'won', null, { timeout: 8000 });
    const won1 = await p.evaluate(() => ({ head: document.getElementById('heading').textContent, body: document.getElementById('contents').innerText,
      xp: __HC.save.xp, level: __HC.info.level, prof: check.profile(), next: document.querySelector('#nextBtn span').textContent }));
    assert.equal(won1.head, 'Level clear');
    assert.equal(await p.locator('#challengeWorldBoss').count(), 0);
    assert(won1.level >= 2 && won1.prof.skins.includes('solar'), 'first clear unlocks Solar Gold');
    assert(won1.body.includes('XP THIS RUN'));
    console.log('Level 1', { xp: won1.xp, level: won1.level, rank: won1.prof.rank, next: won1.next });
    await p.click('#nextBtn');
    assert.equal(await p.evaluate(() => __HC.info.state), 'playing');
    assert.equal(await p.evaluate(() => __HC.info.currentLevel), 2);
    await p.evaluate(() => __HC.goHome());

    // Play all 200 levels with the greedy pulse bot
    const t0 = Date.now();
    const all = await p.evaluate(() => { const out = []; for (let n = 1; n <= 200; n++) out.push(check.drive(n)); return out; });
    console.log('Campaign 200 levels in', ((Date.now() - t0) / 1000).toFixed(1) + 's');
    const failed = all.filter(x => !x.star);
    console.log('Campaign failures', failed.length, failed.slice(0, 5).map(x => x.n + ':' + x.r + '/' + x.goal));
    assert.equal(failed.length, 0);
    assert(all.every(x => x.cameraType === 'PerspectiveCamera' && x.crowd >= 18 && x.time <= x.timeLimit + .2));
    const newLevels = all.filter(x => x.n > 50);
    assert(newLevels.every(x => x.arenaN === 5 || x.arenaN === 6));
    assert.equal(newLevels.filter(x => x.arenaN === 6).length, 130, 'levels 71-200 use 6x6 cities');
    console.log('New-world samples', newLevels.filter((_, i) => i % 30 === 0).map(x => `${x.n}:N${x.arenaN}:${x.r}m/${x.goal}m`).join(' '));
    await p.waitForFunction(() => __HC.info.state === 'won', null, { timeout: 8000 });
    const end = await p.evaluate(() => ({ head: document.getElementById('heading').textContent, body: document.getElementById('contents').innerText,
      next: document.querySelector('#nextBtn span').textContent, stars: Object.keys(__HC.save.stars).length, unlocked: __HC.save.unlocked,
      prof: check.profile(), nodes: document.querySelectorAll('.stage').length }));
    assert.equal(end.head, 'Heart of the Hum');
    assert.equal(end.next, 'Level select');
    assert.match(await p.locator('#challengeWorldBoss').textContent(), /The First Hole/);
    assert.equal(end.stars, 200); assert.equal(end.unlocked, 200);
    assert.equal(end.prof.stories, 75); assert.equal(end.prof.chapters, 75);
    assert(end.body.includes('600') && end.prof.level >= 40, 'campaign completion reward text and deep XP progression');
    console.log('Campaign complete', { level: end.prof.level, rank: end.prof.rank, xp: end.prof.xp, stories: end.prof.stories, skins: end.prof.skins.length });
    await p.click('#nextBtn');
    await p.waitForFunction(() => __HC.info.state === 'levels');
    assert.equal(await p.locator('.stage').count(), 10);
    assert.equal(await p.locator('#worldTitle').textContent(), 'The Nexus');
    await p.evaluate(() => __HC.goHome(0));

    // The original five-level worlds also link directly to their own boss.
    await p.evaluate(() => check.drive(5));
    await p.waitForFunction(() => __HC.info.state === 'won');
    await p.click('#challengeWorldBoss');
    assert.equal(await p.locator('.bossSwitch strong').textContent(), 'Haywire');
    await p.evaluate(() => __HC.goHome(0));

    // Par-based star thresholds: 3★ at/below par, 2★ within +33%, else 1★
    await p.evaluate(() => { __HC.save.stars = {}; });
    const stars = await p.evaluate(() => [['p1', 1], ['p2', 2], ['p3', 3], ['p3', 4]].map(([m, n]) => check.starFor(n, m)));
    assert.deepEqual(stars, [1, 2, 3, 3]);
    console.log('Par stars', stars, 'L1', await p.evaluate(() => check.level(1)));
    await p.evaluate(() => __HC.goHome(0));

    // Time-up path and immediate retry
    await p.evaluate(() => check.timeout(3));
    await p.waitForFunction(() => __HC.info.state === 'lost', null, { timeout: 8000 });
    assert((await p.locator('#contents').innerText()).includes('XP THIS RUN'));
    await p.click('#retryBtn');
    assert.equal(await p.evaluate(() => __HC.info.state), 'playing');
    assert.equal(await p.evaluate(() => __HC.info.currentLevel), 3);
    await p.evaluate(() => __HC.goHome());

    // Daily Challenge: seeded run, streak persists, report shows daily line
    const dailyRun = await p.evaluate(() => { const st = check.dailyTimeout(); return { st, ...check.dailyInfo() }; });
    assert(dailyRun.mode === 'rush' && dailyRun.daily && dailyRun.seed > 0);
    await p.waitForFunction(() => __HC.info.state === 'report', null, { timeout: 8000 });
    const daily = await p.evaluate(() => ({ streak: __HC.save.dailyStreak, last: __HC.save.dailyLast, head: document.getElementById('heading').textContent, body: document.getElementById('contents').innerText }));
    assert(daily.head === 'Daily Challenge' && daily.streak >= 1 && daily.body.includes('Daily streak'));
    console.log('Daily', daily.head, 'streak', daily.streak, 'seed', dailyRun.seed);
    await p.evaluate(() => __HC.startRush());
    assert.equal(await p.evaluate(() => check.dailyInfo().daily), false, 'leaving a daily run clears its seed');
    await p.reload();
    assert.equal(await p.evaluate(() => __HC.save.dailyLast), daily.last, 'daily date persists across reload');
    assert.equal(await p.evaluate(() => __HC.save.dailyStreak), daily.streak);
    await p.evaluate(() => __HC.goHome(0));

    // Score Rush: cab bonus, chain bonus, rounds, record persistence
    const av = await p.evaluate(() => check.taxi());
    console.log('Time bonuses', av);
    assert.deepEqual(av, { cab: 2, chain: 1 });
    const run = await p.evaluate(() => check.rush());
    console.log('Rush', run);
    assert(run.stable && run.best === run.score && run.round > 1 && run.timeLeft === 0);
    await p.waitForFunction(() => __HC.info.state === 'report', null, { timeout: 8000 });
    await p.click('#rushRetry');
    assert.equal(await p.evaluate(() => __HC.info.score), 0);
    await p.evaluate(() => __HC.goHome(2));

    // Rival Arena: sizes grow with player count; all formats end cleanly
    console.log('Rivals', await p.evaluate(() => check.rivalDrive({ count: 1, format: 'race', difficulty: 'pro' })));
    await p.waitForFunction(() => __HC.info.state === 'report', null, { timeout: 8000 });
    assert(['Arena champion', 'Podium finish', 'Defeated'].includes(await p.locator('#heading').textContent()));
    assert.equal(await p.locator('.resRow').count(), 2);
    await p.evaluate(() => __HC.goHome(1));

    // Rival setup via keyboard before the format loop
    await p.evaluate(() => __HC.setRivalCfg({ count: 3, format: 'race', difficulty: 'pro' }));
    await p.click('#rivalBtn');
    await p.waitForFunction(() => __HC.info.state === 'rivalSetup');
    assert.equal(await p.locator('#actions .choice').count(), 5);
    assert((await p.locator('#contents').innerText()).includes('3 rivals + you'));
    // Cycle rivals 3 -> 4 -> 5 -> 6 -> 7 using keyboard right, checking the map contract
    for (let i = 0; i < 4; i++) { await p.keyboard.press('ArrowRight'); await waitFrames(p, 2); }
    let setup = await p.evaluate(() => ({ cfg: __HC.info.rivalCfg, body: document.getElementById('contents').innerText, value: document.querySelector('#rivalCount em').innerText }));
    assert.equal(setup.cfg.count, 7); assert(setup.body.includes('8') && setup.body.includes('6×6'));
    console.log('Setup 8 players', setup.value.replace(/\s+/g, ' '));
    // Cycle format and difficulty too
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowRight');
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowRight');
    setup = await p.evaluate(() => __HC.info.rivalCfg);
    assert.equal(setup.format, 'feast'); assert.equal(setup.difficulty, 'legend');
    await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowUp');
    await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft');
    assert.equal(await p.evaluate(() => __HC.info.rivalCfg.count), 3);

    // The three arena formats and the 3/4/5/6-block sizes
    const mapSizes = {};
    for (const opts of [
      { count: 1, format: 'race', difficulty: 'pro' },
      { count: 3, format: 'feast', difficulty: 'rookie' },
      { count: 5, format: 'score', difficulty: 'pro' },
      { count: 7, format: 'race', difficulty: 'legend' }
    ]) {
      const r = await p.evaluate(o => check.rivalDrive(o), opts);
      mapSizes[r.players] = r.N;
      console.log('Arena', opts.format, r.players + 'p', 'N=' + r.N, r.elapsed + 's', 'resolved=' + r.resolved, 'rows=' + r.rows);
      await p.waitForFunction(() => __HC.info.state === 'report', null, { timeout: 8000 });
      assert(r.resolved && r.rows === r.players && r.rivalCount === opts.count);
      const body = await p.locator('#contents').innerText();
      assert(body.includes('wells') && (body.includes('XP this match') || body.includes('First Goal') || body.includes('Most Eaten') || body.includes('Top Score')));
      await p.evaluate(() => __HC.goHome(1));
    }
    assert.deepEqual(mapSizes, { 2: 3, 4: 4, 6: 5, 8: 6 });
    console.log('Arena sizes by players', mapSizes);
    assert.equal(await p.evaluate(() => __HC.save.rivalsPlayed), 5);

    // Persistence
    await p.reload();
    const persisted = await p.evaluate(() => ({ rushBest: __HC.save.rushBest, unlocked: __HC.save.unlocked, xp: __HC.save.xp, rivalCount: __HC.save.rivalCount, format: __HC.save.rivalFormat, difficulty: __HC.save.rivalDifficulty, storySeen: !!__HC.save.storySeen[10] }));
    assert.equal(persisted.rushBest, run.score);
    assert.equal(persisted.unlocked, 200);
    assert(persisted.xp > 1000 && persisted.rivalCount === 7 && persisted.format === 'race' && persisted.difficulty === 'legend');
    console.log('Persisted', persisted);
    await p.close();

    /* ---------- old save migration, gamepad, rival settings ---------- */
    const c = await page(labUrl);
    await c.addInitScript(() => {
      if (!localStorage.getItem('holecity_save_v2')) localStorage.setItem('holecity_save_v2', JSON.stringify({ unlocked: 8, stars: { 1: 3, 2: 2 }, best: { 1: 500 }, muted: true }));
      window.pad = { connected: true, index: 0, id: 'DualSense Wireless Controller', mapping: 'standard', buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0] };
      Object.defineProperty(navigator, 'getGamepads', { value: () => window.pad ? [window.pad] : [] });
    });
    await c.goto(labUrl);
    await waitFrames(c, 3);
    const old = await c.evaluate(() => ({ unlocked: __HC.save.unlocked, star2: __HC.save.stars[2], best1: __HC.save.best[1], xp: __HC.save.xp, level: __HC.info.level }));
    assert.equal(old.unlocked, 8); assert.equal(old.star2, 2); assert.equal(old.best1, 500); assert.equal(old.xp, 225);
    console.log('Old save migrated', old);
    const push = async i => {
      await c.evaluate(i => { window.pad.buttons[i].pressed = true; }, i); await waitFrames(c, 2);
      await c.evaluate(i => { window.pad.buttons[i].pressed = false; }, i); await waitFrames(c, 2);
    };
    const slide = async (x, y = 0) => {
      await c.evaluate(([x, y]) => { window.pad.axes = [x, y]; }, [x, y]); await waitFrames(c, 3);
      await c.evaluate(() => { window.pad.axes = [0, 0]; }); await waitFrames(c, 2);
    };
    // Home: down x3 -> Rival Arena, A -> setup
    await push(13); await push(13); await push(13); await push(0);
    assert.equal(await c.evaluate(() => __HC.info.state), 'rivalSetup');
    await slide(1); // 3 -> 4 rivals
    assert.equal(await c.evaluate(() => __HC.info.rivalCfg.count), 4);
    const setupBody = await c.locator('#contents').innerText();
    assert(setupBody.includes('5') && setupBody.includes('5×5'));
    await push(13); await slide(1); // format race -> feast
    assert.equal(await c.evaluate(() => __HC.info.rivalCfg.format), 'feast');
    await push(13); await push(13); await push(0); // start match
    assert.equal(await c.evaluate(() => __HC.info.state), 'playing');
    assert.equal(await c.evaluate(() => __HC.info.mode), 'rival');
    assert.equal(await c.evaluate(() => __HC.info.arenaN), 5);
    const h0 = await c.evaluate(() => __HC.info.hole);
    await c.evaluate(() => { window.pad.axes = [1, 0]; }); await waitFrames(c, 12); await c.evaluate(() => { window.pad.axes = [0, 0]; });
    const h1 = await c.evaluate(() => __HC.info.hole);
    assert(h1.x > h0.x + .2 && h1.z < h0.z - .2, 'pad moves the hole in camera space');
    await push(9); assert.equal(await c.evaluate(() => __HC.info.state), 'paused');
    const t = await c.evaluate(() => __HC.info.timeLeft); await waitFrames(c, 7);
    assert.equal(await c.evaluate(() => __HC.info.timeLeft), t);
    await push(9); assert.equal(await c.evaluate(() => __HC.info.state), 'playing');
    await push(9); await push(13); await push(13); await push(13); await push(0);
    assert.equal(await c.evaluate(() => __HC.info.state), 'settings');
    await push(13); // View -> Graphics
    await slide(1); // Quality Auto -> Cinematic
    assert.equal(await c.evaluate(() => __HC.save.quality), 'Cinematic');
    await push(1); // back to pause
    assert.equal(await c.evaluate(() => __HC.info.state), 'paused');
    await push(9); assert.equal(await c.evaluate(() => __HC.info.state), 'playing');
    await c.evaluate(() => { window.pad = null; }); await waitFrames(c, 3);
    assert.equal(await c.evaluate(() => __HC.info.state), 'paused');
    await c.click('#pauseHomeBtn'); assert.equal(await c.evaluate(() => __HC.info.state), 'home');
    await c.reload(); await waitFrames(c, 3);
    const savedAgain = await c.evaluate(() => ({ quality: __HC.save.quality, rivalCount: __HC.save.rivalCount, format: __HC.save.rivalFormat }));
    assert.deepEqual(savedAgain, { quality: 'Cinematic', rivalCount: 4, format: 'feast' });
    console.log('Simulated gamepad, rival prefs, timer freeze, settings OK');
    await c.close();

    // Old champion save (50 cleared) continues into world 11
    const c2 = await page(labUrl);
    await c2.addInitScript(() => localStorage.setItem('holecity_save_v2', JSON.stringify({ unlocked: 50, stars: { 50: 3, 1: 3 }, best: { 50: 1000 }, muted: true })));
    await c2.goto(labUrl);
    const champ = await c2.evaluate(() => ({ unlocked: __HC.save.unlocked, xp: __HC.save.xp }));
    assert.equal(champ.unlocked, 51); assert.equal(champ.xp, 270);
    console.log('Old champion save', champ);
    await c2.close();

    /* ---------- keyboard navigation, chapter card ---------- */
    const k = await page(fileUrl);
    await k.keyboard.press('Enter');
    await k.waitForFunction(() => __HC.info.state === 'playing');
    await k.keyboard.down('ArrowUp'); await k.waitForTimeout(430); await k.keyboard.up('ArrowUp');
    const kh = await k.evaluate(() => __HC.info.hole);
    assert(kh.x < 0 && kh.z < 0 && Math.abs(kh.x * Math.cos(.557) - kh.z * Math.sin(.557)) < .02);
    await k.keyboard.press('Space'); assert(await k.evaluate(() => __HC.info.pulseCooldown > 0));
    // 3D Orbit: V switches view and captures the mouse; moving the mouse (no buttons)
    // orbits & tilts; wheel zooms (clamped); Esc releases the mouse without pausing;
    // a second Esc pauses; resuming re-captures the mouse.
    assert.equal(await k.evaluate(() => __HC.info.view), '2.5d');
    await k.keyboard.press('KeyV'); await k.waitForTimeout(500);
    assert.equal(await k.evaluate(() => __HC.info.view), '3d');
    assert.equal(await k.evaluate(() => __HC.info.locked), true, '3D captures the mouse');
    assert.equal(await k.evaluate(() => document.getElementById('mouseLock').hidden), true);
    await k.mouse.move(700, 620, { steps: 4 }); await k.waitForTimeout(450);
    const v0 = await k.evaluate(() => ({ yaw: __HC.info.yaw, tilt: __HC.info.tilt, zoom: __HC.info.zoom }));
    await k.mouse.move(820, 360, { steps: 4 }); await k.waitForTimeout(500);
    const v1 = await k.evaluate(() => ({ yaw: __HC.info.yaw, tilt: __HC.info.tilt, zoom: __HC.info.zoom }));
    assert(Math.abs(v1.yaw - v0.yaw) > .2, 'moving the captured mouse orbits yaw in 3D');
    assert(v1.tilt < v0.tilt - .05, 'moving the mouse up lowers the 3D tilt');
    // Wheel zoom out clamps at ZOOM_MAX; zoom in clamps at ZOOM_MIN (works while captured)
    for (let i = 0; i < 14; i++) await k.mouse.wheel(0, 200);
    await k.waitForTimeout(600);
    const zo = await k.evaluate(() => __HC.info.zoom);
    assert(zo > 1.12 && zo <= 1.181, 'wheel zooms out but clamps, got ' + zo);
    for (let i = 0; i < 26; i++) await k.mouse.wheel(0, -200);
    await k.waitForTimeout(700);
    const zi = await k.evaluate(() => __HC.info.zoom);
    assert(zi < .84 && zi >= .799, 'wheel zooms in but clamps, got ' + zi);
    console.log('3D Orbit', { yaw: [+v0.yaw.toFixed(2), +v1.yaw.toFixed(2)], tilt: [+v0.tilt.toFixed(2), +v1.tilt.toFixed(2)], zoomOut: zo, zoomIn: zi });
    // Esc releases the mouse but keeps playing; prompt chip appears
    await k.keyboard.press('Escape'); await k.waitForTimeout(450);
    assert.equal(await k.evaluate(() => __HC.info.locked), false, 'Esc releases the captured mouse');
    assert.equal(await k.evaluate(() => __HC.info.state), 'playing', 'Esc unlock does not pause');
    assert.equal(await k.evaluate(() => document.getElementById('mouseLock').hidden), false, 'capture prompt shows after unlock');
    // Click the city to capture again, then Esc twice: unlock + pause, Enter resumes & recaptures
    await k.mouse.click(640, 420); await k.waitForTimeout(450);
    assert.equal(await k.evaluate(() => __HC.info.locked), true, 'clicking the city recaptures the mouse');
    await k.keyboard.press('Escape'); await k.waitForTimeout(350);
    await k.keyboard.press('Escape'); await k.waitForTimeout(200);
    assert.equal(await k.evaluate(() => __HC.info.state), 'paused');
    await k.keyboard.press('Enter'); await k.waitForTimeout(500);
    assert.equal(await k.evaluate(() => __HC.info.state), 'playing');
    assert.equal(await k.evaluate(() => __HC.info.locked), true, 'resuming recaptures the mouse');
    // Back to 2.5D: view releases the mouse
    await k.keyboard.press('KeyV'); await k.waitForTimeout(450);
    assert.equal(await k.evaluate(() => __HC.info.view), '2.5d');
    assert.equal(await k.evaluate(() => __HC.info.locked), false);
    console.log('3D pointer lock: V capture / Esc release (no pause) / click recapture / resume recapture OK');
    await k.keyboard.press('Escape'); await k.keyboard.press('ArrowDown'); await k.keyboard.press('Enter');
    assert.equal(await k.evaluate(() => __HC.info.state), 'playing');
    await k.keyboard.press('KeyP'); await k.click('#pauseLevelsBtn'); await k.keyboard.press('Escape');
    assert.equal(await k.evaluate(() => __HC.info.state), 'home');
    for (let i = 0; i < 3; i++) await k.keyboard.press('ArrowDown');
    await k.keyboard.press('Enter');
    assert.equal(await k.evaluate(() => __HC.info.state), 'settings');
    await k.keyboard.press('Escape');
    assert.equal(await k.evaluate(() => __HC.info.state), 'home');
    // Chapter card on entering world 11 through the UI
    await k.evaluate(() => { __HC.save.lastPlay = null; __HC.forceUnlock(51); }); await k.waitForTimeout(250);
    await k.evaluate(() => __HC.goHome(0)); await k.waitForTimeout(250);
    await k.keyboard.press('Enter');
    await k.waitForFunction(() => __HC.info.state === 'chapter');
    assert.equal(await k.locator('#heading').textContent(), 'Pirate Cove');
    assert((await k.locator('#contents').innerText()).includes('A GAPING HARBOR'));
    await k.keyboard.press('Enter');
    await k.waitForFunction(() => __HC.info.state === 'playing');
    assert.equal(await k.evaluate(() => __HC.info.currentLevel), 51);
    await k.close();

    /* ---------- map, story journal, settings style and rival UI ---------- */
    const j = await page(fileUrl);
    await j.evaluate(() => { __HC.forceUnlock(51); }); await j.waitForTimeout(250);
    await j.click('#levelsBtn'); await j.waitForTimeout(350);
    assert.equal(await j.locator('#districts .world').count(), 25);
    assert.equal(await j.locator('#stages .stage').count(), 10);
    assert.equal(await j.locator('#worldTitle').textContent(), 'Pirate Cove');
    const mapInfo = await j.locator('#stageInfo').innerText();
    assert(mapInfo.includes('6.72 m') && mapInfo.includes('★★★ under') && mapInfo.includes('1:13'));
    console.log('Map info', mapInfo.replace(/\s+/g, ' '));
    await j.keyboard.press('Escape'); await j.waitForTimeout(250);
    assert.equal(await j.evaluate(() => __HC.info.state), 'home');
    await j.click('#storyBtn'); await j.waitForTimeout(350);
    assert.equal(await j.locator('#actions .choice').count(), 26);
    await j.click('#storyWorld10'); await j.waitForTimeout(350);
    const story = await j.locator('#contents').innerText();
    assert(/a gaping harbor/i.test(story) && /sealed chapter/i.test(story) && /Clear 4 levels/i.test(story));
    await j.keyboard.press('Escape'); await j.waitForTimeout(200);
    assert.equal(await j.locator('#heading').textContent(), 'Story Journal');
    await j.keyboard.press('Escape'); await j.waitForTimeout(200);
    assert.equal(await j.evaluate(() => __HC.info.state), 'home');
    // Level up once so a second well style unlocks, then cycle styles in Settings
    await j.evaluate(() => { __HC.addXp(600); }); await j.waitForTimeout(180);
    await j.click('#settingsBtn'); await j.waitForTimeout(300);
    await j.evaluate(() => document.querySelector('#holeStyle').click()); await j.waitForTimeout(300);
    const style = await j.evaluate(() => ({ value: document.querySelector('#holeStyle em').innerText, skin: __HC.save.skin }));
    assert.equal(style.value.trim(), 'Solar Gold');
    assert.equal(style.skin, 'solar');
    // View switch in Settings: default 2.5D -> 3D Orbit -> 2.5D
    assert.equal(await j.evaluate(() => __HC.save.view), '2.5d');
    await j.evaluate(() => document.querySelector('#view').click()); await j.waitForTimeout(280);
    assert.equal(await j.evaluate(() => __HC.save.view), '3d');
    await j.evaluate(() => document.querySelector('#view').click()); await j.waitForTimeout(280);
    assert.equal(await j.evaluate(() => __HC.save.view), '2.5d');
    await j.keyboard.press('Escape'); await j.waitForTimeout(200);
    // Rival setup UI count cycling with clicks
    await j.click('#rivalBtn'); await j.waitForTimeout(300);
    assert.equal(await j.locator('#actions .choice').count(), 5);
    await j.click('#rivalCount'); await j.waitForTimeout(250);
    const cyc = await j.evaluate(() => ({ cfg: __HC.info.rivalCfg, body: document.getElementById('contents').innerText }));
    assert.equal(cyc.cfg.count, 4); assert(cyc.body.includes('5×5'));
    await j.keyboard.press('Escape'); await j.waitForTimeout(200);
    await j.close();

    /* ---------- touch controls on a phone ---------- */
    const touch = await page(fileUrl, { viewport: { width: 390, height: 844 }, hasTouch: true });
    await touch.tap('#playBtn'); await touch.waitForFunction(() => __HC.info.state === 'playing');
    const client = await touch.context().newCDPSession(touch);
    const drag = (type, x, y) => client.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] });
    await drag('touchStart', 160, 480); await drag('touchMove', 237, 480); await touch.waitForTimeout(500); await drag('touchEnd');
    const th = await touch.evaluate(() => __HC.info.hole);
    assert(th.x > 0 && th.z < 0);
    await touch.tap('#pulseBtn'); assert(await touch.evaluate(() => __HC.info.pulseCooldown > 0));
    await touch.tap('#pauseBtn'); await touch.tap('#pauseHomeBtn');
    assert.equal(await touch.evaluate(() => __HC.info.state), 'home');
    await touch.close();

    assert.equal(errors.length, 0, 'console/page errors: ' + errors.join(' || '));
    console.log('Offline, 3D camera, crowds, audio, 200 levels, XP, stories, rivals, gamepad, keyboard and touch checks passed');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
