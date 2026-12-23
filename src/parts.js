// The catalogue of bricks and colours. No 3D code here, so the building rules
// can be tested without a browser.
//
// Sizes: w and d are in studs, h is in plates (3 plates = 1 standard brick).

export const PLATE = 0.4; // height of one plate, measured in stud widths
export const BRICK = 3; // plates in a standard brick

export const GROUPS = [
  { id: 'bricks', label: 'Bricks' },
  { id: 'plates', label: 'Flat' },
  { id: 'slopes', label: 'Slopes' },
  { id: 'round', label: 'Round' },
  { id: 'places', label: 'Places' },
  { id: 'machines', label: 'Machines' },
  { id: 'cars', label: 'Cars' },
  { id: 'life', label: 'Life' },
];

/** The [x, z] cells of a w by d part that pass a test. */
const cells = (w, d, keep = () => true) =>
  Array.from({ length: w * d }, (_, i) => [i % w, Math.floor(i / w)]).filter(([x, z]) => keep(x, z));
const row = (n, z = 0) => cells(n, z + 1, (x, k) => k === z);
const noCorners = cells(4, 4, (x, z) => (x % 3) + (z % 3) > 0);
const middle = [[1, 0], [2, 0], [1, 1], [2, 1]];
const bigMiddle = [[1, 1], [2, 1], [1, 2], [2, 2]];
const triangleR = cells(4, 4, (x, z) => x + z < 4);
const triangleL = cells(4, 4, (x, z) => 3 - x + z < 4);

const brick = (d, w) => ({ name: `${d}×${w} brick`, group: 'bricks', w, d, h: BRICK });
const plate = (d, w) => ({ name: `${d}×${w} plate`, group: 'plates', w, d, h: 1 });
const tile = (d, w) => ({ name: `${d}×${w} smooth tile`, group: 'plates', w, d, h: 1, studs: [], shape: 'tile' });
const slope = (d, w) => ({ name: `${w}×${d} slope`, group: 'slopes', w, d, h: BRICK, studs: row(w), shape: 'slope' });
const part = (group, name, shape, w, d, h, more = {}) => ({ group, name, shape, w, d, h, ...more });

// Optional fields:
//   studs  cells with a stud on top      (default: all)
//   feet   cells that clip on to a stud  (default: all)
//   solid  cells the part fills          (default: all)
//   act    what it does in play mode
//   spin   the axis and height its fixed-colour half turns about in play mode
//   light  the colour it shines in dark places
//   twin   the part that is its mirror image, when that is a different part
// Ids are stored in saved builds, so never rename or remove one.
export const PARTS = {
  b1x1: brick(1, 1), b2x1: brick(1, 2), b3x1: brick(1, 3), b4x1: brick(1, 4), b6x1: brick(1, 6), b8x1: brick(1, 8),
  b2x2: brick(2, 2), b3x2: brick(2, 3), b4x2: brick(2, 4), b6x2: brick(2, 6), b8x2: brick(2, 8),

  p1x1: plate(1, 1), p2x1: plate(1, 2), p3x1: plate(1, 3), p4x1: plate(1, 4), p6x1: plate(1, 6), p8x1: plate(1, 8),
  p2x2: plate(2, 2), p3x2: plate(2, 3), p4x2: plate(2, 4), p6x2: plate(2, 6), p8x2: plate(2, 8),
  p4x4: plate(4, 4), p6x6: plate(6, 6), p8x8: plate(8, 8),
  wingL: part('plates', 'Left wing', 'wing', 4, 4, 1, { studs: triangleL, feet: triangleL, solid: triangleL, twin: 'wingR' }),
  wingR: part('plates', 'Right wing', 'wing', 4, 4, 1, { studs: triangleR, feet: triangleR, solid: triangleR, twin: 'wingL' }),
  t1x1: tile(1, 1), t2x1: tile(1, 2), t4x1: tile(1, 4), t2x2: tile(2, 2), t4x2: tile(2, 4),

  s1x1: part('slopes', 'Tiny slope', 'cheese', 1, 1, 2, { studs: [] }),
  s1x2: slope(2, 1), s2x2: slope(2, 2), s4x2: slope(2, 4),
  i1x2: part('slopes', '1×2 upside-down slope', 'inverted', 1, 2, BRICK, { feet: row(1) }),
  i2x2: part('slopes', '2×2 upside-down slope', 'inverted', 2, 2, BRICK, { feet: row(2) }),
  c1x2: part('slopes', '1×2 curve', 'curve', 1, 2, BRICK, { studs: [] }),
  c2x2: part('slopes', '2×2 curve', 'curve', 2, 2, BRICK, { studs: [] }),
  c4x2: part('slopes', '4×2 curve', 'curve', 4, 2, BRICK, { studs: [] }),
  ridge2: part('slopes', '2×2 roof top', 'ridge', 2, 2, BRICK, { studs: [] }),
  ridge4: part('slopes', '4×2 roof top', 'ridge', 4, 2, BRICK, { studs: [] }),

  r1x1: part('round', 'Round 1×1', 'round', 1, 1, BRICK),
  r2x2: part('round', 'Round 2×2', 'round', 2, 2, BRICK),
  r4x4: part('round', 'Round 4×4', 'round', 4, 4, BRICK, { studs: noCorners, feet: noCorners, solid: noCorners }),
  cone: part('round', 'Small cone', 'cone', 1, 1, BRICK),
  cone4: part('round', 'Big cone', 'cone4', 4, 4, 6, { studs: bigMiddle, feet: noCorners }),
  nose: part('round', 'Nose cone', 'nose', 2, 2, 6, { studs: [] }),
  dome: part('round', 'Small dome', 'dome', 2, 2, BRICK, { studs: [] }),
  dome4: part('round', 'Big dome', 'dome', 4, 4, 5, { studs: [], feet: noCorners }),
  pillar: part('round', 'Tall pillar', 'pillar', 1, 1, 15),
  gem: part('round', 'Gem', 'gem', 1, 1, 2, { studs: [] }),

  arch: part('places', '1×4 arch', 'arch', 4, 1, BRICK, { feet: [[0, 0], [3, 0]] }),
  arch6: part('places', '2×6 arch', 'arch', 6, 2, 6, { feet: cells(6, 2, (x) => x % 5 === 0) }),
  window: part('places', 'Window', 'window', 2, 1, 6),
  door: part('places', 'Door', 'door', 2, 1, 9),
  fence: part('places', 'Fence', 'fence', 4, 1, BRICK, { studs: [] }),
  flag: part('places', 'Flag', 'flag', 1, 1, 9, { studs: [] }),
  flower: part('places', 'Flower', 'flower', 1, 1, BRICK, { studs: [] }),
  bush: part('places', 'Bush', 'bush', 2, 2, 4, { studs: [] }),
  pine: part('places', 'Tree', 'pine', 2, 2, 10, { studs: [] }),

  wheels: part('machines', 'Wheels', 'wheels', 4, 2, BRICK, { studs: middle, feet: middle, act: 'wheels', spin: { axis: 'x', y: 0.6 } }),
  bigwheels: part('machines', 'Monster wheels', 'bigwheels', 4, 4, 6, { studs: bigMiddle, feet: bigMiddle, act: 'wheels', spin: { axis: 'x', y: 1.2 } }),
  carwheels: part('cars', 'Sports car wheels', 'carwheels', 8, 4, 6, {
    feet: cells(8, 4, (x) => x > 0 && x < 7), act: 'wheels', spin: { axis: 'x', y: 1 },
  }),
  screen: part('cars', 'Windscreen', 'screen', 6, 3, 6, { studs: row(6) }),
  pane: part('cars', 'Side window', 'pane', 4, 1, 6),
  archwheels: part('cars', 'Racing wheels', 'archwheels', 8, 4, 7, {
    feet: cells(8, 4, (x) => x > 0 && x < 7), act: 'wheels', spin: { axis: 'x', y: 1.25 },
  }),
  glassF: part('cars', 'Slanted windscreen', 'glassF', 8, 4, 6, {
    studs: cells(8, 4, (x, z) => z === 0 && x > 0 && x < 7),
    feet: cells(8, 4, (x, z) => z === 3 || x % 7 === 0), solid: cells(8, 4, (x, z) => z === 3 || x < 2 || x > 5),
  }),
  glassS: part('cars', 'Slanted side window', 'glassS', 4, 2, 6, { studs: row(4), feet: row(4, 1) }),
  bonnet1: part('cars', 'Narrow bonnet curve', 'lowcurve', 1, 4, 2, { studs: [] }),
  bonnet2: part('cars', 'Wide bonnet curve', 'lowcurve', 2, 4, 2, { studs: [] }),
  lip: part('cars', 'Curved edge tile', 'lowcurve', 2, 2, 1, { studs: [] }),
  headlight: part('cars', 'Twin headlights', 'headlight', 2, 1, BRICK, { light: '#fff0c8' }),
  taillight: part('cars', 'Twin tail lights', 'taillight', 2, 1, BRICK, { light: '#ff2a1a' }),
  grille: part('cars', 'Grille', 'grille', 4, 1, BRICK),
  numberplate: part('cars', 'Number plate', 'numberplate', 2, 1, BRICK),
  exhaust: part('cars', 'Exhaust pipe', 'exhaust', 2, 2, 1),
  mirrorL: part('cars', 'Left mirror', 'mirror', 1, 1, 2, { studs: [], twin: 'mirrorR' }),
  mirrorR: part('cars', 'Right mirror', 'mirror', 1, 1, 2, { studs: [], twin: 'mirrorL' }),
  aerofoil: part('cars', 'Racing wing', 'aerofoil', 8, 2, 2, { studs: [] }),
  seat: part('cars', 'Racing seat', 'seat', 2, 1, 5, { studs: [] }),
  slashF: part('cars', 'Stripe front', 'slashF', 1, 1, 2),
  slashB: part('cars', 'Stripe back', 'slashB', 1, 1, 2),
  prop: part('machines', 'Propeller', 'prop', 1, 1, BRICK, { act: 'prop', spin: { axis: 'z', y: 0.6 } }),
  rotor: part('machines', 'Helicopter blades', 'rotor', 1, 1, 2, { studs: [], act: 'rotor', spin: { axis: 'y', y: 0 } }),
  jet: part('machines', 'Jet engine', 'jet', 2, 2, BRICK, { act: 'jet' }),
  engine: part('machines', 'Rocket engine', 'engine', 2, 2, 4, { feet: [], act: 'rocket' }),
  lamp: part('machines', 'Headlight', 'lamp', 1, 1, BRICK),
  antenna: part('machines', 'Antenna', 'antenna', 1, 1, 6, { studs: [] }),

  eye: part('life', 'Eye', 'eye', 1, 1, BRICK),
  mouth: part('life', 'Mouth', 'mouth', 2, 1, BRICK),
  spike: part('life', 'Spike', 'spike', 1, 1, BRICK, { studs: [] }),
  driver: part('cars', 'Driver', 'driver', 2, 1, 6, { studs: [] }),
  figure: part('life', 'Person', 'figure', 2, 1, 10, { studs: [] }),
};

export const COLORS = {
  red: { name: 'Red', hex: '#c4141b' },
  orange: { name: 'Orange', hex: '#f0700f' },
  yellow: { name: 'Yellow', hex: '#f7c600' },
  lime: { name: 'Lime', hex: '#95c11a' },
  green: { name: 'Green', hex: '#0a7d33' },
  teal: { name: 'Teal', hex: '#0b9a96' },
  sky: { name: 'Sky blue', hex: '#3fa9e0' },
  blue: { name: 'Blue', hex: '#0b4fa8' },
  navy: { name: 'Navy', hex: '#1b2c50' },
  purple: { name: 'Purple', hex: '#6a3fa0' },
  pink: { name: 'Pink', hex: '#ef78ad' },
  tan: { name: 'Tan', hex: '#dcc38c' },
  brown: { name: 'Brown', hex: '#6d3b1f' },
  white: { name: 'White', hex: '#f1f0ea' },
  grey: { name: 'Grey', hex: '#8f9496' },
  silver: { name: 'Light grey', hex: '#c3c7c9' },
  slate: { name: 'Dark grey', hex: '#4c5257' },
  black: { name: 'Black', hex: '#1c1d20' },
  gold: { name: 'Gold', hex: '#c9962b' },
  glass: { name: 'Clear blue', hex: '#8fd6f5', kind: 'clear' },
  ruby: { name: 'Clear red', hex: '#f0424a', kind: 'clear' },
  smoke: { name: 'Clear black', hex: '#14161a', kind: 'tint' },
  amber: { name: 'Clear yellow', hex: '#ffd84a', kind: 'clear' },
  glowY: { name: 'Glowing yellow', hex: '#ffd54a', kind: 'glow' },
  glowR: { name: 'Glowing red', hex: '#ff4a3d', kind: 'glow' },
  glowB: { name: 'Glowing blue', hex: '#45c8ff', kind: 'glow' },
  glowG: { name: 'Glowing green', hex: '#5dff6a', kind: 'glow' },
};
/** solid, clear, tint (dark glass) or glow */
export const kindOf = (color) => COLORS[color].kind ?? 'solid';

/** Width and depth of a part after r quarter turns. */
export function footprint(type, rot = 0) {
  const { w, d } = PARTS[type];
  return rot % 2 ? [d, w] : [w, d];
}

/**
 * Rotate an offset by r quarter turns about the vertical axis. This matches a
 * three.js object with rotation.y = r * 90 degrees.
 */
export function turn(x, z, r) {
  for (let i = 0; i < ((r % 4) + 4) % 4; i++) [x, z] = [z, -x];
  return [x, z];
}

const cellCache = new Map();
/**
 * The [x, z] cells of a turned part, measured from its corner. `which` is
 * 'studs' (studs on top), 'feet' (clips underneath) or 'solid' (space it fills).
 */
export function partCells(type, rot, which) {
  const id = `${type}|${rot}|${which}`;
  if (cellCache.has(id)) return cellCache.get(id);
  const { w: pw, d: pd, [which]: list } = PARTS[type];
  const [w, d] = footprint(type, rot);
  const out = (list ?? cells(pw, pd)).map(([cx, cz]) => {
    const [x, z] = turn(cx + 0.5 - pw / 2, cz + 0.5 - pd / 2, rot);
    return [x + w / 2 - 0.5, z + d / 2 - 0.5];
  });
  cellCache.set(id, out);
  return out;
}
export const studCells = (type, rot = 0) => partCells(type, rot, 'studs');

/** The mirror image of a brick, across the line at x = middle. */
export function reflect(b, middle) {
  const [w] = footprint(b.type, b.rot);
  return { ...b, type: PARTS[b.type].twin ?? b.type, x: middle * 2 - b.x - w, rot: (4 - b.rot) % 4 };
}
