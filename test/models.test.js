import test from 'node:test';
import assert from 'node:assert/strict';
import { MODELS } from '../src/models/index.js';
import { COLORS, PARTS } from '../src/parts.js';
import { World } from '../src/world.js';

for (const model of MODELS) {
  test(`${model.name} can be built in order, from the ground up`, () => {
    const world = new World();
    model.steps.forEach((step, i) => {
      assert.ok(step.text.length > 0);
      for (const b of step.bricks) {
        assert.ok(PARTS[b.type] && COLORS[b.color], `step ${i + 1}: ${b.type} ${b.color} is not in the tray`);
        assert.ok(world.fits(b), `step ${i + 1}: ${b.type} overlaps something`);
        const below = [...world.neighbours(b)].some((id) => world.bricks.get(id).y < b.y);
        assert.ok(b.y === 0 || below, `step ${i + 1}: ${b.type} has no stud under it`);
        world.add(b);
      }
    });
  });
}

test('models are all different and have ideas to go further', () => {
  assert.equal(new Set(MODELS.map((m) => m.id)).size, MODELS.length);
  for (const m of MODELS) assert.ok(m.ideas.length === 3 && m.level >= 1 && m.level <= 3, m.name);
});

test('the street racer is one solid piece of 200 bricks, so nothing is left behind when it drives', () => {
  const world = new World();
  const car = MODELS.find((m) => m.id === 'street-racer');
  car.steps.flatMap((s) => s.bricks).forEach((b) => world.add(b));
  assert.equal(world.bricks.size, 200);
  assert.equal(world.structures().length, 1);
});
