function updatePlaying(dt) {
  moveTargets(dt);
  if (!clockHold) { elapsed += dt; timeLeft -= dt; }

  const r = hole.r;
  const sp = (5.3 + r * 1.4) * (mode==='chaos' ? chaosSpeed() : 1);
  const mag = Math.hypot(input.x, input.y);
  const sc = mag > 1 ? 1 / mag : 1;
  const tx = input.x * sc * sp, tz = input.y * sc * sp;
  const k = 1 - Math.exp(-dt * 11);
  hole.vx += (tx - hole.vx) * k;
  hole.vz += (tz - hole.vz) * k;
  hole.x += hole.vx * dt;
  hole.z += hole.vz * dt;
  const b = levelInfo.bound;
  if (hole.x < -b) { hole.x = -b; hole.vx = 0; } else if (hole.x > b) { hole.x = b; hole.vx = 0; }
  if (hole.z < -b) { hole.z = -b; hole.vz = 0; } else if (hole.z > b) { hole.z = b; hole.vz = 0; }

  // the hole visual catches up to its new area (the first 35% lands instantly as a gulp)
  hole.r += (hole.rTarget - hole.r) * (1 - Math.exp(-dt * 6.5));
  if (Math.abs(hole.rTarget - hole.r) < 0.0015) hole.r = hole.rTarget;

  // the gravity pulse wave leads its pull: reach matches the visible expanding ring
  if(mode==='chaos'&&!clockHold)updateEncounter(dt);
  if(state!=='playing')return;
  const eatLimit = edibleLimit();
  const reach = hole.r * (.98 + (magnet > 0 ? 1.67 * (1 - magnet) : 0));
  updateSuction(dt, eatLimit, reach);
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i];
    if (o.r > eatLimit) continue;
    if (mode==='chaos')pullMutation(o,dt);
    const dx = o.x - hole.x, dz = o.z - hole.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < reach + o.r * 0.32) {
      swallow(o, i);
      if (state !== 'playing') break;
    }
  }

  // chain lapse feedback: a short descending fizzle instead of silent decay
  if (streak > 1 && !chainBroken && elapsed - lastEatAt >= 2.1) {
    chainBroken = true;
    if (streak >= 4) { sfx.chainBreak(); vibrate(6); }
  }
  // pulse recharge cue
  if (pulseCooldown <= 0 && pulseWasCooling) { pulseWasCooling = false; sfx.pulseReady(); vibrate(12); }
  else if (pulseCooldown > 0) pulseWasCooling = true;

  if(mode==='rival'&&typeof updateRivals==='function'&&state==='playing')updateRivals(dt);
  if(mode==='rival'&&state==='playing'&&objects.length===0&&typeof finishRivalRound==='function')finishRivalRound('empty');
  if(mode==='rush' && roundEaten>=RUSH_QUOTA && state==='playing' && timeLeft>0) advanceRound();
  if (state === 'playing' && timeLeft <= 0) {
    timeLeft = 0;
    if(mode==='rival'&&typeof finishRivalRound==='function')finishRivalRound('timer');
    else onTimeUp();
  }
}

// Ease nearby edible objects toward the rim before they fall in. Render-only:
// gameplay positions (o.x/o.z) never change, so simulation stays deterministic.
function updateSuction(dt, eatLimit, reach) {
  const k = 1 - Math.exp(-dt * 9.5);
  const horizon = Math.max(reach * 1.35, hole.r * 2.4);
  for (const o of objects) {
    const dx = hole.x - o.x, dz = hole.z - o.z;
    const dist = Math.hypot(dx, dz) || 1e-4;
    let tx = 0, tz = 0;
    if (o.r <= eatLimit && dist < horizon) {
      const want = Math.min(Math.max(0, dist - reach * .62), (horizon - dist) * .42) * (magnet > 0 ? 1 : .62);
      tx = dx / dist * want; tz = dz / dist * want;
    }
    o.pullX = (o.pullX || 0) + (tx - (o.pullX || 0)) * k;
    o.pullZ = (o.pullZ || 0) + (tz - (o.pullZ || 0)) * k;
    if (!o.pullX && !o.pullZ) continue;
    o.group.position.x = o.x + o.pullX;
    o.group.position.z = o.z + o.pullZ;
  }
}

function swallow(o, idx) {
  o.alive = false;
  objects.splice(idx, 1);
  if (elapsed - lastEatAt < 2.1) streak++; else streak = 1;
  chainBroken = false;
  lastEatAt = elapsed;
  const mult = 1 + Math.min(streak - 1, 10) * 0.1;
  const base = Math.round((o.kind === 'building' ? 28 : 8) + o.r * o.r * 72);
  maxChain=Math.max(maxChain,streak);roundEaten++;
  const taxi=o.type==='taxi';
  const pts = Math.round((base+(taxi?180:0))*mult*(mode==='rush'?1+(round-1)*.25:1));
  if(mode==='rush'){
    const bonus=Math.min(BONUS_LIMIT-bonusEarned,(taxi?2:0)+(streak%8===0?1:0));
    if(bonus){
      timeLeft+=bonus;bonusEarned+=bonus;
      if(bonusEarned===BONUS_LIMIT)hint('All 30 bonus seconds earned. Keep the chain going for points.',3400);
      callout((taxi?'Sky cab':'Chain bonus')+'  +'+bonus+'s');
    }
  }
  burst(o);
  score += pts; totalEaten++;
  if (o.kind === 'building') buildingsEaten++;
  // gulp: a chunk of the growth lands immediately so every bite visibly swells the well
  registerBite(o);
  const before = hole.rTarget;
  hole.rTarget = Math.sqrt(hole.rTarget * hole.rTarget + GROW_K * o.r * o.r * (mode==='chaos'?chaosGrowth():1));
  hole.r += (hole.rTarget - before) * 0.35;
  const xpGain=addXP(Math.max(2,Math.round(pts/22)+Math.round(o.r*2.5)));

  const bigFall = o.kind === 'building' && o.r >= 1.05;
  const dur = Math.min(.9,.46+o.r*.15)+(taxi?.16:0);
  const tilt = (o.kind === 'building' ? 0.55 : 0.85) * (0.6 + Math.random() * 0.6);
  o.fall = {
    t: 0, dur, x0: o.x + (o.pullX || 0), z0: o.z + (o.pullZ || 0), y0: o.group.position.y, rot: o.rot,
    rx: (hole.z-o.z)/hole.r*tilt+(taxi?1.27:0), rz: (o.x-hole.x)/hole.r*tilt,
    spin: (Math.random() - 0.5) * 2.2, s: o.s, h: o.h, big: bigFall
  };
  falling.push(o);

  // Every bite kicks: size-scaled pulse, zoom punch, shake, shards and shockwave.
  const building = o.kind === 'building';
  const heavy = building || o.r >= .8 || taxi;
  holePulse = Math.min(1.35, holePulse + (building ? 1 : Math.min(.62, .26 + o.r * .32)));
  camKick = Math.min(.09, camKick + (heavy ? .036 + o.r * .02 : .012 + o.r * .02));
  if (heavy) {
    shake = Math.min(0.7, shake + 0.12 + o.r * 0.07);
    vibrate(o.r > 1.8 ? 28 : o.r > 1.1 ? 18 : 11);
    shockwave(o.x, o.z, taxi ? '#ffd45a' : '#ffcf8a', .8 + o.r * 1.7, .85 + o.r * .45);
  } else if (o.r > .5) {
    shockwave(o.x, o.z, '#cf9aff', .55 + o.r * 1.1, .45);
  }
  if (o.r >= .9) hitStop = Math.max(hitStop, Math.min(.11, .035 + o.r * .025));
  if (building && typeof startleCrowd === 'function') startleCrowd(o.x, o.z, 4.2 + o.r * 1.5);
  if(!chaos?.dropping)onEatFX(o, pts, mult, base, streak, xpGain);

  if (mode==='campaign' && hole.rTarget >= levelInfo.goal - 0.0005) {
    onLevelWon();
  } else if (mode==='rival' && typeof checkRivalPlayerWin==='function') {
    checkRivalPlayerWin();
  }
}

function updateFalling(dt) {
  for (let i = falling.length - 1; i >= 0; i--) {
    const o = falling[i], f = o.fall, g = o.group;
    f.t += dt;
    const t = Math.min(1, f.t / f.dur);
    const e=t*t, ease=1-(1-t)**2.6;
    const target=f.eater||hole;
    const dx=f.x0-target.x,dz=f.z0-target.z;
    const a=t*(f.big?.88:1.75),c=Math.cos(a),s=Math.sin(a);
    g.position.x=target.x+(dx*c-dz*s)*(1-ease);
    g.position.z=target.z+(dx*s+dz*c)*(1-ease);
    g.position.y=f.y0*(1-t)+Math.sin(Math.PI*t)*(f.big?.49:.39)-(f.h+.53)*e*t;
    g.rotation.x=f.rx*t;
    g.rotation.z=f.rz*t;
    g.rotation.y=f.rot+f.spin*e;
    const sc = f.s * (1 - 0.64 * e);
    g.scale.set(sc, sc * (1 - 0.22 * e), sc);
    if (t >= 1) {
      g.visible = false;
      falling.splice(i, 1);
    }
  }
}
