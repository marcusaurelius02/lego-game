import test from 'node:test';
import assert from 'node:assert/strict';
import { CHALLENGES, facts, isMirrored, makeBox, makeIdea, overhang, widestSpan } from '../src/challenges.js';
import { MODELS } from '../src/models/index.js';
import { PARTS, COLORS } from '../src/parts.js';
import { World } from '../src/world.js';

const brick = (type, x, y, z, rot = 0, color = 'red') => ({ type, x, y, z, rot, color });

test('an empty table passes no challenge and breaks none', () => {
  const f = facts([], []);
  for (const c of CHALLENGES) assert.ok(c.check(f, 'room').some((r) => !r.ok), c.id);
});

test('mirror images are recognised', () => {
  const base = [brick('b4x2', 4, 0, 4), brick('s2x2', 2, 0, 4, 3), brick('s2x2', 8, 0, 4, 1)];
  assert.equal(isMirrored(base), true);
  assert.equal(isMirrored([...base, brick('b1x1', 4, 3, 4)]), false);
  assert.equal(isMirrored([brick('wingL', 0, 0, 0), brick('wingR', 4, 0, 0)]), true);
  assert.equal(isMirrored(base.map((b, i) => (i ? b : { ...b, rot: 2 }))), true, 'a brick turned half way round looks the same');
});

test('gaps and overhangs are measured in studs', () => {
  const bridge = [brick('b2x2', 0, 0, 0), brick('b2x2', 8, 0, 0), brick('b8x2', 1, 3, 0)];
  assert.equal(widestSpan(bridge), 6);
  assert.equal(overhang([brick('b2x2', 0, 0, 0), brick('b8x2', 0, 3, 0)]), 6);
});

test('a finished challenge passes', () => {
  const w = new World();
  for (let i = 0; i < 20; i++) w.add(brick('b2x2', 0, i * 3, 0));
  const tower = CHALLENGES.find((c) => c.id === 'tower');
  assert.ok(tower.check(facts([...w.bricks.values()], w.structures()), 'room').every((r) => r.ok));
  const dragon = MODELS.find((m) => m.id === 'starfighter').steps.flatMap((s) => s.bricks);
  assert.equal(facts(dragon, [dragon]).count('jet'), 3);
});

test('ideas and boxes only use bricks that exist', () => {
  for (let i = 0; i < 200; i++) {
    const { title, rule } = makeIdea();
    assert.ok(!/undefined/.test(title + rule));
    const box = makeBox();
    assert.ok(Object.keys(box).length >= 10);
    for (const [type, { color, count }] of Object.entries(box)) assert.ok(PARTS[type] && COLORS[color] && count > 0, type);
  }
});
