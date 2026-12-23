import stegosaurus from './stegosaurus.js';
import { castle, cottage } from './buildings.js';
import { dragon, robot } from './characters.js';
import { streetRacer } from './street-racer.js';
import { helicopter, monsterTruck, pirateShip, raceCar, rocket, starfighter } from './vehicles.js';
import { PARTS, footprint } from '../parts.js';
import { SIZE } from '../world.js';

const toBrick = ([type, x, y, z, rot, color]) => ({ type, x, y, z, rot, color });

/** Turn a model file into bricks, centred on the baseplate. */
export function prepare(model) {
  const all = model.steps.flatMap((s) => s.bricks.map(toBrick));
  const right = Math.max(...all.map((b) => b.x + footprint(b.type, b.rot)[0]));
  const left = Math.min(...all.map((b) => b.x));
  const front = Math.max(...all.map((b) => b.z + footprint(b.type, b.rot)[1]));
  const back = Math.min(...all.map((b) => b.z));
  const dx = Math.round((SIZE - right - left) / 2);
  const dz = Math.round((SIZE - front - back) / 2);
  const steps = model.steps.map((s) => ({
    ...s,
    bricks: s.bricks.map(toBrick).map((b) => ({ ...b, x: b.x + dx, z: b.z + dz })),
  }));
  return {
    theta: -0.6,
    ...model,
    steps,
    count: all.length,
    height: Math.max(...all.map((b) => b.y + PARTS[b.type].h)),
    width: Math.max(right - left, front - back),
  };
}

export const MODELS = [
  stegosaurus, raceCar, monsterTruck, helicopter, starfighter, robot, rocket, dragon, pirateShip, cottage, castle, streetRacer,
].map(prepare);
