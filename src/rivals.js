/* ============================================================
   HOLE CITY — Rival Arena
   Pick 1–7 AI wells, pick a format. More wells = a bigger city.
   Every well competes for the same objects in real time.
   ============================================================ */
const RIVAL_DEFS = [
  { name: 'Blaze', color: '#ff5a5a', trait: 'Quick', desc: '+7% speed', speed: 1.07 },
  { name: 'Munch', color: '#ffb23f', trait: 'Wide', desc: '+14% reach', reach: 1.14 },
  { name: 'Fizz', color: '#ffe066', trait: 'Live wire', desc: 'pulses 28% more often', pulseCd: .72 },
  { name: 'Sprout', color: '#6bff8a', trait: 'Vine', desc: '+9% growth', grow: 1.09 },
  { name: 'Nibbles', color: '#4de3ff', trait: 'Cab hound', desc: '+120 pts per cab', taxiBonus: 120 },
  { name: 'Riptide', color: '#6b8cff', trait: 'Tide', desc: '+4% speed, +12% reach', speed: 1.04, reach: 1.12 },
  { name: 'Nova', color: '#d06bff', trait: 'Supernova', desc: 'huge pulses, 22% faster recharge', pulseCd: .78, pulsePower: 1.25 }
];
const RIVAL_FORMATS = {
  race: { id: 'race', name: 'First to Goal', short: 'First to goal', desc: 'Race every rival to the target radius. First well to reach it wins — or the biggest well when time runs out.' },
  feast: { id: 'feast', name: 'Most Eaten', short: 'Most eaten', desc: 'Swallow the most objects before the timer hits zero. Size does not matter; appetite does.' },
  score: { id: 'score', name: 'Top Score', short: 'Top score', desc: 'Build the biggest score before time runs out. Cabs and long chains pay the most.' }
};
const RIVAL_FORMAT_ORDER = ['race', 'feast', 'score'];
const RIVAL_DIFFS = {
  rookie: { id: 'rookie', name: 'Rookie', speed: .85, accel: 7.2, think: .62, noise: 1.15, pulse: false, pulseCd: 99 },
  pro: { id: 'pro', name: 'Pro', speed: .96, accel: 9.2, think: .38, noise: .5, pulse: true, pulseCd: 10.5 },
  legend: { id: 'legend', name: 'Legend', speed: 1.045, accel: 11, think: .24, noise: .18, pulse: true, pulseCd: 8.4 }
};
const RIVAL_DIFF_ORDER = ['rookie', 'pro', 'legend'];
let rivalCfg = { count: 3, format: 'race', difficulty: 'pro' };
let rivals = [], rivalTags = [], rivalGroup = null, rivalResolved = false;
let rivalHud = { rows: [], t: 0 };
const _rtVec = new THREE.Vector3();

function restoreRivalPrefs() {
  rivalCfg.count = clamp((save.rivalCount | 0) || 3, 1, 7);
  rivalCfg.format = RIVAL_FORMATS[save.rivalFormat] ? save.rivalFormat : 'race';
  rivalCfg.difficulty = RIVAL_DIFFS[save.rivalDifficulty] ? save.rivalDifficulty : 'pro';
}
function saveRivalPrefs() {
  save.rivalCount = rivalCfg.count; save.rivalFormat = rivalCfg.format; save.rivalDifficulty = rivalCfg.difficulty;
}
function arenaPlan(count, format) {
  count = clamp(count | 0, 1, 7);
  const players = count + 1;
  const N = 2 + Math.ceil(players / 2); // 2 players→3, 3-4→4, 5-6→5, 7-8→6 city blocks per side
  const goalByN = { 3: 2.85, 4: 3.05, 5: 3.9, 6: 4.25 };
  const timeByN = { 3: 150, 4: 165, 5: 185, 6: 205 };
  const raceTimeByN = { 3: 112, 4: 122, 5: 136, 6: 150 };
  const goal = format === 'race' ? goalByN[N] : Infinity;
  const time = format === 'race' ? raceTimeByN[N] : timeByN[N];
  return { count, players, N, goal, time, blocks: N * N, format };
}
function makeRivalCfg() {
  const plan = arenaPlan(rivalCfg.count, rivalCfg.format);
  const played = save.rivalsPlayed || 0;
  const theme = (played + plan.count * 2) % WORLD_COUNT;
  const N = plan.N;
  return {
    num: 0, name: RIVAL_FORMATS[rivalCfg.format].name, theme, N,
    goal: plan.goal, time: plan.time,
    seed: 9001 + theme * 7919 + N * 104729 + played * 37 + plan.players * 613,
    sizeMul: 1 + (N - 3) * .05,
    rivalCfg: { count: rivalCfg.count, format: rivalCfg.format, difficulty: rivalCfg.difficulty, players: plan.players }
  };
}
function startRival(opts = {}) {
  if (opts.count !== undefined) rivalCfg.count = clamp(opts.count | 0, 1, 7);
  if (RIVAL_FORMATS[opts.format]) rivalCfg.format = opts.format;
  if (RIVAL_DIFFS[opts.difficulty]) rivalCfg.difficulty = opts.difficulty;
  saveRivalPrefs(); persist();
  unlockAudio();
  mode = 'rival'; round = 1; bonusEarned = 0; rivalResolved = false;
  launch(makeRivalCfg());
}

function clearRivalWorld() {
  for (const r of rivals) if (r.wellMat) r.wellMat.dispose();
  rivals = [];
  if (rivalGroup) { if (rivalGroup.parent) rivalGroup.parent.remove(rivalGroup); rivalGroup = null; }
  const tags = $('rivalTags'); if (tags) tags.replaceChildren();
  rivalTags = [];
  const st = $('standings'); if (st) { st.hidden = true; st.replaceChildren(); }
  rivalHud = { rows: [], t: 0, playerRank: 0 };
  rivalResolved = false;
}

function setupRivalsForRound() {
  clearRivalWorld();
  if (mode !== 'rival' || !curCfg.rivalCfg) return;
  rivalResolved = false;
  const N = levelInfo.N, P = levelInfo.pitch, bound = levelInfo.bound;
  const cand = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const x = (i - N / 2) * P, z = (j - N / 2) * P;
    if (Math.abs(x) <= bound - .1 && Math.abs(z) <= bound - .1) cand.push({ x, z });
  }
  let pi = 0, pd = 1e9;
  cand.forEach((c, i) => { const d = Math.hypot(c.x - levelInfo.startX, c.z - levelInfo.startZ); if (d < pd) { pd = d; pi = i; } });
  const used = [cand[pi]], pool = cand.filter((_, i) => i !== pi), picks = [];
  for (let k = 0; k < rivalCfg.count && pool.length; k++) {
    let bi = 0, bd = -1;
    pool.forEach((c, i) => { let md = 1e9; for (const u of used) md = Math.min(md, Math.hypot(c.x - u.x, c.z - u.z)); if (md > bd) { bd = md; bi = i; } });
    used.push(pool[bi]); picks.push(pool.splice(bi, 1)[0]);
  }
  rivalGroup = new THREE.Group(); rivalGroup.name = 'rivals'; levelRoot.add(rivalGroup);
  const diff = RIVAL_DIFFS[rivalCfg.difficulty] || RIVAL_DIFFS.pro;
  const tagsEl = $('rivalTags'); if (tagsEl) tagsEl.replaceChildren();
  for (let k = 0; k < picks.length; k++) {
    const def = RIVAL_DEFS[k], pos = picks[k];
    const wm = wellMat.clone();
    wm.uniforms.seconds = lightClock;
    wm.uniforms.pulse = { value: 0 }; wm.uniforms.pull = { value: 0 };
    setHoleUniforms(wm.uniforms, rivalColors(def.color));
    const mesh = new THREE.Mesh(well.geometry, wm);
    mesh.rotation.x = -Math.PI / 2; mesh.renderOrder = 4;
    mesh.position.set(pos.x, Y_HOLE, pos.z); mesh.scale.setScalar(START_R);
    rivalGroup.add(mesh);
    const r = {
      id: k, key: 'r' + k, name: def.name, color: def.color, def, x: pos.x, z: pos.z,
      r: START_R, rTarget: START_R, vx: 0, vz: 0, score: 0, eaten: 0, streak: 0, lastEatAt: -99,
      pulseCooldown: 0, magnet: 0, think: 0, target: null, ai: diff, wellMesh: mesh, wellMat: wm,
      finished: false, startX: pos.x, startZ: pos.z, phase: Math.random() * TAU
    };
    rivals.push(r);
    let tag = null;
    if (tagsEl) {
      tag = document.createElement('div'); tag.className = 'rivalTag';
      tag.innerHTML = `<i style="--c:${def.color}"></i><span>${def.name}</span><small>${def.trait}</small>`;
      tagsEl.append(tag); rivalTags.push(tag);
    }
  }
  setupRivalHud();
}
function setupRivalHud() {
  const stand = $('standings'); if (!stand) return;
  stand.hidden = false; stand.replaceChildren(); rivalHud.rows = [];
  const fmt = RIVAL_FORMATS[rivalCfg.format];
  const head = document.createElement('div'); head.className = 'standingsHead';
  head.innerHTML = `<span>${fmt.short}</span><small>${rivalCfg.count + 1} wells · ${levelInfo.N}×${levelInfo.N} city</small>`;
  stand.append(head);
  const addRow = (key, name, color, isPlayer) => {
    const row = document.createElement('div');
    row.className = 'standing' + (isPlayer ? ' you' : '');
    row.innerHTML = `<b class="srank">1</b><i class="sdot" style="--c:${color}"></i><span class="sname">${name}</span><em class="smetric"></em><span class="sbar"><i style="background:${color}"></i></span>`;
    stand.append(row);
    rivalHud.rows.push({ key, row, rank: row.querySelector('.srank'), metric: row.querySelector('.smetric'), bar: row.querySelector('.sbar i') });
  };
  addRow('player', 'You', '#7ef0ff', true);
  for (const r of rivals) addRow(r.key, r.name, r.color, false);
}
function rivalMetric(e) {
  const f = rivalCfg.format;
  return f === 'race' ? e.radius : f === 'feast' ? e.eaten : e.score;
}
function rivalRanking() {
  const list = [
    { key: 'player', isPlayer: true, name: 'You', color: '#7ef0ff', score, eaten: totalEaten, radius: hole.rTarget },
    ...rivals.map(r => ({ key: r.key, isPlayer: false, ref: r, name: r.name, color: r.color, score: r.score, eaten: r.eaten, radius: r.rTarget }))
  ];
  const f = rivalCfg.format;
  list.sort((a, b) => {
    if (f === 'race') return (b.radius - a.radius) || (b.score - a.score);
    if (f === 'feast') return (b.eaten - a.eaten) || (b.score - a.score) || (b.radius - a.radius);
    return (b.score - a.score) || (b.radius - a.radius);
  });
  return list;
}
function rivalPlayerMetric() { return rivalCfg.format === 'race' ? hole.rTarget : rivalCfg.format === 'feast' ? totalEaten : score; }
function rivalLeaderMetric() {
  let max = rivalPlayerMetric();
  for (const r of rivals) max = Math.max(max, rivalCfg.format === 'race' ? r.rTarget : rivalCfg.format === 'feast' ? r.eaten : r.score);
  return max;
}
function rivalMetricText(value) {
  if (rivalCfg.format === 'race') return Math.min(levelInfo.goal, value).toFixed(1) + ' m';
  if (rivalCfg.format === 'feast') return number(Math.round(value)) + ' eaten';
  return number(Math.round(value));
}
function updateRivalHud() {
  if (mode !== 'rival' || !rivalHud.rows.length) return;
  const list = rivalRanking(), f = rivalCfg.format;
  const leader = Math.max(1, rivalMetric(list[0]));
  let playerRank = 0;
  list.forEach((e, i) => {
    const row = rivalHud.rows.find(r => r.key === e.key); if (!row) return;
    if (e.isPlayer) playerRank = i + 1;
    row.row.style.order = i;
    row.rank.textContent = i + 1;
    row.metric.textContent = rivalMetricText(rivalMetric(e));
    const v = rivalMetric(e), ratio = f === 'race' ? clamp(v / levelInfo.goal, 0, 1) : clamp(v / leader, 0, 1);
    row.bar.style.width = (ratio * 100).toFixed(1) + '%';
  });
  const prev = rivalHud.playerRank || 0;
  if (state === 'playing' && playerRank) {
    if (prev && playerRank !== prev) {
      if (playerRank === 1) { callout('You took the lead!', 1100); sfx.rivalLead(true); vibrate(24); }
      else if (prev === 1) { callout('Overtaken!', 1000); sfx.rivalLead(false); vibrate(16); }
      const prow = rivalHud.rows.find(r => r.key === 'player');
      if (prow) { prow.row.classList.remove('leadPulse'); void prow.row.offsetWidth; prow.row.classList.add('leadPulse'); }
    }
    rivalHud.playerRank = playerRank;
  }
}
function updateRivalTags() {
  if (mode !== 'rival' || !rivalTags.length) return;
  for (let i = 0; i < rivals.length; i++) {
    const el = rivalTags[i]; if (!el) continue;
    const r = rivals[i];
    _rtVec.set(r.x, .55, r.z).project(camera);
    const px = (_rtVec.x + 1) * 50, py = (1 - _rtVec.y) * 50;
    // Keep floating rival tags out of the HUD, timer, score and leaderboard zones.
    if (_rtVec.z > 1 || px < 4 || px > 96 || py < 20 || py > 83 || (px > 68 && py < 55) || (px < 31 && py < 29)) { el.style.display = 'none'; continue; }
    el.style.display = '';
    el.style.left = px.toFixed(2) + '%';
    el.style.top = py.toFixed(2) + '%';
  }
}

function pickRivalTarget(r) {
  let best = null, bestScore = Infinity;
  const limit = r.rTarget * .96;
  for (const o of objects) {
    if (o.r > limit) continue;
    const dist = Math.hypot(o.x - r.x, o.z - r.z);
    let s = dist - Math.min(2.6, o.r * 1.15) * (r.ai.speed + .1) - (o.type === 'taxi' ? 1.9 : 0);
    if (r.ai.noise) s += (Math.random() * 2 - 1) * r.ai.noise * 2.4;
    if (s < bestScore) { bestScore = s; best = o; }
  }
  return best;
}
function rivalSwallow(r, o, idx) {
  o.alive = false; objects.splice(idx, 1);
  if (elapsed - r.lastEatAt < 2.1) r.streak++; else r.streak = 1;
  r.lastEatAt = elapsed;
  const mult = 1 + Math.min(r.streak - 1, 10) * .1;
  const taxi = o.type === 'taxi', def = r.def || {};
  const base = Math.round((o.kind === 'building' ? 28 : 8) + o.r * o.r * 72);
  const pts = Math.round((base + (taxi ? 180 + (def.taxiBonus || 0) : 0)) * mult);
  r.score += pts; r.eaten++;
  r.rTarget = Math.sqrt(r.rTarget * r.rTarget + GROW_K * o.r * o.r * (def.grow || 1));
  if (r.target === o) { r.target = null; r.think = 0; }
  const big = o.kind === 'building' && o.r >= 1.05;
  const heavy = big || o.r >= .8 || taxi;
  const dur = Math.min(.9, .46 + o.r * .15) + (taxi ? .16 : 0);
  const tilt = (o.kind === 'building' ? .55 : .85) * (.6 + Math.random() * .6);
  o.fall = {
    t: 0, dur, x0: o.x + (o.pullX || 0), z0: o.z + (o.pullZ || 0), y0: o.group.position.y, rot: o.rot,
    rx: (r.z - o.z) / r.r * tilt + (taxi ? 1.27 : 0), rz: (o.x - r.x) / r.r * tilt,
    spin: (Math.random() - .5) * 2.2, s: o.s, h: o.h, big, eater: r
  };
  falling.push(o);
  if (!save.reduced && (heavy || r.eaten % 2 === 0) && typeof spawnFloater === 'function') {
    spawnFloater(o.x, Math.min(o.h * .55, 2.0), o.z, '+' + pts, 'rival-fly' + (heavy ? ' big' : ''), r.color);
  }
  if (heavy && typeof shockwave === 'function') shockwave(o.x, o.z, r.color, .9 + o.r * 1.3, .9 + o.r * .3);
  // rival swallow audio is distance-scaled so it never crowds your own bite sounds
  const near = Math.hypot(r.x - hole.x, r.z - hole.z);
  if (near < 16) sfx.rivalEat(heavy);
  if (rivalCfg.format === 'race' && r.rTarget >= levelInfo.goal - .0005) {
    r.finished = true;
    finishRivalRound(r);
  }
}
function updateRivals(dt) {
  if (!rivals.length) return;
  for (const r of rivals) {
    if (state !== 'playing') return;
    r.pulseCooldown = Math.max(0, r.pulseCooldown - dt);
    r.magnet = Math.max(0, r.magnet - dt * 1.12);
    r.r += (r.rTarget - r.r) * (1 - Math.exp(-dt * 6.5));
    if (Math.abs(r.rTarget - r.r) < .0015) r.r = r.rTarget;
    r.think -= dt;
    if (!r.target || !r.target.alive || r.target.r > r.rTarget * .96 || r.think <= 0) {
      r.target = pickRivalTarget(r);
      r.think = r.ai.think * (.72 + Math.random() * .6);
    }
    let tx = 0, tz = 0;
    if (r.target) {
      const dx = r.target.x - r.x, dz = r.target.z - r.z, d = Math.hypot(dx, dz);
      if (d > r.r * .6) { tx = dx / d; tz = dz / d; }
    } else {
      const dx = -r.x, dz = -r.z, d = Math.hypot(dx, dz);
      if (d > 1.2) { tx = dx / d; tz = dz / d; }
    }
    if (r.target && r.ai.noise) {
      const a = Math.atan2(tz, tx) + Math.sin(elapsed * 1.35 + r.id * 2.1) * r.ai.noise * .22;
      tx = Math.cos(a); tz = Math.sin(a);
    }
    const sp = (5.3 + r.r * 1.4) * r.ai.speed * (r.def.speed || 1);
    const k = 1 - Math.exp(-dt * r.ai.accel);
    r.vx += (tx * sp - r.vx) * k; r.vz += (tz * sp - r.vz) * k;
    r.x += r.vx * dt; r.z += r.vz * dt;
    // soft separation from other wells
    const all = [hole, ...rivals];
    for (const other of all) {
      if (other === r) continue;
      const dx = r.x - other.x, dz = r.z - other.z, d = Math.hypot(dx, dz) || .001;
      const min = (r.r + other.r) * .58 + .35;
      if (d < min) { const push = (min - d); r.x += dx / d * push; r.z += dz / d * push; }
    }
    const b = levelInfo.bound;
    if (r.x < -b) { r.x = -b; r.vx = 0; } else if (r.x > b) { r.x = b; r.vx = 0; }
    if (r.z < -b) { r.z = -b; r.vz = 0; } else if (r.z > b) { r.z = b; r.vz = 0; }
    // swallow anything that fits
    const eatLimit = r.r * .96;
    const reach = r.r * (.98 + (r.magnet > 0 ? 1.67 * (1 - r.magnet) : 0)) * (r.def.reach || 1);
    for (let i = objects.length - 1; i >= 0; i--) {
      const o = objects[i];
      if (o.r > eatLimit) continue;
      const dx = o.x - r.x, dz = o.z - r.z, dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < reach + o.r * .32) {
        rivalSwallow(r, o, i);
        if (state !== 'playing') return;
      }
    }
    // rival pulse logic
    if (r.ai.pulse && r.pulseCooldown <= 0) {
      let count = 0;
      for (const o of objects) {
        if (o.r <= r.rTarget * .96 && Math.hypot(o.x - r.x, o.z - r.z) < r.r * 3.2 + 1.4) { count++; if (count >= 3) break; }
      }
      if (count >= 3) {
        r.magnet = 1; r.pulseCooldown = r.ai.pulseCd * (r.def.pulseCd || 1) + Math.random() * 2.4;
        if (typeof shockwave === 'function') shockwave(r.x, r.z, r.color, r.r * 2.9 * (r.def.pulsePower || 1), .8);
        if (Math.hypot(r.x - hole.x, r.z - hole.z) < r.r * 3 + 3) sfx.horn(.028, 1);
      }
    }
    r.wellMesh.position.set(r.x, Y_HOLE, r.z);
    r.wellMesh.scale.setScalar(r.r * (1 + r.magnet * .045));
    r.wellMat.uniforms.pull.value = r.magnet;
    r.wellMat.uniforms.pulse.value = Math.max(r.magnet, .0);
    r.wellMat.uniforms.seconds = lightClock;
  }
}
function checkRivalPlayerWin() {
  if (mode !== 'rival' || rivalCfg.format !== 'race' || state !== 'playing') return;
  if (hole.rTarget >= levelInfo.goal - .0005) finishRivalRound('player');
}
function finishRivalRound(trigger) {
  if (state !== 'playing' || mode !== 'rival' || rivalResolved) return;
  rivalResolved = true;
  const f = rivalCfg.format, fmt = RIVAL_FORMATS[f];
  let list = rivalRanking();
  if (f === 'race') {
    const winKey = trigger === 'player' ? 'player' : trigger && trigger.key;
    if (winKey) list.sort((a, b) => (a.key === winKey ? -1 : 0) - (b.key === winKey ? -1 : 0) || (b.radius - a.radius) || (b.score - a.score));
  }
  const place = list.findIndex(e => e.isPlayer) + 1;
  const win = place === 1;
  save.rivalsPlayed = (save.rivalsPlayed || 0) + 1;
  if (win) {
    save.rivalsWon = (save.rivalsWon || 0) + 1;
    save.rivalWinStreak = (save.rivalWinStreak || 0) + 1;
    save.rivalWins = save.rivalWins || {};
    save.rivalWins[rivalCfg.difficulty] = (save.rivalWins[rivalCfg.difficulty] || 0) + 1;
  } else save.rivalWinStreak = 0;
  if (!win && list[0] && !list[0].isPlayer) save.rivalNemesis = list[0].name;
  save.rivalBest = !save.rivalBest ? place : Math.min(save.rivalBest, place);
  const diffMul = { rookie: .8, pro: 1, legend: 1.3 }[rivalCfg.difficulty] || 1;
  const placeBonus = Math.round(([320, 190, 120, 75, 50, 35, 25, 20][place - 1] || 20) * diffMul);
  let bonusXp = Math.round((score / 24 + totalEaten * 2.2 + Math.max(0, hole.rTarget - START_R) * 22) * diffMul) + placeBonus;
  if (win && save.rivalWinStreak === 1) bonusXp += 40;
  addXP(bonusXp);
  persist();
  if (win) sfx.win(); else sfx.lose();
  vibrate(win ? 45 : 25); syncHUD();
  const title = win ? 'Arena champion' : place <= 3 ? 'Podium finish' : 'Defeated';
  const rows = list.map((e, i) => {
    const val = f === 'race' ? (e.radius >= levelInfo.goal ? 'Reached ' + levelInfo.goal.toFixed(1) + ' m' : e.radius.toFixed(2) + ' m')
      : f === 'feast' ? e.eaten + ' eaten' : number(e.score);
    return `<div class="resRow${e.isPlayer ? ' you' : ''}"><b>#${i + 1}</b><i style="--c:${e.color}"></i><span>${e.name}</span><em>${val}</em><small>${number(e.score)} pts</small></div>`;
  }).join('');
  const body = `<p>${fmt.name} · ${rivalCfg.count + 1} wells · ${curTheme.name}</p>
    ${f === 'race' ? `<p>Target radius <b>${levelInfo.goal.toFixed(2)} m</b>${trigger === 'timer' ? ' · timer expired' : ''}</p>` : ''}
    <div class="rivalResult">${rows}</div>
    <p class="xpEarned">+${number(runXp)} XP this match · ${win ? 'First place bonus included' : 'Place #' + place}${save.rivalWinStreak > 1 ? ' · ' + save.rivalWinStreak + '-win streak' : ''}</p>
    <p>${win ? 'The crowd screams your name. Mostly in terror, but also respect.' : 'Tune your strategy and take the rematch.'}</p>`;
  closeRun(() => panel('report', title, body,
    [choice('rivalRetry', 'retry', 'Rematch', () => startRival()),
     choice('rivalSetupBtn', 'rivals', 'Change arena', () => rivalSetup()),
     choice('rivalHomeBtn', 'home', 'Main menu', () => goHome(2))], () => goHome(2)));
}
