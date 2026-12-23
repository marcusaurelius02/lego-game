import test from 'node:test';
import assert from 'node:assert/strict';
import { PARTS, footprint, partCells, reflect, studCells } from '../src/parts.js';
import { World, moveTo, turnGroup, SIZE } from '../src/world.js';

const brick = (type, x, y, z, rot = 0, color = 'red') => ({ type, x, y, z, rot, color });
const ground = (x, z) => ({ id: null, normal: [0, 1, 0], point: [x, 0, z] });

test('bricks cannot overlap or leave the baseplate', () => {
  const w = new World();
  w.add(brick('b4x2', 4, 0, 4));
  assert.equal(w.fits(brick('b2x2', 7, 0, 5)), false);
  assert.equal(w.fits(brick('b2x2', 8, 0, 4)), true);
  assert.equal(w.fits(brick('b2x2', SIZE - 1, 0, 0)), false);
  assert.equal(w.fits(brick('b2x2', -1, 0, 0)), false);
});

test('a brick must clip on to something', () => {
  const w = new World();
  w.add(brick('b2x2', 4, 0, 4));
  assert.equal(w.canPlace([brick('b2x2', 5, 3, 4)]), true, 'on studs');
  assert.equal(w.canPlace([brick('b2x2', 5, 4, 4)]), false, 'floating');
  assert.equal(w.canPlace([brick('b2x2', 10, 3, 4)]), false, 'beside');
});

test('smooth tiles and slopes only hold bricks where they have studs', () => {
  const w = new World();
  w.add(brick('t2x2', 0, 0, 0));
  assert.equal(w.canPlace([brick('b2x2', 0, 1, 0)]), false);
  w.add(brick('s2x2', 4, 0, 4)); // studs on the z = 4 row
  assert.equal(w.canPlace([brick('b2x1', 4, 3, 4)]), true);
  assert.equal(w.canPlace([brick('b2x1', 4, 3, 5)]), false);
});

test('every stud has its own brick under it, also on hollow parts', () => {
  for (const type of Object.keys(PARTS)) for (const [x, z] of studCells(type, 0)) {
    const w = new World();
    const base = w.add(brick(type, 4, 0, 4));
    const small = brick('p1x1', 4 + x, PARTS[type].h, 4 + z);
    assert.deepEqual([...w.neighbours(small)], [base.id], `${type} ${x},${z}`);
  }
});

test('studs turn with the slope', () => {
  const cells = [0, 1, 2, 3].map((r) => studCells('s2x2', r).map(String).sort().join(' '));
  assert.deepEqual(cells, ['0,0 1,0', '0,0 0,1', '0,1 1,1', '1,0 1,1']);
  for (const type of Object.keys(PARTS)) for (let r = 0; r < 4; r++) {
    const [w, d] = footprint(type, r);
    for (const which of ['studs', 'feet', 'solid']) for (const [x, z] of partCells(type, r, which)) {
      assert.ok(Number.isInteger(x) && Number.isInteger(z) && x >= 0 && z >= 0 && x < w && z < d, `${type} ${r}`);
    }
  }
});

test('lifting a brick brings what it holds up, and nothing else', () => {
  const w = new World();
  const a = w.add(brick('b2x2', 0, 0, 0));
  const b = w.add(brick('b2x2', 4, 0, 0));
  const beam = w.add(brick('b4x2', 1, 3, 0));
  const roof = w.add(brick('b2x2', 2, 6, 0));
  assert.deepEqual(w.liftedWith(a.id), [a.id], 'beam still rests on b');
  assert.deepEqual(w.liftedWith(beam.id).sort(), [beam.id, roof.id].sort());
  assert.deepEqual(w.liftedWith(b.id), [b.id]);
});

test('pointing at the table, a brick top, or a brick side finds the right spot', () => {
  const w = new World();
  const held = [brick('b2x2', 0, 0, 0)];
  let spot = w.findSpot(held, ground(10, 10));
  assert.deepEqual([spot.ok, spot.bricks[0].x, spot.bricks[0].y, spot.bricks[0].z], [true, 9, 0, 9]);
  const base = w.add(brick('b2x2', 9, 0, 9));
  spot = w.findSpot(held, { id: base.id, normal: [0, 1, 0], point: [10, 1.2, 10] });
  assert.deepEqual([spot.bricks[0].x, spot.bricks[0].y, spot.bricks[0].z], [9, 3, 9]);
  spot = w.findSpot(held, { id: base.id, normal: [1, 0, 0], point: [11, 0.6, 10] });
  assert.deepEqual([spot.bricks[0].x, spot.bricks[0].y, spot.bricks[0].z], [11, 0, 9]);
});

test('a spot is always on the baseplate, even at the edge', () => {
  const spot = new World().findSpot([brick('b4x2', 0, 0, 0)], ground(-20, 400));
  assert.equal(spot.ok, true);
  assert.deepEqual([spot.bricks[0].x, spot.bricks[0].z], [0, SIZE - 2]);
});

test('the ray hits the nearest surface', () => {
  const w = new World();
  const b = w.add(brick('b2x2', 4, 0, 4));
  assert.equal(w.raycast([5, 20, 5], [0, -1, 0]).id, b.id);
  assert.equal(w.raycast([15, 20, 5], [0, -1, 0]).id, null);
  assert.deepEqual(w.raycast([20, 0.6, 5], [-1, 0, 0]).normal, [1, 0, 0]);
  assert.equal(w.raycast([5, 20, 5], [0, 1, 0]), null);
});

test('four turns bring a group back to where it started', () => {
  let g = [brick('b3x2', 5, 0, 5), brick('b2x1', 6, 3, 6), brick('s1x2', 5, 3, 5, 1)];
  const start = structuredClone(g);
  g = turnGroup(g);
  for (const b of g) assert.ok(Number.isInteger(b.x) && Number.isInteger(b.z));
  const w = new World();
  for (const b of moveTo(g, { x: 10, y: 0, z: 10 })) { assert.ok(w.fits(b)); w.add(b); }
  for (let i = 0; i < 3; i++) g = turnGroup(g);
  assert.deepEqual(moveTo(g, start[0]), start);
});

test('saving round-trips and damaged saves are ignored', () => {
  const w = new World();
  w.add(brick('b4x2', 1, 0, 1, 1, 'blue'));
  w.add(brick('eye', 1, 3, 1));
  const copy = new World();
  copy.load(JSON.parse(JSON.stringify(w.save())));
  assert.deepEqual(copy.save(), w.save());
  copy.load([['nope', 0, 0, 0, 0, 'red'], null, ['b1x1', 0.5, 0, 0, 0, 'red'], ['b1x1', 0, 0, 0, 0, 'red'], ['b1x1', 0, 0, 0, 0, 'red']]);
  assert.equal(copy.bricks.size, 1);
  copy.load({ junk: true });
  assert.equal(copy.bricks.size, 0);
});

test('an upside-down slope holds on by its narrow end only', () => {
  const w = new World();
  w.add(brick('b2x1', 4, 0, 4));
  assert.equal(w.canPlace([brick('i2x2', 4, 3, 4)]), true, 'narrow end on the studs');
  assert.equal(w.canPlace([brick('i2x2', 4, 3, 3)]), false, 'wide end on the studs');
});

test('two mirror images make the original again', () => {
  for (const type of Object.keys(PARTS)) for (let r = 0; r < 4; r++) {
    const b = brick(type, 3, 0, 5, r);
    const twin = reflect(b, SIZE / 2);
    assert.deepEqual(reflect(twin, SIZE / 2), b);
    // The studs must land in mirrored places too.
    const spots = (p, flip) => studCells(p.type, p.rot).map(([x, z]) => `${flip ? SIZE - 1 - p.x - x : p.x + x},${p.z + z}`).sort();
    assert.deepEqual(spots(twin, true), spots(b, false), `${type} turned ${r}`);
  }
});

test('separate models are told apart', () => {
  const w = new World();
  w.add(brick('b2x2', 0, 0, 0));
  w.add(brick('b2x2', 2, 0, 0)); // touching, but not clipped together
  w.add(brick('b2x2', 0, 3, 0));
  assert.deepEqual(w.structures().map((s) => s.length), [2, 1]);
});
