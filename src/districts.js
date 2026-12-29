function spawnBuilding(type, x, z, r, rot, rng) {
  const def = BUILDINGS[type];
  if (!def) return;
  const s = r / def.fp;
  const b = new Builder();
  def.build(b, curPal, rng, mats(curPal, rng));
  detailRoof(b,type,def);
  const group = b.build({ cast: true, receive: true });
  group.scale.setScalar(s);
  group.position.set(x, Y_LOT, z);
  group.rotation.y = rot;
  if (def.spin) {
    const blades = makeWindmillBlades(curPal, rng);
    blades.position.set(0, 1.96, 0.46);
    blades.scale.setScalar(1);
    group.add(blades);
    spinners.push({ mesh: blades, speed: (rng() < 0.5 ? 1 : -1) * (0.65 + rng() * 0.35) });
  }
  levelRoot.add(group);
  objects.push({ id: ++objectSeq, kind: 'building', type, name: def.name, group, x, z, y0: Y_LOT, r, s, h: def.h * s, rot, alive: true, fall: null });
}

function spawnProp(type, x, z, r, rot, baseY, rng) {
  const def = PROPS[type];
  if (!def) return;
  const s = r / def.fp;
  const b = new Builder();
  def.build(b, curPal, rng, mats(curPal, rng));
  const group = b.build({ cast: true, receive: true });
  group.scale.setScalar(s);
  group.position.set(x, baseY, z);
  group.rotation.y = rot;
  levelRoot.add(group);
  objects.push({ id: ++objectSeq, kind: 'prop', type, name: def.name, group, x, z, y0: baseY, r, s, h: def.h * s, rot, alive: true, fall: null });
}

function spawnRngProp(type, x, z, baseY, rng, radiusScale = 1, maxR = Infinity) {
  const def = PROPS[type];
  const r = Math.min(maxR, clamp(lerp(def.rMin, def.rMax, rng()) * radiusScale, 0.12, 1.2));
  const rot = (type === 'car' || type === 'van') ? (rng() < 0.5 ? 0 : Math.PI / 2) : rng() * Math.PI * 2;
  spawnProp(type, x, z, r, rot, baseY, rng);
  return r;
}

function buildScene(cfg) {
  clearLevel();
  pulseCooldown=magnet=roundEaten=0;
  curCfg = cfg;
  const theme = THEMES[cfg.theme], P = theme.pal;
  curTheme = theme; curPal = P;
  const rng = mulberry32(cfg.seed);
  const N = cfg.N, halfRoadGrid = N * PITCH / 2;
  const roadHalf = halfRoadGrid + ROAD_W / 2;
  const slabSize = roadHalf * 2 + 2.2;
  const cityHalf = slabSize / 2;
  const sizeMul = cfg.sizeMul || 1;
  const startX = (N % 2 === 1) ? PITCH / 2 : 0;
  const startZ = mode === 'chaos' ? PITCH : startX;
  const bound = roadHalf - 0.25;
  levelInfo = { N, bound, roadHalf, slabSize, cityHalf, startX, startZ, goal: cfg.goal, time: cfg.time, themeIndex: cfg.theme, pitch: PITCH, roadW: ROAD_W };
  hole.x = startX; hole.z = startZ; hole.vx = 0; hole.vz = 0; hole.r = START_R; hole.rTarget = START_R;
  camFocus.x = startX; camFocus.z = startZ; camFocus.r = START_R;
  timeLeft = cfg.time; elapsed = 0; score = 0; streak = 0; lastEatAt = -99; totalEaten = 0; buildingsEaten = 0;
  holePulse = 0; shake = 0;

  levelRoot = new THREE.Group();
  scene.add(levelRoot);

  lightDistrict();

  const sb = new Builder();
  makeStreet(sb,theme);
  const matWalk = M('paving', P.sidewalk);
  const lotMats = P.lot.map(c => M('grass', c));

  // block lots
  const quadR = [0.84 * sizeMul, 1.14 * sizeMul];
  const duoR = [1.23 * sizeMul, 1.5 * sizeMul];
  const sMz = 1 + (sizeMul - 1) * 0.55;
  const singleR = [1.95 * sMz, 2.58 * sMz];
  const blocks = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const bx = (i - (N - 1) / 2) * PITCH, bz = (j - (N - 1) / 2) * PITCH;
    const blk = { bx, bz };
    blocks.push(blk);
    // Chaos districts use independent slabs. The level underneath remains navigable.
    const bed = mode === 'chaos' ? new Builder() : sb;
    if (bed !== sb) blk.bed = bed;
    bed.box(matWalk, bx, 0.065, bz, BLOCK_W + 0.06, 0.09, BLOCK_W + 0.06);
    bed.box(lotMats[Math.floor(rng() * lotMats.length)], bx, 0.105, bz, 5.9, 0.08, 5.9);
    if (theme.id === 'neon' || theme.id === 'future') {
      // glowing kerb strips
      const nMat = M('glow', theme.id === 'neon' ? pick(P.neon, rng) : pick(P.neon, rng));
      bed.box(nMat, bx, 0.112, bz + 2.98, 5.88, 0.018, 0.045);
      bed.box(nMat, bx, 0.112, bz - 2.98, 5.88, 0.018, 0.045);
      bed.box(nMat, bx + 2.98, 0.112, bz, 0.045, 0.018, 5.88);
      bed.box(nMat, bx - 2.98, 0.112, bz, 0.045, 0.018, 5.88);
    }
  }

  // buildings
  const themeB = theme;
  for (const blk of blocks) {
    const { bx, bz } = blk;
    const near = Math.abs(bx - startX) < PITCH * 1.25 && Math.abs(bz - startZ) < PITCH * 1.25;
    const sp = themeB.layout.single * (near ? 0.6 : 1);
    const dp = themeB.layout.duo;
    const roll = rng();
    if (roll < sp) {
      const type = wpick(themeB.single, rng);
      const r = lerp(singleR[0], singleR[1], rng());
      const rn = rng();
      const rot = rn < 0.62 ? (rng() - 0.5) * 0.16 : (rn < 0.81 ? Math.PI / 2 : -Math.PI / 2);
      spawnBuilding(type, bx, bz, r, rot, rng);
    } else if (roll < sp + dp) {
      const axis = rng() < 0.5 ? 'x' : 'z';
      for (const s of [-1, 1]) {
        const type = wpick(themeB.duo, rng);
        const r = lerp(duoR[0], duoR[1], rng());
        const rot = (rng() - 0.5) * 0.16 + (rng() < 0.16 ? Math.PI / 2 : 0);
        if (axis === 'x') spawnBuilding(type, bx + s * 1.66, bz, r, rot, rng);
        else spawnBuilding(type, bx, bz + s * 1.66, r, rot, rng);
      }
    } else {
      const slots = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
      for (const [sx, sz] of slots) {
        const type = wpick(themeB.quad, rng);
        const r = lerp(quadR[0], quadR[1], rng());
        const rn = rng();
        const rot = (rn < 0.62 ? 0 : rn < 0.81 ? Math.PI / 2 : -Math.PI / 2) + (rng() - 0.5) * 0.14;
        spawnBuilding(type, bx + sx * 1.56, bz + sz * 1.56, r, rot, rng);
      }
    }
  }

  // sidewalk props (the nearest corner to the start is always a small snack)
  const propScale = 1 + (sizeMul - 1) * 0.45;
  const density = N >= 5 ? 0.82 : 1;
  const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (const { bx, bz } of blocks) {
    const nx = startX >= bx ? 1 : -1, nz = startZ >= bz ? 1 : -1;
    const near = Math.abs(bx - startX) < PITCH * 1.25 && Math.abs(bz - startZ) < PITCH * 1.25;
    for (const [sx, sz] of corners) {
      const px = bx + sx * 3.07, pz = bz + sz * 3.07;
      if (sx === nx && sz === nz) {
        const type = pick(themeB.starter, rng);
        const def = PROPS[type];
        let r = lerp(def.rMin, Math.min(def.rMax, 0.41), rng()) * (near ? 0.95 : 1.05);
        r = clamp(r, 0.14, 0.44);
        spawnProp(type, px + (rng() - 0.5) * 0.12, pz + (rng() - 0.5) * 0.12, r, rng() * Math.PI * 2, Y_WALK, rng);
      } else if (rng() < 0.64 * density) {
        spawnRngProp(wpick(themeB.props, rng), px + (rng() - 0.5) * 0.14, pz + (rng() - 0.5) * 0.14, Y_WALK, rng, propScale);
      }
    }
    // edge props
    if (rng() < 0.52 * density) {
      const side = Math.floor(rng() * 4), u = (rng() * 2 - 1) * 1.85;
      let px = bx, pz = bz;
      if (side === 0) { px += 3.09; pz += u; } else if (side === 1) { px -= 3.09; pz += u; }
      else if (side === 2) { pz += 3.09; px += u; } else { pz -= 3.09; px += u; }
      spawnRngProp(wpick(themeB.props, rng), px, pz, Y_WALK, rng, propScale);
    }
  }

  // parked / driving cars along the streets
  let cars = 0;
  for (const { bx, bz } of blocks) {
    if (cars >= 13 || rng() > 0.44) continue;
    const side = Math.floor(rng() * 4), along = (rng() * 2 - 1) * 2.2, lane = rng() < 0.5 ? 0.45 : -0.45;
    const type = rng() < 0.74 ? 'car' : 'van';
    const def = PROPS[type];
    const r = clamp(lerp(def.rMin, def.rMax, rng()) * (1 + (sizeMul - 1) * 0.3), 0.4, 0.98);
    if (side === 0) spawnProp(type, bx + PITCH / 2 + lane, bz + along, r, 0, Y_ROAD, rng);
    else if (side === 1) spawnProp(type, bx - PITCH / 2 + lane, bz + along, r, 0, Y_ROAD, rng);
    else if (side === 2) spawnProp(type, bx + along, bz + PITCH / 2 + lane, r, Math.PI / 2, Y_ROAD, rng);
    else spawnProp(type, bx + along, bz - PITCH / 2 + lane, r, Math.PI / 2, Y_ROAD, rng);
    cars++;
  }

  // four guaranteed bite-sized snacks right around the starting intersection
  const snacks = [[1.55, 0], [-1.55, 0], [0, 1.55], [0, -1.55]];
  for (let k = 0; k < 4; k++) {
    const type = themeB.snack[k % themeB.snack.length], def = PROPS[type];
    let r = lerp(def.rMin, Math.min(def.rMax, 0.31), rng());
    r = clamp(r, 0.14, 0.32);
    spawnProp(type, startX + snacks[k][0] + (rng() - 0.5) * 0.2, startZ + snacks[k][1] + (rng() - 0.5) * 0.2, r, rng() * Math.PI * 2, Y_ROAD, rng);
  }

  // Dressing gets an independent seed. It never shifts the original campaign layout.
  const extra=mulberry32(cfg.seed+56713);
  if(mode==='chaos'){
    for(const block of blocks){
      dressBlocks(block.bed,[block],theme,extra);
      const g=block.bed.build({cast:false});
      delete block.bed;
      g.children[0].geometry.translate(-block.bx,0,-block.bz);
      g.position.set(block.bx,0,block.bz);
      block.slab=g;levelRoot.add(g);
    }
    placeChaosSnacks(extra);
  }else dressBlocks(sb,blocks,theme,extra);
  decorateShore(sb,theme,extra);
  levelRoot.add(sb.build({cast:false}));
  levelInfo.blocksArr=blocks;
  atmosphere(theme,extra);
  makeMarkers();
  spawnCrowd(theme,extra,blocks);
  setupRivalsForRound();
  if(mode==='chaos')buildEncounter();
  well.visible=true;
  clearSparks();
  updateGameCamera(0,true);
  updateWell(0);
  if(typeof updateCrowd==='function')updateCrowd(0);
}

