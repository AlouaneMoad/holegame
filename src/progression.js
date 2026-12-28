/* ============================================================
   HOLE CITY — profiles, XP, ranks and unlockable well styles
   ============================================================ */
function xpForNext(level) {
  const n = Math.max(0, level - 1);
  return Math.round(240 + n * 45 + Math.pow(n, 1.5) * 6);
}
function profileFromXp(xp) {
  let level = 1, left = Math.max(0, Math.floor(xp || 0));
  while (level < 999) {
    const need = xpForNext(level);
    if (left < need) break;
    left -= need; level++;
  }
  const need = xpForNext(level);
  return { level, xp: left, need, total: Math.max(0, Math.floor(xp || 0)), pct: clamp(left / need, 0, 1) };
}

const RANKS = [
  { min: 1, name: 'Curbside Rookie' },
  { min: 3, name: 'Sidewalk Snacker' },
  { min: 6, name: 'Block Buster' },
  { min: 10, name: 'Street Sweeper' },
  { min: 15, name: 'District Devourer' },
  { min: 21, name: 'Skyline Swallower' },
  { min: 28, name: 'Gravity Virtuoso' },
  { min: 36, name: 'City Cyclone' },
  { min: 45, name: 'Urban Legend' },
  { min: 55, name: 'Hum Conductor' },
  { min: 70, name: 'Hole Eternal' },
  { min: 90, name: 'The Singularity' }
];
function rankForLevel(level) {
  let rank = RANKS[0];
  for (const r of RANKS) if (level >= r.min) rank = r;
  return rank;
}

/* Numeric vectors feed the well's shader: aura, a, b, c, d. */
const SKINS = [
  { id: 'ion', name: 'Ion Violet', minLevel: 1, colors: { cAura: [.105, .012, .34], cA: [.57, .028, 1.48], cB: [.39, .018, .96], cC: [1.7, 1.04, 3.3], cD: [.87, .35, 1.6] } },
  { id: 'solar', name: 'Solar Gold', minLevel: 2, colors: { cAura: [.25, .12, .02], cA: [1.6, .75, .03], cB: [1.0, .42, .02], cC: [2.4, 1.9, .9], cD: [1.7, .85, .2] } },
  { id: 'rose', name: 'Rose Nova', minLevel: 3, colors: { cAura: [.25, .02, .12], cA: [1.5, .08, .7], cB: [.95, .05, .5], cC: [2.2, 1.0, 1.7], cD: [1.7, .45, 1.0] } },
  { id: 'emerald', name: 'Emerald Rift', minLevel: 5, colors: { cAura: [.01, .2, .12], cA: [.05, 1.35, .65], cB: [.03, .85, .45], cC: [.8, 2.0, 1.6], cD: [.35, 1.5, .9] } },
  { id: 'inferno', name: 'Inferno', minLevel: 8, colors: { cAura: [.28, .06, .01], cA: [1.7, .25, .03], cB: [1.0, .12, .01], cC: [2.4, 1.4, .6], cD: [1.8, .45, .08] } },
  { id: 'storm', name: 'Storm Surge', minLevel: 12, colors: { cAura: [.02, .1, .26], cA: [.08, .5, 1.6], cB: [.04, .32, 1.0], cC: [.8, 1.7, 2.4], cD: [.3, .85, 1.7] } },
  { id: 'prism', name: 'Prism', minLevel: 18, colors: { cAura: [.12, .12, .14], cA: [1.1, 1.1, 1.2], cB: [.7, .7, .85], cC: [2.2, 2.2, 2.4], cD: [1.3, 1.3, 1.5] } },
  // Star-gated rewards keep the unlock cadence alive long after level 18.
  { id: 'cinder', name: 'Cinder Crown', minStars: 30, colors: { cAura: [.26, .08, .02], cA: [1.7, .55, .08], cB: [1.0, .28, .03], cC: [2.4, 1.6, .7], cD: [1.8, .7, .15] } },
  { id: 'tide', name: 'Tidecaller', minStars: 75, colors: { cAura: [.01, .12, .2], cA: [.08, 1.1, 1.5], cB: [.04, .7, 1.0], cC: [.8, 1.9, 2.3], cD: [.3, 1.1, 1.5] } },
  { id: 'aurora', name: 'Aurora Bloom', minStars: 150, colors: { cAura: [.02, .18, .12], cA: [.35, 1.45, .75], cB: [.15, .8, .9], cC: [1.1, 2.2, 1.6], cD: [.8, 1.5, 1.2] } },
  { id: 'singularity', name: 'Singularity', minStars: 300, colors: { cAura: [.14, .14, .18], cA: [1.3, 1.25, 1.5], cB: [.85, .8, 1.0], cC: [2.4, 2.3, 2.6], cD: [1.5, 1.45, 1.7] } },
  // One master well per world for 3-starring every level in it.
  ...THEMES.map((th, w) => ({ id: 'master_' + w, name: th.name + ' Master', minLevel: 1, minWorld: w, colors: rivalColors(th.hole || '#9c7dff', 1) }))
];
const skinById = id => SKINS.find(s => s.id === id) || SKINS[0];
function masteredWorlds() {
  const set = new Set();
  for (let w = 0; w < WORLD_LEVELS.length; w++) {
    const wl = WORLD_LEVELS[w];
    if (wl.length && wl.every(l => (save.stars[l.num] || 0) >= 3)) set.add(w);
  }
  return set;
}
function unlockedSkins(level, stars = 0, mastered = null) {
  return SKINS.filter(s => level >= (s.minLevel || 1) && stars >= (s.minStars || 0) && (s.minWorld == null || (mastered && mastered.has(s.minWorld))));
}
function playerSkins() {
  const p = profileFromXp(save.xp || 0);
  return unlockedSkins(p.level, totalStars(), masteredWorlds());
}
function nextSkinUnlock(p, stars, mastered) {
  for (const s of SKINS) {
    if (p.level >= (s.minLevel || 1) && stars >= (s.minStars || 0) && (s.minWorld == null || mastered.has(s.minWorld))) continue;
    if (s.minWorld != null) {
      const wl = WORLD_LEVELS[s.minWorld];
      const missing = wl.reduce((a, l) => a + Math.max(0, 3 - (save.stars[l.num] || 0)), 0);
      return { name: s.name, text: `Next: ${s.name} · 3★ all ${THEMES[s.minWorld].name} levels (${missing}★ to go)` };
    }
    if (s.minStars) return { name: s.name, text: `Next: ${s.name} · ${s.minStars}★ (${Math.max(0, s.minStars - stars)} to go)` };
    let need = 0;
    for (let lv = p.level; lv < s.minLevel; lv++) need += xpForNext(lv);
    need = Math.max(0, need - p.xp);
    return { name: s.name, text: `Next: ${s.name} at Lv ${s.minLevel} — ${number(need)} XP to go` };
  }
  return null;
}
function xpToNextLevel(p) { return Math.max(0, p.need - p.xp); }

function setHoleUniforms(uniforms, colors) {
  if (!uniforms) return;
  for (const key of ['cAura', 'cA', 'cB', 'cC', 'cD']) {
    const u = uniforms[key], v = colors[key];
    if (u && v) {
      if (u.value?.set) u.value.set(v[0], v[1], v[2]);
      else u.value = new THREE.Vector3(v[0], v[1], v[2]);
    }
  }
}
function applyHoleSkin(id) {
  if (typeof wellMat === 'undefined' || !wellMat) return;
  setHoleUniforms(wellMat.uniforms, skinById(id).colors);
}
function rivalColors(hex, gain = 1) {
  const c = new THREE.Color(hex);
  const r = c.r, g = c.g, b = c.b;
  return {
    cAura: [r * .25, g * .25, b * .3],
    cA: [(r * 1.5 + .18) * gain, (g * 1.5 + .18) * gain, (b * 1.5 + .18) * gain],
    cB: [(r * .95 + .05) * gain, (g * .95 + .05) * gain, (b * .95 + .05) * gain],
    cC: [Math.min(3.2, r * 2.1 + .7) * gain, Math.min(3.2, g * 2.1 + .7) * gain, Math.min(3.2, b * 2.1 + .7) * gain],
    cD: [Math.min(2.6, r * 1.4 + .25) * gain, Math.min(2.6, g * 1.4 + .25) * gain, Math.min(2.6, b * 1.4 + .25) * gain]
  };
}

let progressSaveTimer = 0;
function persistSoon() {
  if (progressSaveTimer) return;
  progressSaveTimer = setTimeout(() => { progressSaveTimer = 0; persist(); }, 420);
}
let lastXpTickAt = 0;
function addXP(amount, opts = {}) {
  amount = Math.max(0, Math.round(amount || 0));
  if (!amount || typeof save === 'undefined') return 0;
  const before = profileFromXp(save.xp || 0);
  save.xp = (save.xp || 0) + amount;
  if (typeof runXp === 'number') runXp += amount;
  const after = profileFromXp(save.xp);
  save.playerLevel = after.level;
  if (after.level > before.level) {
    for (let lv = before.level + 1; lv <= after.level; lv++) {
      const fresh = SKINS.filter(s => s.minLevel === lv);
      queueLevelUp({ level: lv, rank: rankForLevel(lv), skins: fresh });
    }
  }
  updateXPUI();
  if (!opts.silent && typeof sfx !== 'undefined') {
    const now = performance.now();
    if (now - lastXpTickAt > 190) { lastXpTickAt = now; sfx.xpTick(); }
  }
  persistSoon();
  return amount;
}

function updateXPUI() {
  const p = profileFromXp(save.xp || 0);
  const rank = rankForLevel(p.level);
  save.playerLevel = p.level;
  const rankLv = $('rankLv'), rankChip = $('rankChip');
  if (rankLv) rankLv.textContent = 'LV ' + p.level;
  if (rankChip) {
    rankChip.style.setProperty('--xp', (p.pct * 100).toFixed(1) + '%');
    rankChip.title = rank.name + ' · ' + p.xp + ' / ' + p.need + ' XP';
    rankChip.setAttribute('aria-label', 'Level ' + p.level + ', ' + rank.name + ', ' + p.xp + ' of ' + p.need + ' XP');
  }
  const hudLv = $('hudLv'), hudFill = $('hudXpFill'), hudText = $('hudXpText');
  if (hudLv) hudLv.textContent = 'LV ' + p.level + ' · ' + rank.name;
  if (hudFill) hudFill.style.width = (p.pct * 100).toFixed(1) + '%';
  if (hudText) hudText.textContent = number(p.xp) + ' / ' + number(p.need) + ' XP';
  const homeProfile = $('homeProfile');
  if (homeProfile) {
    const stars = totalStars(), mastered = masteredWorlds(), next = nextSkinUnlock(p, stars, mastered);
    homeProfile.innerHTML = `<div class="hpTop"><span>Level ${p.level} · ${rank.name}</span><b id="homeLevel">LV ${p.level}</b></div>
      <div class="homeXp"><i style="width:${(p.pct * 100).toFixed(1)}%"></i></div>
      <small>${number(p.xp)} / ${number(p.need)} XP${next ? ' · ' + next.text : ' · All styles unlocked'}</small>`;
  }
}

let levelUpQueue = [], levelUpBusy = false;
function queueLevelUp(info) {
  levelUpQueue.push(info);
  if (!levelUpBusy) showNextLevelUp();
}
function showNextLevelUp() {
  const el = $('levelUp');
  if (!el) { levelUpBusy = false; return; }
  if (!levelUpQueue.length) { levelUpBusy = false; el.classList.remove('show'); return; }
  levelUpBusy = true;
  const info = levelUpQueue.shift();
  const fresh = info.skins || [];
  // During play the full card would cover the chase; show a compact banner instead.
  const compact = ['playing', 'closing'].includes(state);
  el.classList.toggle('compact', compact);
  if (compact) {
    el.innerHTML = `<div class="lvlCard">
      <span class="lvlKicker">Level up</span>
      <strong>Lv ${info.level}</strong>
      ${fresh.length ? `<small>New style · ${fresh.map(s => s.name).join(' + ')}</small>` : ''}
    </div>`;
  } else {
    el.innerHTML = `<div class="lvlCard">
      <span class="lvlKicker">Level up</span>
      <strong>Level ${info.level}</strong>
      <em>${info.rank.name}</em>
      ${fresh.length ? `<small>New well style unlocked · ${fresh.map(s => s.name).join(' + ')}</small>` : '<small>Keep swallowing. The Hum is getting louder.</small>'}
    </div>`;
  }
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  if (typeof sfx !== 'undefined') {
    if (!compact) sfx.levelUp(info.level);
    if (fresh.length) setTimeout(() => sfx.skinUnlock(), compact ? 180 : 360);
  }
  const hold = compact ? 950 : fresh.length ? 2250 : 1680;
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(showNextLevelUp, 130);
  }, hold);
}

/* Story unlock rules shared by the journal and chapter panels. */
function storyUnlockedCount(w) {
  const wl = WORLD_LEVELS[w]; if (!wl || !wl.length) return 0;
  const first = wl[0].num;
  if (save.unlocked < first) return 0;
  const cleared = wl.filter(l => (save.stars[l.num] || 0) > 0).length;
  const chapters = WORLD_STORIES[w]?.chapters?.length || 3;
  if (chapters < 2) return 1;
  if (wl.length <= 5) return 1 + (cleared >= 2 ? 1 : 0) + (cleared >= wl.length ? 1 : 0);
  return 1 + (cleared >= 4 ? 1 : 0) + (cleared >= wl.length ? 1 : 0);
}
function totalStoriesUnlocked() {
  let n = 0;
  for (let w = 0; w < WORLD_COUNT; w++) n += storyUnlockedCount(w);
  return n;
}
const TOTAL_STORY_CHAPTERS = WORLD_STORIES.length * 3;
