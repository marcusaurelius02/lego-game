// The building rules: which bricks are where, what fits, and what is clipped
// to what. Positions are whole studs (x, z) and whole plates (y).
import { PARTS, COLORS, PLATE, BRICK, footprint, partCells, turn } from './parts.js';

export const SIZE = 32; // studs along each side of the baseplate
export const MAX_HEIGHT = 40 * BRICK;

const key = (x, y, z) => (y * SIZE + z) * SIZE + x;

const isInt = Number.isInteger;

export class World {
  bricks = new Map();
  #cells = new Map(); // cell -> brick id
  #studs = new Set(); // cells that hold a stud poking up from the brick below
  #feet = new Set(); // cells whose underside can clip on to a stud
  #nextId = 1;

  add({ type, x, y, z, rot = 0, color, id = this.#nextId }) {
    const brick = { id, type, x, y, z, rot, color };
    this.#nextId = Math.max(this.#nextId, id + 1);
    this.bricks.set(id, brick);
    this.#eachCell(brick, (k) => this.#cells.set(k, id));
    this.#eachStud(brick, (k) => this.#studs.add(k));
    this.#eachFoot(brick, (k) => this.#feet.add(k));
    return brick;
  }

  remove(id) {
    const brick = this.bricks.get(id);
    if (!brick) return null;
    this.bricks.delete(id);
    this.#eachCell(brick, (k) => this.#cells.delete(k));
    this.#eachStud(brick, (k) => this.#studs.delete(k));
    this.#eachFoot(brick, (k) => this.#feet.delete(k));
    return brick;
  }

  clear() {
    this.bricks.clear();
    this.#cells.clear();
    this.#studs.clear();
    this.#feet.clear();
  }

  #eachCell({ type, x, y, z, rot }, fn) {
    const solid = partCells(type, rot, 'solid');
    const { h } = PARTS[type];
    for (let j = 0; j < h; j++) for (const [i, k] of solid) fn(key(x + i, y + j, z + k));
    // A stud always has its own brick right under it, even on a hollow part.
    for (const [i, k] of partCells(type, rot, 'studs')) fn(key(x + i, y + h - 1, z + k));
  }

  #eachStud({ type, x, y, z, rot }, fn) {
    for (const [i, k] of partCells(type, rot, 'studs')) fn(key(x + i, y + PARTS[type].h, z + k));
  }

  #eachFoot({ type, x, y, z, rot }, fn) {
    for (const [i, k] of partCells(type, rot, 'feet')) fn(key(x + i, y, z + k));
  }

  /** Is the brick on the baseplate and clear of every other brick? */
  fits({ type, x, y, z, rot }) {
    const [w, d] = footprint(type, rot);
    if (x < 0 || z < 0 || y < 0 || x + w > SIZE || z + d > SIZE) return false;
    if (y + PARTS[type].h > MAX_HEIGHT) return false;
    let free = true;
    this.#eachCell({ type, x, y, z, rot }, (k) => { if (this.#cells.has(k)) free = false; });
    return free;
  }

  /** Ids of the bricks this one is clipped to, above and below. */
  neighbours(brick) {
    const found = new Set();
    if (brick.y > 0) this.#eachFoot(brick, (k) => { if (this.#studs.has(k)) found.add(this.#cells.get(k - SIZE * SIZE)); });
    this.#eachStud(brick, (k) => { if (this.#feet.has(k)) found.add(this.#cells.get(k)); });
    return found;
  }

  /** Can this set of bricks go here and hold on to something? */
  canPlace(bricks) {
    return bricks.every((b) => this.fits(b))
      && bricks.some((b) => b.y === 0 || this.neighbours(b).size > 0);
  }

  /**
   * The brick plus everything that would fall if it were lifted away. The
   * lifted brick is always first.
   */
  liftedWith(id) {
    const safe = new Set();
    const queue = [...this.bricks.values()].filter((b) => b.y === 0 && b.id !== id);
    queue.forEach((b) => safe.add(b.id));
    while (queue.length) {
      for (const n of this.neighbours(queue.pop())) {
        if (n === id || safe.has(n)) continue;
        safe.add(n);
        queue.push(this.bricks.get(n));
      }
    }
    // Loose bricks elsewhere never exist, so everything unsafe hangs off this one.
    return [id, ...[...this.bricks.keys()].filter((k) => k !== id && !safe.has(k))];
  }

  /** Ids of bricks that nothing holds up any more. */
  loose() {
    const safe = new Set();
    const queue = [...this.bricks.values()].filter((b) => b.y === 0);
    queue.forEach((b) => safe.add(b.id));
    while (queue.length) {
      for (const n of this.neighbours(queue.pop())) {
        if (safe.has(n)) continue;
        safe.add(n);
        queue.push(this.bricks.get(n));
      }
    }
    return [...this.bricks.keys()].filter((id) => !safe.has(id));
  }

  /** Separate models: lists of bricks that are clipped together. */
  structures() {
    const left = new Set(this.bricks.keys());
    const list = [];
    for (const start of this.bricks.keys()) {
      if (!left.delete(start)) continue;
      const group = [start];
      for (let i = 0; i < group.length; i++) {
        for (const n of this.neighbours(this.bricks.get(group[i]))) if (left.delete(n)) group.push(n);
      }
      list.push(group.map((id) => this.bricks.get(id)));
    }
    return list;
  }

  /** Height, in plates, of the tallest brick. */
  get top() {
    let top = 0;
    for (const b of this.bricks.values()) top = Math.max(top, b.y + PARTS[b.type].h);
    return top;
  }

  /**
   * What a ray points at. Origin and direction are in studs, with the
   * baseplate's corner at 0,0,0. Returns { id, point, normal }; id is null for
   * the baseplate, and the result is null when the ray misses the table.
   */
  raycast(o, dir) {
    let best = null;
    if (dir[1] < 0 && o[1] > 0) {
      const t = -o[1] / dir[1];
      best = { t, id: null, normal: [0, 1, 0] };
    }
    for (const b of this.bricks.values()) {
      const [w, d] = footprint(b.type, b.rot);
      const lo = [b.x, b.y * PLATE, b.z];
      const hi = [b.x + w, (b.y + PARTS[b.type].h) * PLATE, b.z + d];
      let near = -Infinity;
      let far = Infinity;
      let axis = 0;
      for (let a = 0; a < 3; a++) {
        const inv = 1 / dir[a];
        let t1 = (lo[a] - o[a]) * inv;
        let t2 = (hi[a] - o[a]) * inv;
        if (t1 > t2) [t1, t2] = [t2, t1];
        if (t1 > near) { near = t1; axis = a; }
        far = Math.min(far, t2);
      }
      if (near > far || near <= 0 || (best && near >= best.t)) continue;
      const normal = [0, 0, 0];
      normal[axis] = -Math.sign(dir[axis]);
      best = { t: near, id: b.id, normal };
    }
    if (!best) return null;
    return { ...best, point: o.map((v, a) => v + dir[a] * best.t) };
  }

  /**
   * Find the nearest legal spot for a held group, given what the pointer is
   * on. Sliding sideways a little is preferred to jumping up a level.
   */
  findSpot(held, hit) {
    const anchor = held[0];
    const [w, d] = footprint(anchor.type, anchor.rot);
    const nudge = (n, size) => (n ? n * (size / 2) : 0);
    const cx = hit.point[0] + nudge(hit.normal[0], w);
    const cz = hit.point[2] + nudge(hit.normal[2], d);
    const lows = [Infinity, Infinity];
    const highs = [-Infinity, -Infinity];
    for (const b of held) {
      const [bw, bd] = footprint(b.type, b.rot);
      lows[0] = Math.min(lows[0], b.x - anchor.x);
      lows[1] = Math.min(lows[1], b.z - anchor.z);
      highs[0] = Math.max(highs[0], b.x - anchor.x + bw);
      highs[1] = Math.max(highs[1], b.z - anchor.z + bd);
    }
    const clamp = (v, a) => Math.max(-lows[a], Math.min(SIZE - highs[a], v));
    const x0 = clamp(Math.round(cx - w / 2), 0);
    const z0 = clamp(Math.round(cz - d / 2), 1);

    const up = hit.normal[1] > 0;
    const under = hit.id == null ? null : this.bricks.get(hit.id);
    const level = !under ? 0 : up ? under.y + PARTS[under.type].h : under.y;
    const options = [];
    const top = this.top;
    for (let y = up ? level : 0; y <= top; y++) {
      const climb = Math.abs(y - level) * 0.5;
      for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) {
        const slide = Math.hypot(x0 + i - (cx - w / 2), z0 + k - (cz - d / 2));
        options.push({ x: x0 + i, y, z: z0 + k, cost: slide + climb });
      }
    }
    options.sort((a, b) => a.cost - b.cost);
    for (const o of options) {
      const moved = moveTo(held, o);
      if (this.canPlace(moved)) return { bricks: moved, ok: true };
    }
    return { bricks: moveTo(held, { x: x0, y: level, z: z0 }), ok: false };
  }

  save() {
    return [...this.bricks.values()].map((b) => [b.type, b.x, b.y, b.z, b.rot, b.color]);
  }

  /** Load saved bricks, skipping any that are damaged or do not fit. */
  load(list) {
    this.clear();
    if (!Array.isArray(list)) return;
    for (const item of list) {
      if (!Array.isArray(item)) continue;
      const [type, x, y, z, rot, color] = item;
      if (!Object.hasOwn(PARTS, type) || !Object.hasOwn(COLORS, color)) continue;
      if (![x, y, z, rot].every(isInt) || rot < 0 || rot > 3) continue;
      const brick = { type, x, y, z, rot, color };
      if (this.fits(brick)) this.add(brick);
    }
  }
}

/** Move a group so that its first brick sits at the given position. */
export function moveTo(group, { x, y, z }) {
  const [a] = group;
  return group.map((b) => ({ ...b, x: b.x - a.x + x, y: b.y - a.y + y, z: b.z - a.z + z }));
}

/** Turn a group a quarter turn about its first brick. */
export function turnGroup(group) {
  const [a] = group;
  const [aw, ad] = footprint(a.type, a.rot);
  const cx = a.x + aw / 2;
  const cz = a.z + ad / 2;
  const [nw, nd] = [ad, aw];
  return group.map((b) => {
    const [w, d] = footprint(b.type, b.rot);
    const [ox, oz] = turn(b.x + w / 2 - cx, b.z + d / 2 - cz, 1);
    // Measure from the first brick's new corner so everything stays on whole studs.
    return {
      ...b,
      rot: (b.rot + 1) % 4,
      x: a.x + Math.round(ox - d / 2 + nw / 2),
      z: a.z + Math.round(oz - w / 2 + nd / 2),
    };
  });
}
