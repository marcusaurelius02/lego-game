// Creative missions. Each one leaves the design open and only sets a few rules,
// which are checked live while you build.
import { PARTS, footprint, kindOf, partCells, reflect } from './parts.js';

const BRICK_H = 3;

export function facts(bricks, structures) {
  const count = (...types) => bricks.filter((b) => types.includes(b.type)).length;
  const main = structures.reduce((a, s) => (s.length > a.length ? s : a), []);
  return { bricks, structures, main, count, total: bricks.length };
}

export function bounds(bricks) {
  const box = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, top: 0 };
  for (const b of bricks) {
    const [w, d] = footprint(b.type, b.rot);
    box.x0 = Math.min(box.x0, b.x);
    box.x1 = Math.max(box.x1, b.x + w);
    box.z0 = Math.min(box.z0, b.z);
    box.z1 = Math.max(box.z1, b.z + d);
    box.top = Math.max(box.top, b.y + PARTS[b.type].h);
  }
  return box;
}

const groundCells = (bricks) => bricks.filter((b) => b.y === 0)
  .flatMap((b) => partCells(b.type, b.rot, 'solid').map(([x, z]) => [b.x + x, b.z + z]));

/** Is the model the same on both sides of its own middle? */
export function isMirrored(bricks) {
  if (!bricks.length) return false;
  const { x0, x1, z0, z1 } = bounds(bricks);
  const name = (b) => {
    // A 2x2 brick looks the same however it is turned, so compare what it fills.
    const plain = !PARTS[b.type].shape || PARTS[b.type].shape === 'tile' || PARTS[b.type].shape === 'round';
    const [w, d] = footprint(b.type, b.rot);
    return [b.type, b.x, b.y, b.z, plain ? `${w}x${d}` : b.rot, b.color].join();
  };
  const have = new Set(bricks.map(name));
  const flipX = (b) => reflect(b, (x0 + x1) / 2);
  // Mirror front to back by turning sideways, mirroring, and turning back.
  const flipZ = (b) => {
    const [, d] = footprint(b.type, b.rot);
    return { ...b, type: PARTS[b.type].twin ?? b.type, z: z0 + z1 - b.z - d, rot: (6 - b.rot) % 4 };
  };
  return [flipX, flipZ].some((flip) => bricks.every((b) => have.has(name(flip(b)))));
}

/** The widest gap, in studs, that a model crosses without touching the ground. */
export function widestSpan(bricks) {
  const ground = groundCells(bricks);
  if (!ground.length) return 0;
  let best = 0;
  for (const axis of [0, 1]) {
    const used = [...new Set(ground.map((c) => c[axis]))].sort((a, b) => a - b);
    for (let i = 1; i < used.length; i++) best = Math.max(best, used[i] - used[i - 1] - 1);
  }
  return best;
}

/** How far a model reaches past what it stands on. */
export function overhang(bricks) {
  const ground = groundCells(bricks);
  if (!ground.length) return 0;
  const { x0, x1, z0, z1 } = bounds(bricks);
  const xs = ground.map((c) => c[0]);
  const zs = ground.map((c) => c[1]);
  return Math.max(Math.min(...xs) - x0, x1 - 1 - Math.max(...xs), Math.min(...zs) - z0, z1 - 1 - Math.max(...zs));
}

const rule = (label, now, need) => ({ label: `${label} (${Math.min(now, need)} of ${need})`, ok: now >= need });
const colors = (bricks) => new Set(bricks.map((b) => b.color)).size;
const kinds = (bricks) => new Set(bricks.map((b) => b.type)).size;

export const CHALLENGES = [
  {
    id: 'creature', name: 'Nobody has seen this animal', level: 1,
    text: 'Invent an animal that does not exist. Where does it live? What does it eat?',
    check: (f) => [rule('Three or more eyes', f.count('eye'), 3), rule('A mouth', f.count('mouth'), 1), rule('Bricks in one model', f.main.length, 20)],
  },
  {
    id: 'twelve', name: 'Only twelve bricks', level: 1,
    text: 'Make something everyone can recognise with exactly 12 bricks. Ask someone to guess what it is.',
    check: (f) => [{ label: `Exactly 12 bricks (now ${f.total})`, ok: f.total === 12 }, rule('Different colours', colors(f.bricks), 3)],
  },
  {
    id: 'mirror', name: 'Both sides the same', level: 1,
    text: 'Build a mask, a butterfly, a temple or a spaceship that is a perfect mirror image. The Mirror tool helps.',
    check: (f) => [rule('Bricks in one model', f.main.length, 24), { label: 'Left and right match', ok: isMirrored(f.main) }],
  },
  {
    id: 'bridge', name: 'Mind the gap', level: 2,
    text: 'Build a bridge over a wide gap. Nothing may touch the ground in between. Can a car drive under it?',
    check: (f) => [rule('Studs crossed', widestSpan(f.main), 12), rule('Bricks high', Math.floor(bounds(f.main).top / BRICK_H), 5)],
  },
  {
    id: 'tower', name: 'Tall and thin', level: 2,
    text: 'Build a very tall tower that stands on a tiny base. Then press Play and see what one cannonball does.',
    check: (f) => {
      const base = groundCells(f.main).length;
      return [rule('Bricks high', Math.floor(bounds(f.main).top / BRICK_H), 20), { label: `Base of 16 studs or less (now ${base})`, ok: base > 0 && base <= 16 }];
    },
  },
  {
    id: 'balance', name: 'The balancing act', level: 2,
    text: 'Stand on almost nothing and reach out as far as you can: a crane, a tree house, a diver on a board.',
    check: (f) => {
      const base = groundCells(f.main).length;
      return [rule('Studs of overhang', overhang(f.main), 8), { label: `Base of 9 studs or less (now ${base})`, ok: base > 0 && base <= 9 }, rule('Bricks in one model', f.main.length, 15)];
    },
  },
  {
    id: 'flyer', name: 'A machine that flies', level: 2,
    text: 'Design a flying machine for a job: post, rescue, pizza or spying. Press Play to fly it.',
    check: (f) => [
      rule('Something to make it fly', f.main.filter((b) => ['prop', 'rotor', 'jet', 'engine'].includes(b.type)).length, 1),
      rule('Bricks in one model', f.main.length, 25), rule('Kinds of brick', kinds(f.main), 8),
    ],
  },
  {
    id: 'monochrome', name: 'One colour only', level: 2,
    text: 'With one colour, shape is all you have. Make a statue that looks good from every side.',
    check: (f) => [rule('Bricks in one model', f.main.length, 30), { label: 'Only one colour', ok: f.total > 0 && colors(f.bricks) === 1 }, rule('Kinds of brick', kinds(f.main), 8)],
  },
  {
    id: 'home', name: 'A home for someone odd', level: 2,
    text: 'Who lives here: a giant, a ghost, an octopus? The house must suit them.',
    check: (f) => [rule('A door', f.count('door'), 1), rule('Windows', f.count('window'), 3), rule('Bricks', f.total, 50)],
  },
  {
    id: 'lights', name: 'City at night', level: 3,
    text: 'Build a skyline that glows in the dark. Every tower should have its own style.',
    check: (f, world) => [
      { label: 'Built in the Night city', ok: world === 'night' },
      rule('Towers 6 bricks high', f.structures.filter((s) => bounds(s).top >= 6 * BRICK_H).length, 4),
      rule('Glowing bricks', f.bricks.filter((b) => kindOf(b.color) === 'glow').length, 12),
    ],
  },
  {
    id: 'moonbase', name: 'First base on the Moon', level: 3,
    text: 'Plan a base for people who will live there for a year. Think about air, power, food and fun.',
    check: (f, world) => [
      { label: 'Built on the Moon', ok: world === 'space' }, rule('People', f.count('figure'), 2),
      rule('Domes', f.count('dome', 'dome4'), 2), rule('Antennas', f.count('antenna'), 1), rule('Bricks', f.total, 60),
    ],
  },
  {
    id: 'story', name: 'Tell a story', level: 3,
    text: 'Build one scene where something is about to happen. Someone else should be able to tell what.',
    check: (f) => [rule('People', f.count('figure'), 3), rule('Separate models', f.structures.length, 6), rule('Kinds of brick', kinds(f.bricks), 15), rule('Bricks', f.total, 80)],
  },
];

const pick = (list, random) => list[Math.floor(random() * list.length)];

const IDEA = {
  thing: ['a robot', 'a castle', 'a submarine', 'a dinosaur', 'a food truck', 'a tree house', 'a space station', 'a sea monster', 'a racing snail',
    'a lighthouse', 'a flying school', 'a time machine', 'a giant insect', 'a train', 'a zoo', 'a volcano base', 'a temple', 'a dragon'],
  twist: ['that is afraid of the dark', 'made for ants', 'that runs on ice cream', 'hidden inside something else', 'with a secret door',
    'that can walk', 'from the year 3000', 'that is upside down', 'built by pirates', 'with far too many eyes', 'that floats on water',
    'that a king paid for', 'that is half animal', 'that only comes out at night', 'with a garden on top'],
  rule: ['Use only three colours.', 'Make it as tall as you can.', 'Make both sides match.', 'Hide a treasure in it.', 'Put someone in trouble next to it.',
    'Do not use any plain 2\u00d74 bricks.', 'Use at least five round parts.', 'Give it one part that glows.', 'It must stand on one leg.', 'Finish it in ten minutes.'],
};
export const makeIdea = (random = Math.random) =>
  ({ title: `Build ${pick(IDEA.thing, random)} ${pick(IDEA.twist, random)}.`, rule: pick(IDEA.rule, random) });

/** A mystery box: a few kinds of brick, each in one colour. { type: { color, count } } */
export function makeBox(random = Math.random) {
  const palette = Object.keys(pickSome(['red', 'orange', 'yellow', 'lime', 'teal', 'sky', 'blue', 'purple', 'pink', 'white', 'slate', 'gold'], 4, random));
  const groups = {
    basic: [['b1x1', 'b2x1', 'b3x1', 'b4x1', 'b2x2', 'b3x2', 'b4x2'], 3, [2, 4]],
    flat: [['p2x1', 'p4x1', 'p2x2', 'p4x2', 'p4x4', 'p6x2'], 2, [1, 3]],
    shape: [['s1x2', 's2x2', 'i2x2', 'c2x2', 's1x1', 'r1x1', 'r2x2', 'cone', 'dome', 'arch', 'wingL'], 3, [1, 3]],
    odd: [['eye', 'mouth', 'wheels', 'prop', 'jet', 'antenna', 'flag', 'spike', 'gem', 'lamp', 'window', 'rotor'], 2, [1, 2]],
  };
  const box = {};
  for (const [types, n, [low, high]] of Object.values(groups)) {
    for (const type of Object.keys(pickSome(types, n, random))) {
      box[type] = { color: pick(palette, random), count: low + Math.floor(random() * (high - low + 1)) };
      if (type === 'wingL') box.wingR = { ...box[type] };
    }
  }
  return box;
}

function pickSome(list, n, random) {
  const left = [...list];
  const out = {};
  for (let i = 0; i < n; i++) out[left.splice(Math.floor(random() * left.length), 1)[0]] = true;
  return out;
}
