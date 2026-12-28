/* ============================================================
   HOLE CITY — data, palettes & level definitions
   ============================================================ */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const pick = (arr, rng) => arr[Math.floor(rng() * arr.length) % arr.length];
const wpick = (list, rng) => {
  let total = 0;
  for (const it of list) total += it[1];
  let roll = rng() * total;
  for (const it of list) { roll -= it[1]; if (roll <= 0) return it[0]; }
  return list[list.length - 1][0];
};
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return m + ':' + (s < 10 ? '0' : '') + s;
}
const LEVEL_NAMES = [
  ['First Bite', 'Countryside Crunch', 'Harvest Havoc', 'Barnstormer', 'Meadow Master'],
  ['Welcome to Maple', 'Sidewalk Snacker', 'Block Party', 'Manor Muncher', 'Suburban Legend'],
  ['Low Tide', 'Pier Pressure', 'Dockyard Dash', 'Lighthouse Lunch', 'Harbor Hero'],
  ['City Lights', 'Midnight Munch', 'Skyline Swallower', 'Neon Nightmare', 'King of Neon'],
  ['First Frost', 'Snowball Effect', 'Chalet Chomper', 'Avalanche!', 'Peak Devourer'],
  ['Sand Trap', 'Oasis Bite', 'Bazaar Binge', 'Dune Devourer', 'Pharaoh of Sand'],
  ['Sweet Tooth', 'Gumdrop Gulp', 'Cupcake Crusher', 'Sugar High', 'Candy Colossus'],
  ['Creepy Crawlies', 'Haunted Harvest', 'Witch’s Welcome', 'Graveyard Gorge', 'Hollow Hero'],
  ['Playtime!', 'Block Buster', 'Toybox Trouble', 'Dollhouse Down', 'Master of Toys'],
  ['Blast Off', 'Circuit Breaker', 'Orbital Overdrive', 'Quantum Quake', 'City Singularity']
];

/* ------------------------------------------------------------
   THEMES — 10 worlds with their own art direction and objects
   ------------------------------------------------------------ */
const THEMES = [
{
  id: 'meadow', name: 'Sunny Meadows', tag: 'Rolling hills & storybook cottages',
  css: ['#6fd35f', '#2f9e6b'], hole: '#7ef0ff',
  pal: {
    skyTop: '#58b7ff', skyBottom: '#eafaff', fog: '#d9f2ff', terrain: '#5dab50', terrain2: '#4e9945',
    curb: '#d9c8a2', road: '#b89f74', line: '#fff3d2', sidewalk: '#ead9b0', lot: ['#8bd166', '#7fc85c', '#97d974', '#a8d98a'],
    wall: ['#fff1d6', '#f8e1bd', '#fde6d6', '#f3d49e', '#fff8e9'], roof: ['#d65a3a', '#b9472f', '#e07a3f', '#8c4a2f', '#c95f45'],
    accent: ['#f4b63f', '#e05d44', '#4f9e6a', '#3d7ea6'], windows: ['#9fe3ff', '#b7ecff'], winType: 'gloss',
    doors: ['#6b4226', '#7a4a2a', '#3f6a56'], stone: ['#b9b0a2', '#c9bfae'], trim: '#fffaf0', dark: '#3a3342',
    leaf: ['#4fae45', '#3f9942', '#6cc24a', '#7bc95a'], trunk: '#7b5535', wood: '#b9824f', neon: ['#ffd84d'],
    glass: '#8ed8f0', brick: '#c66a4a', metal: '#9aa5ad', awning: ['#e85d4a', '#fff4dc', '#f2b134'],
    cars: ['#e85d4a', '#3d8bd9', '#f5f0e6', '#f2b134', '#5dbb63'],
    light: { hemiSky: '#dff2ff', hemiGround: '#6d7a4c', hemiI: 1.05, sun: '#fff1d2', sunI: 2.35, amb: 0.22 },
    tone: 1.05
  },
  layout: { single: 0.2, duo: 0.34 },
  quad: [['house', 5], ['cottage', 4], ['shop', 2], ['barn', 2], ['cafe', 1.2]],
  duo: [['apartment', 2], ['windmill', 2], ['barn', 2], ['shop', 2], ['school', 1], ['warehouse', 1.2]],
  single: [['townhall', 2.2], ['windmill', 2], ['school', 2], ['factory', 1.2], ['hotel', 1]],
  props: [['tree_round', 5], ['bush', 3], ['rock', 1], ['flower_patch', 2], ['bench', 1.2], ['crate', 1.1], ['haybale', 1.4], ['lamp', 1.1], ['car', 1.5], ['van', 0.5]],
  starter: ['bush', 'flower_patch', 'crate', 'hydrant', 'trashcan', 'cone'],
  snack: ['crate', 'cone', 'haybale', 'bush']
},
{
  id: 'suburbs', name: 'Maple Suburbs', tag: 'Picket fences, cafés & cul-de-sacs',
  css: ['#ffb45e', '#e5604a'], hole: '#7ef0ff',
  pal: {
    skyTop: '#4aa6f2', skyBottom: '#ffe6ca', fog: '#f6e3d0', terrain: '#6fb35a', terrain2: '#62a54f',
    curb: '#c9c3b8', road: '#565d6e', line: '#f7f1dc', sidewalk: '#dad5cc', lot: ['#82c964', '#8dd36f', '#f0e3c8', '#95d778'],
    wall: ['#fff5e6', '#fce4c4', '#e8f1f7', '#f9d8d0', '#dcebcf', '#f4e6d6'], roof: ['#b64a3a', '#3f5e7a', '#6a4b3a', '#d6743c', '#7a8a99', '#9a4a44'],
    accent: ['#e4604a', '#3f7fbf', '#f0b03c', '#54a36a', '#9a5fc2'], windows: ['#8fd4f2', '#b3e4f8'], winType: 'gloss',
    doors: ['#7b4a2f', '#355c7d', '#b0473a', '#3f6a56'], stone: ['#c7c2ba', '#ada69c'], trim: '#fffaf2', dark: '#343849',
    leaf: ['#4d9f45', '#64b54c', '#3e8e4a', '#8bc34a', '#d98a3a'], trunk: '#75513a', wood: '#a8734a', neon: ['#ffcc4d'],
    glass: '#86c9e8', brick: '#b85c45', metal: '#9aa3ad', awning: ['#e4584a', '#fff6e8', '#3f7fbf'],
    cars: ['#e04f3f', '#3b77c4', '#f4f1e8', '#f2b134', '#2f3b4a', '#5ab36a', '#9a5fc2'],
    light: { hemiSky: '#e3f2ff', hemiGround: '#7a705c', hemiI: 1.05, sun: '#ffe0b5', sunI: 2.35, amb: 0.22 },
    tone: 1.05
  },
  layout: { single: 0.27, duo: 0.36 },
  quad: [['house', 5], ['cottage', 4], ['cafe', 2], ['shop', 3]],
  duo: [['apartment', 3], ['school', 2], ['shop', 2], ['cafe', 1.2], ['hospital', 1.2], ['townhall', 1]],
  single: [['mall', 2], ['hotel', 2], ['hospital', 2], ['school', 2], ['office', 1.2], ['apartment', 1]],
  props: [['tree_round', 4.5], ['bush', 2.2], ['flower_patch', 2], ['hydrant', 1], ['bench', 1.3], ['lamp', 1.6], ['trashcan', 1.2], ['car', 1.8], ['van', 0.6], ['cone', 0.5]],
  starter: ['hydrant', 'flower_patch', 'bush', 'trashcan', 'cone', 'crate'],
  snack: ['cone', 'trashcan', 'hydrant', 'bush']
},
{
  id: 'harbor', name: 'Bayside Harbor', tag: 'Salt air, piers and a striped lighthouse',
  css: ['#4fd6e0', '#1f7fae'], hole: '#8ff5ff',
  pal: {
    skyTop: '#3fa9e6', skyBottom: '#d9f7ff', fog: '#cdeef7', terrain: '#2789c2', terrain2: '#1f78b0',
    curb: '#bfae94', road: '#6e6b70', line: '#f4e9cf', sidewalk: '#d8c6a6', lot: ['#d9c9a6', '#c9b78f', '#9ccf9a', '#e3d2b3', '#b8d6c8'],
    wall: ['#fff3dd', '#f6e1c0', '#e6f0ee', '#f2c9a0', '#f8f4ea', '#cfe6e8'], roof: ['#c84b3a', '#3d7b8c', '#b36a3c', '#4f6d7a', '#d88a3a', '#2f6f86'],
    accent: ['#2d8fa3', '#e05d4a', '#f2b84b', '#3f7a63'], windows: ['#98dcf2', '#b8ecfa'], winType: 'gloss',
    doors: ['#3e5f74', '#7b4a2f', '#b0473a', '#2d6b78'], stone: ['#bfb7a6', '#a59c8a'], trim: '#fff8ec', dark: '#2f3a48',
    leaf: ['#49a85a', '#3a9250', '#66bd6a'], trunk: '#7b5a3a', wood: '#a6774a', neon: ['#ffd45a'],
    glass: '#8fd6ea', brick: '#b55f48', metal: '#8f9eaa', awning: ['#2f8fa3', '#fff4dd', '#e0584a'],
    cars: ['#e0584a', '#3d7b8c', '#f5f1e6', '#f2b84b', '#4a8f5a', '#2d8fa3'],
    light: { hemiSky: '#e0f5ff', hemiGround: '#4d6e78', hemiI: 1.05, sun: '#fff2d8', sunI: 2.35, amb: 0.24 },
    tone: 1.05
  },
  layout: { single: 0.3, duo: 0.37 },
  quad: [['house', 3], ['shop', 3], ['cafe', 2.2], ['bazaar', 1.6], ['warehouse', 1]],
  duo: [['warehouse', 3], ['lighthouse', 2], ['hotel', 2], ['apartment', 2], ['shop', 1], ['factory', 1.2]],
  single: [['lighthouse', 3], ['hotel', 2.2], ['mall', 1.2], ['warehouse', 1], ['office', 1.2], ['apartment', 1]],
  props: [['crate', 2.5], ['barrel', 2], ['buoy', 1.6], ['lamp', 1.4], ['bench', 1.2], ['tree_palm', 2.2], ['car', 1.4], ['van', 0.9], ['bush', 1.2]],
  starter: ['crate', 'barrel', 'buoy', 'bush', 'cone', 'trashcan'],
  snack: ['crate', 'barrel', 'buoy', 'cone']
},
{
  id: 'neon', name: 'Neon Nights', tag: 'A sleepless skyline of glowing towers',
  css: ['#ff4fd8', '#4b2bd0'], hole: '#4de3ff',
  pal: {
    skyTop: '#050716', skyBottom: '#1c1246', fog: '#0d0f2a', terrain: '#080b1b', terrain2: '#0b0e22',
    curb: '#2a2e4f', road: '#1b1e37', line: '#5d6ec2', sidewalk: '#252a4c', lot: ['#1d2140', '#241d46', '#161a36', '#1f2a4d', '#2a1f4c'],
    wall: ['#2b2f5a', '#3a2a5e', '#1f3a52', '#453453', '#27314f'], roof: ['#1a1c36', '#2f2452', '#152c40', '#3a2648'],
    accent: ['#ff4fd8', '#4de3ff', '#ffd23f', '#9c6bff', '#54ffb0'], windows: ['#ffe27a', '#7be9ff', '#ff8fe6', '#9dffb0', '#ffffff'], winType: 'glow',
    doors: ['#12162e', '#1b1030'], stone: ['#3a3f60', '#2a2f4c'], trim: '#4c558c', dark: '#0b0d1d',
    leaf: ['#2f8f8a', '#3fb7a5', '#2a6f8f'], trunk: '#3f3550', wood: '#4a4260', neon: ['#ff4fd8', '#4de3ff', '#ffd23f', '#9c6bff', '#54ffb0'],
    glass: '#274b80', brick: '#3a2f52', metal: '#5c6b9e', awning: ['#ff4fd8', '#141a33', '#4de3ff'],
    cars: ['#ff4fd8', '#4de3ff', '#ffd23f', '#9c6bff', '#e6e6f0', '#54ffb0'],
    light: { hemiSky: '#7f8fff', hemiGround: '#2a1740', hemiI: 0.62, sun: '#8fa8ff', sunI: 1.0, amb: 0.22 },
    tone: 1.08
  },
  layout: { single: 0.42, duo: 0.38 },
  quad: [['shop', 3], ['cafe', 2.2], ['house', 2], ['office', 2.2]],
  duo: [['apartment', 2], ['hotel', 2.2], ['office', 3], ['mall', 1]],
  single: [['skyscraper', 4], ['hotel', 2], ['office', 2.2], ['mall', 2], ['spire', 2.2]],
  props: [['lamp', 2.2], ['car', 2.4], ['trashcan', 1.3], ['hydrant', 1], ['bench', 1.2], ['cone', 0.8], ['bush', 1], ['van', 0.8]],
  starter: ['cone', 'trashcan', 'hydrant', 'bench', 'bush', 'crate'],
  snack: ['cone', 'trashcan', 'hydrant', 'crate']
},
{
  id: 'alpine', name: 'Frostpeak', tag: 'Snow-capped roofs under a crisp blue sky',
  css: ['#c9efff', '#4b8fd9'], hole: '#9ff3ff',
  pal: {
    skyTop: '#6db5ee', skyBottom: '#eef8ff', fog: '#e6f2fb', terrain: '#eaf3fa', terrain2: '#d4e6f4',
    curb: '#c3cedb', road: '#7f8b9b', line: '#ffffff', sidewalk: '#e0e7ee', lot: ['#eef6fc', '#e2edf6', '#f8fbff', '#d8e8f3'],
    wall: ['#f8eedc', '#e8d2b0', '#c98a55', '#9a6a44', '#f4f7fa', '#d9b48a', '#b6794e'], roof: ['#f6fbff', '#e7f1fa', '#ffffff', '#d7e7f4', '#8c5a3c', '#5a3a2e'],
    accent: ['#c94b3a', '#3f7f9e', '#e0a63a', '#4f8a5a', '#8c3f3a'], windows: ['#ffe08a', '#ffd06a', '#ffe9ad'], winType: 'glow',
    doors: ['#5a3a28', '#3f6a7a', '#8a3a2e', '#3a4f5a'], stone: ['#b8b3ad', '#9a958f'], trim: '#fffdf8', dark: '#3a3340',
    leaf: ['#2f6f5a', '#3e8a6a', '#285a4f', '#4a7f6a'], trunk: '#6a4a34', wood: '#8a5a3c', neon: ['#ffd45a'],
    glass: '#8fd0ec', brick: '#a85a44', metal: '#8d9aa8', awning: ['#c94b3a', '#fff6e8', '#3f7f9e'],
    cars: ['#c94b3a', '#3f7f9e', '#e8edf2', '#e0a63a', '#4f8a5a', '#6a4a34'],
    light: { hemiSky: '#f0f8ff', hemiGround: '#9fb4c8', hemiI: 1.2, sun: '#fff6e6', sunI: 2.3, amb: 0.28 },
    tone: 1.02
  },
  layout: { single: 0.24, duo: 0.39 },
  quad: [['house', 4], ['cottage', 4], ['shop', 2], ['cafe', 1.5]],
  duo: [['hotel', 3], ['apartment', 2], ['townhall', 2.2], ['windmill', 1], ['school', 1]],
  single: [['hotel', 3], ['townhall', 2.2], ['castle', 2.2], ['windmill', 1.2], ['mall', 1]],
  props: [['tree_pine', 4.5], ['snowman', 1.3], ['rock', 1.2], ['bench', 1.2], ['lamp', 1.4], ['car', 1.4], ['crate', 1.1], ['bush', 0.7]],
  starter: ['snowman', 'crate', 'bush', 'bench', 'cone', 'trashcan'],
  snack: ['snowman', 'crate', 'bush', 'cone']
},
{
  id: 'desert', name: 'Sahara Oasis', tag: 'Golden dunes, palms and palace domes',
  css: ['#ffc56a', '#d77a3a'], hole: '#ffe08a',
  pal: {
    skyTop: '#4a9fdf', skyBottom: '#ffe1a8', fog: '#f7d9a8', terrain: '#d9a55e', terrain2: '#c89350',
    curb: '#d2ad7a', road: '#b08a62', line: '#fff0c8', sidewalk: '#e3c28c', lot: ['#e8c27f', '#dcb070', '#f0d093', '#d9a660', '#e6b98a'],
    wall: ['#f2d6a2', '#e8be80', '#f7e3bd', '#d9a56b', '#efd0a0', '#f5e7cf', '#e6a86a'], roof: ['#c96a3a', '#b7562f', '#e0a04a', '#9a5a36', '#d98a45', '#2f9ea3'],
    accent: ['#2f9ea3', '#e06a3a', '#f2b84b', '#8a4a7a', '#1f8a8a'], windows: ['#ffd27a', '#ffe2a6', '#ffbf6a'], winType: 'glow',
    doors: ['#5a3a2a', '#3f7a7a', '#8a4a36', '#2f6a78'], stone: ['#c39a68', '#b08658'], trim: '#fff6e2', dark: '#3a2f3a',
    leaf: ['#3f9a6a', '#5aae6a', '#2f8a6a', '#6ab85a'], trunk: '#8a5a36', wood: '#a8743f', neon: ['#ffd45a', '#4de3d0'],
    glass: '#6fb8c8', brick: '#b5643f', metal: '#a89478', awning: ['#2f9ea3', '#fff3d8', '#e06a3a', '#f2b84b'],
    cars: ['#e06a3a', '#2f9ea3', '#f5e7cf', '#f2b84b', '#8a4a7a', '#d9a55e'],
    light: { hemiSky: '#fff0d0', hemiGround: '#c08a50', hemiI: 1.05, sun: '#ffe2ac', sunI: 2.45, amb: 0.24 },
    tone: 1.04
  },
  layout: { single: 0.3, duo: 0.36 },
  quad: [['house', 4], ['bazaar', 3], ['shop', 2], ['cafe', 1.2]],
  duo: [['apartment', 2], ['hotel', 2], ['bazaar', 2], ['warehouse', 1], ['townhall', 1.2]],
  single: [['palace', 4], ['mall', 2], ['hotel', 2], ['castle', 1.2], ['office', 1]],
  props: [['cactus', 2.8], ['tree_palm', 2.2], ['rock', 2], ['crate', 1.8], ['barrel', 1.4], ['lamp', 1.2], ['bush', 0.8], ['car', 1.2]],
  starter: ['crate', 'bush', 'rock', 'barrel', 'cone', 'trashcan'],
  snack: ['crate', 'barrel', 'bush', 'rock']
},
{
  id: 'candy', name: 'Sugar Rush', tag: 'A pastel kingdom of frosting and sprinkles',
  css: ['#ff8fd0', '#8f6bff'], hole: '#ff9ee6',
  pal: {
    skyTop: '#ff9ad5', skyBottom: '#c9f7ff', fog: '#ffe1f2', terrain: '#ffd1e8', terrain2: '#f7bfdc',
    curb: '#ff9ccc', road: '#a78bea', line: '#fff0b8', sidewalk: '#ffd9ef', lot: ['#ffd1e8', '#d8f3ff', '#fff0b8', '#e6d4ff', '#c9f7e8', '#ffdcc2'],
    wall: ['#ff8fc7', '#ffb3d9', '#fff1b8', '#9ee8ff', '#c9b3ff', '#ffd1a8', '#b8f5d8'], roof: ['#ff5fa2', '#ffb03b', '#9c6bff', '#3fc9e8', '#ff7a7a', '#6fd6a8'],
    accent: ['#ff4f9a', '#ffd23f', '#4de3ff', '#9c6bff', '#54ffb0', '#ff8a4d'], windows: ['#fff6bf', '#b8f5ff', '#ffffff'], winType: 'gloss',
    doors: ['#b34a8a', '#6a4ab3', '#d95a7a', '#3a8fa8'], stone: ['#f7d9e8', '#e9c9e0'], trim: '#fff9fd', dark: '#5a2a55',
    leaf: ['#ff7ab8', '#7be0b0', '#8fd6ff', '#ffd86b', '#c9a8ff'], trunk: '#fff3f8', wood: '#ffc9e2', neon: ['#4de3ff', '#ff4f9a', '#ffd23f', '#54ffb0', '#fff'],
    glass: '#b8efff', brick: '#ff9ab8', metal: '#e0d4f0', awning: ['#ff5fa2', '#fff6bf', '#4de3ff', '#ffd23f'],
    cars: ['#ff5fa2', '#ffd23f', '#4de3ff', '#9c6bff', '#7be0b0', '#ff8a4d'],
    light: { hemiSky: '#fff0fb', hemiGround: '#d9a8e0', hemiI: 1.22, sun: '#fff3f8', sunI: 2.15, amb: 0.34 },
    tone: 1.03
  },
  layout: { single: 0.3, duo: 0.36 },
  quad: [['cupcake', 4], ['donut', 3], ['shop', 2], ['house', 3], ['cafe', 1.2]],
  duo: [['cake_tower', 3], ['apartment', 2], ['mall', 1], ['shop', 2], ['hotel', 1.2], ['donut', 1.2]],
  single: [['cake_tower', 4], ['mall', 2], ['castle', 2], ['hotel', 1.2], ['donut', 1.2]],
  props: [['tree_lollipop', 3], ['candy_small', 2.6], ['gift', 1.8], ['ball', 1.6], ['bush', 1.8], ['flower_patch', 1.6], ['bench', 1], ['tree_round', 1.2]],
  starter: ['candy_small', 'bush', 'ball', 'gift', 'flower_patch', 'crate'],
  snack: ['candy_small', 'ball', 'gift', 'flower_patch']
},
{
  id: 'spooky', name: 'Spooky Hollow', tag: 'A moonlit town with a haunted appetite',
  css: ['#b06bff', '#ff7a4d'], hole: '#c08cff',
  pal: {
    skyTop: '#170d2e', skyBottom: '#ff7a59', fog: '#3a1f4f', terrain: '#2a2038', terrain2: '#332747',
    curb: '#4a3d60', road: '#2a2438', line: '#c98a4a', sidewalk: '#3f3552', lot: ['#3a2f4f', '#46355a', '#2f3a44', '#40304f', '#352a4a'],
    wall: ['#5a3a6a', '#3f3a5a', '#6b3a4a', '#4a2f5a', '#7a5a4a', '#3a4a5a', '#55365f'], roof: ['#241a33', '#3a2448', '#1f1a2e', '#4a2a3a', '#2f2244'],
    accent: ['#ff8a3a', '#b04fff', '#7dff8a', '#ffd23f', '#ff5a7a'], windows: ['#9dff8a', '#ffcf5a', '#ff7a5a', '#b07bff', '#7de8ff'], winType: 'glow',
    doors: ['#170f22', '#2a152c', '#3a1f33'], stone: ['#5a5566', '#4a4558'], trim: '#7a6a8a', dark: '#120b1c',
    leaf: ['#5a4a6a', '#45405a', '#7a4a5a', '#3f5a4a'], trunk: '#2a1f2e', wood: '#5a3a3a', neon: ['#b04fff', '#ff8a3a', '#7dff8a', '#ffd23f'],
    glass: '#3a3a6a', brick: '#6a3a4a', metal: '#5a5566', awning: ['#7a2a8a', '#2a1f3a', '#ff8a3a'],
    cars: ['#7a2a8a', '#2a1f3a', '#b04fff', '#ff8a3a', '#4a3a5a'],
    light: { hemiSky: '#9b7bff', hemiGround: '#2a1633', hemiI: 0.72, sun: '#ffb27a', sunI: 1.5, amb: 0.22 },
    tone: 1.0
  },
  layout: { single: 0.3, duo: 0.37 },
  quad: [['manor', 4], ['house', 2.2], ['shop', 2], ['cafe', 1.2]],
  duo: [['apartment', 2.2], ['hotel', 2.2], ['manor', 2.2], ['townhall', 2], ['windmill', 1.2]],
  single: [['castle', 3.2], ['manor', 3], ['hotel', 2], ['mall', 1], ['townhall', 1.2]],
  props: [['tree_dead', 3.4], ['tombstone', 2.2], ['pumpkin', 2.6], ['lamp', 1.6], ['bench', 1], ['crate', 1], ['bush', 1.4], ['car', 0.9], ['rock', 1]],
  starter: ['pumpkin', 'bush', 'crate', 'tombstone', 'bench', 'cone'],
  snack: ['pumpkin', 'crate', 'bush', 'rock']
},
{
  id: 'toy', name: 'Tiny Toybox', tag: 'A giant playroom of blocks and dollhouses',
  css: ['#ffd23f', '#ff6b6b'], hole: '#7ef0ff',
  pal: {
    skyTop: '#56c6ff', skyBottom: '#fff6c9', fog: '#e8f8ff', terrain: '#5cc7a0', terrain2: '#4fb890',
    curb: '#f5e6c8', road: '#e8697a', line: '#fffbe8', sidewalk: '#f7e9c8', lot: ['#8fe3c0', '#ffe28a', '#ffb8c9', '#b8d8ff', '#d9c2ff', '#ffe9b8'],
    wall: ['#ff6b6b', '#ffd23f', '#4de3ff', '#7be07b', '#ff9a4d', '#b58cff', '#ff8fc7', '#fff5e0'], roof: ['#e84a5f', '#3fa9e8', '#ffb03b', '#7a5cff', '#42c98a', '#ff7a9a'],
    accent: ['#ff4f8a', '#ffd23f', '#4de3ff', '#7be07b', '#ff8a3a', '#9c6bff'], windows: ['#c9f4ff', '#fff3a8', '#ffffff'], winType: 'gloss',
    doors: ['#e84a5f', '#3f6ad9', '#6a4ab3', '#2fa88a'], stone: ['#e8dfce', '#d8cdb8'], trim: '#fffdf5', dark: '#3a3560',
    leaf: ['#42c98a', '#6fe0a8', '#31b5c7', '#ff8fc7'], trunk: '#c98a55', wood: '#e8b06a', neon: ['#ffd23f', '#ff4f8a', '#4de3ff', '#7be07b'],
    glass: '#a8e8ff', brick: '#ff8a6a', metal: '#c9d4e0', awning: ['#ff5c8a', '#fff6d8', '#4de3ff', '#ffd23f'],
    cars: ['#ff5c5c', '#ffd23f', '#4de3ff', '#7be07b', '#b58cff', '#ff8a3a'],
    light: { hemiSky: '#f0fbff', hemiGround: '#b8c89a', hemiI: 1.18, sun: '#fff6e0', sunI: 2.25, amb: 0.3 },
    tone: 1.04
  },
  layout: { single: 0.3, duo: 0.37 },
  quad: [['toy_block', 4], ['house', 3], ['shop', 2], ['cupcake', 2], ['donut', 1]],
  duo: [['toy_block', 3], ['apartment', 2], ['school', 2], ['castle', 2], ['shop', 1]],
  single: [['castle', 3], ['mall', 2], ['toy_block', 2.2], ['school', 2], ['hotel', 1], ['cake_tower', 2]],
  props: [['toy_block_prop', 2.8], ['gift', 2.2], ['ball', 2.2], ['tree_round', 2.6], ['flower_patch', 1.6], ['bench', 1], ['cupcake_small', 1.5], ['car', 1.2]],
  starter: ['toy_block_prop', 'ball', 'gift', 'flower_patch', 'bush', 'cone'],
  snack: ['toy_block_prop', 'ball', 'gift', 'cupcake_small']
},
{
  id: 'future', name: 'Astro City', tag: 'A neon-soaked metropolis at the edge of tomorrow',
  css: ['#3ff2ff', '#4a3bd0'], hole: '#3ff2ff',
  pal: {
    skyTop: '#030a1a', skyBottom: '#0d3b52', fog: '#082033', terrain: '#06111d', terrain2: '#081826',
    curb: '#1d3a4c', road: '#122433', line: '#3ff2ff', sidewalk: '#19303f', lot: ['#12293a', '#163244', '#0f2433', '#1a3a44', '#132c40'],
    wall: ['#e8f4f7', '#d8e6ec', '#cfdde6', '#9ac9d8', '#e0f0f0', '#3a8fa3'], roof: ['#203a4c', '#2a4d60', '#183040', '#3a6a80'],
    accent: ['#3ff2ff', '#6bffcf', '#ffd23f', '#ff5fd2', '#7a8cff'], windows: ['#7bf5ff', '#b8fff2', '#ffe47a', '#ff8fe6', '#ffffff'], winType: 'glow',
    doors: ['#0c1d2b', '#122433', '#173246'], stone: ['#6b8a9a', '#4a6a7a'], trim: '#9ac0d0', dark: '#06121c',
    leaf: ['#2fd6c0', '#5cf0d0', '#2fa0c0'], trunk: '#3a6a7a', wood: '#4a7a8a', neon: ['#3ff2ff', '#6bffcf', '#ff5fd2', '#ffd23f', '#7a8cff'],
    glass: '#1f5a7a', brick: '#3a6a7a', metal: '#9ac0d0', awning: ['#3ff2ff', '#122433', '#ff5fd2'],
    cars: ['#3ff2ff', '#e8f4f7', '#ff5fd2', '#ffd23f', '#6bffcf', '#7a8cff'],
    light: { hemiSky: '#7be8ff', hemiGround: '#0a1a2a', hemiI: 0.68, sun: '#bfeaff', sunI: 1.25, amb: 0.3 },
    tone: 1.06
  },
  layout: { single: 0.42, duo: 0.38 },
  quad: [['office', 3], ['shop', 2], ['cafe', 1.5], ['apartment', 2], ['dome_lab', 2]],
  duo: [['office', 3], ['hotel', 2], ['apartment', 1.2], ['dome_lab', 2], ['spire', 1.2]],
  single: [['spire', 4], ['arcology', 3], ['skyscraper', 2], ['mall', 2], ['dome_lab', 1.2], ['office', 1]],
  props: [['solar', 2.6], ['bot', 2.2], ['lamp', 1.6], ['crate', 1.4], ['trashcan', 1.2], ['cone', 1], ['car', 1.6], ['van', 0.7], ['bush', 1.2]],
  starter: ['bot', 'crate', 'cone', 'solar', 'trashcan', 'bush'],
  snack: ['bot', 'crate', 'cone', 'crate']
}
];

/* ------------------------------------------------------------
   50 LEVELS — 10 worlds x 5 levels
   N = city grid size, goal = target hole radius (meters)
   ------------------------------------------------------------ */
const WORLD_PARAMS = [
  [{ N: 2, goal: 1.95, time: 55 }, { N: 2, goal: 2.00, time: 58 }, { N: 3, goal: 2.95, time: 62 }, { N: 3, goal: 2.95, time: 68 }, { N: 3, goal: 2.95, time: 74 }],
  [{ N: 2, goal: 2.05, time: 58 }, { N: 3, goal: 3.20, time: 68 }, { N: 3, goal: 3.20, time: 66 }, { N: 3, goal: 3.20, time: 72 }, { N: 4, goal: 3.95, time: 80 }],
  [{ N: 3, goal: 3.15, time: 64 }, { N: 3, goal: 3.20, time: 68 }, { N: 3, goal: 3.20, time: 74 }, { N: 4, goal: 4.20, time: 82 }, { N: 4, goal: 4.20, time: 90 }],
  [{ N: 3, goal: 3.15, time: 66 }, { N: 3, goal: 3.20, time: 72 }, { N: 4, goal: 4.35, time: 86 }, { N: 4, goal: 4.55, time: 90 }, { N: 4, goal: 4.55, time: 96 }],
  [{ N: 3, goal: 3.40, time: 68 }, { N: 4, goal: 4.55, time: 76 }, { N: 4, goal: 4.55, time: 84 }, { N: 4, goal: 4.65, time: 92 }, { N: 4, goal: 4.65, time: 100 }],
  [{ N: 3, goal: 3.50, time: 70 }, { N: 4, goal: 4.40, time: 78 }, { N: 4, goal: 4.50, time: 86 }, { N: 4, goal: 4.60, time: 94 }, { N: 5, goal: 5.90, time: 104 }],
  [{ N: 3, goal: 3.40, time: 72 }, { N: 4, goal: 4.70, time: 80 }, { N: 4, goal: 4.75, time: 88 }, { N: 4, goal: 4.75, time: 96 }, { N: 5, goal: 5.80, time: 106 }],
  [{ N: 4, goal: 4.90, time: 76 }, { N: 4, goal: 4.90, time: 84 }, { N: 4, goal: 4.90, time: 92 }, { N: 5, goal: 6.10, time: 102 }, { N: 5, goal: 6.10, time: 112 }],
  [{ N: 4, goal: 4.90, time: 78 }, { N: 4, goal: 4.90, time: 86 }, { N: 5, goal: 6.30, time: 98 }, { N: 5, goal: 6.35, time: 108 }, { N: 5, goal: 6.35, time: 118 }],
  [{ N: 4, goal: 4.90, time: 82 }, { N: 5, goal: 6.60, time: 94 }, { N: 5, goal: 6.60, time: 106 }, { N: 5, goal: 6.60, time: 116 }, { N: 5, goal: 6.60, time: 126 }]
];
const LEVELS = [];
for (let w = 0; w < 10; w++) {
  for (let k = 0; k < 5; k++) {
    const n = w * 5 + k + 1;
    const p = WORLD_PARAMS[w][k];
    LEVELS.push({
      num: n, world: w, step: k, theme: w, name: LEVEL_NAMES[w][k],
      N: p.N, goal: p.goal, time: p.time, seed: 7919 + n * 104729 + w * 31337,
      sizeMul: 1 + (n - 1) / 49 * 0.11
    });
  }
}
const START_R = 0.72;
const GROW_K = 0.38;

/* ============================================================
   THE HUM — campaign expansion
   15 new worlds x 10 levels = 150 new levels (200 total).
   The original 50 levels keep their exact data, worlds and order.
   ============================================================ */
const WORLD_STORIES = [
  { chapters: [
    { title: 'The First Crumb', text: `It started with a rumble under the petunias. A hole opened at the crossroads of Sunny Meadows, swallowed a traffic cone, and discovered it was hungry.` },
    { title: 'A Rumble Under the Petunias', text: `The villagers swear the ground is humming a tune. The hole feels it too — a low, warm note coming from somewhere far below the meadows.` },
    { title: 'The Hum Learns a Tune', text: `By the time the last barn tips in, the Hum has a melody. A single golden crumb floats up from the dark: proof that something down there is listening back.` }
  ]},
  { chapters: [
    { title: 'Welcome Wagon', text: `Maple Suburbs has lemonade, picket fences and a brand-new pothole that nobody remembers ordering. The hole tries the lemonade first.` },
    { title: 'The Neighborhood Watch', text: `The watch committee follows the hole with clipboards and increasingly loud opinions. Every street corner hides another clue that the Hum is getting closer to the surface.` },
    { title: 'Echo in the Cul-de-sac', text: `A cul-de-sac collapses in one perfect bite. Under the asphalt, a brass tuning fork is still vibrating. It points toward the bay.` }
  ]},
  { chapters: [
    { title: 'Low Tide, High Weirdness', text: `Bayside Harbor smells of salt, diesel and opportunity. The hole takes a wrong turn into a buoy and decides it likes the sea breeze.` },
    { title: 'What the Buoys Hear', text: `The harbor folk say the tides have been arriving early, humming in time with something under the pier. The lighthouse keeper has started keeping notes.` },
    { title: "The Lighthouse Keeper's Tape", text: `The lamp sweeps across a message in the waves: three notes, one long pause, then the same three notes again. The hole knows the tune.` }
  ]},
  { chapters: [
    { title: 'A Sleepless Appetite', text: `Neon Nights never sleeps, which is convenient when you are a growing hole. The first billboard to vanish reads: “WHAT'S THE HUM?”` },
    { title: 'Static in the Synth', text: `Every synth in the city is stuck on the same bassline. Club owners blame pirates; pirates blame the mayor; the mayor blames the ground. They are closer than they think.` },
    { title: 'Echo at 3 A.M.', text: `At 3:03 the whole skyline flickers in time with the Hum. A single violet spark drifts down into the well — the second Echo shard. It points uphill.` }
  ]},
  { chapters: [
    { title: 'A Cold Open', text: `Frostpeak welcomes the hole with snow, silence and a snowman who has clearly seen too much. Something beneath the ice is keeping perfect time.` },
    { title: 'Footprints Uphill', text: `The footprints lead toward the summit, then stop. The Hum is louder here, crisp as a bell, as if the mountain itself is one enormous tuning fork.` },
    { title: 'The Ice Remembers', text: `Deep blue ice holds a frozen note — literally. When the hole swallows it, the Hum gains a harmony. Three shards now, all ringing together.` }
  ]},
  { chapters: [
    { title: 'Mirage Management', text: `The Sahara Oasis offers palm shade, cool water and a suspicious lack of sand where a palace used to be. The hole is getting ambitious.` },
    { title: 'The Well Beneath the Well', text: `Beneath the oldest oasis lies a second, older well. It is not full of water. It is full of the same low hum that has followed the hole across the world.` },
    { title: 'Sun Palace Echo', text: `The Sun Palace folds into the dark like a golden curtain. In its vault: an Echo shard shaped like a tiny sun, warm as fresh bread.` }
  ]},
  { chapters: [
    { title: 'Sweet Tooth, Bigger Bite', text: `Sugar Rush is built of frosting and poor structural decisions. The hole takes one bite of a cupcake house and immediately wants another.` },
    { title: 'The Gingerbread Rumors', text: `The gingerbread folk whisper about a giant who lives under the candy hills and hums while he bakes. The hole would like to meet the chef.` },
    { title: 'Sprinkles in the Static', text: `A candy-cane radio plays nothing but Hum. When a sprinkle-covered Echo shard pops out of a donut tower, the hole starts to suspect the Hum is a breadcrumb trail.` }
  ]},
  { chapters: [
    { title: 'Nothing to Fear', text: `Spooky Hollow is full of ghosts, cobwebs and one extremely brave pumpkin. The hole is not scared. The ghosts, frankly, are starting to be.` },
    { title: 'The Graveyard Choir', text: `At midnight the tombstones begin to hum in four-part harmony. It is either a haunting or a rehearsal. The hole sticks around for the chorus.` },
    { title: 'A Haunting, Reframed', text: `The ghosts admit they did not build the town — they just moved in above the Hum. They hand over a bone-white Echo shard and ask the hole to keep it down.` }
  ]},
  { chapters: [
    { title: 'Playtime, Upsized', text: `Tiny Toybox is bigger on the inside and much bigger on the outside. The hole swallows a toy block the size of a bus and feels nostalgic.` },
    { title: "The Toymaker's Note", text: `A note tucked inside a dollhouse reads: “If the floor starts singing, find the Heart before it finds you.” Nobody knows who the Toymaker was. Everybody knows the tune.` },
    { title: 'Echo in the Toybox', text: `The last piece in the box is a music-box shard. It plays the Hum in miniature, and for a moment every toy in the city turns to listen.` }
  ]},
  { chapters: [
    { title: 'Launch Code: Gulp', text: `Astro City was supposed to be the future. It still is — just with significantly more hole. The satellites overhead are picking up a signal from below.` },
    { title: 'Signals from the Spire', text: `The Fusion Spire decodes the signal: a map. Ten shards, ten worlds, one destination hidden beneath the stars. Or rather, beneath everything else.` },
    { title: 'The Hum Goes Orbital', text: `The hole swallows its first orbital ring, and the Hum is suddenly everywhere at once. The trail leaves the original map behind. Time for fifteen new worlds.` }
  ]},
  { chapters: [
    { title: 'A Gaping Harbor', text: `Pirate Cove appears through the fog with a skull-shaped sunset and a harbor bell that rings by itself. The locals bury treasure; the hole prefers fresh crates.` },
    { title: 'The Drowned Bell', text: `Legend says the bell of the Crimson Mary sank with a cargo of Echo shards. Every time it tolls underwater, another street corner disappears into the well.` },
    { title: 'X Marks the Well', text: `The pirates hand over their map with shaking hands. X was never a spot on the sand. X is a hole, and it is heading for the center of the bay.` }
  ]},
  { chapters: [
    { title: 'Extinction Event, Encore', text: `Dino Valley smells of rain, ferns and very old footprints. The hole slips into a tar pit and comes out taller, hungrier and slightly on fire.` },
    { title: 'The Valley Roars Back', text: `The thunder of footsteps is not an earthquake. Something down here remembers how to be enormous, and it is humming along with the well.` },
    { title: 'Amber Echo', text: `A mosquito trapped in amber carries a note the hole has been chasing across ten worlds. The dinosaurs called it the Hum. They also called it dinner.` }
  ]},
  { chapters: [
    { title: 'Gravity, Mostly Optional', text: `Cloud Kingdom floats above the weather, held up by equal parts engineering and stubbornness. The hole arrives and immediately tests the engineering.` },
    { title: 'The Floating Parliament', text: `The cloud citizens debate whether to ban holes, gravity or tourists. While they vote, the Hum rises through the cloud decks like a sunrise.` },
    { title: 'The Cloud Archive', text: `At the heart of the floating library, an Echo shard records every sound the Hum has ever made. Played back, it sounds almost like a map.` }
  ]},
  { chapters: [
    { title: "This Town Ain't Big Enough", text: `Wild West dust gets everywhere. The hole tries to blow it off, fails, and swallows the town windmill instead.` },
    { title: 'Showdown at High Noon', text: `The sheriff draws. The hole draws a little more. Somewhere in the canyon the Hum whistles the theme song of a duel that has not happened yet.` },
    { title: 'The Singing Canyon', text: `The canyon walls are carved with musical notation. The hole follows the notes to a gold Echo shard humming a melody about a door beneath the sea.` }
  ]},
  { chapters: [
    { title: "Something's Biting Back", text: `Deep Reef glows like a city made of lanterns. The hole holds its breath — metaphorically — and dives into the coral.` },
    { title: 'The Choir of Bubbles', text: `Reef dwellers have learned to sing the Hum through the water. It travels farther here, echoing off sunken streets and schools of unimpressed fish.` },
    { title: 'Pearl of the Trench', text: `At the bottom of the trench, a giant clam opens to reveal a pearl with a galaxy inside. The Hum is close now. The hole can feel it in its rim.` }
  ]},
  { chapters: [
    { title: 'A Hole Among the Gods', text: `Ancient Olympus has marble, thunder and a strict no-holes policy. The hole read the policy and ate the sign.` },
    { title: 'The Marble Debate', text: `The gods argue over whether the hole is a prophecy, a pest or a new colleague. Thunder rolls whenever someone says “Hum” out loud.` },
    { title: 'Thunder Below', text: `Beneath the temple floor lies a bronze Echo shard, still warm from a lightning strike. It points toward a village where shadows move on their own.` }
  ]},
  { chapters: [
    { title: 'Enter the Unseen', text: `Ninja Village is quiet enough to hear a paper lantern flicker. The hole tries to sneak. It is a hole. It does not sneak well.` },
    { title: 'The Lantern Code', text: `Each lantern's glow is a syllable. Together, the lanterns of the main street spell out a warning: the Hum is not sleeping. It is waiting to be finished.` },
    { title: 'Shadow of the Hum', text: `The village grandmaster bows to the hole, then points toward the smoking mountain on the horizon. The next note is deep, hot and getting louder.` }
  ]},
  { chapters: [
    { title: 'A Warm Welcome', text: `Inferno Peak is less of a peak and more of a furnace with a postal code. The hole feels right at home.` },
    { title: 'Forged in the Furnace', text: `Down in the caldera, ancient smiths once hammered the Hum into shape. Their anvils still ring on beat, even half-buried in lava.` },
    { title: 'The Molten Note', text: `A single drop of molten gold rises from the magma. When the hole swallows it, the Hum blooms into a full chord. The final six worlds are calling.` }
  ]},
  { chapters: [
    { title: 'Lights, Camera, Devour', text: `Starlight Studios rolls out the red carpet for a hole with no agent, no manners and a truly impressive appetite.` },
    { title: 'The Studio Fixer', text: `A fixer in a gold coat offers to make the hole a star. The price? One exclusive interview about the strange music everyone keeps hearing.` },
    { title: 'A Star Is Swallowed', text: `Under the backlot, a film reel spins by itself. Projected onto the smoke, it shows the Nexus — a city built in the shape of a question mark.` }
  ]},
  { chapters: [
    { title: 'Insert Coin to Continue', text: `Arcade Grid hums in eight-bit. Every street is a level, every rooftop a high score, and the hole has infinite continues.` },
    { title: 'Glitch in the Leaderboard', text: `A hidden character appears on every screen: a smiling well with a crown. The initials read H.U.M. Nobody remembers entering them.` },
    { title: 'High Score, Higher Hunger', text: `The final boss room contains no boss — just a save point and a sticky note: “The Nexus is real. Bring a bigger mouth.”` }
  ]},
  { chapters: [
    { title: 'Sticky Situation', text: `Honey Kingdom is golden, fragrant and extremely difficult to leave. The hole gets one foot in and immediately becomes part of the decor.` },
    { title: "The Queen's Taster", text: `The royal taster has sampled every dish in the kingdom. He says the Hum tastes like the first warm day after winter. The hole understands completely.` },
    { title: 'A Golden Resonance', text: `At the center of the Great Comb, honey drips upward — straight toward the sky. The Echo shard inside glows like a second sun.` }
  ]},
  { chapters: [
    { title: 'Petals and Panic', text: `Sakura Bay is a postcard come to life. The hole arrives, and the postcard gets considerably more three-dimensional.` },
    { title: 'Tea House Whispers', text: `In the oldest tea house, a kettle whistles the Hum without anyone lighting the stove. The tea master smiles and sets out a second cup.` },
    { title: 'The Blossom Bell', text: `The great bronze bell at the harbor is not ringing — it is answering. Below the roots of the oldest cherry tree, the ground glows with the shape of a door.` }
  ]},
  { chapters: [
    { title: 'Northern Lights, Southern Appetite', text: `Aurora Fjord is all mirror ice and dancing sky. The hole looks up, forgets to steer, and swallows a fjord.` },
    { title: 'The Ice Radio', text: `An old listening post still broadcasts across the ice. The signal is the Hum, stronger than ever, with a new sound underneath: a heartbeat.` },
    { title: 'Aurora Encore', text: `The sky ripples in time with the well. Every color of the aurora pours into a single crystal shard, and the trail turns upward, toward the Moon.` }
  ]},
  { chapters: [
    { title: 'One Small Bite', text: `Moonbase Zero is silent, silver and very surprised. The hole bounces once in low gravity and decides it likes the service.` },
    { title: 'The Silent Colony', text: `Every colonist left in a hurry, but they left their logs open. Each log ends the same way: “It isn't under the Moon. It's under everything.”` },
    { title: 'The Far-Side Signal', text: `On the far side of the Moon, a crater is shaped exactly like a well. Looking into it, the hole sees a city of lights waiting at the center of everything.` }
  ]},
  { chapters: [
    { title: 'All Roads Lead to Hum', text: `The Nexus is every world at once: neon beside marble, cherry blossoms beside candy canes, all circling a single point of light.` },
    { title: 'The First Hole', text: `At the center waits the First Hole — the original hunger, the source of the Hum, dreaming under every city the hole has ever visited.` },
    { title: 'Let It Sing', text: `The Heart of the Hum is not a meal. It is an invitation. The hole takes its place as conductor, and every world joins the song. The citizens stop running… and start dancing.` }
  ]}
];

const NEW_THEME_SPECS = [
  {
    id: 'pirate', name: 'Pirate Cove', tag: 'Skull-shaped sunsets, buried crates and a bell beneath the waves',
    base: 'harbor', css: ['#1a9aa8', '#5a1f2a'], hole: '#7ff7ff',
    artIndex: 2, artFilter: 'hue-rotate(-18deg) saturate(1.22) contrast(1.05)', glyph: '☠',
    water: true,
    pal: {
      skyTop: '#0a4f78', skyBottom: '#ffb56b', fog: '#e9c096', terrain: '#1f7a8c', terrain2: '#166377',
      road: '#5a4a44', sidewalk: '#c9aa7c', curb: '#9b7f56', line: '#ffe9c0',
      lot: ['#d9c09a', '#c9b08a', '#b8c9a0', '#e0c8a0', '#a8c8c0'],
      wall: ['#f2d7a4', '#d9b37c', '#b55a3e', '#e8c79a', '#8f5a3f', '#f4e6c8'],
      roof: ['#7a2e2a', '#2f4a5a', '#b07a3a', '#3a2f2a', '#8a3a2e'],
      accent: ['#e0a33a', '#b33a2e', '#2f8f8a', '#f4e0b0'], doors: ['#4a2e22', '#7a2e2a', '#2f4a4a'],
      leaf: ['#3f8f6a', '#2f7a5a', '#5aa87a'], trunk: '#6a4a32', wood: '#a6774a',
      neon: ['#ffd45a', '#ff8a4a', '#4de3ff'], cars: ['#b33a2e', '#e0a33a', '#2f6f7a', '#f4e0b0', '#5a8a6a'],
      awning: ['#b33a2e', '#f4e0b0', '#e0a33a']
    },
    light: { hemiSky: '#ffe2c8', hemiGround: '#4d6e78', hemiI: 1.05, sun: '#ffd09a', sunI: 2.3, amb: .24 }, tone: 1.05,
    layout: { single: .32, duo: .37 },
    quad: [['house', 4], ['shop', 3], ['cafe', 2], ['bazaar', 2], ['warehouse', 1.2]],
    duo: [['warehouse', 3], ['lighthouse', 2], ['hotel', 2], ['apartment', 2], ['shop', 1.4], ['bazaar', 1.4]],
    single: [['lighthouse', 3], ['hotel', 2.2], ['mall', 1.4], ['warehouse', 1], ['bazaar', 1.6], ['townhall', 1]],
    props: [['crate', 2.8], ['barrel', 2.4], ['buoy', 1.8], ['lamp', 1.2], ['bench', 1.2], ['tree_palm', 2], ['car', 1.2], ['van', .7]],
    starter: ['crate', 'barrel', 'buoy', 'bush', 'cone', 'trashcan'],
    snack: ['crate', 'barrel', 'buoy', 'cone']
  },
  {
    id: 'dino', name: 'Dino Valley', tag: 'Ferns, fossils and footsteps older than the map',
    base: 'meadow', css: ['#4fae5a', '#c98a3a'], hole: '#b8ff7a',
    artIndex: 0, artFilter: 'hue-rotate(42deg) saturate(1.22) brightness(.98)', glyph: '🦕',
    pal: {
      skyTop: '#2f9fd0', skyBottom: '#f4f0c2', fog: '#dce8bd', terrain: '#3f8a4a', terrain2: '#347a40',
      road: '#6b6258', sidewalk: '#c9b68f', curb: '#a89874', line: '#fff0c8',
      lot: ['#6fb85a', '#7fc06a', '#5aa85a', '#c9c08a', '#8ab87a'],
      wall: ['#d8cfa8', '#c2b28a', '#9aa66a', '#e8d7ae', '#7a9a72', '#b8a67a'],
      roof: ['#6a4a32', '#3a6a4a', '#8a5a3a', '#4a5a4a', '#2f5a3a'],
      accent: ['#e05a3a', '#f2b84b', '#3f8a6a', '#6ab85a'], doors: ['#4a3826', '#3f5a3f', '#6a3f2a'],
      leaf: ['#2f8a3f', '#3f9a4a', '#5aae55', '#7ac85a'], trunk: '#6a4f36', wood: '#9a744c',
      neon: ['#ffd84d', '#9cff6b'], cars: ['#6a8a4a', '#e0a63a', '#3a6a5a', '#c95a3a', '#d9c9a0'],
      awning: ['#3f8a5a', '#f0e0b0', '#e07a3a']
    },
    light: { hemiSky: '#e8ffe0', hemiGround: '#6d7a4c', hemiI: 1.08, sun: '#fff0c0', sunI: 2.32, amb: .24 }, tone: 1.04,
    layout: { single: .32, duo: .35 },
    quad: [['house', 3.5], ['cottage', 3.2], ['barn', 2.2], ['shop', 2], ['dome_lab', 1.5]],
    duo: [['apartment', 2], ['school', 2], ['townhall', 1.6], ['dome_lab', 2.2], ['barn', 2], ['windmill', 1.2]],
    single: [['arcology', 2.8], ['dome_lab', 3], ['townhall', 1.8], ['warehouse', 1.4], ['hotel', 1.2], ['barn', 1.6]],
    props: [['tree_palm', 3], ['tree_round', 3.2], ['rock', 2.4], ['bush', 1.8], ['flower_patch', 1.6], ['crate', 1.2], ['haybale', 1.3]],
    starter: ['bush', 'flower_patch', 'crate', 'rock', 'cone', 'haybale'],
    snack: ['bush', 'rock', 'crate', 'haybale']
  },
  {
    id: 'cloud', name: 'Cloud Kingdom', tag: 'Marble terraces drifting above a cotton-candy horizon',
    base: 'candy', css: ['#8fd3ff', '#ff9ad5'], hole: '#aef2ff',
    artIndex: 4, artFilter: 'hue-rotate(168deg) saturate(1.1) brightness(1.07)', glyph: '☁',
    pal: {
      skyTop: '#4aa3ff', skyBottom: '#fff1fb', fog: '#f3e9ff', terrain: '#cfe6ff', terrain2: '#bcd8f7',
      road: '#aab7de', line: '#ffffff', sidewalk: '#f7f2ff', curb: '#d8d4ee',
      lot: ['#e8f3ff', '#f6ecff', '#fff2d8', '#dff5ff', '#ffe6f5'],
      wall: ['#fdfbff', '#e8f1ff', '#fff0f7', '#f9e9c7', '#dcecff', '#f2e4ff'],
      roof: ['#7a8cff', '#ff8fc7', '#f2b84b', '#57c7e8', '#b58cff'],
      accent: ['#ff7ab8', '#f2b84b', '#4db7e8', '#9c8cff'], doors: ['#6a78c8', '#b36a9a', '#3a8fc0'],
      leaf: ['#8fd6ff', '#a8e6cf', '#ffd1e8', '#c9d8ff'], trunk: '#b8c8e8', wood: '#d8d0f0',
      neon: ['#4de3ff', '#ff8fc7', '#ffd84d', '#b58cff'], glass: '#b8efff', metal: '#d0d8f0',
      cars: ['#7a8cff', '#ff8fc7', '#f2b84b', '#57c7e8', '#ffffff'], awning: ['#7a8cff', '#fff8ff', '#ff8fc7']
    },
    light: { hemiSky: '#ffffff', hemiGround: '#c8d6ff', hemiI: 1.22, sun: '#fff8ec', sunI: 2.2, amb: .3 }, tone: 1.03,
    layout: { single: .32, duo: .36 },
    quad: [['house', 4], ['cottage', 3.4], ['shop', 2.4], ['cafe', 1.8]],
    duo: [['apartment', 2.2], ['castle', 2.4], ['windmill', 2], ['hotel', 2], ['townhall', 1.8]],
    single: [['castle', 3.8], ['palace', 2.6], ['townhall', 2], ['hotel', 1.8], ['mall', 1.4], ['windmill', 1.4]],
    props: [['tree_lollipop', 2.4], ['ball', 2.2], ['gift', 1.8], ['flower_patch', 2.4], ['tree_round', 2], ['bench', 1.4], ['lamp', 1.4]],
    starter: ['flower_patch', 'ball', 'gift', 'bush', 'cone', 'tree_lollipop'],
    snack: ['flower_patch', 'ball', 'gift', 'bush']
  },
  {
    id: 'west', name: 'Wild West', tag: 'Dusty main streets, crooked windmills and high-noon appetite',
    base: 'desert', css: ['#e8a24a', '#8f3f2f'], hole: '#ffe08a',
    artIndex: 5, artFilter: 'hue-rotate(-24deg) saturate(1.25)', glyph: '🌵',
    pal: {
      skyTop: '#3f9bd8', skyBottom: '#ffd08a', fog: '#efd2a7', terrain: '#c9864a', terrain2: '#b8753f',
      road: '#9a7a5a', sidewalk: '#d9b586', curb: '#a8845a', line: '#fff0c8',
      lot: ['#e0b070', '#d09a5a', '#e8be80', '#c98a50', '#d9a66a'],
      wall: ['#e8c08a', '#c97a4a', '#f0d9b0', '#b86a4a', '#d9a06a', '#f2e0b8'],
      roof: ['#7a3f2f', '#a85a32', '#4a3a32', '#2f7a7a', '#5a3a2a'],
      accent: ['#2f8a8a', '#d95a32', '#f2b84b', '#7a4a2a'], doors: ['#5a3a2a', '#2f6a6a', '#7a3a2a'],
      leaf: ['#5a9a4a', '#7a9a4a', '#c9a04a'], trunk: '#8a6a45', wood: '#b88a55',
      neon: ['#ffd45a', '#4de3d0'], cars: ['#b85a3a', '#2f6f7a', '#e0b05a', '#f0e0c0', '#5a4a3a'],
      awning: ['#b5452f', '#fff2d8', '#2f8a8a']
    },
    light: { hemiSky: '#fff0d8', hemiGround: '#c08a50', hemiI: 1.06, sun: '#ffe2b0', sunI: 2.42, amb: .24 }, tone: 1.04,
    layout: { single: .34, duo: .37 },
    quad: [['house', 4], ['bazaar', 3], ['shop', 2.4], ['cafe', 1.5], ['barn', 1.8]],
    duo: [['bazaar', 2.8], ['hotel', 2.2], ['warehouse', 1.8], ['windmill', 2], ['apartment', 1.6], ['shop', 1.2]],
    single: [['hotel', 2.6], ['townhall', 2.2], ['bazaar', 2.6], ['mall', 1.6], ['warehouse', 1.2], ['castle', 2]],
    props: [['cactus', 3.2], ['barrel', 2.2], ['crate', 2], ['haybale', 2], ['rock', 2], ['tree_palm', 1.6], ['bench', 1.1]],
    starter: ['crate', 'barrel', 'haybale', 'bush', 'rock', 'cone'],
    snack: ['crate', 'barrel', 'rock', 'haybale']
  },
  {
    id: 'reef', name: 'Deep Reef', tag: 'A lantern-lit city under the sea, where bubbles sing in key',
    base: 'harbor', css: ['#1fd6e8', '#0a2f6a'], hole: '#6bffe9',
    artIndex: 2, artFilter: 'hue-rotate(112deg) saturate(1.3) brightness(.92)', glyph: '🐠',
    water: true, night: true,
    pal: {
      skyTop: '#032a4a', skyBottom: '#0a6a82', fog: '#0b4a63', terrain: '#0f5a70', terrain2: '#0b4a60',
      road: '#1a4a5e', line: '#8fffe9', sidewalk: '#2a6f82', curb: '#1f5a6a',
      lot: ['#146a7a', '#1f7a84', '#285a7a', '#1a6a6a', '#2a7a70'],
      wall: ['#c9f6f2', '#8fe0e0', '#5ab8c8', '#f2e0b8', '#9ac8d8', '#5a9ab8'],
      roof: ['#0f4a6a', '#2a8a8a', '#7a4a8a', '#1f6a7a', '#3a8a8a'],
      accent: ['#ff7ab8', '#4de3ff', '#ffd23f', '#6bffcf'], windows: ['#ffe27a', '#7be9ff', '#ff8fe6', '#9dffb0'],
      winType: 'glow', doors: ['#0c3a4a', '#124a5a'], stone: ['#3a7a8a', '#2a6a7a'],
      leaf: ['#ff7ab8', '#4de3a0', '#3fc9c0', '#9c6bff'], trunk: '#3a6a7a', wood: '#4a7a8a',
      neon: ['#4de3ff', '#ff7ab8', '#ffd23f', '#6bffcf'], glass: '#1f8a9a', metal: '#6a9aaa',
      cars: ['#4de3ff', '#ff7ab8', '#ffd23f', '#e8f4f7', '#6bffcf'], awning: ['#1f8a9a', '#fff4dd', '#ff7ab8'],
      light: { hemiSky: '#8feaff', hemiGround: '#0a3a4a', hemiI: .98, sun: '#aef6ff', sunI: 1.85, amb: .36 }
    }, tone: 1.06,
    layout: { single: .32, duo: .37 },
    quad: [['house', 3], ['shop', 2.6], ['cafe', 2], ['dome_lab', 2.4], ['bazaar', 2]],
    duo: [['dome_lab', 3], ['lighthouse', 2.2], ['apartment', 2], ['hotel', 2], ['warehouse', 1.4]],
    single: [['spire', 3], ['dome_lab', 2.6], ['lighthouse', 2], ['arcology', 2], ['mall', 1.6], ['hotel', 1.6]],
    props: [['buoy', 2.8], ['rock', 2], ['tree_lollipop', 2.4], ['bot', 1.8], ['crate', 1.6], ['barrel', 1.6], ['solar', 1.2], ['flower_patch', 1.6]],
    starter: ['buoy', 'crate', 'barrel', 'flower_patch', 'cone', 'rock'],
    snack: ['buoy', 'crate', 'barrel', 'rock']
  },
  {
    id: 'olympus', name: 'Ancient Olympus', tag: 'Marble terraces, golden roofs and thunder in the amphitheatre',
    base: 'alpine', css: ['#f4e6c0', '#3f86c8'], hole: '#fff1a8',
    artIndex: 4, artFilter: 'sepia(.22) saturate(1.3) brightness(1.12)', glyph: '⚡',
    pal: {
      skyTop: '#3f9fe8', skyBottom: '#fff6d8', fog: '#e8ecf5', terrain: '#d9e2ec', terrain2: '#c2d0df',
      road: '#b8b2a8', line: '#fffaf0', sidewalk: '#f2eee2', curb: '#d8d0c0',
      lot: ['#f2ead8', '#e6e9ef', '#fff6e0', '#dfe9e2', '#f7f0e2'],
      wall: ['#fbf8ef', '#f0eadb', '#e8edf5', '#f7e9c8', '#dfe6ef', '#fffdf8'],
      roof: ['#d9b04a', '#3f7fa8', '#c9a04a', '#2f6a8a', '#f0d9a0', '#b8862f'],
      accent: ['#e0a93a', '#2f8fb0', '#c95a3a', '#5a9a6a'], windows: ['#ffe9ad', '#bfe8ff', '#fff6d8'],
      winType: 'glow', doors: ['#6a5a4a', '#3a5a7a', '#8a6a3a'], leaf: ['#3f9a5a', '#5aae6a', '#8abf6a', '#c9a04a'],
      trunk: '#8a704a', wood: '#b8966a', neon: ['#ffd45a', '#7fe8ff'], glass: '#8fd0ec', metal: '#d8c88a',
      cars: ['#f4f0e6', '#e0a93a', '#3f7fa8', '#c95a3a', '#f0e0b0'], awning: ['#2f7fa8', '#fff8e8', '#e0a93a']
    },
    light: { hemiSky: '#f0f8ff', hemiGround: '#cfc6b6', hemiI: 1.2, sun: '#fff4dc', sunI: 2.32, amb: .3 }, tone: 1.03,
    layout: { single: .34, duo: .37 },
    quad: [['house', 4], ['cottage', 3.4], ['shop', 2.2], ['cafe', 1.8]],
    duo: [['apartment', 2.4], ['townhall', 2.4], ['hotel', 2], ['windmill', 1.6], ['palace', 1.8]],
    single: [['palace', 4], ['townhall', 2.4], ['castle', 2.2], ['mall', 1.6], ['hotel', 1.6], ['apartment', 1.2]],
    props: [['tree_round', 3.4], ['flower_patch', 2.6], ['gift', 1.4], ['ball', 1.6], ['bench', 1.6], ['lamp', 1.4], ['rock', 1.2]],
    starter: ['flower_patch', 'ball', 'gift', 'bush', 'cone', 'crate'],
    snack: ['flower_patch', 'ball', 'gift', 'bush']
  },
  {
    id: 'ninja', name: 'Ninja Village', tag: 'Paper lanterns, silent rooftops and a moonlit code',
    base: 'spooky', css: ['#ff6a5a', '#1f1a4a'], hole: '#ffb86b',
    artIndex: 7, artFilter: 'hue-rotate(132deg) saturate(1.12)', glyph: '🏮',
    night: true,
    pal: {
      skyTop: '#12102e', skyBottom: '#ff6a5a', fog: '#2a1f44', terrain: '#2a2440', terrain2: '#352d50',
      road: '#252038', line: '#ffcf7a', sidewalk: '#3f3654', curb: '#4a3f60',
      lot: ['#2f2848', '#3a2a50', '#283048', '#422f4a', '#3a3040'],
      wall: ['#c9b89a', '#8a2f3a', '#3f2f4a', '#d9c9a8', '#5a2a3a', '#e8d8b8'],
      roof: ['#1a1a2e', '#5a1f2a', '#2a2440', '#7a2a2a', '#2f2a3a'],
      accent: ['#e05a3a', '#ffd23f', '#b04fff', '#d9c9a8'], windows: ['#ffd27a', '#ff8a5a', '#ffe9ad'],
      winType: 'glow', doors: ['#1a1228', '#3a1a22'], stone: ['#5a5566', '#4a4558'], trim: '#8a7a9a',
      leaf: ['#c94a6a', '#e06a8a', '#3f6a5a', '#7a3a5a'], trunk: '#3a2a35', wood: '#5a3a3a',
      neon: ['#ff5a4a', '#ffd23f', '#b04fff', '#ff8a3a'], glass: '#3a3a6a', metal: '#6a6586',
      cars: ['#5a1f2a', '#2a2440', '#d9c9a8', '#7a2a2a', '#b04fff'], awning: ['#8a2f3a', '#1a1a2e', '#d9c9a8'],
      light: { hemiSky: '#9b8cff', hemiGround: '#2a1a3a', hemiI: .88, sun: '#ffc09a', sunI: 1.85, amb: .28 }
    }, tone: 1.04,
    layout: { single: .3, duo: .38 },
    quad: [['house', 4], ['shop', 3], ['cafe', 2], ['pagoda', 1.6]],
    duo: [['pagoda', 3], ['apartment', 2], ['manor', 2.6], ['hotel', 2], ['townhall', 1.6], ['windmill', 1.4]],
    single: [['pagoda', 4], ['castle', 2.8], ['manor', 2.8], ['townhall', 2], ['hotel', 1.8], ['mall', 1.4]],
    props: [['tree_round', 2.8], ['tree_pine', 2.4], ['tree_dead', 1.8], ['lamp', 2.2], ['crate', 1.6], ['barrel', 1.4], ['bench', 1.2]],
    starter: ['crate', 'bush', 'bench', 'lamp', 'flower_patch', 'rock'],
    snack: ['crate', 'bush', 'cone', 'barrel']
  },
  {
    id: 'inferno', name: 'Inferno Peak', tag: 'Basalt towers, rivers of gold and a forge that never cools',
    base: 'future', css: ['#ff7a2a', '#2a0a08'], hole: '#ffb03a',
    artIndex: 9, artFilter: 'hue-rotate(-115deg) saturate(1.55)', glyph: '🌋',
    night: true,
    pal: {
      skyTop: '#130608', skyBottom: '#7a1f0a', fog: '#3a120d', terrain: '#2a1512', terrain2: '#351814',
      road: '#221414', line: '#ffb03a', sidewalk: '#3a2420', curb: '#4a2a24',
      lot: ['#2f1814', '#3a1f18', '#261410', '#442018', '#3a2018'],
      wall: ['#3a2420', '#4a2a22', '#6a3322', '#2a1a18', '#7a4a32', '#2a2222'],
      roof: ['#1a0f0e', '#3a1a14', '#2a1412', '#4a2218'],
      accent: ['#ff6a2a', '#ffd23f', '#ff2a2a', '#ff9a3a'], windows: ['#ffd27a', '#ff8a3a', '#ffdd55', '#ff5a2a'],
      winType: 'glow', doors: ['#1a0f0e', '#2a1512'], stone: ['#3a2a26', '#2a1a18'], trim: '#6a4a3a',
      leaf: ['#6a3a2a', '#8a4a2a', '#3a2a1a'], trunk: '#2a1a18', wood: '#4a2a1a',
      neon: ['#ff6a2a', '#ffd23f', '#ff3a2a', '#ffb03a'], glass: '#3a1f1a', metal: '#6a4a3a',
      cars: ['#ff6a2a', '#ffd23f', '#2a1a18', '#ff9a3a', '#e8d8c0'], awning: ['#ff6a2a', '#1a0f0e', '#ffd23f'],
      light: { hemiSky: '#ffb08a', hemiGround: '#3a120a', hemiI: .88, sun: '#ff9a5a', sunI: 2.0, amb: .3 }
    }, tone: 1.07,
    layout: { single: .4, duo: .37 },
    quad: [['shop', 3.2], ['cafe', 2.2], ['office', 2.6], ['house', 2.4]],
    duo: [['office', 3.2], ['apartment', 2.2], ['hotel', 2.2], ['mall', 1.4], ['factory', 2], ['warehouse', 1.6]],
    single: [['spire', 3.8], ['arcology', 3], ['skyscraper', 2.4], ['office', 1.8], ['mall', 1.6], ['dome_lab', 1.4]],
    props: [['rock', 2.8], ['bot', 2.2], ['solar', 1.8], ['barrel', 1.8], ['crate', 1.6], ['cone', 1.4], ['lamp', 2], ['car', 1.2]],
    starter: ['bot', 'crate', 'cone', 'solar', 'barrel', 'rock'],
    snack: ['bot', 'crate', 'cone', 'barrel']
  },
  {
    id: 'studio', name: 'Starlight Studios', tag: 'Spotlights, film sets and a red carpet rolled out for trouble',
    base: 'neon', css: ['#ff5fa2', '#ffd23f'], hole: '#ffe27a',
    artIndex: 3, artFilter: 'hue-rotate(38deg) saturate(1.22) brightness(1.04)', glyph: '🎬',
    night: true,
    pal: {
      skyTop: '#150a2e', skyBottom: '#ff5fa2', fog: '#2e1642', terrain: '#1a1030', terrain2: '#22143a',
      road: '#241a3a', line: '#ffe9ad', sidewalk: '#3a2a52', curb: '#4a355e',
      lot: ['#2a1648', '#3a1f4e', '#251434', '#4a2050', '#3a1a40'],
      wall: ['#f2d7c9', '#d9a8b8', '#f4e0b0', '#b08ac9', '#e8c9a0', '#5a3a6a'],
      roof: ['#5a2a6a', '#b03a6a', '#2a1a4a', '#d9a03a', '#7a3a8a'],
      accent: ['#ff5fa2', '#ffd23f', '#4de3ff', '#b04fff'], windows: ['#ffe27a', '#ff8fe6', '#7be9ff', '#ffffff'],
      winType: 'glow', doors: ['#1a1228', '#3a1a3a'], stone: ['#4a3a5a', '#3a2a4a'], trim: '#f2d7c9',
      leaf: ['#3f8f7a', '#5ab89a', '#c98ab0', '#d9a04a'], trunk: '#5a3a4a', wood: '#8a5a5a',
      neon: ['#ff5fa2', '#ffd23f', '#4de3ff', '#b04fff'], glass: '#3a2a6a', metal: '#a88ab8',
      cars: ['#ff5fa2', '#ffd23f', '#e8e0f0', '#4de3ff', '#b04fff'], awning: ['#ff5fa2', '#241a3a', '#ffd23f'],
      light: { hemiSky: '#c9a8ff', hemiGround: '#2a1640', hemiI: .86, sun: '#ffd0b8', sunI: 1.92, amb: .32 }
    }, tone: 1.06,
    layout: { single: .36, duo: .37 },
    quad: [['house', 3], ['shop', 2.8], ['cafe', 2.2], ['donut', 1.8], ['apartment', 1.2]],
    duo: [['apartment', 2.6], ['hotel', 2.6], ['office', 2.2], ['bazaar', 2], ['mall', 1.4], ['shop', 1.6]],
    single: [['hotel', 3.4], ['mall', 2.4], ['office', 2.2], ['apartment', 1.8], ['castle', 1.8], ['lighthouse', 1.4]],
    props: [['tree_palm', 2.4], ['tree_lollipop', 2], ['gift', 1.8], ['lamp', 2.2], ['ball', 1.8], ['car', 1.8], ['bench', 1.4]],
    starter: ['ball', 'gift', 'cone', 'flower_patch', 'crate', 'trashcan'],
    snack: ['ball', 'gift', 'cone', 'cupcake_small']
  },
  {
    id: 'arcade', name: 'Arcade Grid', tag: 'A neon circuit board where every street is a new high score',
    base: 'future', css: ['#3ff2ff', '#ff4fd8'], hole: '#6bffcf',
    artIndex: 9, artFilter: 'hue-rotate(55deg) saturate(1.6)', glyph: '🕹',
    night: true,
    pal: {
      skyTop: '#040818', skyBottom: '#12204a', fog: '#081226', terrain: '#071022', terrain2: '#0a162c',
      road: '#0d1830', line: '#3ff2ff', sidewalk: '#14213e', curb: '#1a2a4a',
      lot: ['#0c1a32', '#101f3a', '#0a1628', '#162a44', '#1a1838'],
      wall: ['#1f3a6a', '#2a2a6a', '#3a1f6a', '#1a4a5a', '#e0f0ff', '#ff4fd8'],
      roof: ['#0f1a36', '#241a4a', '#0f3040', '#30184a'],
      accent: ['#3ff2ff', '#ff4fd8', '#6bff8a', '#ffd23f', '#9c6bff'],
      windows: ['#3ff2ff', '#ff4fd8', '#6bff8a', '#ffd23f', '#ffffff'], winType: 'glow',
      doors: ['#0a1428', '#141a3a'], stone: ['#1a2a4a', '#14213e'], trim: '#3a5a8a',
      leaf: ['#3ff2ff', '#6bff8a', '#ff4fd8', '#9c6bff'], trunk: '#2a3a5a', wood: '#2a4a6a',
      neon: ['#3ff2ff', '#ff4fd8', '#6bff8a', '#ffd23f', '#9c6bff'], glass: '#1a3a6a', metal: '#4a6a9a',
      cars: ['#3ff2ff', '#ff4fd8', '#6bff8a', '#ffd23f', '#ffffff'], awning: ['#ff4fd8', '#0d1830', '#3ff2ff'],
      light: { hemiSky: '#7f8fff', hemiGround: '#101030', hemiI: .88, sun: '#a8c8ff', sunI: 1.6, amb: .35 }
    }, tone: 1.08,
    layout: { single: .4, duo: .38 },
    quad: [['shop', 3], ['cafe', 2], ['office', 2.6], ['toy_block', 2]],
    duo: [['office', 3.2], ['apartment', 2], ['hotel', 2.2], ['mall', 1.5], ['dome_lab', 2.2], ['toy_block', 1.6]],
    single: [['arcology', 3.8], ['skyscraper', 2.6], ['spire', 3.2], ['dome_lab', 2], ['mall', 1.8], ['office', 1.2]],
    props: [['bot', 2.8], ['toy_block_prop', 2.6], ['solar', 2], ['cone', 1.4], ['crate', 1.4], ['lamp', 1.8], ['car', 1.4]],
    starter: ['bot', 'toy_block_prop', 'solar', 'crate', 'cone', 'trashcan'],
    snack: ['bot', 'cone', 'crate', 'toy_block_prop']
  },
  {
    id: 'honey', name: 'Honey Kingdom', tag: 'Amber towers, warm sunlight and a palace made of golden syrup',
    base: 'candy', css: ['#ffcf4a', '#b86a1f'], hole: '#ffd45a',
    artIndex: 6, artFilter: 'hue-rotate(-42deg) saturate(1.16) brightness(1.05)', glyph: '🍯',
    pal: {
      skyTop: '#ffbf5a', skyBottom: '#fff6cf', fog: '#ffe8b0', terrain: '#f4c95a', terrain2: '#e8b84a',
      road: '#b88a5a', line: '#fff6d8', sidewalk: '#ffe2a0', curb: '#d9aa5a',
      lot: ['#ffd77a', '#ffe6a0', '#f7c86a', '#ffefc0', '#f2b85a'],
      wall: ['#fff1b8', '#ffd77a', '#ffbf5a', '#f7e0b0', '#f2a84a', '#fff6e0'],
      roof: ['#d98a2a', '#b86a2a', '#f2b03b', '#8a5a3a', '#c97a2a'],
      accent: ['#ff7a3a', '#fff1b8', '#b86a2a', '#ffd23f'], doors: ['#8a4a2a', '#b86a2a', '#6a4a2a'],
      leaf: ['#ffd86b', '#ffb84a', '#fff1b8', '#8fd6a0'], trunk: '#fff3d8', wood: '#e8b06a',
      neon: ['#ffd23f', '#ff8a3a', '#ffffff', '#ffb84a'], glass: '#ffe6a8', metal: '#f2d08a',
      cars: ['#ffb03b', '#ff7a3a', '#fff1b8', '#d98a2a', '#8fd6a0'], awning: ['#ff8a3a', '#fff6d8', '#ffd23f']
    },
    light: { hemiSky: '#fff4d8', hemiGround: '#d9a05a', hemiI: 1.2, sun: '#fff0c8', sunI: 2.2, amb: .32 }, tone: 1.03,
    layout: { single: .34, duo: .36 },
    quad: [['cupcake', 4], ['donut', 3], ['shop', 2], ['house', 3], ['cafe', 1.6]],
    duo: [['cake_tower', 3.2], ['apartment', 2], ['shop', 2], ['hotel', 1.8], ['mall', 1.6], ['bazaar', 1.8]],
    single: [['cake_tower', 3.8], ['mall', 2.2], ['castle', 2.4], ['palace', 2.4], ['hotel', 1.6], ['donut', 1.6]],
    props: [['tree_lollipop', 2.8], ['candy_small', 2.6], ['gift', 2], ['ball', 1.8], ['flower_patch', 2], ['bush', 1.6], ['bench', 1.2]],
    starter: ['candy_small', 'gift', 'ball', 'flower_patch', 'bush', 'tree_lollipop'],
    snack: ['candy_small', 'ball', 'gift', 'flower_patch']
  },
  {
    id: 'sakura', name: 'Sakura Bay', tag: 'Pink petals on quiet water and lanterns mirrored in the tide',
    base: 'meadow', css: ['#ff9ab8', '#3f7fa8'], hole: '#ffb8d0',
    artIndex: 2, artFilter: 'hue-rotate(298deg) saturate(.98) brightness(1.1)', glyph: '🌸',
    water: true,
    pal: {
      skyTop: '#5aa8e8', skyBottom: '#ffe1ee', fog: '#f6dfe8', terrain: '#8fbf7a', terrain2: '#7aae6a',
      road: '#6a6a7a', line: '#fff0d8', sidewalk: '#e8d8c8', curb: '#c8b8a8',
      lot: ['#cfe6a8', '#f6d6e0', '#ffe6d8', '#c9e6d8', '#f2e0c8'],
      wall: ['#fff5ec', '#f8e0d8', '#f2d0d8', '#e8d8c0', '#fffaf0', '#d8c0c8'],
      roof: ['#4a3a5a', '#2f4a6a', '#b04a5a', '#6a3a4a', '#d98a8a', '#3a4a5a'],
      accent: ['#ff7a9a', '#e05a6a', '#7a9a6a', '#d9a04a'], doors: ['#5a3a3a', '#3a4a5a', '#7a2f3a'],
      leaf: ['#ff8fb0', '#ffa8c0', '#ff6a9a', '#f7c0d0', '#8fbf6a'], trunk: '#6a4a4a', wood: '#b08a6a',
      neon: ['#ff7a9a', '#ffd23f', '#ffffff'], glass: '#b8e0e8', metal: '#b0a0a0',
      cars: ['#ff8fb0', '#fff5ec', '#5a8ab8', '#e05a6a', '#f2b84b'], awning: ['#e05a6a', '#fff6ec', '#4a6a8a']
    },
    light: { hemiSky: '#fff0f4', hemiGround: '#9a8a7a', hemiI: 1.14, sun: '#fff0e0', sunI: 2.28, amb: .28 }, tone: 1.03,
    layout: { single: .32, duo: .36 },
    quad: [['house', 4], ['cottage', 3], ['shop', 2.4], ['cafe', 2.2], ['flower_patch', 1]],
    duo: [['pagoda', 2.6], ['apartment', 2.2], ['hotel', 2.2], ['townhall', 1.8], ['lighthouse', 1.8], ['shop', 1.4]],
    single: [['pagoda', 3.8], ['castle', 2.4], ['hotel', 2.2], ['townhall', 2], ['lighthouse', 2], ['mall', 1.6]],
    props: [['tree_round', 3.4], ['tree_lollipop', 2], ['bench', 1.6], ['lamp', 1.8], ['buoy', 1.8], ['crate', 1.4], ['flower_patch', 2.4]],
    starter: ['flower_patch', 'bush', 'gift', 'cone', 'crate', 'bench'],
    snack: ['flower_patch', 'bush', 'gift', 'cone']
  },
  {
    id: 'aurora', name: 'Aurora Fjord', tag: 'Mirror ice, electric skies and a radio still broadcasting the Hum',
    base: 'alpine', css: ['#4dffcf', '#2a3f9a'], hole: '#7bffe0',
    artIndex: 4, artFilter: 'hue-rotate(112deg) saturate(1.25) brightness(.9)', glyph: '🌌',
    night: true,
    pal: {
      skyTop: '#050c24', skyBottom: '#103a4a', fog: '#0c1a33', terrain: '#cfe0f0', terrain2: '#b8d0e2',
      road: '#3a4a62', line: '#8fffe0', sidewalk: '#a8bcd2', curb: '#8a9eb4',
      lot: ['#cfe3f2', '#d8ecf8', '#bcd6e8', '#e6f2fa', '#b8d8e0'],
      wall: ['#e8f0f8', '#c9d8e8', '#3a5a7a', '#7a9ab0', '#f4f8ff', '#2f4a62'],
      roof: ['#e8f2fa', '#c9dce8', '#2a4a6a', '#5a7a9a', '#8a4a3a', '#4a6a8a'],
      accent: ['#4dffcf', '#7a8cff', '#ffd23f', '#ff7ab8'], windows: ['#7bffe0', '#b8fff2', '#ffe47a', '#ff8fe6'],
      winType: 'glow', doors: ['#2a3a52', '#1a2a42', '#3a5a6a'], leaf: ['#2f6f5a', '#3e8a7a', '#5ac9b0', '#4a7f9a'],
      trunk: '#3a4a52', wood: '#5a6a7a', neon: ['#4dffcf', '#7a8cff', '#ff7ab8', '#ffd23f'], glass: '#6ab8d0',
      metal: '#8a9eb4', cars: ['#4dffcf', '#e8f4ff', '#7a8cff', '#ff7ab8', '#2a4a6a'], awning: ['#2a5a7a', '#e8f4ff', '#4dffcf'],
      light: { hemiSky: '#8fd8ff', hemiGround: '#4a6a8a', hemiI: 1.0, sun: '#cfe8ff', sunI: 1.9, amb: .36 }
    }, tone: 1.05,
    layout: { single: .3, duo: .38 },
    quad: [['house', 4], ['cottage', 3.4], ['cafe', 2], ['shop', 2]],
    duo: [['hotel', 2.6], ['apartment', 2.2], ['townhall', 2], ['lighthouse', 2.2], ['castle', 2.2], ['windmill', 1.8]],
    single: [['lighthouse', 3.2], ['castle', 3], ['hotel', 2.4], ['townhall', 2], ['windmill', 1.8], ['mall', 1.4]],
    props: [['tree_pine', 3.6], ['snowman', 2.2], ['rock', 1.8], ['lamp', 1.8], ['bench', 1.4], ['crate', 1.2], ['solar', 1.6]],
    starter: ['snowman', 'crate', 'bush', 'cone', 'bench', 'rock'],
    snack: ['snowman', 'crate', 'bush', 'cone']
  },
  {
    id: 'lunar', name: 'Moonbase Zero', tag: 'Silver domes, low gravity and a crater shaped like a question',
    base: 'future', css: ['#c9d4ff', '#221f4a'], hole: '#aef2ff',
    artIndex: 4, artFilter: 'grayscale(.45) hue-rotate(18deg) brightness(.85) contrast(1.1)', glyph: '🌙',
    night: true,
    pal: {
      skyTop: '#02030c', skyBottom: '#1a1a3a', fog: '#0a0c1e', terrain: '#8a8f9a', terrain2: '#7a7f8c',
      road: '#4a4e5a', line: '#e8f0ff', sidewalk: '#a8acb8', curb: '#8a8e9a',
      lot: ['#9a9eaa', '#8e929e', '#b0b4c0', '#828692', '#a4a8b4'],
      wall: ['#e8ecf2', '#c9d0da', '#9aa4b2', '#f4f6fa', '#5a6678', '#3a8fa3'],
      roof: ['#2a3040', '#4a5468', '#1a2030', '#6a7488'], accent: ['#4de3ff', '#9c6bff', '#ffd23f', '#e8ecf2'],
      windows: ['#7bf5ff', '#b8fff2', '#ffe47a', '#ff8fe6', '#ffffff'], winType: 'glow',
      doors: ['#1a2030', '#2a3040'], stone: ['#707684', '#5a606e'], trim: '#c9d0da',
      leaf: ['#5ab8c8', '#7a8fb0', '#9c6bff'], trunk: '#5a6678', wood: '#707684',
      neon: ['#4de3ff', '#9c6bff', '#ffd23f', '#6bffcf'], glass: '#2a4a6a', metal: '#b8bcc8',
      cars: ['#e8ecf2', '#4de3ff', '#9c6bff', '#ffd23f', '#6bffcf'], awning: ['#4de3ff', '#1a2030', '#9c6bff'],
      light: { hemiSky: '#9fb0ff', hemiGround: '#3a3f52', hemiI: .96, sun: '#e8f0ff', sunI: 1.92, amb: .34 }
    }, tone: 1.06,
    layout: { single: .4, duo: .38 },
    quad: [['shop', 3], ['cafe', 2], ['dome_lab', 2.8], ['house', 2]],
    duo: [['dome_lab', 3.2], ['apartment', 2.2], ['hotel', 2.2], ['office', 2.6], ['mall', 1.4]],
    single: [['spire', 3.6], ['arcology', 3.2], ['dome_lab', 2.6], ['skyscraper', 2.2], ['mall', 1.8], ['hotel', 1.4]],
    props: [['solar', 2.8], ['bot', 2.4], ['rock', 2.4], ['crate', 1.6], ['buoy', 1.4], ['lamp', 1.8], ['cone', 1.2]],
    starter: ['bot', 'solar', 'crate', 'cone', 'rock', 'buoy'],
    snack: ['bot', 'crate', 'cone', 'solar']
  },
  {
    id: 'nexus', name: 'The Nexus', tag: 'Every world at once, circling the Heart of the Hum',
    base: 'future', css: ['#ffd45a', '#7a3cff'], hole: '#ffe27a',
    artIndex: 9, artFilter: 'hue-rotate(228deg) saturate(1.48)', glyph: '✦',
    night: true,
    pal: {
      skyTop: '#08041a', skyBottom: '#30135a', fog: '#1a0d38', terrain: '#100a2a', terrain2: '#18103a',
      road: '#1a143c', line: '#ffe08a', sidewalk: '#2a2050', curb: '#382c62',
      lot: ['#1f1642', '#281a52', '#171236', '#32204e', '#2a1c48'],
      wall: ['#f4f0ff', '#d8c8ff', '#ffd9a8', '#9fd8ff', '#ff9fe0', '#2a2050', '#34305a'],
      roof: ['#ffd45a', '#b88cff', '#4de3ff', '#ff7ab8', '#30245a'], accent: ['#ffd45a', '#4de3ff', '#ff7ab8', '#b88cff', '#7dffb0'],
      windows: ['#ffe27a', '#7be9ff', '#ff8fe6', '#9dffb0', '#ffffff'], winType: 'glow',
      doors: ['#15102e', '#221642'], stone: ['#3a3060', '#2a2048'], trim: '#b8a8d8',
      leaf: ['#ffd45a', '#ff8fe6', '#4de3ff', '#b88cff', '#7dffb0'], trunk: '#b8a8d8', wood: '#5a4a8a',
      neon: ['#ffd45a', '#4de3ff', '#ff7ab8', '#b88cff', '#7dffb0'], glass: '#3a2a6a', metal: '#8a7ab8',
      cars: ['#ffd45a', '#4de3ff', '#ff7ab8', '#b88cff', '#f4f0ff'], awning: ['#ff7ab8', '#1a143c', '#4de3ff'],
      light: { hemiSky: '#d8b8ff', hemiGround: '#2a1850', hemiI: .94, sun: '#ffe8c0', sunI: 2.0, amb: .36 }
    }, tone: 1.08,
    layout: { single: .4, duo: .38 },
    quad: [['shop', 2.6], ['cafe', 2], ['dome_lab', 2.2], ['house', 2.2], ['toy_block', 1.8]],
    duo: [['apartment', 2.4], ['hotel', 2.4], ['office', 2.4], ['pagoda', 2], ['mall', 1.6], ['dome_lab', 2.2]],
    single: [['spire', 3.4], ['arcology', 3], ['castle', 2.4], ['pagoda', 2.6], ['cake_tower', 2.2], ['skyscraper', 2.2]],
    props: [['tree_lollipop', 2.6], ['gift', 2.4], ['bot', 2.4], ['solar', 1.8], ['lamp', 2.2], ['crate', 1.4], ['ball', 1.8]],
    starter: ['gift', 'ball', 'crate', 'bot', 'solar', 'cone'],
    snack: ['gift', 'ball', 'bot', 'cone']
  }
];

const NEW_LEVEL_NAMES = [
  ['Shiver Me Timbers', 'Dock of Ages', 'Crate Expectations', 'Barrel of Laughs', 'Yo-Ho-Hole', 'Bell Bottom', 'Cutlass Crumble', 'Shipwrecked', 'Kraken Snack', 'Pirate King’s Bite'],
  ['Hatchling Hunger', 'Fern Gully Gulp', 'Raptor Appetite', 'Tar Pit Tumble', 'Pterodactyl Drop', 'Bone Yard Bite', 'Tricera-Chomp', 'Jurassic Jaws', 'Meteor Mouth', 'Apex Devourer'],
  ['Silver Lining', 'Cumulus Crunch', 'Nimbus Nibble', 'Gravity Optional', 'Breezy Bite', 'Thunderhead', 'Sky Castle Swallow', 'Cirrus Circus', 'Storm Front', 'Eye of the Storm'],
  ['Dusty Gulch', 'Tumbleweed Tango', 'Sarsaparilla Slurp', 'Boot Hill Bite', 'Gold Rush Gulp', 'High Noon Hunger', 'Saloon Smash', 'Canyon Crawl', 'Last Train Out', 'Legend of Gulch'],
  ['Tide Pool Taster', 'Coral Crunch', 'Anemone Appetite', 'Starfish Snack', 'Kelp Forest Gulp', 'Shipwreck Supper', 'Trench Terror', 'Manta Munch', 'Abyss Bite', 'Leviathan Lunch'],
  ['Olive Branch', 'Marble Morsel', 'Column Crunch', 'Nectar Nibble', 'Aegean Appetite', 'Titan Taster', 'Oracle’s Order', 'Pantheon Plate', 'Thunderous Hunger', 'Olympus Overlord'],
  ['Shadow Snack', 'Bamboo Bite', 'Shuriken Snack', 'Lantern Gulp', 'Dojo Devourer', 'Silent but Hungry', 'Kunai Crunch', 'Pagoda Plunder', 'Moonlit Munch', 'Grandmaster Gulp'],
  ['Ash Appetite', 'Ember Eater', 'Basalt Bite', 'Magma Morsel', 'Lava Lunch', 'Obsidian Order', 'Cinder Crunch', 'Pyroclast Picnic', 'Volcano Voracity', 'Caldera King'],
  ['Silver Screen', 'Red Carpet Rumble', 'Popcorn Plunge', 'Trailer Trash', 'Blockbuster Bite', 'Sequel Season', 'Cameo Crunch', 'Director’s Cut', 'Box Office Smash', 'Oscar Overbite'],
  ['Ready Player Yum', 'Pixel Plunge', 'Power-Up Plate', 'Bonus Stage', 'Boss Rush', 'High Score Hunger', 'Extra Life', 'Final Boss Bite', 'New Game Plus', 'Insert Coin'],
  ['Sweet Nectar', 'Honeypot Heist', 'Pollen Panic', 'Royal Jelly Roll', 'Comb Crunch', 'Sticky Situation', 'Beehive Bite', 'Nectar Nexus', 'Queen’s Banquet', 'Golden Gorge'],
  ['Falling Petals', 'Blossom Bite', 'Koi Pond Gulp', 'Tea Garden Taster', 'Lantern Glow', 'Bridge of Sighs', 'Sushi Snack', 'Crimson Maple', 'Moon Viewing', 'Cherry Blossom Storm'],
  ['First Frostbite', 'Polar Plunge', 'Glacier Gulp', 'Comet Crunch', 'Fjord Feast', 'Icebreaker', 'Magnetic North', 'Aurora Appetite', 'Midnight Sun', 'Polaris Devourer'],
  ['One Small Bite', 'Crater Crawl', 'Dust Devil', 'Rover Rumble', 'Meteor Munch', 'Sea of Tranquility', 'Orbit Appetite', 'Dark Side Dinner', 'Lunar Eclipse', 'Moon Eater'],
  ['Event Horizon', 'Wormhole Whiff', 'Quantum Hunger', 'Prism Bite', 'Echo Chamber', 'Strings of Fate', 'The First Hole', 'Heart of the Hum', 'All Together Now', 'Let It Sing']
];

function extendTheme(spec) {
  const base = THEMES.find(t => t.id === spec.base);
  const th = JSON.parse(JSON.stringify(base));
  th.id = spec.id; th.name = spec.name; th.tag = spec.tag; th.css = spec.css; th.hole = spec.hole;
  th.art = { index: spec.artIndex, filter: spec.artFilter, glyph: spec.glyph };
  th.night = !!spec.night; th.water = !!spec.water;
  th.pal = JSON.parse(JSON.stringify(base.pal));
  Object.assign(th.pal, spec.pal || {});
  if (spec.light) th.pal.light = Object.assign({}, th.pal.light, spec.light);
  if (spec.tone) th.pal.tone = spec.tone;
  for (const key of ['layout', 'quad', 'duo', 'single', 'props', 'starter', 'snack']) if (spec[key]) th[key] = spec[key];
  return th;
}
const BASE_WORLD_COUNT = THEMES.length;
for (const spec of NEW_THEME_SPECS) THEMES.push(extendTheme(spec));
const WORLD_COUNT = THEMES.length;

// Art atlas coordinates for the original ten postcards; new worlds tint them.
const THEME_ART = THEMES.map((th, w) => th.art || { index: w, filter: 'none', glyph: '' });
const isNightTheme = th => !!(th && (th.night || ['neon', 'spooky', 'future'].includes(th.id)));
const isWaterTheme = th => !!(th && (th.water || ['harbor', 'pirate', 'reef', 'sakura'].includes(th.id)));

/* 150 new levels: levels 51–200 continue the growth curve.
   Each world opens gently then climbs in steps, so difficulty breathes. */
const WORLD_STEPS = [0, .04, .08, .13, .18, .24, .31, .39, .48, .58];
for (let wp = 0; wp < NEW_THEME_SPECS.length; wp++) {
  const w = BASE_WORLD_COUNT + wp;
  for (let k = 0; k < 10; k++) {
    const n = 51 + wp * 10 + k;
    const m = wp * 10 + k;
    const N = wp < 2 ? 5 : 6;
    const sizeMul = +(1.11 + 0.24 * (m / 149)).toFixed(3);
    // Pirate Cove + Dino Valley share one continuous ladder (6.72 -> 7.35 m).
    // Later worlds use a gentle base plus a 10-level staircase that resets each world.
    const goal = +(wp < 2 ? 6.72 + 0.63 * (m / 19) : 7.25 + 0.12 * (wp - 2) + WORLD_STEPS[k]).toFixed(2);
    const time = Math.round(100 - 30 * (m / 149));
    LEVELS.push({
      num: n, world: w, step: k, theme: w, name: NEW_LEVEL_NAMES[wp][k],
      N, goal, time, seed: 7919 + n * 104729 + w * 31337, sizeMul
    });
  }
}
/* Calibrated pacing: LEVEL_TIME = clock (s), LEVEL_PAR = 3★ clear time (s).
   3★ = clear at or under par; 2★ = within +33%; otherwise 1★.
   Derived from greedy-route estimates + automated bot runs across all 200 levels. */
const LEVEL_TIME=[28,26,32,35,35,35,49,42,44,49,36,36,36,40,40,40,41,46,48,51,45,46,46,48,46,46,48,50,51,51,47,45,45,48,57,51,53,53,56,54,53,54,60,65,67,65,67,68,71,76,73,71,70,68,70,71,74,74,74,73,73,73,73,73,73,70,71,71,74,76,79,81,79,76,74,74,76,79,81,82,81,78,76,76,76,78,78,79,79,78,78,76,78,76,76,76,78,78,78,76,74,73,74,74,73,74,78,81,81,79,76,76,76,76,74,74,71,73,73,76,74,74,76,78,79,81,84,87,87,82,78,74,76,78,79,79,78,79,81,82,84,85,84,79,76,74,74,76,76,76,76,79,82,85,84,82,79,78,76,76,76,78,78,81,82,82,82,82,84,84,82,81,79,78,76,78,79,81,82,82,81,79,79,78,78,76,76,78,79,84,84,82,79,79,82,85,85,85,87,93];
const LEVEL_PAR=[16,15,18,20,20,20,28,24,25,28,22,22,22,24,24,24,25,28,29,31,27,28,28,29,28,28,29,30,31,31,30,29,29,31,37,33,34,34,36,35,34,35,39,42,43,42,43,44,46,49,47,46,45,44,45,46,48,48,48,47,47,47,47,47,47,45,46,46,48,49,51,52,51,49,48,48,49,51,52,53,52,50,49,49,49,50,50,51,51,50,50,49,50,49,49,49,50,50,50,49,48,47,48,48,47,48,50,52,52,51,49,49,49,49,48,48,46,47,47,49,48,48,49,50,51,52,54,56,56,53,50,48,49,50,51,51,50,51,52,53,54,55,54,51,49,48,48,49,49,49,49,51,53,55,54,53,51,50,49,49,49,50,50,52,53,53,53,53,54,54,53,52,51,50,49,50,51,52,53,53,52,51,51,50,50,49,49,50,51,54,54,53,51,51,53,55,55,55,56,60];
for (let i = 0; i < LEVELS.length; i++) { LEVELS[i].time = LEVEL_TIME[i]; LEVELS[i].par = LEVEL_PAR[i]; }
const LEVEL_COUNT = LEVELS.length;
const WORLD_LEVELS = THEMES.map((_, w) => LEVELS.filter(l => l.world === w));
const TOTAL_STARS = LEVELS.length * 3;

