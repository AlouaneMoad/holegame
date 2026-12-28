function makePrismGeo() {
  // unit gable roof: x in [-.5,.5], y in [0,1] (ridge at x=0), z in [-.5,.5]
  const A = [0, 1, 0.5], B = [0, 1, -0.5], C = [0.5, 0, -0.5], D = [0.5, 0, 0.5];
  const E = [-0.5, 0, 0.5], F = [-0.5, 0, -0.5];
  const tris = [
    [-0.5, 0, 0.5, 0.5, 0, 0.5, 0, 1, 0.5],       // front gable (+z)
    [0.5, 0, -0.5, -0.5, 0, -0.5, 0, 1, -0.5],    // back gable (-z)
    [...A, ...C, ...B], [...A, ...D, ...C],       // right slope
    [...A, ...B, ...F], [...A, ...F, ...E]        // left slope
  ];
  const arr = new Float32Array(tris.length * 9);
  tris.forEach((t, i) => arr.set(t, i * 9));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  g.computeVertexNormals();
  return g;
}
const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cone4: new THREE.ConeGeometry(0.5, 1, 4),
  cone6: new THREE.ConeGeometry(0.5, 1, 6),
  cone8: new THREE.ConeGeometry(0.5, 1, 8),
  dome: new THREE.SphereGeometry(0.5, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2),
  prism: makePrismGeo()
};
const _bv = new THREE.Vector3(), _bq = new THREE.Quaternion(), _be = new THREE.Euler(), _bs = new THREE.Vector3(), _bm = new THREE.Matrix4();

function mats(P, rng) {
  const leaf = pick(P.leaf, rng);
  const leafM = M('matte', leaf);
  return {
    wall: M('matte', pick(P.wall, rng)), roof: M('matte', pick(P.roof, rng)), accent: M('matte', pick(P.accent, rng)),
    accent2: M('matte', pick(P.accent, rng)), trim: M('matte', P.trim), win: M(P.winType==='glow'?'glow':'glass', pick(P.windows, rng)),
    door: M('matte', pick(P.doors, rng)), stone: M('matte', pick(P.stone, rng)), dark: M('matte', P.dark),
    darkGlow: M('glow', pick(P.windows, rng)), glass: M('glass', P.glass), neon: M('glow', pick(P.neon, rng)),
    neon2: M('glow', pick(P.neon, rng)), brick: M('matte', P.brick), metal: M('metal', P.metal),
    leaf: leafM, leaf2: M('matte', pick(P.leaf, rng)), trunk: M('matte', P.trunk), wood: M('matte', P.wood),
    aw1: M('matte', P.awning[0]), aw2: M('matte', P.awning[1 % P.awning.length]), aw3: M('matte', P.awning[2 % P.awning.length]),
    glowWarm: M('glow', '#ffe08a'), glowCool: M('glow', '#8fe9ff'), glowWhite: M('glow', '#ffffff'),
    red: M('matte', '#e04646'), orange: M('matte', '#ff8a3a'), yellow: M('matte', '#ffd23f'),
    gold: M('glow', '#ffd45a'), rubber: M('matte', '#1c1c26')
  };
}
function gridFront(b, mat, xs, ys, w, h, z, depth = 0.05) {
  for (const y of ys) for (const x of xs) b.box(mat, x, y, z, w, h, depth);
}
function gridSide(b, mat, x, zs, ys, w, h, depth = 0.05) {
  for (const y of ys) for (const z of zs) b.box(mat, x, y, z, depth, h, w);
}

/* ============================================================
   PROPS — small swallowable objects, built at "unit" size then
   scaled by object radius / fp
   ============================================================ */
const PROPS = {
  tree_round: { name: 'Tree', fp: 0.68, h: 1.65, rMin: 0.4, rMax: 0.62, build(b, P, rng, m) {
    b.cyl(M('matte', P.trunk), 0, 0.42, 0, 0.08, 0.13, 0.84, 8);
    const g = M('matte', pick(P.leaf, rng)), g2 = M('matte', pick(P.leaf, rng));
    b.sphere(g, 0, 1.12, 0, 0.58, 1, 0.94, 1, 10);
    b.sphere(g2, -0.3, 0.92, 0.14, 0.36, 1, 1, 1, 8);
    b.sphere(g, 0.3, 0.97, -0.12, 0.38, 1, 1, 1, 8);
  } },
  tree_pine: { name: 'Pine', fp: 0.56, h: 2.15, rMin: 0.36, rMax: 0.58, build(b, P, rng) {
    b.cyl(M('matte', P.trunk), 0, 0.42, 0, 0.07, 0.11, 0.84, 8);
    const g = M('matte', pick(P.leaf, rng)), g2 = M('matte', pick(P.leaf, rng));
    b.cone(g, 0, 1.0, 0, 0.58, 0.72, 8);
    b.cone(g2, 0, 1.44, 0, 0.45, 0.64, 8);
    b.cone(g, 0, 1.86, 0, 0.32, 0.56, 8);
  } },
  tree_palm: { name: 'Palm', fp: 0.8, h: 2.05, rMin: 0.42, rMax: 0.62, build(b, P, rng) {
    const tr = M('matte', P.trunk);
    b.cyl(tr, 0, 0.35, 0, 0.09, 0.12, 0.72, 8, 0, 0, 0.05);
    b.cyl(tr, 0.05, 0.96, 0, 0.08, 0.1, 0.62, 8, 0, 0, 0.07);
    b.cyl(tr, 0.1, 1.5, 0, 0.07, 0.09, 0.52, 8, 0, 0, 0.05);
    const g = M('matte', pick(P.leaf, rng)), g2 = M('matte', pick(P.leaf, rng));
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3 + 0.25;
      b.box(k % 2 ? g : g2, Math.cos(a) * 0.38, 1.74 + (k % 2) * 0.03, Math.sin(a) * 0.38, 0.92, 0.055, 0.25, -a, 0, -0.26);
    }
    b.sphere(g, 0, 1.8, 0, 0.2, 1, 0.6, 1, 7);
    const nut = M('matte', P.trunk);
    b.sphere(nut, 0.12, 1.62, 0.12, 0.085, 1, 1, 1, 7);
    b.sphere(nut, -0.1, 1.6, 0.06, 0.08, 1, 1, 1, 7);
  } },
  tree_dead: { name: 'Dead Tree', fp: 0.62, h: 1.8, rMin: 0.36, rMax: 0.56, build(b, P) {
    const tr = M('matte', P.trunk);
    b.cyl(tr, 0, 0.7, 0, 0.07, 0.15, 1.4, 7, 0, 0, 0.04);
    b.box(tr, 0.25, 1.12, 0, 0.55, 0.08, 0.09, 0, 0, 0.75);
    b.box(tr, -0.23, 1.32, 0.03, 0.5, 0.07, 0.08, 0.3, 0, -0.7);
    b.box(tr, 0.05, 1.55, -0.05, 0.42, 0.06, 0.07, -0.9, 0, 1.15);
    b.box(tr, 0.05, 0.9, 0.2, 0.4, 0.06, 0.07, 0.4, 0, -0.4);
  } },
  tree_lollipop: { name: 'Lollipop Tree', fp: 0.42, h: 1.85, rMin: 0.3, rMax: 0.5, build(b, P, rng, m) {
    b.cyl(m.trim, 0, 0.65, 0, 0.035, 0.045, 1.3, 7);
    const c1 = M('glow', pick(['#ff5fa2', '#4de3ff', '#ffd23f', '#9c6bff', '#6bffcf'], rng));
    const c2 = M('glow', '#ffffff');
    b.cyl(c1, 0, 1.45, 0, 0.3, 0.3, 0.09, 16, Math.PI / 2, 0, 0);
    b.cyl(c2, 0, 1.45, 0.05, 0.2, 0.2, 0.03, 16, Math.PI / 2, 0, 0);
    b.cyl(c1, 0, 1.45, 0.07, 0.09, 0.09, 0.03, 12, Math.PI / 2, 0, 0);
  } },
  bush: { name: 'Bush', fp: 0.48, h: 0.65, rMin: 0.26, rMax: 0.45, build(b, P, rng) {
    const g = M('matte', pick(P.leaf, rng)), g2 = M('matte', pick(P.leaf, rng));
    b.sphere(g, 0, 0.32, 0, 0.34, 1, 0.85, 1, 8);
    b.sphere(g2, -0.24, 0.26, 0.1, 0.24, 1, 0.85, 1, 8);
    b.sphere(g, 0.24, 0.27, -0.06, 0.25, 1, 0.85, 1, 8);
    if (rng() < 0.4) b.sphere(M('glow', pick(['#ff8fc7', '#ffd23f', '#fff'], rng)), 0.08, 0.6, 0.06, 0.06, 1, 1, 1, 6);
  } },
  flower_patch: { name: 'Flowers', fp: 0.42, h: 0.38, rMin: 0.2, rMax: 0.34, build(b, P, rng) {
    const stem = M('matte', pick(P.leaf, rng));
    const cols = ['#ff7aa8', '#ffd23f', '#ff9a4d', '#b58cff', '#fff', '#4de3ff'];
    for (let k = 0; k < 5; k++) {
      const a = k * 1.3, rr = 0.1 + (k % 2) * 0.12, x = Math.cos(a) * rr, z = Math.sin(a) * rr, hh = 0.2 + (k % 3) * 0.06;
      b.cyl(stem, x, hh / 2, z, 0.02, 0.025, hh, 5);
      b.sphere(M('glow', pick(cols, rng)), x, hh + 0.04, z, 0.07, 1, 0.7, 1, 6);
    }
  } },
  rock: { name: 'Rock', fp: 0.5, h: 0.6, rMin: 0.26, rMax: 0.48, build(b, P, rng) {
    const g = M('matte', pick(P.stone, rng)), g2 = M('matte', pick(P.stone, rng));
    b.add(g, new THREE.SphereGeometry(0.36, 7, 5), 0, 0.25, 0, 0, rng() * 3, 0, 1, 0.78, 1);
    b.add(g2, new THREE.SphereGeometry(0.24, 6, 4), 0.26, 0.16, 0.12, 0, rng() * 3, 0, 1, 0.75, 1);
  } },
  cactus: { name: 'Cactus', fp: 0.42, h: 1.05, rMin: 0.24, rMax: 0.4, build(b, P) {
    const g = M('matte', pick(P.leaf, rng => 0.3));
    const g2 = M('matte', '#4f9a5a');
    b.cyl(g, 0, 0.45, 0, 0.13, 0.15, 0.9, 8);
    b.sphere(g, 0, 0.9, 0, 0.13, 1, 0.7, 1, 8);
    b.cyl(g2, -0.27, 0.52, 0, 0.07, 0.075, 0.36, 7);
    b.cyl(g2, -0.2, 0.39, 0, 0.065, 0.065, 0.17, 7, 0, 0, Math.PI / 2);
    b.cyl(g2, 0.26, 0.62, 0, 0.065, 0.07, 0.32, 7);
    b.cyl(g2, 0.19, 0.5, 0, 0.06, 0.06, 0.16, 7, 0, 0, Math.PI / 2);
    b.sphere(M('glow', '#ff7aa8'), 0.02, 1.02, 0, 0.07, 1, 0.8, 1, 6);
  } },
  pumpkin: { name: 'Pumpkin', fp: 0.38, h: 0.52, rMin: 0.22, rMax: 0.36, build(b, P, rng) {
    const g = M('matte', '#ff8a2f'), g2 = M('matte', '#f06a1f');
    b.sphere(g, 0, 0.25, 0, 0.33, 1.1, 0.78, 1, 10);
    b.sphere(g2, -0.13, 0.25, 0, 0.26, 0.8, 0.79, 1, 8);
    b.sphere(g2, 0.13, 0.25, 0, 0.26, 0.8, 0.78, 1, 8);
    b.cyl(M('matte', '#4f7a3a'), 0, 0.5, 0, 0.035, 0.05, 0.14, 6, 0, 0, 0.2);
    if (rng() < 0.55) {
      const gl = M('glow', '#ffe08a');
      b.box(gl, -0.1, 0.3, 0.3, 0.07, 0.07, 0.04, 0, 0, 0.78);
      b.box(gl, 0.1, 0.3, 0.3, 0.07, 0.07, 0.04, 0, 0, -0.78);
      b.box(gl, 0, 0.2, 0.32, 0.14, 0.05, 0.04);
    }
  } },
  haybale: { name: 'Hay Bale', fp: 0.5, h: 0.64, rMin: 0.3, rMax: 0.46, build(b, P, rng) {
    const g = M('matte', '#e9b84a'), g2 = M('matte', '#f7d06a'), band = M('matte', '#a8732f');
    b.cyl(g, 0, 0.33, 0, 0.33, 0.33, 0.78, 14, 0, 0, Math.PI / 2);
    b.cyl(g2, -0.2, 0.33, 0, 0.34, 0.34, 0.07, 14, 0, 0, Math.PI / 2);
    b.cyl(g2, 0.2, 0.33, 0, 0.34, 0.34, 0.07, 14, 0, 0, Math.PI / 2);
    b.cyl(band, 0, 0.33, 0, 0.335, 0.335, 0.045, 14, 0, 0, Math.PI / 2);
  } },
  crate: { name: 'Crate', fp: 0.44, h: 0.6, rMin: 0.22, rMax: 0.34, build(b, P, rng) {
    const g = M('matte', P.wood), g2 = M('matte', P.trunk);
    b.box(g, 0, 0.3, 0, 0.62, 0.58, 0.62);
    b.box(g2, 0, 0.3, 0.315, 0.66, 0.08, 0.03);
    b.box(g2, 0, 0.06, 0.315, 0.66, 0.08, 0.03);
    b.box(g2, 0, 0.56, 0.315, 0.66, 0.08, 0.03);
    b.box(g2, 0.315, 0.3, 0, 0.03, 0.08, 0.66);
    b.box(g2, 0.315, 0.56, 0, 0.03, 0.08, 0.66);
    b.box(g2, 0, 0.6, 0, 0.66, 0.035, 0.66);
  } },
  barrel: { name: 'Barrel', fp: 0.34, h: 0.66, rMin: 0.2, rMax: 0.3, build(b, P, rng) {
    const g = M('matte', pick(P.awning, rng)), band = M('metal', P.metal);
    b.cyl(g, 0, 0.31, 0, 0.26, 0.29, 0.62, 12);
    b.cyl(band, 0, 0.16, 0, 0.295, 0.295, 0.06, 12);
    b.cyl(band, 0, 0.46, 0, 0.275, 0.275, 0.06, 12);
    b.cyl(band, 0, 0.62, 0, 0.25, 0.25, 0.035, 12);
  } },
  bench: { name: 'Bench', fp: 0.56, h: 0.8, rMin: 0.32, rMax: 0.44, build(b, P, rng) {
    const g = M('matte', P.wood), d = M('matte', P.dark);
    b.box(g, 0, 0.35, 0.02, 0.9, 0.07, 0.34);
    b.box(g, 0, 0.63, -0.16, 0.9, 0.3, 0.07, 0, -0.14);
    for (const x of [-0.36, 0.36]) {
      b.box(d, x, 0.18, 0.1, 0.07, 0.36, 0.07);
      b.box(d, x, 0.31, -0.14, 0.07, 0.64, 0.07);
    }
  } },
  trashcan: { name: 'Trash Can', fp: 0.28, h: 0.62, rMin: 0.16, rMax: 0.24, build(b, P, rng) {
    const g = M('matte', pick(['#3f7a63', '#3f5a7a', '#5a5f6a', '#7a4a44'], rng)), m = M('metal', P.metal);
    b.cyl(g, 0, 0.28, 0, 0.2, 0.17, 0.56, 12);
    b.cyl(m, 0, 0.57, 0, 0.225, 0.225, 0.05, 12);
    b.cyl(m, 0, 0.62, 0, 0.08, 0.1, 0.05, 8);
    b.cyl(m, 0, 0.3, 0, 0.205, 0.205, 0.045, 12);
  } },
  hydrant: { name: 'Hydrant', fp: 0.21, h: 0.42, rMin: 0.13, rMax: 0.19, build(b) {
    const g = M('matte', '#e04646'), d = M('matte', '#b52f36');
    b.cyl(d, 0, 0.03, 0, 0.15, 0.16, 0.06, 10);
    b.cyl(g, 0, 0.2, 0, 0.095, 0.12, 0.34, 10);
    b.sphere(g, 0, 0.37, 0, 0.11, 1, 0.8, 1, 8);
    b.cyl(d, 0, 0.42, 0, 0.045, 0.055, 0.07, 8);
    b.cyl(d, 0.14, 0.24, 0, 0.055, 0.055, 0.08, 8, 0, 0, Math.PI / 2);
    b.cyl(d, -0.14, 0.24, 0, 0.055, 0.055, 0.08, 8, 0, 0, Math.PI / 2);
  } },
  cone: { name: 'Traffic Cone', fp: 0.24, h: 0.5, rMin: 0.15, rMax: 0.22, build(b) {
    b.box(M('matte', '#e85a1f'), 0, 0.03, 0, 0.36, 0.06, 0.36);
    b.cyl(M('matte', '#ff7a2f'), 0, 0.26, 0, 0.04, 0.17, 0.44, 10);
    b.cyl(M('matte', '#ffffff'), 0, 0.27, 0, 0.085, 0.12, 0.1, 10);
  } },
  lamp: { name: 'Street Lamp', fp: 0.26, h: 2.35, rMin: 0.16, rMax: 0.24, build(b, P, rng, m) {
    const d = M('matte', P.dark);
    b.cyl(d, 0, 0.06, 0, 0.12, 0.15, 0.12, 8);
    b.cyl(d, 0, 1.08, 0, 0.04, 0.055, 2.0, 7);
    b.box(d, 0.13, 2.08, 0, 0.26, 0.05, 0.05);
    b.box(d, 0.24, 2.03, 0, 0.24, 0.09, 0.2);
    b.box(M('glow', pick(['#fff1b8', '#ffe08a', '#c9f7ff'], rng)), 0.24, 1.975, 0, 0.18, 0.035, 0.15);
  } },
  car: { name: 'Car', fp: 0.55, h: 0.64, rMin: 0.46, rMax: 0.62, build(b, P, rng, m) {
    const col = pick(P.cars, rng), body = M('gloss', col), dark = M('matte', '#1d1f2b'), glass = M('gloss', '#9fd6ee');
    b.box(body, 0, 0.26, 0, 0.56, 0.22, 1.02);
    b.box(body, 0, 0.47, -0.03, 0.5, 0.22, 0.52);
    b.box(glass, 0, 0.48, 0.235, 0.43, 0.16, 0.045, 0, -0.22);
    b.box(glass, 0, 0.48, -0.295, 0.43, 0.16, 0.045, 0, 0.22);
    b.box(M('matte', col), 0, 0.585, -0.04, 0.46, 0.035, 0.46);
    for (const x of [-0.3, 0.3]) for (const z of [-0.32, 0.32]) b.cyl(dark, x, 0.13, z, 0.12, 0.12, 0.1, 10, 0, 0, Math.PI / 2);
    b.box(m.glowWarm, -0.18, 0.27, 0.515, 0.11, 0.07, 0.03);
    b.box(m.glowWarm, 0.18, 0.27, 0.515, 0.11, 0.07, 0.03);
    b.box(M('glow', '#ff5a4a'), -0.18, 0.28, -0.515, 0.11, 0.06, 0.03);
    b.box(M('glow', '#ff5a4a'), 0.18, 0.28, -0.515, 0.11, 0.06, 0.03);
  } },
  van: { name: 'Van', fp: 0.62, h: 0.86, rMin: 0.54, rMax: 0.74, build(b, P, rng) {
    const col = pick(P.cars, rng), body = M('gloss', col), dark = M('matte', '#1d1f2b'), glass = M('gloss', '#9fd6ee');
    b.box(body, 0, 0.44, 0, 0.62, 0.52, 1.16);
    b.box(body, 0, 0.75, -0.06, 0.58, 0.16, 1.0);
    b.box(glass, 0, 0.57, 0.555, 0.5, 0.27, 0.05, 0, -0.18);
    b.box(glass, 0.315, 0.6, 0.1, 0.04, 0.24, 0.44);
    b.box(glass, -0.315, 0.6, 0.1, 0.04, 0.24, 0.44);
    for (const x of [-0.33, 0.33]) for (const z of [-0.38, 0.38]) b.cyl(dark, x, 0.15, z, 0.135, 0.135, 0.1, 10, 0, 0, Math.PI / 2);
    b.box(M('glow', '#ffe08a'), -0.2, 0.32, 0.585, 0.11, 0.08, 0.03);
    b.box(M('glow', '#ffe08a'), 0.2, 0.32, 0.585, 0.11, 0.08, 0.03);
  } },
  bus: { name: 'Bus', fp: 0.9, h: 1.0, rMin: 0.76, rMax: 0.98, build(b, P, rng) {
    const col = pick(P.cars, rng), body = M('gloss', col), dark = M('matte', '#1d1f2b'), glass = M('gloss', '#9fd6ee');
    b.box(body, 0, 0.5, 0, 0.68, 0.68, 1.6);
    b.box(glass, 0, 0.64, 0.805, 0.56, 0.3, 0.04);
    b.box(glass, 0.345, 0.64, 0.35, 0.04, 0.28, 0.35);
    b.box(glass, -0.345, 0.64, 0.35, 0.04, 0.28, 0.35);
    b.box(glass, 0.345, 0.64, -0.15, 0.04, 0.28, 0.35);
    b.box(glass, -0.345, 0.64, -0.15, 0.04, 0.28, 0.35);
    for (const x of [-0.35, 0.35]) for (const z of [-0.52, 0.52]) b.cyl(dark, x, 0.16, z, 0.14, 0.14, 0.11, 10, 0, 0, Math.PI / 2);
    b.box(M('glow', '#ffe08a'), -0.22, 0.3, 0.805, 0.12, 0.08, 0.03);
    b.box(M('glow', '#ffe08a'), 0.22, 0.3, 0.805, 0.12, 0.08, 0.03);
  } },
  snowman: { name: 'Snowman', fp: 0.4, h: 1.28, rMin: 0.26, rMax: 0.4, build(b, P, rng, m) {
    const snow = M('matte', '#ffffff'), snow2 = M('matte', '#e6f1fb'), d = M('matte', '#2a2f3d');
    b.sphere(snow, 0, 0.3, 0, 0.3, 1, 0.92, 1, 10);
    b.sphere(snow2, 0, 0.68, 0, 0.22, 1, 1, 1, 10);
    b.sphere(snow, 0, 0.98, 0, 0.16, 1, 1, 1, 10);
    b.cone(M('matte', '#ff8a2f'), 0, 0.98, 0.22, 0.035, 0.18, 6, 0, Math.PI / 2);
    b.sphere(d, -0.055, 1.02, 0.145, 0.022, 1, 1, 1, 6);
    b.sphere(d, 0.055, 1.02, 0.145, 0.022, 1, 1, 1, 6);
    b.cyl(d, 0, 1.19, 0, 0.13, 0.14, 0.16, 10);
    b.cyl(d, 0, 1.11, 0, 0.21, 0.21, 0.03, 12);
    b.cyl(M('matte', pick(P.accent, rng)), 0, 0.84, 0, 0.19, 0.21, 0.06, 10);
    b.box(M('matte', '#6a4a34'), 0.3, 0.7, 0, 0.04, 0.04, 0.5, 0, 0, 0.35);
    b.box(M('matte', '#6a4a34'), -0.3, 0.7, 0, 0.04, 0.04, 0.5, 0, 0, -0.35);
  } },
  tombstone: { name: 'Tombstone', fp: 0.34, h: 0.82, rMin: 0.22, rMax: 0.34, build(b, P, rng) {
    const g = M('matte', pick(P.stone, rng));
    b.box(g, 0, 0.3, 0, 0.44, 0.56, 0.14);
    b.cyl(g, 0, 0.58, 0, 0.22, 0.22, 0.14, 14, Math.PI / 2);
    b.box(M('matte', P.dark), 0, 0.42, 0.075, 0.26, 0.04, 0.02);
    b.box(M('matte', P.dark), 0, 0.52, 0.075, 0.18, 0.035, 0.02);
    b.box(M('matte', P.dark), 0, 0.6, 0.075, 0.12, 0.03, 0.02);
    b.box(M('matte', '#4a5a3a'), 0, 0.05, 0.12, 0.5, 0.1, 0.28);
  } },
  candy_small: { name: 'Cupcake', fp: 0.3, h: 0.66, rMin: 0.22, rMax: 0.36, build(b, P, rng, m) {
    b.cyl(m.trim, 0, 0.16, 0, 0.2, 0.16, 0.32, 12);
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; b.box(m.accent, Math.cos(a) * 0.19, 0.16, Math.sin(a) * 0.19, 0.045, 0.3, 0.03, -a); }
    b.sphere(M('gloss', pick(['#ff8fc7', '#ffd1e8', '#c9b3ff', '#8fefff', '#fff1b8'], rng)), 0, 0.39, 0, 0.22, 1, 0.8, 1, 10);
    b.sphere(M('gloss', '#ff5a6a'), 0, 0.57, 0, 0.075, 1, 1, 1, 8);
  } },
  gift: { name: 'Gift Box', fp: 0.44, h: 0.6, rMin: 0.24, rMax: 0.4, build(b, P, rng) {
    const g = M('gloss', pick(['#ff5f8a', '#4de3ff', '#ffd23f', '#9c6bff', '#6bffcf'], rng)), rb = M('gloss', pick(['#fff', '#ffe08a', '#ff8fc7'], rng));
    b.box(g, 0, 0.25, 0, 0.58, 0.5, 0.58);
    b.box(g, 0, 0.53, 0, 0.62, 0.08, 0.62);
    b.box(rb, 0, 0.28, 0, 0.12, 0.58, 0.61);
    b.box(rb, 0, 0.28, 0, 0.61, 0.58, 0.12);
    b.sphere(rb, -0.12, 0.62, 0, 0.1, 1, 0.7, 0.7, 7);
    b.sphere(rb, 0.12, 0.62, 0, 0.1, 1, 0.7, 0.7, 7);
  } },
  ball: { name: 'Beach Ball', fp: 0.36, h: 0.66, rMin: 0.24, rMax: 0.38, build(b, P, rng) {
    const c1 = pick(['#ff8fc7', '#4de3ff', '#ffd23f', '#9c6bff', '#6bffcf'], rng), c2 = '#ffffff', c3 = pick(['#ffd23f', '#ff5f8a', '#4de3ff'], rng);
    b.sphere(M('gloss', c1), 0, 0.31, 0, 0.3, 1, 1, 1, 14);
    b.torus(M('gloss', c2), 0, 0.31, 0, 0.285, 0.055, 0, 0, 0, Math.PI * 2, 18);
    b.torus(M('gloss', c3), 0, 0.31, 0, 0.285, 0.05, 0, Math.PI / 2, 0, Math.PI * 2, 18);
    b.sphere(M('glow', '#ffffff'), 0.16, 0.46, 0.16, 0.035, 1, 1, 1, 6);
  } },
  buoy: { name: 'Buoy', fp: 0.34, h: 0.72, rMin: 0.2, rMax: 0.32, build(b, P, rng) {
    const red = M('gloss', '#e8553f'), wht = M('gloss', '#ffffff'), m = M('metal', P.metal);
    b.cyl(red, 0, 0.22, 0, 0.23, 0.27, 0.44, 12);
    b.cyl(wht, 0, 0.34, 0, 0.22, 0.235, 0.13, 12);
    b.cyl(m, 0, 0.47, 0, 0.12, 0.2, 0.08, 10);
    b.cyl(m, 0, 0.58, 0, 0.03, 0.04, 0.18, 6);
    b.sphere(M('glow', '#ffd45a'), 0, 0.68, 0, 0.07, 1, 1, 1, 7);
  } },
  solar: { name: 'Solar Panel', fp: 0.62, h: 0.86, rMin: 0.42, rMax: 0.62, build(b, P, rng, m) {
    const d = M('metal', P.metal), panel = M('gloss', '#163a6a'), line = M('glow', '#3ff2ff');
    b.cyl(d, 0, 0.24, 0, 0.05, 0.07, 0.48, 7);
    b.box(d, 0, 0.5, 0, 0.7, 0.05, 0.12);
    b.box(panel, 0, 0.62, 0, 1.0, 0.06, 0.64, 0, -0.34);
    for (const x of [-0.25, 0, 0.25]) b.box(line, x, 0.635, 0, 0.02, 0.07, 0.6, 0, -0.34);
    for (const z of [-0.18, 0, 0.18]) b.box(line, 0, 0.64 - z * 0.34 * -1, z, 1.0, 0.06, 0.018, 0, -0.34);
  } },
  toy_block_prop: { name: 'Toy Block', fp: 0.38, h: 0.52, rMin: 0.24, rMax: 0.36, build(b, P, rng) {
    const cols = ['#ff6b6b', '#ffd23f', '#4de3ff', '#7be07b', '#b58cff', '#ff9a4d'];
    const c1 = pick(cols, rng), c2 = pick(cols, rng);
    b.box(M('gloss', c1), 0, 0.24, 0, 0.52, 0.48, 0.52);
    b.box(M('gloss', c2), 0, 0.5, 0, 0.56, 0.06, 0.56);
    for (const x of [-0.14, 0.14]) for (const z of [-0.14, 0.14]) b.cyl(M('gloss', c2), x, 0.57, z, 0.075, 0.075, 0.07, 10);
    b.cyl(M('glow', '#fff'), 0, 0.26, 0.263, 0.13, 0.13, 0.03, 14, Math.PI / 2);
  } },
  bot: { name: 'Helper Bot', fp: 0.36, h: 0.92, rMin: 0.24, rMax: 0.36, build(b, P, rng, m) {
    const body = M('gloss', pick(['#e8f4f7', '#9ac9d8', '#ffd23f', '#ff8fc7'], rng)), dark = M('matte', '#182838'), glowM = M('glow', '#3ff2ff');
    b.box(dark, 0, 0.1, 0, 0.42, 0.16, 0.36);
    b.box(body, 0, 0.36, 0, 0.38, 0.36, 0.32);
    b.box(dark, 0, 0.67, 0, 0.3, 0.24, 0.27);
    b.box(glowM, -0.075, 0.68, 0.14, 0.075, 0.07, 0.03);
    b.box(glowM, 0.075, 0.68, 0.14, 0.075, 0.07, 0.03);
    b.box(body, -0.25, 0.38, 0, 0.11, 0.28, 0.14);
    b.box(body, 0.25, 0.38, 0, 0.11, 0.28, 0.14);
    b.cyl(dark, 0.08, 0.85, 0, 0.02, 0.025, 0.16, 6);
    b.sphere(M('glow', '#ffd23f'), 0.08, 0.94, 0, 0.05, 1, 1, 1, 7);
    b.box(glowM, 0, 0.34, 0.165, 0.16, 0.05, 0.02);
  } }
};

PROPS.cupcake_small = PROPS.candy_small;

/* ============================================================
   BUILDINGS — 30+ handcrafted kinds. Each fits roughly a unit
   radius footprint, then is scaled by the spawn radius / fp.
   ============================================================ */
const BUILDINGS = {
  house: { name: 'House', fp: 0.96, h: 1.4, build(b, P, rng, m) {
    const wall = M('matte', pick(P.wall, rng)), roof = M('matte', pick(P.roof, rng)), trim = m.trim;
    b.box(m.stone, 0, 0.05, 0, 1.36, 0.1, 1.1);
    b.box(wall, 0, 0.44, 0, 1.26, 0.72, 1.02);
    b.prism(roof, 0, 0.8, 0, 1.5, 0.52, 1.26);
    b.box(m.brick, 0.34, 1.07, -0.2, 0.16, 0.42, 0.16);
    b.box(trim, 0.34, 1.29, -0.2, 0.2, 0.07, 0.2);
    b.box(m.door, -0.2, 0.32, 0.525, 0.25, 0.44, 0.055);
    b.box(trim, -0.2, 0.1, 0.62, 0.36, 0.06, 0.2);
    b.box(m.stone, 0.25, 0.48, 0.525, 0.28, 0.24, 0.06);
    b.box(m.win, 0.25, 0.48, 0.535, 0.23, 0.19, 0.055);
    gridSide(b, m.win, 0.64, [-0.16, 0.16], [0.5], 0.26, 0.22);
    gridSide(b, m.win, -0.64, [-0.16, 0.16], [0.5], 0.26, 0.22);
    b.box(m.win, 0, 0.98, 0.627, 0.16, 0.16, 0.045);
    b.box(trim, 0, 0.98, 0.61, 0.22, 0.22, 0.035);
    if (rng() < 0.35) { b.sphere(m.leaf, -0.42, 0.22, 0.6, 0.14, 1, 0.8, 1, 7); b.sphere(m.leaf2, -0.42, 0.3, 0.6, 0.1, 1, 0.8, 1, 7); }
  } },
  cottage: { name: 'Cottage', fp: 0.95, h: 1.42, build(b, P, rng, m) {
    const wall = M('matte', pick(P.wall, rng)), roof = M('matte', pick(P.roof, rng)), trim = m.trim;
    b.box(m.stone, 0, 0.05, 0, 1.34, 0.1, 1.14);
    b.box(wall, 0, 0.4, 0, 1.2, 0.66, 0.98);
    b.pyr(roof, 0, 1.02, 0, 1.56, 0.64, 1.34);
    b.box(m.brick, 0.34, 1.02, -0.16, 0.15, 0.38, 0.15);
    b.box(trim, 0.34, 1.22, -0.16, 0.19, 0.06, 0.19);
    b.box(m.door, -0.24, 0.31, 0.505, 0.24, 0.46, 0.055);
    b.box(trim, -0.24, 0.1, 0.68, 0.5, 0.06, 0.34);
    b.box(trim, -0.46, 0.44, 0.83, 0.05, 0.66, 0.05);
    b.box(trim, -0.02, 0.44, 0.83, 0.05, 0.66, 0.05);
    b.prism(roof, -0.24, 0.74, 0.69, 0.66, 0.22, 0.44);
    b.box(m.win, 0.24, 0.44, 0.505, 0.3, 0.26, 0.055);
    b.box(m.accent, -0.12, 0.44, 0.52, 0.06, 0.3, 0.06);
    b.box(m.accent, 0.6, 0.44, 0.52, 0.06, 0.3, 0.06);
    b.box(m.win, 0.24, 0.26, 0.555, 0.36, 0.07, 0.12);
    b.sphere(m.leaf, 0.12, 0.33, 0.6, 0.07, 1, 1, 1, 6); b.sphere(m.leaf2, 0.36, 0.33, 0.6, 0.07, 1, 1, 1, 6);
    gridSide(b, m.win, 0.61, [-0.1, 0.16], [0.44], 0.24, 0.22);
    gridSide(b, m.win, -0.61, [0.22], [0.44], 0.24, 0.22);
  } },
  shop: { name: 'Corner Shop', fp: 0.98, h: 1.3, build(b, P, rng, m) {
    const wall = M('matte', pick(P.wall, rng)), accent = M('matte', pick(P.accent, rng)), trim = m.trim;
    const aw = [M('matte', P.awning[0]), M('matte', P.awning[1 % P.awning.length])];
    b.box(m.stone, 0, 0.06, 0, 1.5, 0.12, 1.24);
    b.box(wall, 0, 0.56, 0, 1.38, 0.88, 1.12);
    b.box(trim, 0, 1.06, 0, 1.52, 0.12, 1.26);
    b.box(accent, 0, 1.15, 0, 1.3, 0.07, 1.06);
    for (let k = 0; k < 6; k++) b.box(aw[k % 2], -0.575 + k * 0.23, 0.77, 0.63, 0.235, 0.055, 0.36, 0, 0.3);
    b.box(m.door, -0.4, 0.44, 0.575, 0.28, 0.6, 0.06);
    b.box(m.win, -0.4, 0.55, 0.595, 0.2, 0.3, 0.04);
    b.box(m.win, 0.2, 0.48, 0.575, 0.62, 0.42, 0.06);
    b.box(trim, 0.2, 0.48, 0.6, 0.06, 0.44, 0.05);
    b.box(accent, 0.1, 0.96, 0.585, 0.95, 0.24, 0.07);
    for (const x of [-0.22, 0, 0.22]) b.box(m.glowWhite, x + 0.08, 0.96, 0.63, 0.15, 0.055, 0.025);
    b.box(m.metal, 0.38, 1.21, -0.28, 0.32, 0.15, 0.3);
    b.box(m.win, 0.38, 1.3, -0.28, 0.26, 0.04, 0.24);
    b.box(m.win, -0.1, 1.3, 0.1, 0.3, 0.04, 0.6);
    gridSide(b, m.win, 0.695, [-0.25, 0.2], [0.5], 0.26, 0.34);
    gridSide(b, m.win, -0.695, [0.15], [0.5], 0.26, 0.34);
  } },
  cafe: { name: 'Café', fp: 0.96, h: 1.45, build(b, P, rng, m) {
    const wall = M('matte', pick(P.wall, rng)), accent = M('matte', pick(P.accent, rng)), trim = m.trim;
    const aw = [M('matte', P.awning[0]), M('matte', P.awning[1 % P.awning.length])];
    b.box(m.stone, 0, 0.05, 0, 1.34, 0.1, 1.12);
    b.box(wall, 0, 0.48, 0, 1.2, 0.78, 0.98);
    b.box(trim, 0, 0.93, 0, 1.3, 0.11, 1.08);
    for (let k = 0; k < 5; k++) b.box(aw[k % 2], -0.46 + k * 0.23, 0.74, 0.58, 0.235, 0.055, 0.32, 0, 0.3);
    b.box(m.door, -0.3, 0.37, 0.505, 0.25, 0.5, 0.055);
    b.box(m.win, 0.22, 0.48, 0.505, 0.48, 0.38, 0.055);
    b.box(trim, 0.22, 0.48, 0.53, 0.05, 0.4, 0.04);
    b.cyl(trim, 0.18, 1.17, -0.08, 0.25, 0.21, 0.28, 14);
    b.torus(trim, 0.47, 1.17, -0.08, 0.1, 0.035, 0, 0, 0, Math.PI * 1.4, 10);
    b.cyl(trim, 0.18, 1.03, -0.08, 0.36, 0.36, 0.045, 16);
    b.cyl(M('matte', '#6a4228'), 0.18, 1.295, -0.08, 0.2, 0.2, 0.035, 14);
    b.sphere(M('glow', '#ffd9a8'), 0.18, 1.29, -0.08, 0.06, 1, 0.3, 1, 7);
    b.cyl(trim, 0.56, 0.6, 0.58, 0.025, 0.03, 1.2, 6);
    b.cone(M('matte', P.awning[0]), 0.56, 1.25, 0.58, 0.38, 0.2, 8);
    b.cyl(trim, 0.56, 0.4, 0.58, 0.16, 0.16, 0.05, 10);
    gridSide(b, m.win, 0.605, [-0.18, 0.14], [0.48], 0.24, 0.3);
  } },
  apartment: { name: 'Apartment Block', fp: 1.0, h: 3.25, build(b, P, rng, m) {
    const wall = M('matte', pick(P.wall, rng)), accent = M('matte', pick(P.accent, rng)), trim = m.trim;
    const H = 2.55, top = 0.16 + H;
    b.box(m.stone, 0, 0.08, 0, 1.44, 0.16, 1.18);
    b.box(wall, 0, 0.16 + H / 2, 0, 1.32, H, 1.08);
    b.box(trim, 0, top + 0.06, 0, 1.44, 0.12, 1.2);
    b.box(accent, 0, top - 0.08, 0, 1.36, 0.1, 1.12);
    const ys = [0.95, 1.52, 2.09];
    for (const y of ys) {
      for (const x of [-0.38, 0, 0.38]) b.box(m.win, x, y, 0.548, 0.24, 0.27, 0.05);
      for (const s of [-1, 1]) {
        const bx = s * 0.4;
        b.box(trim, bx, y - 0.21, 0.64, 0.42, 0.055, 0.28);
        b.box(trim, bx, y - 0.03, 0.77, 0.42, 0.05, 0.045);
        b.box(trim, bx - 0.18, y - 0.12, 0.77, 0.045, 0.2, 0.045);
        b.box(trim, bx + 0.18, y - 0.12, 0.77, 0.045, 0.2, 0.045);
      }
    }
    for (const z of [-0.28, 0.02, 0.32]) gridSide(b, m.win, 0.668, [z], ys, 0.22, 0.26);
    for (const z of [-0.28, 0.02, 0.32]) gridSide(b, m.win, -0.668, [z], ys, 0.22, 0.26);
    b.box(m.door, 0.14, 0.46, 0.55, 0.3, 0.6, 0.06);
    b.box(accent, 0.14, 0.83, 0.63, 0.5, 0.07, 0.28);
    b.box(m.dark, -0.36, 0.48, 0.55, 0.24, 0.5, 0.05);
    b.box(m.win, -0.36, 0.6, 0.568, 0.17, 0.14, 0.04);
    b.box(trim, -0.36, 0.13, 0.65, 0.36, 0.06, 0.2);
    b.box(accent, 0, 0.42, -0.552, 0.26, 0.56, 0.05);
    b.cyl(m.metal, -0.28, top + 0.36, -0.22, 0.22, 0.22, 0.42, 12);
    b.cyl(trim, -0.28, top + 0.58, -0.22, 0.24, 0.24, 0.05, 12);
    b.box(m.metal, 0.28, top + 0.2, -0.2, 0.38, 0.24, 0.34);
    b.box(trim, 0.28, top + 0.33, -0.2, 0.42, 0.04, 0.38);
    b.sphere(m.leaf, 0.24, top + 0.19, 0.22, 0.2, 1, 0.7, 1, 8);
    b.sphere(m.leaf2, -0.15, top + 0.18, 0.24, 0.16, 1, 0.7, 1, 8);
  } },
  office: { name: 'Office Tower', fp: 1.0, h: 3.95, build(b, P, rng, m) {
    const trim = m.trim, glass = m.glass, accent = M('matte', pick(P.accent, rng));
    const baseH = 0.42, H = 3.1, top = baseH + H;
    b.box(m.stone, 0, baseH / 2, 0, 1.5, baseH, 1.34);
    b.box(glass, 0, baseH + H / 2, 0, 1.2, H, 1.06);
    for (const x of [-0.61, 0.61]) for (const z of [-0.54, 0.54]) b.box(trim, x, baseH + H / 2, z, 0.075, H, 0.075);
    const floors = 7, fh = H / floors;
    for (let k = 0; k <= floors; k++) b.box(trim, 0, baseH + k * fh, 0, 1.28, 0.055, 1.14);
    for (let k = 0; k < floors; k++) {
      const y = baseH + k * fh + fh * 0.5;
      if (P.winType === 'glow') {
        for (const x of [-0.3, 0, 0.3]) if (rng() < 0.72) b.box(m.win, x, y, 0.537, 0.22, fh * 0.55, 0.035);
        for (const z of [-0.26, 0.06, 0.3]) if (rng() < 0.5) { b.box(m.win, 0.608, y, z, 0.035, fh * 0.55, 0.2); b.box(m.win, -0.608, y, z, 0.035, fh * 0.55, 0.2); }
      } else {
        for (const x of [-0.3, 0, 0.3]) b.box(trim, x, y, 0.536, 0.035, fh, 0.035);
        for (const z of [-0.26, 0.02, 0.3]) { b.box(trim, 0.606, y, z, 0.035, fh, 0.035); b.box(trim, -0.606, y, z, 0.035, fh, 0.035); }
      }
    }
    // lobby
    b.box(glass, -0.3, 0.22, 0.675, 0.46, 0.3, 0.035);
    b.box(glass, 0.3, 0.22, 0.675, 0.46, 0.3, 0.035);
    b.box(m.door, 0, 0.2, 0.68, 0.26, 0.34, 0.05);
    b.box(accent, 0, 0.43, 0.78, 0.86, 0.065, 0.3);
    b.box(trim, 0, top + 0.06, 0, 1.3, 0.1, 1.16);
    b.box(trim, -0.34, top + 0.22, -0.1, 0.36, 0.22, 0.32);
    b.box(m.metal, 0.3, top + 0.22, -0.2, 0.34, 0.26, 0.3);
    b.cyl(trim, 0.38, top + 0.55, -0.3, 0.025, 0.035, 0.86, 6);
    b.sphere(M('glow', '#ff5a4a'), 0.38, top + 1.0, -0.3, 0.055, 1, 1, 1, 7);
    b.box(accent, 0, top + 0.1, 0.43, 0.78, 0.05, 0.1);
  } },
  skyscraper: { name: 'Skyscraper', fp: 1.0, h: 6.5, build(b, P, rng, m) {
    const trim = m.trim, glass = m.glass, accent = M('matte', pick(P.accent, rng)), neon = M('glow', pick(P.neon, rng));
    const y0 = 0.5;
    b.box(m.stone, 0, 0.25, 0, 1.54, 0.5, 1.34);
    b.box(m.door, 0, 0.25, 0.685, 0.4, 0.36, 0.05);
    b.box(glass, -0.44, 0.26, 0.675, 0.38, 0.26, 0.035);
    b.box(glass, 0.44, 0.26, 0.675, 0.38, 0.26, 0.035);
    b.box(accent, 0, 0.52, 0.78, 1.0, 0.07, 0.34);
    const tiers = [[1.3, 2.2, 1.12], [1.06, 1.45, 0.92], [0.82, 0.86, 0.72]];
    let y = y0;
    tiers.forEach((t, ti) => {
      const [w, h, d] = t;
      b.box(ti === 0 ? glass : (ti === 1 ? glass : accent), 0, y + h / 2, 0, w, h, d);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(trim, sx * w / 2, y + h / 2, sz * d / 2, 0.07, h, 0.07);
      const bands = ti === 0 ? 5 : ti === 1 ? 3 : 2;
      for (let k = 0; k <= bands; k++) b.box(trim, 0, y + (k / bands) * h, 0, w + 0.06, 0.055, d + 0.06);
      // lit windows on the two visible faces
      for (let k = 0; k < bands; k++) {
        const wy = y + (k + 0.5) * h / bands;
        if (P.winType === 'glow') {
          const cols = ti === 0 ? 4 : 3;
          for (let c = 0; c < cols; c++) if (rng() < 0.55) {
            const wx = (-0.5 + (c + 0.5) / cols) * (w - 0.14);
            b.box(m.win, wx, wy, d / 2 + 0.012, (w - 0.14) / cols * 0.62, h / bands * 0.48, 0.03);
          }
        } else {
          b.box(trim, 0, wy, d / 2 + 0.01, w - 0.1, 0.025, 0.03);
        }
      }
      if (ti === 0) {
        b.box(neon, 0, y + h + 0.035, 0, w + 0.12, 0.07, d + 0.12);
      }
      y += h;
    });
    b.box(trim, 0, y + 0.06, 0, 0.92, 0.1, 0.8);
    b.box(neon, 0, y + 0.13, 0, 0.72, 0.06, 0.6);
    b.cyl(trim, 0, y + 0.75, 0, 0.035, 0.09, 1.25, 8);
    b.sphere(M('glow', '#ff5a4a'), 0, y + 1.4, 0, 0.07, 1, 1, 1, 7);
    // vertical neon fins
    b.box(neon, 0.33, 1.55, 0.58, 0.055, 1.9, 0.04);
    b.box(neon, -0.33, 1.55, 0.58, 0.055, 1.9, 0.04);
  } },
  hotel: { name: 'Grand Hotel', fp: 1.0, h: 3.75, build(b, P, rng, m) {
    const wall = M('matte', pick(P.wall, rng)), trim = m.trim, accent = M('matte', pick(P.accent, rng)), neon = M('glow', pick(P.neon, rng));
    const H = 2.45, y0 = 0.2, top = y0 + H;
    b.box(m.stone, 0, 0.1, 0, 1.5, 0.2, 1.16);
    b.box(wall, 0, y0 + H / 2, 0, 1.4, H, 1.02);
    b.box(trim, 0, top + 0.06, 0, 1.52, 0.12, 1.14);
    b.box(accent, 0, 0.98, 0, 1.44, 0.1, 1.06);
    for (let k = 0; k < 4; k++) {
      const y = 0.92 + k * 0.56;
      for (const x of [-0.42, 0, 0.42]) b.box(m.win, x, y, 0.518, 0.25, 0.28, 0.05);
      for (const x of [-0.42, 0.42]) {
        b.box(trim, x, y - 0.2, 0.6, 0.38, 0.05, 0.22);
        b.box(trim, x, y - 0.03, 0.7, 0.38, 0.045, 0.04);
        b.box(trim, x - 0.17, y - 0.12, 0.7, 0.04, 0.18, 0.04);
        b.box(trim, x + 0.17, y - 0.12, 0.7, 0.04, 0.18, 0.04);
      }
    }
    for (const z of [-0.28, 0, 0.28]) gridSide(b, m.win, 0.708, [z], [0.92, 1.48, 2.04], 0.22, 0.26);
    for (const z of [-0.28, 0, 0.28]) gridSide(b, m.win, -0.708, [z], [0.92, 1.48, 2.04], 0.22, 0.26);
    b.box(m.door, 0, 0.48, 0.518, 0.42, 0.58, 0.06);
    b.box(accent, 0, 0.86, 0.72, 0.92, 0.08, 0.38);
    b.box(trim, -0.42, 0.46, 0.86, 0.055, 0.8, 0.055);
    b.box(trim, 0.42, 0.46, 0.86, 0.055, 0.8, 0.055);
    // roof sign
    b.box(m.dark, 0, top + 0.38, 0.14, 1.08, 0.34, 0.12);
    for (let k = 0; k < 5; k++) b.box(neon, -0.38 + k * 0.19, top + 0.38, 0.21, 0.11, 0.17, 0.03);
    b.box(neon, 0.722, 1.45, 0.3, 0.055, 2.2, 0.07);
    b.box(neon, -0.722, 1.45, 0.3, 0.055, 2.2, 0.07);
    b.box(accent, 0, top + 0.2, -0.25, 0.62, 0.2, 0.3);
    b.cyl(trim, -0.4, top + 0.25, -0.28, 0.18, 0.18, 0.28, 10);
    b.box(M('gloss', '#59c7ff'), 0.08, top + 0.16, 0.18, 0.5, 0.06, 0.34);
  } },
  townhall: { name: 'Town Hall', fp: 1.0, h: 3.7, build(b, P, rng, m) {
    const wall = M('matte', pick(P.wall, rng)), roof = M('matte', pick(P.roof, rng)), trim = m.trim, accent = M('matte', pick(P.accent, rng));
    b.box(m.stone, 0, 0.08, 0.04, 1.62, 0.16, 1.34);
    b.box(m.stone, 0, 0.17, 0.1, 1.42, 0.08, 1.16);
    b.box(wall, 0, 0.58, 0, 1.26, 0.86, 1.08);
    for (const x of [-0.47, -0.16, 0.16, 0.47]) {
      b.cyl(trim, x, 0.58, 0.64, 0.06, 0.07, 0.84, 10);
      b.box(trim, x, 0.17, 0.64, 0.16, 0.06, 0.16);
    }
    b.box(trim, 0, 1.01, 0.61, 1.22, 0.14, 0.24);
    b.prism(roof, 0, 1.08, 0.02, 1.4, 0.4, 1.26);
    b.box(m.accent2 || accent, 0, 1.1, 0.65, 0.34, 0.2, 0.05);
    // clock tower
    b.box(accent, -0.46, 1.82, -0.3, 0.48, 1.7, 0.48);
    b.box(trim, -0.46, 2.68, -0.3, 0.56, 0.09, 0.56);
    b.box(trim, -0.46, 1.55, -0.3, 0.52, 0.07, 0.52);
    b.box(m.win, -0.46, 2.22, -0.05, 0.22, 0.32, 0.05);
    b.cyl(trim, -0.46, 2.45, -0.05, 0.14, 0.14, 0.06, 14, Math.PI / 2);
    b.cyl(m.dark, -0.46, 2.45, -0.015, 0.1, 0.1, 0.02, 14, Math.PI / 2);
    b.box(m.dark, -0.46, 2.49, 0.005, 0.025, 0.09, 0.015);
    b.box(m.dark, -0.42, 2.45, 0.005, 0.08, 0.025, 0.015);
    b.pyr(roof, -0.46, 3.12, -0.3, 0.62, 0.72, 0.62);
    b.cyl(trim, -0.46, 3.58, -0.3, 0.02, 0.03, 0.48, 6);
    b.box(accent, -0.32, 3.72, -0.3, 0.28, 0.15, 0.025);
    // side wings
    for (const x of [-0.1, 0.34]) b.box(m.win, x, 0.58, 0.548, 0.2, 0.5, 0.045);
  } },
  factory: { name: 'Factory', fp: 1.0, h: 2.25, build(b, P, rng, m) {
    const wall = M('matte', P.brick), roof = m.metal, trim = m.trim, accent = M('matte', pick(P.accent, rng));
    b.box(m.stone, 0, 0.06, 0, 1.6, 0.12, 1.32);
    b.box(wall, 0, 0.52, 0, 1.44, 0.9, 1.2);
    for (let k = -1; k <= 1; k++) b.prism(roof, k * 0.48, 0.97, 0, 0.49, 0.34, 1.22);
    for (let k = -1; k <= 1; k++) b.box(m.win, k * 0.48, 0.8, 0.612, 0.28, 0.16, 0.045);
    for (const x of [-0.46, -0.12, 0.22]) b.box(m.win, x, 0.46, 0.605, 0.24, 0.28, 0.045);
    b.box(accent, 0.56, 0.42, 0.61, 0.26, 0.56, 0.06);
    b.box(trim, 0.56, 0.42, 0.645, 0.05, 0.42, 0.035);
    for (const z of [-0.32, 0.02, 0.34]) gridSide(b, m.win, 0.726, [z], [0.5], 0.22, 0.26);
    for (const z of [-0.32, 0.02, 0.34]) gridSide(b, m.win, -0.726, [z], [0.5], 0.22, 0.26);
    // chimneys
    for (const [cx, cz, ch] of [[0.44, -0.36, 1.0], [-0.18, -0.42, 0.86]]) {
      b.cyl(wall, cx, 0.97 + ch / 2, cz, 0.1, 0.14, ch, 10);
      b.cyl(trim, cx, 0.97 + ch, cz, 0.15, 0.15, 0.08, 10);
      b.cyl(accent, cx, 0.97 + ch * 0.7, cz, 0.123, 0.128, 0.09, 10);
    }
    b.box(m.metal, -0.5, 1.14, -0.3, 0.26, 0.22, 0.26);
  } },
  warehouse: { name: 'Warehouse', fp: 1.02, h: 1.45, build(b, P, rng, m) {
    const wall = M('matte', pick(P.wall, rng)), roof = m.metal, trim = m.trim, accent = M('matte', pick(P.accent, rng));
    b.box(m.stone, 0, 0.06, 0, 1.66, 0.12, 1.34);
    b.box(wall, 0, 0.55, 0, 1.5, 0.9, 1.2);
    b.prism(roof, 0, 1.0, 0, 1.66, 0.3, 1.34);
    b.box(trim, 0, 1.01, 0, 1.56, 0.055, 1.26);
    b.box(accent, -0.36, 0.52, 0.61, 0.62, 0.78, 0.06);
    for (let k = 0; k < 5; k++) b.box(m.dark, -0.36, 0.2 + k * 0.16, 0.645, 0.56, 0.025, 0.02);
    b.box(trim, -0.36, 0.14, 0.78, 0.96, 0.1, 0.34);
    b.box(m.stone, -0.36, 0.08, 0.9, 0.74, 0.06, 0.2);
    for (const x of [0.16, 0.44, 0.7]) { b.box(m.win, x, 0.8, 0.612, 0.2, 0.18, 0.045); b.box(m.win, x, 0.46, 0.612, 0.16, 0.2, 0.045); }
    for (const z of [-0.3, 0, 0.3]) { gridSide(b, m.win, 0.757, [z], [0.68], 0.24, 0.2); gridSide(b, m.win, -0.757, [z], [0.68], 0.24, 0.2); }
    b.cyl(m.metal, -0.42, 1.37, -0.25, 0.07, 0.08, 0.28, 8);
    b.cyl(m.metal, 0.36, 1.37, -0.2, 0.07, 0.08, 0.28, 8);
    b.box(m.win, 0.5, 1.29, -0.2, 0.26, 0.035, 0.36);
  } },
  barn: { name: 'Red Barn', fp: 1.0, h: 1.85, build(b, P, rng, m) {
    const red = M('matte', pick(['#c94a3a', '#b83f34', '#a84a3a', '#d05a3a'], rng)), roof = M('matte', pick(P.roof, rng)), trim = m.trim;
    b.box(m.stone, 0, 0.05, 0, 1.36, 0.1, 1.26);
    b.box(red, 0, 0.48, 0, 1.26, 0.82, 1.12);
    b.prism(roof, 0, 0.89, 0, 1.46, 0.6, 1.32);
    b.box(trim, 0.08, 0.44, 0.575, 0.54, 0.64, 0.055);
    b.box(red, 0.08, 0.44, 0.6, 0.44, 0.54, 0.04);
    b.box(trim, 0.08, 0.44, 0.63, 0.06, 0.7, 0.035, 0, 0, 0.66);
    b.box(trim, 0.08, 0.44, 0.63, 0.06, 0.7, 0.035, 0, 0, -0.66);
    b.box(m.dark, 0.08, 1.08, 0.667, 0.26, 0.24, 0.05);
    b.box(trim, 0.08, 1.08, 0.65, 0.32, 0.3, 0.035);
    b.box(m.win, 0.08, 1.08, 0.695, 0.2, 0.18, 0.04);
    for (const z of [-0.28, 0.04, 0.34]) { gridSide(b, m.win, 0.636, [z], [0.52], 0.22, 0.24); gridSide(b, m.win, -0.636, [z], [0.52], 0.22, 0.24); }
    b.cyl(trim, 0.63, 0.82, -0.38, 0.2, 0.21, 1.5, 12);
    b.dome(roof, 0.63, 1.57, -0.38, 0.22);
    for (const y of [0.42, 0.86, 1.3]) b.cyl(m.metal, 0.63, y, -0.38, 0.215, 0.215, 0.055, 12);
    b.box(M('glow', '#ffe08a'), 0.09, 1.09, 0.72, 0.05, 0.05, 0.03);
  } },
  windmill: { name: 'Windmill', fp: 0.72, h: 2.75, spin: true, build(b, P, rng, m) {
    const wall = M('matte', pick(['#fff6e6', '#f2e4c8', '#e9d7b8', '#d9b98a'], rng)), roof = M('matte', pick(P.roof, rng)), accent = M('matte', pick(P.accent, rng)), trim = m.trim;
    b.cyl(m.stone, 0, 0.11, 0, 0.52, 0.6, 0.22, 12);
    b.cyl(wall, 0, 1.02, 0, 0.32, 0.48, 1.82, 14);
    b.cyl(accent, 0, 0.26, 0, 0.52, 0.55, 0.12, 14);
    b.cyl(accent, 0, 1.34, 0, 0.42, 0.45, 0.1, 14);
    b.cyl(trim, 0, 1.94, 0, 0.38, 0.4, 0.09, 14);
    b.cone(roof, 0, 2.27, 0, 0.44, 0.62, 8);
    b.sphere(trim, 0, 2.6, 0, 0.07, 1, 1, 1, 7);
    b.box(m.door, 0, 0.5, 0.42, 0.27, 0.56, 0.08);
    b.box(trim, 0, 0.24, 0.48, 0.38, 0.08, 0.14);
    b.box(m.win, 0, 1.12, 0.38, 0.2, 0.26, 0.06);
    b.box(m.win, 0, 1.62, 0.335, 0.17, 0.22, 0.06);
    for (const z of [0.12, -0.1]) { gridSide(b, m.win, 0.44, [z], [1.05], 0.2, 0.24); gridSide(b, m.win, -0.44, [z], [1.05], 0.2, 0.24); }
    // little flour sacks & crates
    b.box(m.wood, 0.38, 0.24, 0.46, 0.24, 0.3, 0.24, 0.3);
  } },
  lighthouse: { name: 'Lighthouse', fp: 0.76, h: 3.5, build(b, P, rng, m) {
    const white = M('matte', '#fbf6ee'), stripe = M('matte', pick(['#d94a3a', '#2f6f9e', '#e0603a'], rng)), trim = m.trim, roof = M('matte', pick(P.roof, rng));
    const stoneM = M('matte', pick(P.stone, rng));
    b.cyl(stoneM, 0, 0.12, 0, 0.6, 0.66, 0.24, 9);
    b.add(M('matte', pick(P.stone, rng)), new THREE.SphereGeometry(0.4, 7, 5), -0.46, 0.16, 0.2, 0, 1, 0, 1, 0.7, 1);
    b.add(stoneM, new THREE.SphereGeometry(0.34, 7, 5), 0.48, 0.14, -0.25, 0, 2, 0, 1, 0.7, 1);
    b.cyl(white, 0, 1.38, 0, 0.26, 0.42, 2.3, 16);
    for (const [y, rr] of [[0.72, 0.405], [1.42, 0.345], [2.1, 0.29]]) b.cyl(stripe, 0, y, 0, rr - 0.02, rr + 0.01, 0.3, 16);
    b.cyl(m.dark, 0, 2.53, 0, 0.4, 0.4, 0.09, 14);
    b.torus(m.dark, 0, 2.63, 0, 0.36, 0.022, Math.PI / 2, 0, 0, Math.PI * 2, 16);
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; b.box(m.dark, Math.cos(a) * 0.35, 2.62, Math.sin(a) * 0.35, 0.035, 0.22, 0.035); }
    b.cyl(M('glow', '#ffe9a8'), 0, 2.72, 0, 0.2, 0.2, 0.34, 12);
    for (const [dx, dz] of [[-0.2, -0.15], [0.2, -0.15], [-0.2, 0.15], [0.2, 0.15]]) b.box(m.dark, dx, 2.72, dz, 0.045, 0.38, 0.045);
    b.cyl(m.dark, 0, 2.92, 0, 0.28, 0.28, 0.06, 12);
    b.cone(roof, 0, 3.15, 0, 0.3, 0.36, 12);
    b.sphere(trim, 0, 3.38, 0, 0.07, 1, 1, 1, 7);
    b.box(m.dark, 0, 0.55, 0.38, 0.25, 0.46, 0.08);
    b.box(m.win, 0, 1.2, 0.37, 0.14, 0.22, 0.05);
    b.box(m.win, 0, 1.86, 0.31, 0.12, 0.2, 0.05);
    b.sphere(M('glow', '#ffd45a'), 0, 3.38, 0, 0.05, 1, 1, 1, 6);
    b.box(m.dark, 0.52, 0.55, 0.3, 0.16, 0.34, 0.16);
  } },
  pagoda: { name: 'Pagoda', fp: 0.86, h: 3.7, build(b, P, rng, m) {
    const wall = M('matte', pick(['#fff1dc', '#f6e6c8', '#f8ead6'], rng)), accent = M('matte', pick(['#c94a3a', '#b83f34', '#9a3a36'], rng)), roof = M('matte', pick(P.roof, rng)), trim = m.trim, gold = m.gold;
    b.cyl(M('matte', pick(P.stone, rng)), 0, 0.09, 0, 0.72, 0.8, 0.18, 8);
    for (let i = 0; i < 3; i++) {
      const bw = 1.06 - i * 0.22, y0 = 0.18 + i * 0.94, bh = 0.62;
      b.box(wall, 0, y0 + bh / 2, 0, bw, bh, bw);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(accent, sx * (bw / 2 - 0.025), y0 + bh / 2, sz * (bw / 2 - 0.025), 0.07, bh, 0.07);
      b.box(accent, 0, y0 + bh - 0.04, 0, bw + 0.08, 0.09, bw + 0.08);
      b.box(m.darkGlow || m.win, 0, y0 + bh * 0.48, bw / 2 + 0.025, 0.22, bh * 0.5, 0.05);
      b.box(m.dark, 0, y0 + bh * 0.48, bw / 2 + 0.045, 0.035, bh * 0.5, 0.03);
      b.box(m.dark, 0, y0 + bh * 0.48, bw / 2 + 0.045, 0.22, bh * 0.12, 0.03);
      // wide flared eave
      const rw = bw * 1.34;
      b.cone(roof, 0, y0 + bh + 0.11, 0, rw * 0.78, 0.34, 8);
      b.cyl(trim, 0, y0 + bh + 0.3, 0, rw * 0.34, rw * 0.34, 0.08, 8);
      b.sphere(accent, 0, y0 + bh - 0.01, 0, 0.08, 1, 1, 1, 6);
    }
    b.cyl(gold, 0, 3.2, 0, 0.025, 0.06, 0.9, 8);
    b.sphere(gold, 0, 3.38, 0, 0.11, 1, 1, 1, 8);
    b.torus(gold, 0, 3.12, 0, 0.14, 0.03, Math.PI / 2, 0, 0, Math.PI * 2, 12);
    b.torus(gold, 0, 2.98, 0, 0.1, 0.025, Math.PI / 2, 0, 0, Math.PI * 2, 12);
  } },
  castle: { name: 'Castle', fp: 1.02, h: 3.25, build(b, P, rng, m) {
    const stone = M('matte', pick(P.stone, rng)), stone2 = M('matte', pick(P.stone, rng)), roof = M('matte', pick(P.roof, rng)), accent = M('matte', pick(P.accent, rng)), trim = m.trim;
    b.box(stone, 0, 0.1, 0, 1.54, 0.2, 1.44);
    b.box(stone2, 0, 0.92, 0, 1.0, 1.44, 1.0);
    // crenellations
    for (let k = 0; k < 5; k++) {
      const p = -0.42 + k * 0.21;
      b.box(stone, p, 1.72, 0.48, 0.12, 0.17, 0.15); b.box(stone, p, 1.72, -0.48, 0.12, 0.17, 0.15);
      b.box(stone, 0.48, 1.72, p, 0.15, 0.17, 0.12); b.box(stone, -0.48, 1.72, p, 0.15, 0.17, 0.12);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * 0.57, z = sz * 0.57;
      b.cyl(stone2, x, 1.05, z, 0.21, 0.25, 1.9, 12);
      b.cyl(trim, x, 2.02, z, 0.28, 0.28, 0.09, 12);
      b.cone(roof, x, 2.33, z, 0.29, 0.52, 8);
      b.cyl(m.dark, x, 2.7, z, 0.02, 0.025, 0.4, 5);
      b.box(accent, x + sx * 0.13, 2.78, z, 0.24, 0.14, 0.025);
      b.box(m.win, x + sx * 0.215, 1.62, z, 0.05, 0.18, 0.09);
      b.box(m.win, x, 1.62, z + sz * 0.215, 0.09, 0.18, 0.05);
    }
    b.box(m.dark, 0, 0.55, 0.503, 0.34, 0.62, 0.05);
    b.box(trim, -0.2, 0.6, 0.51, 0.07, 0.72, 0.07); b.box(trim, 0.2, 0.6, 0.51, 0.07, 0.72, 0.07);
    b.box(trim, 0, 0.94, 0.51, 0.46, 0.08, 0.08);
    for (const x of [-0.28, 0.28]) { b.box(m.win, x, 1.25, 0.506, 0.11, 0.28, 0.045); }
    b.box(m.dark, 0, 1.62, 0.03, 0.04, 0.46, 0.04);
    b.box(accent, 0.03, 1.76, 0.03, 0.22, 0.14, 0.025);
    b.box(accent, -0.03, 1.64, 0.03, 0.22, 0.14, 0.025);
  } },
  mall: { name: 'Mega Mall', fp: 1.04, h: 1.55, build(b, P, rng, m) {
    const wall = M('matte', pick(P.wall, rng)), accent = M('matte', pick(P.accent, rng)), trim = m.trim, glass = m.glass, neon = M('glow', pick(P.neon, rng));
    b.box(m.stone, 0, 0.06, 0, 1.68, 0.12, 1.4);
    b.box(wall, 0, 0.62, 0, 1.5, 1.0, 1.2);
    b.box(trim, 0, 1.18, 0, 1.64, 0.12, 1.34);
    b.box(accent, 0, 1.27, 0, 1.44, 0.09, 1.14);
    b.box(neon, 0, 1.31, 0.57, 1.3, 0.05, 0.05);
    // barrel skylights
    for (const x of [-0.42, 0, 0.42]) b.cyl(glass, x, 1.27, -0.05, 0.19, 0.19, 1.0, 10, Math.PI / 2);
    // facade
    b.box(glass, 0, 0.58, 0.615, 0.56, 0.84, 0.055);
    b.box(trim, 0, 0.6, 0.65, 0.06, 0.9, 0.06);
    b.box(trim, -0.3, 0.62, 0.65, 0.07, 0.96, 0.07); b.box(trim, 0.3, 0.62, 0.65, 0.07, 0.96, 0.07);
    b.box(m.dark, 0, 0.46, 0.675, 0.3, 0.62, 0.045);
    for (const x of [-0.55, 0.55]) { b.box(m.win, x, 0.55, 0.61, 0.28, 0.5, 0.05); b.box(m.win, x, 0.95, 0.61, 0.28, 0.17, 0.05); }
    b.box(accent, 0, 1.02, 0.64, 1.2, 0.2, 0.07);
    for (let k = 0; k < 6; k++) b.box(m.glowWhite, -0.42 + k * 0.17, 1.02, 0.685, 0.1, 0.06, 0.025);
    b.box(trim, 0, 0.92, 0.83, 1.0, 0.07, 0.36);
    b.box(trim, -0.45, 0.5, 0.96, 0.06, 0.8, 0.06); b.box(trim, 0.45, 0.5, 0.96, 0.06, 0.8, 0.06);
    for (const z of [-0.3, 0.05, 0.36]) { gridSide(b, m.win, 0.755, [z], [0.58, 0.95], 0.26, 0.2); gridSide(b, m.win, -0.755, [z], [0.58, 0.95], 0.26, 0.2); }
    b.cyl(m.metal, -0.42, 1.42, -0.2, 0.12, 0.12, 0.26, 8);
    b.cyl(m.metal, 0.3, 1.42, -0.3, 0.12, 0.12, 0.26, 8);
  } },
  school: { name: 'School', fp: 1.0, h: 2.2, build(b, P, rng, m) {
    const wall = M('matte', pick(P.wall, rng)), brick = M('matte', pick([P.brick, P.brick, pick(P.wall, rng)], rng)), accent = M('matte', pick(P.accent, rng)), roof = M('matte', pick(P.roof, rng)), trim = m.trim;
    b.box(m.stone, 0, 0.06, 0, 1.58, 0.12, 1.2);
    b.box(brick, 0, 0.58, 0, 1.46, 0.94, 1.04);
    b.box(trim, 0, 1.1, 0, 1.58, 0.11, 1.16);
    b.box(accent, 0, 1.18, 0, 1.36, 0.08, 1.0);
    for (const x of [-0.54, -0.3, 0.3, 0.54]) for (const y of [0.46, 0.82]) b.box(m.win, x, y, 0.528, 0.16, 0.22, 0.05);
    // entrance pavilion
    b.box(wall, 0, 0.66, 0.55, 0.42, 1.1, 0.18);
    b.box(trim, -0.19, 0.64, 0.66, 0.07, 1.0, 0.07); b.box(trim, 0.19, 0.64, 0.66, 0.07, 1.0, 0.07);
    b.box(m.door, 0, 0.43, 0.65, 0.25, 0.56, 0.05);
    b.prism(roof, 0, 1.22, 0.56, 0.5, 0.3, 0.26);
    b.cyl(trim, 0, 1.43, 0.68, 0.1, 0.1, 0.05, 14, Math.PI / 2);
    b.cyl(m.dark, 0, 1.43, 0.71, 0.075, 0.075, 0.02, 14, Math.PI / 2);
    b.box(m.dark, 0, 1.46, 0.725, 0.02, 0.06, 0.015); b.box(m.dark, 0.025, 1.43, 0.725, 0.06, 0.02, 0.015);
    b.cyl(m.dark, -0.5, 1.72, -0.24, 0.02, 0.025, 1.0, 6);
    b.box(accent, -0.4, 2.08, -0.24, 0.25, 0.15, 0.025);
    b.sphere(m.gold, -0.5, 2.24, -0.24, 0.045, 1, 1, 1, 6);
    for (const z of [-0.28, 0.02, 0.32]) { gridSide(b, m.win, 0.738, [z], [0.48, 0.82], 0.24, 0.22); gridSide(b, m.win, -0.738, [z], [0.48, 0.82], 0.24, 0.22); }
    b.box(m.win, -0.56, 0.5, 0.548, 0.16, 0.2, 0.04);
  } },
  hospital: { name: 'Hospital', fp: 1.0, h: 2.1, build(b, P, rng, m) {
    const wall = M('matte', pick(['#fff9f2', '#f2f6f8', '#f8efe6', '#e8f1f4'], rng)), accent = M('matte', pick(P.accent, rng)), trim = m.trim, red = M('matte', '#f0455a');
    b.box(m.stone, 0, 0.06, 0, 1.5, 0.12, 1.22);
    b.box(wall, 0, 0.9, 0, 1.38, 1.56, 1.06);
    b.box(trim, 0, 1.72, 0, 1.5, 0.1, 1.18);
    b.box(accent, 0, 0.92, 0, 1.42, 0.1, 1.1);
    const xs = [-0.42, 0, 0.42];
    for (const y of [0.54, 1.02, 1.48]) for (const x of xs) if (!(x === 0 && (y === 1.02 || y === 1.48))) b.box(m.win, x, y, 0.538, 0.24, 0.26, 0.05);
    // red cross on white board
    b.box(trim, 0, 1.34, 0.545, 0.46, 0.46, 0.06);
    b.box(red, 0, 1.34, 0.59, 0.13, 0.34, 0.045); b.box(red, 0, 1.34, 0.59, 0.34, 0.13, 0.045);
    b.box(m.door, 0, 0.44, 0.54, 0.4, 0.56, 0.06);
    b.box(trim, 0, 0.5, 0.565, 0.05, 0.56, 0.04);
    b.box(accent, 0, 0.86, 0.7, 0.8, 0.08, 0.34);
    b.box(trim, -0.34, 0.45, 0.84, 0.06, 0.78, 0.06); b.box(trim, 0.34, 0.45, 0.84, 0.06, 0.78, 0.06);
    for (const z of [-0.3, 0, 0.3]) for (const y of [0.55, 1.04, 1.48]) { gridSide(b, m.win, 0.698, [z], [y], 0.22, 0.25); gridSide(b, m.win, -0.698, [z], [y], 0.22, 0.25); }
    b.cyl(trim, 0.3, 1.92, -0.15, 0.34, 0.34, 0.12, 14);
    b.sphere(m.gold, 0.3, 2.08, -0.15, 0.18, 1, 0.3, 1, 10);
    b.box(m.win, -0.35, 1.84, 0.2, 0.36, 0.05, 0.42);
    b.cyl(m.metal, -0.4, 1.92, -0.25, 0.13, 0.13, 0.26, 8);
  } },
  bazaar: { name: 'Grand Bazaar', fp: 1.02, h: 1.35, build(b, P, rng, m) {
    const wall = M('matte', pick(P.wall, rng)), accent = M('matte', pick(P.accent, rng)), accent2 = M('matte', pick(P.accent, rng)), trim = m.trim, wood = M('matte', P.wood);
    b.box(m.stone, 0, 0.05, 0, 1.42, 0.1, 1.2);
    b.box(wall, 0, 0.42, 0, 1.0, 0.68, 0.88);
    b.box(trim, 0, 0.77, 0, 1.08, 0.08, 0.96);
    b.box(m.dark, 0, 0.42, 0.445, 0.46, 0.56, 0.05);
    b.box(m.win, -0.3, 0.5, 0.445, 0.2, 0.3, 0.05); b.box(m.win, 0.3, 0.5, 0.445, 0.2, 0.3, 0.05);
    // posts
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(wood, sx * 0.58, 0.55, sz * 0.5, 0.08, 0.98, 0.08);
    // striped canopy, two tilted halves
    for (let k = 0; k < 8; k++) {
      const x = -0.615 + k * 0.176;
      b.box(k % 2 ? accent : accent2, x, 1.12, 0, 0.18, 0.065, 1.16, 0, 0, (k < 4 ? -0.16 : 0.16));
    }
    b.box(trim, 0, 1.15, 0, 1.44, 0.06, 0.1);
    b.pyr(trim, 0, 1.5, 0, 0.32, 0.26, 0.5);
    // counters & wares
    for (const x of [-0.36, 0.36]) {
      b.box(wood, x, 0.36, 0.63, 0.52, 0.22, 0.2);
      for (let k = 0; k < 3; k++) b.sphere(M('gloss', pick(['#ff8a3a', '#ffd23f', '#e04646', '#7be07b', '#b58cff'], rng)), x - 0.16 + k * 0.16, 0.52, 0.66, 0.085, 1, 0.85, 1, 7);
    }
    for (const x of [-0.5, 0, 0.5]) { b.cyl(wood, x, 0.96, 0.66, 0.018, 0.02, 0.3, 5); b.sphere(M('glow', pick(['#ffd45a', '#ffb04a', '#ff8a5a'], rng)), x, 0.82, 0.66, 0.085, 1, 1.1, 1, 8); }
    b.sphere(m.glowWarm, 0, 0.5, 0.48, 0.06, 1, 1, 1, 6);
    for (const z of [-0.26, 0.05, 0.3]) { gridSide(b, m.win, 0.515, [z], [0.48], 0.18, 0.24); gridSide(b, m.win, -0.515, [z], [0.48], 0.18, 0.24); }
  } },
  palace: { name: 'Sun Palace', fp: 1.02, h: 3.1, build(b, P, rng, m) {
    const wall = M('matte', pick(P.wall, rng)), stone = M('matte', pick(P.stone, rng)), domeM = M('matte', pick(P.accent, rng)), trim = m.trim, gold = m.gold, roof = M('matte', pick(P.roof, rng));
    b.box(stone, 0, 0.06, 0, 1.66, 0.12, 1.46);
    b.box(wall, 0, 0.64, 0, 1.42, 1.04, 1.22);
    b.box(trim, 0, 1.2, 0, 1.54, 0.1, 1.34);
    // central dome
    b.cyl(trim, 0, 1.35, -0.02, 0.4, 0.42, 0.26, 14);
    b.dome(domeM, 0, 1.46, -0.02, 0.42, 1, 1.12, 1);
    b.cyl(gold, 0, 2.04, -0.02, 0.025, 0.03, 0.34, 6);
    b.sphere(gold, 0, 2.24, -0.02, 0.085, 1, 1, 1, 7);
    b.torus(gold, 0, 2.14, -0.02, 0.085, 0.02, Math.PI / 2, 0, 0, Math.PI * 2, 10);
    for (const x of [-0.55, 0.55]) {
      b.cyl(trim, x, 1.31, -0.08, 0.17, 0.19, 0.2, 12);
      b.dome(domeM, x, 1.4, -0.08, 0.19, 1, 1.1, 1);
      b.sphere(gold, x, 1.66, -0.08, 0.04, 1, 1, 1, 6);
    }
    // facade arches
    b.box(m.dark, 0, 0.55, 0.635, 0.46, 0.72, 0.07);
    b.cyl(trim, 0, 0.92, 0.62, 0.25, 0.25, 0.07, 14, Math.PI / 2);
    b.cyl(m.dark, 0, 0.92, 0.66, 0.19, 0.19, 0.065, 14, Math.PI / 2);
    b.box(trim, -0.25, 0.54, 0.63, 0.07, 0.74, 0.08); b.box(trim, 0.25, 0.54, 0.63, 0.07, 0.74, 0.08);
    for (const x of [-0.46, 0.46]) { b.box(m.win, x, 0.64, 0.625, 0.2, 0.42, 0.055); b.cyl(trim, x, 0.85, 0.6, 0.1, 0.1, 0.06, 12, Math.PI / 2); }
    // minarets
    for (const sx of [-1, 1]) {
      const x = sx * 0.7, z = 0.42;
      b.cyl(stone, x, 0.32, z, 0.2, 0.24, 0.64, 10);
      b.cyl(trim, x, 1.4, z, 0.105, 0.14, 1.7, 10);
      b.cyl(trim, x, 1.82, z, 0.19, 0.19, 0.07, 10);
      b.cyl(trim, x, 2.2, z, 0.17, 0.17, 0.07, 10);
      b.cone(roof, x, 2.42, z, 0.16, 0.36, 8);
      b.sphere(gold, x, 2.63, z, 0.055, 1, 1, 1, 6);
      b.box(m.dark, x - sx * 0.09, 1.42, z, 0.045, 0.22, 0.09);
    }
    for (const z of [-0.3, 0.0, 0.3]) for (const y of [0.48, 0.9]) { gridSide(b, m.win, 0.716, [z], [y], 0.2, 0.24); gridSide(b, m.win, -0.716, [z], [y], 0.2, 0.24); }
    b.box(trim, 0, 0.07, 0.78, 1.0, 0.08, 0.2);
  } },
  cupcake: { name: 'Cupcake House', fp: 0.86, h: 1.95, build(b, P, rng, m) {
    const wrap = M('gloss', pick(['#ff8fc7', '#4de3ff', '#b58cff', '#ffb03b', '#7be0b0'], rng)), frost = M('gloss', pick(['#fff6fb', '#ffe08a', '#ffc9e6', '#c9f4ff'], rng)), accent = M('gloss', pick(['#ff5fa2', '#9c6bff', '#ff7a7a', '#3fc9e8'], rng)), trim = m.trim;
    b.cyl(wrap, 0, 0.46, 0, 0.6, 0.5, 0.82, 16);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; b.box(trim, Math.cos(a) * 0.56, 0.46, Math.sin(a) * 0.56, 0.055, 0.78, 0.035, -a + Math.PI / 2); }
    b.sphere(frost, 0, 0.93, 0, 0.66, 1, 0.56, 1, 12);
    b.sphere(accent, 0, 1.14, 0, 0.48, 1, 0.52, 1, 12);
    b.sphere(frost, 0, 1.34, 0, 0.3, 1, 0.6, 1, 10);
    b.sphere(M('gloss', '#ff4a5a'), 0, 1.56, 0, 0.14, 1, 1, 1, 8);
    b.cyl(M('gloss', '#4a8f4a'), 0.04, 1.72, 0, 0.022, 0.03, 0.2, 6, 0, 0, -0.25);
    // sprinkles
    const cols = ['#4de3ff', '#ffd23f', '#9c6bff', '#6bffcf', '#ff5fa2', '#fff'];
    for (let k = 0; k < 14; k++) {
      const a = k * 2.4, rr = 0.3 + (k % 4) * 0.075, y = 1.02 + (k % 3) * 0.06 + (rr < 0.4 ? 0.1 : 0);
      b.box(M('glow', cols[k % cols.length]), Math.cos(a) * rr, y, Math.sin(a) * rr * 0.95 + 0.14, 0.12, 0.035, 0.045, a, 0, 0.3);
    }
    b.box(m.dark, 0, 0.38, 0.57, 0.26, 0.46, 0.06);
    b.box(trim, -0.16, 0.4, 0.575, 0.055, 0.56, 0.06); b.box(trim, 0.16, 0.4, 0.575, 0.055, 0.56, 0.06);
    b.box(trim, 0, 0.65, 0.58, 0.37, 0.055, 0.06);
    for (const sx of [-1, 1]) b.cyl(M('glow', '#fff1b8'), sx * 0.38, 0.52, 0.46, 0.1, 0.1, 0.06, 12, Math.PI / 2);
  } },
  donut: { name: 'Donut Shop', fp: 0.9, h: 1.72, build(b, P, rng, m) {
    const wall = M('gloss', pick(['#ffb3d9', '#9ee8ff', '#fff1b8', '#c9b3ff'], rng)), accent = M('gloss', pick(['#ff5fa2', '#ff8a4d', '#9c6bff', '#3fc9e8'], rng)), trim = m.trim, dough = M('gloss', '#e8b472'), icing = M('gloss', pick(['#ff7ab8', '#8a5a3c', '#ffd23f', '#8fe0ff', '#b58cff'], rng));
    b.box(m.stone, 0, 0.05, 0, 1.3, 0.1, 0.96);
    b.box(wall, 0, 0.48, 0, 1.16, 0.8, 0.86);
    b.box(trim, 0, 0.9, 0, 1.26, 0.1, 0.96);
    for (let k = 0; k < 5; k++) b.box(k % 2 ? m.aw2 : accent, -0.44 + k * 0.22, 0.74, 0.48, 0.22, 0.05, 0.26, 0, 0.3);
    b.box(m.win, -0.18, 0.46, 0.435, 0.48, 0.34, 0.05);
    b.box(m.door, 0.36, 0.4, 0.435, 0.24, 0.52, 0.055);
    b.box(m.door, 0.36, 0.56, 0.46, 0.15, 0.15, 0.035);
    // giant donut on the roof
    b.cyl(trim, 0, 0.99, -0.02, 0.36, 0.4, 0.07, 12);
    b.torus(dough, 0, 1.25, -0.02, 0.38, 0.19, Math.PI / 2, 0, 0, Math.PI * 2, 20);
    b.torus(icing, 0, 1.35, -0.02, 0.38, 0.165, Math.PI / 2, 0, 0, Math.PI * 2, 20);
    const cols = ['#4de3ff', '#ffd23f', '#9c6bff', '#6bffcf', '#ff4f8a', '#ffffff'];
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; b.box(M('glow', cols[k % cols.length]), Math.cos(a) * 0.38, 1.53, Math.sin(a) * 0.38 - 0.02, 0.1, 0.035, 0.045, -a, 0, 0.4); }
  } },
  cake_tower: { name: 'Cake Tower', fp: 0.86, h: 2.65, build(b, P, rng, m) {
    const c1 = M('gloss', pick(['#ff8fc7', '#ffd1e8', '#c9b3ff', '#9ee8ff', '#fff1b8'], rng)), c2 = M('gloss', pick(['#ff5fa2', '#ffb03b', '#9c6bff', '#3fc9e8', '#6fd6a8'], rng)), c3 = M('gloss', pick(['#fff9fd', '#ffe08a', '#ffd1e8', '#c9f4ff'], rng)), trim = m.trim;
    b.cyl(trim, 0, 0.06, 0, 0.76, 0.78, 0.12, 18);
    const tiers = [[0.64, 0.68, 0.46, c1], [0.48, 0.6, 1.08, c2], [0.34, 0.5, 1.63, c3]];
    for (const [r, h, yc, mat] of tiers) {
      b.cyl(mat, 0, yc, 0, r, r + 0.015, h, 18);
      b.cyl(trim, 0, yc + h / 2 - 0.03, 0, r + 0.03, r + 0.03, 0.08, 18);
      b.cyl(mat, 0, yc + h / 2 + 0.02, 0, r - 0.02, r - 0.02, 0.05, 18);
      // drips
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.2; b.sphere(trim, Math.cos(a) * (r + 0.015), yc + h / 2 - 0.12, Math.sin(a) * (r + 0.015), 0.07, 0.7, 1.4, 0.7, 6); }
    }
    const cols = ['#ff4f8a', '#ffd23f', '#4de3ff', '#9c6bff', '#6bffcf', '#fff'];
    for (let k = 0; k < 8; k++) { const a = k * 1.1; b.sphere(M('gloss', cols[k % 6]), Math.cos(a) * 0.5, 1.42, Math.sin(a) * 0.5, 0.07, 1, 1, 1, 7); }
    for (let k = 0; k < 6; k++) { const a = k * 1.3 + 0.5; b.sphere(M('gloss', cols[(k + 2) % 6]), Math.cos(a) * 0.33, 1.93, Math.sin(a) * 0.33, 0.06, 1, 1, 1, 7); }
    b.sphere(M('gloss', '#ff4055'), 0, 2.06, 0, 0.15, 1, 1, 1, 9);
    b.cyl(M('gloss', '#6a8f4a'), 0.04, 2.25, 0, 0.025, 0.03, 0.24, 6, 0, 0, -0.25);
    b.box(m.dark, 0, 0.36, 0.65, 0.28, 0.46, 0.06);
    b.box(trim, 0, 0.62, 0.665, 0.36, 0.055, 0.06);
    for (const sx of [-1, 1]) { b.box(m.win, sx * 0.36, 0.4, 0.63, 0.14, 0.26, 0.05); b.cyl(m.win, sx * 0.36, 0.56, 0.62, 0.085, 0.085, 0.05, 10, Math.PI / 2); }
  } },
  manor: { name: 'Haunted Manor', fp: 1.0, h: 3.25, build(b, P, rng, m) {
    const wall = M('matte', pick(P.wall, rng)), stone = M('matte', pick(P.stone, rng)), roof = M('matte', pick(P.roof, rng)), trim = M('matte', P.trim), accent = M('matte', pick(P.accent, rng));
    b.box(stone, 0, 0.07, 0, 1.4, 0.14, 1.16);
    b.box(wall, 0, 0.82, 0, 1.14, 1.34, 0.96);
    b.box(trim, 0, 1.49, 0, 1.22, 0.08, 1.04);
    b.prism(roof, 0, 1.46, 0, 1.34, 0.86, 1.16);
    // corner tower
    b.box(wall, 0.52, 1.12, 0.28, 0.38, 1.96, 0.38);
    b.box(trim, 0.52, 2.08, 0.28, 0.45, 0.08, 0.45);
    b.pyr(roof, 0.52, 2.1, 0.28, 0.52, 0.66, 0.52);
    b.cyl(trim, 0.52, 2.86, 0.28, 0.02, 0.03, 0.42, 6);
    b.sphere(M('glow', '#b07bff'), 0.52, 3.08, 0.28, 0.055, 1, 1, 1, 6);
    // main roof finial
    b.cyl(trim, -0.25, 2.5, 0, 0.025, 0.035, 0.5, 6);
    // dormer
    b.box(wall, -0.28, 1.92, 0.42, 0.4, 0.34, 0.22);
    b.box(m.win, -0.28, 1.92, 0.54, 0.2, 0.22, 0.05);
    // porch
    b.box(trim, -0.1, 0.13, 0.66, 0.86, 0.08, 0.36);
    b.box(trim, -0.5, 0.46, 0.82, 0.07, 0.68, 0.07); b.box(trim, 0.3, 0.46, 0.82, 0.07, 0.68, 0.07);
    b.prism(roof, -0.1, 0.8, 0.66, 0.94, 0.24, 0.44);
    b.box(m.dark, -0.1, 0.45, 0.525, 0.28, 0.56, 0.05);
    b.sphere(m.gold, 0.02, 0.45, 0.56, 0.035, 1, 1, 1, 6);
    // windows
    b.box(m.win, -0.32, 1.14, 0.488, 0.18, 0.36, 0.05);
    b.box(trim, -0.32, 1.14, 0.47, 0.25, 0.43, 0.035);
    b.cyl(m.win, -0.1, 1.2, 0.49, 0.13, 0.13, 0.05, 12, Math.PI / 2);
    b.box(m.win, 0.24, 1.14, 0.488, 0.17, 0.32, 0.05);
    b.box(m.win, 0.52, 1.7, 0.478, 0.14, 0.26, 0.05);
    for (const y of [0.62, 1.12, 1.62]) { gridSide(b, m.win, 0.576, [-0.22, 0.08], [y], 0.2, 0.24); gridSide(b, m.win, -0.576, [-0.2, 0.1], [y], 0.2, 0.24); }
    b.box(trim, 0.32, 0.32, 0.67, 0.26, 0.5, 0.12);
    b.box(M('matte', pick(P.leaf, rng)), 0.32, 0.6, 0.67, 0.22, 0.12, 0.1);
  } },
  toy_block: { name: 'Block Tower', fp: 0.84, h: 2.55, build(b, P, rng, m) {
    const cols = [M('gloss', pick(['#ff6b6b', '#ffd23f', '#4de3ff', '#7be07b', '#b58cff', '#ff9a4d', '#ff8fc7'], rng)), M('gloss', pick(['#ff6b6b', '#ffd23f', '#4de3ff', '#7be07b', '#b58cff', '#ff9a4d', '#ff8fc7'], rng)), M('gloss', pick(['#ff6b6b', '#ffd23f', '#4de3ff', '#7be07b', '#b58cff', '#ff9a4d', '#ff8fc7'], rng)), M('gloss', pick(['#ff6b6b', '#ffd23f', '#4de3ff', '#7be07b', '#b58cff', '#ff9a4d', '#ff8fc7'], rng))];
    const layers = [
      { y: 0.26, h: 0.5, xs: [-0.47, 0, 0.47], w: 0.45, d: 0.92, cols: [0, 1, 2] },
      { y: 0.76, h: 0.5, xs: [-0.235, 0.235], w: 0.45, d: 0.86, cols: [2, 3] },
      { y: 1.26, h: 0.5, xs: [0], w: 0.46, d: 0.8, cols: [1] },
      { y: 1.76, h: 0.48, xs: [0.06], w: 0.45, d: 0.76, cols: [0] }
    ];
    for (const L of layers) {
      L.xs.forEach((x, i) => {
        const mat = cols[L.cols[i % L.cols.length]];
        b.box(mat, x, L.y, 0, L.w, L.h, L.d);
        b.box(mat, x, L.y + L.h / 2 + 0.005, 0, L.w + 0.025, 0.025, L.d + 0.025);
        // studs on exposed top
        for (const sz of [-L.d * 0.3, 0, L.d * 0.3]) b.cyl(mat, x, L.y + L.h / 2 + 0.045, sz, 0.085, 0.085, 0.06, 10);
        // bright front face badge
        if (Math.abs(x) < 0.3) b.cyl(M('glow', '#ffffff'), x, L.y, L.d / 2 + 0.015, 0.12, 0.12, 0.035, 14, Math.PI / 2);
      });
    }
    // tiny window & door on bottom center
    b.box(m.dark, 0, 0.22, 0.475, 0.24, 0.34, 0.05);
    b.sphere(m.gold, 0, 1.76, 0.4, 0.075, 1, 1, 1, 7);
  } },
  dome_lab: { name: 'Dome Lab', fp: 0.84, h: 1.35, build(b, P, rng, m) {
    const shell = M('gloss', pick([P.glass, pick(P.accent, rng), '#bfeaf2'], rng)), base = M('matte', pick(P.wall, rng)), trim = m.trim, neon = M('glow', pick(P.neon, rng));
    b.cyl(m.stone, 0, 0.09, 0, 0.72, 0.76, 0.18, 18);
    b.cyl(base, 0, 0.38, 0, 0.6, 0.65, 0.42, 18);
    b.cyl(neon, 0, 0.6, 0, 0.615, 0.615, 0.055, 18);
    b.dome(shell, 0, 0.59, 0, 0.55, 1, 0.95, 1);
    b.torus(trim, 0, 0.61, 0, 0.56, 0.045, Math.PI / 2, 0, 0, Math.PI * 2, 22);
    // dome ribs
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 4;
      b.torus(trim, 0, 0.6, 0, 0.555, 0.025, 0, a, 0, Math.PI, 14);
    }
    b.box(m.dark, 0, 0.36, 0.63, 0.3, 0.36, 0.06);
    b.box(neon, 0, 0.57, 0.65, 0.36, 0.05, 0.07);
    for (const x of [-0.36, 0.36]) { b.box(m.win, x, 0.45, 0.61, 0.22, 0.16, 0.05); }
    b.cyl(trim, 0, 1.14, 0, 0.03, 0.05, 0.36, 6);
    b.sphere(neon, 0, 1.34, 0, 0.08, 1, 1, 1, 7);
    b.cyl(neon, 0.48, 0.24, 0.24, 0.035, 0.035, 0.3, 6);
    b.sphere(M('glow', '#ffd23f'), 0.48, 0.42, 0.24, 0.055, 1, 1, 1, 6);
  } },
  spire: { name: 'Fusion Spire', fp: 0.7, h: 4.3, build(b, P, rng, m) {
    const base = M('metal', P.metal), shaft = M('gloss', pick(P.wall, rng)), trim = m.trim, neon = M('glow', pick(P.neon, rng)), neon2 = M('glow', pick(P.neon, rng)), glass = m.glass;
    b.cyl(base, 0, 0.14, 0, 0.7, 0.76, 0.28, 10);
    b.cyl(trim, 0, 0.32, 0, 0.6, 0.64, 0.12, 10);
    b.torus(neon, 0, 0.36, 0, 0.62, 0.055, Math.PI / 2, 0, 0, Math.PI * 2, 26);
    b.cyl(shaft, 0, 1.72, 0, 0.15, 0.36, 2.7, 10);
    b.cyl(glass, 0, 1.72, 0, 0.165, 0.375, 2.2, 10);
    for (const [y, R, mat] of [[1.02, 0.4, neon2], [1.92, 0.3, neon], [2.72, 0.23, neon2]]) {
      b.torus(mat, 0, y, 0, R, 0.05, Math.PI / 2, 0, 0, Math.PI * 2, 26);
      b.cyl(trim, 0, y - 0.06, 0, R + 0.015, R + 0.03, 0.07, 18);
    }
    b.cyl(trim, 0, 3.14, 0, 0.46, 0.42, 0.2, 16);
    b.cyl(neon, 0, 3.14, 0, 0.47, 0.47, 0.075, 16);
    b.dome(glass, 0, 3.24, 0, 0.36, 1, 0.95, 1);
    b.dome(neon, 0, 3.24, 0, 0.2, 1, 1.6, 1);
    b.cyl(trim, 0, 3.96, 0, 0.025, 0.065, 1.15, 8);
    b.sphere(M('glow', '#ff5a6a'), 0, 4.56, 0, 0.075, 1, 1, 1, 7);
    b.cyl(trim, 0.56, 1.2, 0.24, 0.07, 0.09, 1.9, 8);
    b.box(neon2, 0.56, 1.65, 0.3, 0.055, 1.0, 0.055);
  } },
  arcology: { name: 'Arcology', fp: 0.9, h: 4.5, build(b, P, rng, m) {
    const shell = M('gloss', pick(P.wall, rng)), trim = m.trim, metal = M('metal', P.metal), glass = m.glass, neon = M('glow', pick(P.neon, rng)), neon2 = M('glow', pick(P.neon, rng)), accent = M('matte', pick(P.accent, rng));
    b.cyl(metal, 0, 0.16, 0, 0.76, 0.82, 0.32, 12);
    b.cyl(shell, 0, 1.65, 0, 0.42, 0.6, 2.7, 10);
    b.cyl(glass, 0, 1.65, 0, 0.43, 0.61, 2.2, 10);
    for (const [y, R] of [[0.9, 0.7], [1.75, 0.62], [2.58, 0.55]]) {
      b.cyl(trim, 0, y, 0, R, R, 0.14, 16);
      b.cyl(neon, 0, y - 0.085, 0, R + 0.012, R + 0.012, 0.06, 16);
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; b.box(accent, Math.cos(a) * (R - 0.12), y + 0.12, Math.sin(a) * (R - 0.12), 0.18, 0.16, 0.18, -a); }
    }
    // glass lift shaft
    b.box(glass, 0.42, 1.6, 0.42, 0.16, 2.5, 0.16);
    b.box(neon2, 0.5, 1.6, 0.5, 0.05, 2.3, 0.05);
    b.dome(glass, 0, 3.02, 0, 0.38, 1, 0.95, 1);
    b.torus(neon2, 0, 3.04, 0, 0.39, 0.045, Math.PI / 2, 0, 0, Math.PI * 2, 24);
    b.cyl(trim, 0, 3.7, 0, 0.025, 0.06, 1.0, 8);
    b.sphere(M('glow', '#ffd23f'), 0, 4.25, 0, 0.08, 1, 1, 1, 7);
    // entrance
    b.box(m.dark, 0, 0.42, 0.745, 0.36, 0.44, 0.07);
    b.box(neon, 0, 0.67, 0.76, 0.46, 0.055, 0.06);
  } }
};

/* windmill blades are a separate animated mesh */
function makeWindmillBlades(P, rng) {
  const b = new Builder();
  const wood = M('matte', P.wood), trim = M('matte', P.trim), metal = M('gloss', P.metal);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2, sx = -Math.sin(a), cy = Math.cos(a);
    b.box(wood, sx * 0.58, cy * 0.58, 0, 0.11, 1.02, 0.055, 0, 0, a);
    b.box(trim, sx * 0.8, cy * 0.8, 0.015, 0.34, 0.075, 0.04, 0, 0, a);
    b.box(trim, sx * 1.04, cy * 1.04, 0.015, 0.24, 0.075, 0.04, 0, 0, a);
    b.box(trim, sx * 0.93, cy * 0.93, 0.015, 0.065, 0.36, 0.04, 0, 0, a);
  }
  b.cyl(metal, 0, 0, 0.035, 0.14, 0.14, 0.16, 12, Math.PI / 2, 0, 0);
  b.sphere(M('glow', '#ffd45a'), 0, 0, 0.13, 0.055, 1, 1, 1, 6);
  const mesh = b.build({ cast: true });
  return mesh;
}

;
