// The catalogue of bricks and colours. No 3D code here, so the building rules
// can be tested without a browser.
//
// Sizes: w and d are in studs, h is in plates (3 plates = 1 standard brick).
// `studs` lists the [x, z] cells that have a stud on top; omitted means all.

export const PLATE = 0.4; // height of one plate, measured in stud widths
export const BRICK = 3; // plates in a standard brick

export const GROUPS = [
  { id: 'bricks', label: 'Bricks' },
  { id: 'plates', label: 'Flat' },
  { id: 'special', label: 'Shapes' },
];

const row = (n, z = 0) => Array.from({ length: n }, (_, x) => [x, z]);

export const PARTS = {
  b1x1: { name: '1×1 brick', group: 'bricks', w: 1, d: 1, h: BRICK },
  b2x1: { name: '1×2 brick', group: 'bricks', w: 2, d: 1, h: BRICK },
  b3x1: { name: '1×3 brick', group: 'bricks', w: 3, d: 1, h: BRICK },
  b4x1: { name: '1×4 brick', group: 'bricks', w: 4, d: 1, h: BRICK },
  b2x2: { name: '2×2 brick', group: 'bricks', w: 2, d: 2, h: BRICK },
  b3x2: { name: '2×3 brick', group: 'bricks', w: 3, d: 2, h: BRICK },
  b4x2: { name: '2×4 brick', group: 'bricks', w: 4, d: 2, h: BRICK },

  p1x1: { name: '1×1 plate', group: 'plates', w: 1, d: 1, h: 1 },
  p2x1: { name: '1×2 plate', group: 'plates', w: 2, d: 1, h: 1 },
  p4x1: { name: '1×4 plate', group: 'plates', w: 4, d: 1, h: 1 },
  p2x2: { name: '2×2 plate', group: 'plates', w: 2, d: 2, h: 1 },
  p4x2: { name: '2×4 plate', group: 'plates', w: 4, d: 2, h: 1 },
  p4x4: { name: '4×4 plate', group: 'plates', w: 4, d: 4, h: 1 },
  t2x2: { name: '2×2 smooth tile', group: 'plates', w: 2, d: 2, h: 1, studs: [], shape: 'tile' },

  s1x2: { name: '1×2 slope', group: 'special', w: 1, d: 2, h: BRICK, studs: row(1), shape: 'slope' },
  s2x2: { name: '2×2 slope', group: 'special', w: 2, d: 2, h: BRICK, studs: row(2), shape: 'slope' },
  arch: { name: '1×4 arch', group: 'special', w: 4, d: 1, h: BRICK, shape: 'arch' },
  r1x1: { name: 'Round 1×1', group: 'special', w: 1, d: 1, h: BRICK, shape: 'round' },
  r2x2: { name: 'Round 2×2', group: 'special', w: 2, d: 2, h: BRICK, shape: 'round' },
  cone: { name: 'Cone', group: 'special', w: 1, d: 1, h: BRICK, shape: 'cone' },
  eye: { name: 'Eye', group: 'special', w: 1, d: 1, h: BRICK, shape: 'eye' },
  wheels: {
    name: 'Wheels', group: 'special', w: 4, d: 2, h: BRICK, shape: 'wheels',
    studs: [[1, 0], [2, 0], [1, 1], [2, 1]],
  },
};

export const COLORS = {
  red: { name: 'Red', hex: '#c4141b' },
  orange: { name: 'Orange', hex: '#f0700f' },
  yellow: { name: 'Yellow', hex: '#f7c600' },
  lime: { name: 'Lime', hex: '#95c11a' },
  green: { name: 'Green', hex: '#0a7d33' },
  sky: { name: 'Sky blue', hex: '#3fa9e0' },
  blue: { name: 'Blue', hex: '#0b4fa8' },
  pink: { name: 'Pink', hex: '#ef78ad' },
  white: { name: 'White', hex: '#f1f0ea' },
  grey: { name: 'Grey', hex: '#8f9496' },
  black: { name: 'Black', hex: '#1c1d20' },
  glass: { name: 'Clear blue', hex: '#8fd6f5', clear: true },
};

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

/** Cells [x, z] with a stud on top, relative to the part's rotated corner. */
export function studCells(type, rot = 0) {
  const part = PARTS[type];
  const [w, d] = footprint(type, rot);
  const cells = part.studs
    ?? Array.from({ length: part.w * part.d }, (_, i) => [i % part.w, Math.floor(i / part.w)]);
  return cells.map(([cx, cz]) => {
    const [x, z] = turn(cx + 0.5 - part.w / 2, cz + 0.5 - part.d / 2, rot);
    return [x + w / 2 - 0.5, z + d / 2 - 0.5];
  });
}
