import test from 'node:test';
import assert from 'node:assert/strict';
import { MODELS } from '../src/models/index.js';
import { World } from '../src/world.js';

for (const model of MODELS) {
  test(`${model.name} can be built in order, from the ground up`, () => {
    const world = new World();
    model.steps.forEach((step, i) => {
      assert.ok(step.text.length > 0);
      for (const b of step.bricks) {
        assert.ok(world.fits(b), `step ${i + 1}: ${b.type} overlaps something`);
        const below = [...world.neighbours(b)].some((id) => world.bricks.get(id).y < b.y);
        assert.ok(b.y === 0 || below, `step ${i + 1}: ${b.type} has no stud under it`);
        world.add(b);
      }
    });
  });
}
