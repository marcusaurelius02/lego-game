// Play mode: what you built comes to life. Models with wheels drive, models with
// propellers or jets fly, models with rocket engines launch, and everything
// else can be knocked over. Leaving play mode puts every brick back.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { COLORS, PARTS, PLATE, footprint, turn } from './parts.js';
import { World, SIZE } from './world.js';
import { partPosition } from './stage.js';
import * as sound from './sound.js';

const TABLE = -0.36;
const HALF = SIZE / 2;
const RANGE = 70; // how far a vehicle may wander from the middle
const MAX_BALLS = 14;
const UP = new THREE.Vector3(0, 1, 0);

const LABEL = { car: 'Drive', plane: 'Fly', heli: 'Fly', rocket: 'Launch' };

function kindOfVehicle(bricks) {
  const acts = new Set(bricks.map((b) => PARTS[b.type].act).filter(Boolean));
  if (acts.has('rocket')) return 'rocket';
  if (acts.has('rotor')) return 'heli';
  if (acts.has('prop')) return 'plane';
  if (acts.has('wheels')) return 'car';
  return acts.has('jet') ? 'plane' : null;
}

export class Play {
  bodies = new Map(); // brick id -> { body, brick, loose }
  vehicles = [];
  active = null;
  keys = new Set();
  balls = [];
  #queue = [];
  #poses = new Map();
  #spins = new Map();
  #home = 0; // time left of the "put it back" animation
  #from = new Map();
  #left = 0;

  constructor(stage, world) {
    this.stage = stage;
    this.world = new World();
    this.world.load(world.save());
    this.bricks = [...this.world.bricks.values()];
    stage.poses = this.#poses;
    stage.spins = this.#spins;
    stage.setBricks(this.bricks);
    this.group = new THREE.Group();
    stage.scene.add(this.group);
    this.#build();
  }

  // ---- setting up -------------------------------------------------------------

  #build() {
    const sim = this.sim = new CANNON.World({ gravity: new CANNON.Vec3(0, -30, 0), allowSleep: true });
    sim.broadphase = new CANNON.SAPBroadphase(sim);
    sim.solver.iterations = 8;
    sim.defaultContactMaterial.friction = 0.45;
    sim.defaultContactMaterial.restitution = 0.18;
    const floor = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane() });
    floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    floor.position.y = TABLE;
    const plate = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Box(new CANNON.Vec3(HALF, 2, HALF)) });
    plate.position.y = -2;
    sim.addBody(floor);
    sim.addBody(plate);

    this.world.clear();
    this.bricks.forEach((b) => this.world.add(b));
    this.bodies.clear();
    for (const brick of this.bricks) {
      const { w, d, h } = PARTS[brick.type];
      const shape = new CANNON.Box(new CANNON.Vec3(w / 2 - 0.03, (h * PLATE) / 2 - 0.02, d / 2 - 0.03));
      const body = new CANNON.Body({ type: CANNON.Body.STATIC, mass: 0, shape, sleepSpeedLimit: 0.6, sleepTimeLimit: 0.5 });
      this.bodies.set(brick.id, { body, brick, loose: false });
      this.#setBody(body, this.#rest(brick), h);
      sim.addBody(body);
    }

    this.vehicles = this.world.structures().map((bricks) => ({ bricks, kind: kindOfVehicle(bricks) }))
      .filter((v) => v.kind).map((v) => this.#vehicle(v));
    this.active = null;
    if (this.vehicles.length) this.drive(0);
  }

  // Where a brick sits when nothing has happened to it.
  #rest(b) {
    return new THREE.Matrix4().makeRotationY(b.rot * Math.PI / 2).setPosition(partPosition(b));
  }

  #setBody(body, matrix, h) {
    const p = new THREE.Vector3(0, (h * PLATE) / 2, 0).applyMatrix4(matrix);
    const q = new THREE.Quaternion().setFromRotationMatrix(matrix);
    body.position.set(p.x, p.y, p.z);
    body.quaternion.set(q.x, q.y, q.z, q.w);
    body.aabbNeedsUpdate = true;
  }

  #vehicle({ bricks, kind }) {
    const box = new THREE.Box3();
    for (const b of bricks) {
      const [w, d] = footprint(b.type, b.rot);
      const p = partPosition(b);
      box.expandByPoint(p.clone().add(new THREE.Vector3(-w / 2, 0, -d / 2)));
      box.expandByPoint(p.add(new THREE.Vector3(w / 2, PARTS[b.type].h * PLATE, d / 2)));
    }
    const pivot = box.getCenter(new THREE.Vector3()).setY(box.min.y);
    const size = box.getSize(new THREE.Vector3());

    // Which way is forwards? Engines know; otherwise look for a face or lights.
    const sum = new THREE.Vector3();
    const add = (b, sign) => { const [x, z] = turn(0, 1, b.rot); sum.x += x * sign; sum.z += z * sign; };
    const has = (test) => bricks.filter(test);
    if (kind === 'plane') has((b) => b.type === 'prop').forEach((b) => add(b, 1));
    if (!sum.lengthSq()) has((b) => b.type === 'jet').forEach((b) => add(b, -1));
    const axle = has((b) => PARTS[b.type].act === 'wheels')[0];
    if (!sum.lengthSq()) has((b) => ['eye', 'mouth', 'lamp'].includes(b.type)).forEach((b) => add(b, 1));
    if (kind === 'car') {
      // Wheels only roll one way, so follow the axle and let the face pick the end.
      const [x, z] = turn(0, 1, axle.rot);
      const along = new THREE.Vector3(x, 0, z);
      sum.copy(along.multiplyScalar(along.dot(sum) < 0 ? -1 : 1));
    }
    if (!sum.lengthSq()) sum.set(size.x > size.z ? 1 : 0, 0, size.x > size.z ? 0 : 1);
    const heading = Math.abs(sum.x) > Math.abs(sum.z) ? (sum.x > 0 ? Math.PI / 2 : -Math.PI / 2) : (sum.z > 0 ? 0 : Math.PI);

    const half = new THREE.Vector3(size.x / 2, size.y / 2, size.z / 2);
    return {
      bricks, kind, pivot, half, heading, label: LABEL[kind], ids: new Set(bricks.map((b) => b.id)),
      at: pivot.clone(), yaw: 0, pitch: 0, roll: 0, speed: 0, climb: 0, slide: new THREE.Vector3(), rolled: 0, power: 0,
    };
  }

  // ---- vehicles ------------------------------------------------------------------

  /** Take the controls of a vehicle. */
  drive(index) {
    const next = this.vehicles[index];
    if (!next || next === this.active) return;
    this.#park();
    this.active = next;
    for (const id of next.ids) this.sim.removeBody(this.bodies.get(id).body);
    next.body = new CANNON.Body({
      type: CANNON.Body.KINEMATIC, mass: 0,
      shape: new CANNON.Box(new CANNON.Vec3(next.half.x * 0.92, next.half.y * 0.9, next.half.z * 0.92)),
    });
    this.sim.addBody(next.body);
    this.#poseVehicle(next);
    this.stage.rig.goal.radius = THREE.MathUtils.clamp(next.half.length() * 4 + 14, 26, 46);
    this.stage.rig.goal.phi = 1.12;
  }

  next() { this.drive((this.vehicles.indexOf(this.active) + 1) % this.vehicles.length); }

  // Leave a vehicle where it is, as something that can be knocked over.
  #park() {
    const v = this.active;
    if (!v) return;
    this.sim.removeBody(v.body);
    this.active = null;
    v.speed = v.climb = v.power = 0;
    v.at.y = this.#floor(v);
    v.pitch = v.roll = 0;
    this.#poseVehicle(v);
    for (const id of v.ids) {
      const { body, brick } = this.bodies.get(id);
      this.#setBody(body, this.#poses.get(id), PARTS[brick.type].h);
      this.sim.addBody(body);
    }
  }

  #matrix(v) {
    // Tilt about the direction of travel, whichever way the model was built.
    const tilt = new THREE.Quaternion().setFromAxisAngle(UP, v.yaw + v.heading)
      .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(v.pitch, 0, v.roll)))
      .multiply(new THREE.Quaternion().setFromAxisAngle(UP, -v.heading));
    return new THREE.Matrix4().makeRotationFromQuaternion(tilt).setPosition(v.at)
      .multiply(new THREE.Matrix4().makeTranslation(-v.pivot.x, -v.pivot.y, -v.pivot.z));
  }

  #poseVehicle(v) {
    const m = this.#matrix(v);
    for (const b of v.bricks) {
      this.#poses.set(b.id, m.clone().multiply(this.#rest(b)));
      const { act, spin } = PARTS[b.type];
      if (!spin) continue;
      const [x, z] = turn(0, 1, b.rot);
      const same = Math.sign(x * Math.sin(v.heading) + z * Math.cos(v.heading)) || 1;
      this.#spins.set(b.id, act === 'wheels' ? (v.rolled * same) / spin.y : v.whirl ?? 0);
    }
    if (v.body) {
      const c = new THREE.Vector3(v.pivot.x, v.pivot.y + v.half.y, v.pivot.z).applyMatrix4(m);
      const q = new THREE.Quaternion().setFromRotationMatrix(m);
      v.body.position.set(c.x, c.y, c.z);
      v.body.quaternion.set(q.x, q.y, q.z, q.w);
    }
  }

  // The ground under a vehicle: the baseplate, or the table around it.
  #floor(v) {
    const onPlate = Math.abs(v.at.x) < HALF + v.half.x * 0.5 && Math.abs(v.at.z) < HALF + v.half.z * 0.5;
    return onPlate ? 0 : TABLE;
  }

  #axis(plus, minus) { return (this.keys.has(plus) ? 1 : 0) - (this.keys.has(minus) ? 1 : 0); }

  #steer(v, dt) {
    const go = this.#axis('up', 'down');
    const side = this.#axis('left', 'right');
    const lift = this.#axis('rise', 'sink');
    const near = (a, b, rate) => a + (b - a) * (1 - Math.exp(-dt * rate));
    const ground = this.#floor(v);

    if (v.kind === 'car') {
      const boost = v.bricks.some((b) => b.type === 'jet') ? 1.5 : 1;
      v.speed = near(v.speed, go > 0 ? 19 * boost : go * 9, go ? 1.7 : 1.4);
      v.yaw += side * dt * 2.1 * THREE.MathUtils.clamp(v.speed / 8, -1, 1);
      v.roll = near(v.roll, side * v.speed * 0.0045, 6);
      v.pitch = near(v.pitch, -go * 0.035, 5);
      v.climb -= 32 * dt;
    } else if (v.kind === 'rocket') {
      const burn = this.keys.has('rise');
      v.power = near(v.power, burn ? 1 : 0, 3);
      v.climb += (burn ? 17 * v.power - 2 : -13) * dt;
      v.climb = THREE.MathUtils.clamp(v.climb, -10, 26);
      const up = v.at.y > ground + 0.5;
      v.yaw += side * dt * 1.2 * (up ? 1 : 0);
      v.speed = near(v.speed, up ? go * 11 : 0, 1.6);
      v.pitch = near(v.pitch, up ? go * 0.2 : 0, 2.5);
    } else {
      const heli = v.kind === 'heli';
      const flying = v.at.y > ground + 0.05;
      v.speed = near(v.speed, go > 0 ? (heli ? 15 : 24) : go * (heli ? 8 : 4), go ? 1.2 : flying && !heli ? 0.35 : 1);
      v.yaw += side * dt * (flying ? 1.6 : 1.1);
      const wing = heli ? 1 : THREE.MathUtils.clamp((Math.abs(v.speed) - 4) / 9, 0, 1);
      // Letting go of the controls glides you down gently instead of crashing.
      v.climb = near(v.climb, lift > 0 ? 11 * wing : lift < 0 ? -10 : heli ? 0 : -5 * (1 - wing), 2.4);
      v.roll = near(v.roll, flying ? -side * (heli ? 0.22 : 0.5) : 0, 3.5);
      v.pitch = near(v.pitch, flying ? (heli ? go * 0.16 : -v.climb * 0.035) : 0, 3);
      v.power = near(v.power, go || lift || flying ? 1 : 0.25, 2);
    }

    const angle = v.yaw + v.heading;
    v.at.x = THREE.MathUtils.clamp(v.at.x + Math.sin(angle) * v.speed * dt, -RANGE, RANGE);
    v.at.z = THREE.MathUtils.clamp(v.at.z + Math.cos(angle) * v.speed * dt, -RANGE, RANGE);
    v.at.y = Math.min(v.kind === 'rocket' ? 90 : 34, v.at.y + v.climb * dt);
    if (v.at.y <= ground) {
      if (v.climb < -7 && v.kind !== 'car') this.#dust(v.at, 26);
      v.at.y = ground;
      v.climb = 0;
    }
    v.rolled += v.speed * dt;
    v.whirl = (v.whirl ?? 0) + dt * (v.kind === 'heli' ? 26 : 34) * v.power;
    const moving = Math.abs(v.speed) > 0.05 || Math.abs(v.climb) > 0.05 || v.power > 0.02 || Math.abs(v.roll) + Math.abs(v.pitch) > 0.004;
    if (!moving) return false;

    v.body.velocity.set(Math.sin(angle) * v.speed, v.climb, Math.cos(angle) * v.speed);
    this.#poseVehicle(v);
    this.#burn(v);
    this.#ram(v, angle);
    return true;
  }

  // Flames and smoke from the engines.
  #burn(v) {
    const { fx } = this.stage;
    for (const b of v.bricks) {
      const { act } = PARTS[b.type];
      if (act !== 'jet' && act !== 'rocket') continue;
      const power = act === 'rocket' ? v.power : Math.min(1, Math.abs(v.speed) / 16);
      if (power < 0.15) continue;
      const m = this.#poses.get(b.id);
      const at = new THREE.Vector3(0, act === 'jet' ? 0.6 : 0, act === 'jet' ? 1.05 : 0).applyMatrix4(m);
      const out = (act === 'jet' ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, -1, 0)).transformDirection(m).multiplyScalar(13 * power);
      fx.puff(at.toArray(), out.toArray(), { count: 2, spread: 2, size: 0.38, life: 0.26, from: '#ffd84a', to: '#ff3b0a', bright: 1.25 });
      if (act === 'rocket' && Math.random() < 0.4) {
        fx.puff(at.toArray(), out.multiplyScalar(0.5).toArray(), { spread: 5, size: 0.5, life: 1.3, from: '#e8e4de', to: '#a9a5a0', grow: 1.6 });
      }
    }
  }

  #dust(at, count) {
    this.stage.fx.puff([at.x, at.y + 0.2, at.z], [0, 2, 0], { count, spread: 14, size: 0.4, life: 0.9, from: '#e9dfcf', to: '#c5b9a5', fall: 6, grow: 1 });
  }

  // Drive through things.
  #ram(v, angle) {
    const fast = Math.hypot(v.speed, v.climb);
    if (fast < 2.5) return;
    const back = this.#matrix(v).invert();
    const hit = [];
    for (const [id, { body, brick, loose }] of this.bodies) {
      if (loose || v.ids.has(id)) continue;
      const p = new THREE.Vector3(body.position.x, body.position.y, body.position.z).applyMatrix4(back).sub(v.pivot);
      const reach = Math.min(PARTS[brick.type].w, PARTS[brick.type].d) / 2;
      const tall = (PARTS[brick.type].h * PLATE) / 2;
      if (Math.abs(p.x) < v.half.x + reach && Math.abs(p.z) < v.half.z + reach && Math.abs(p.y - v.half.y) < v.half.y + tall - 0.1) hit.push(id);
    }
    if (!hit.length) return;
    const push = new CANNON.Vec3(Math.sin(angle) * v.speed * 0.9, 4 + fast * 0.25, Math.cos(angle) * v.speed * 0.9);
    this.#knock(hit, push, 5);
    v.speed *= 0.9;
  }

  // ---- knocking things over -----------------------------------------------------------

  // Set bricks free, plus everything they were holding up.
  #knock(ids, push, scatter = 3) {
    const free = (id, strong) => {
      const item = this.bodies.get(id);
      if (!item || item.loose || this.active?.ids.has(id)) return;
      item.loose = true;
      this.world.remove(id);
      const { body, brick } = item;
      const { w, d, h } = PARTS[brick.type];
      body.type = CANNON.Body.DYNAMIC;
      body.mass = Math.max(0.4, w * d * h * 0.12);
      body.updateMassProperties();
      body.linearDamping = 0.08;
      body.angularDamping = 0.12;
      body.wakeUp();
      const r = () => (Math.random() - 0.5) * scatter;
      const k = strong ? 1 : 0.12;
      body.velocity.set(push.x * k + r() * k, push.y * k + Math.abs(r()) * k, push.z * k + r() * k);
      body.angularVelocity.set(r() * k, r() * k, r() * k);
      // A vehicle that loses a brick is a wreck.
      this.vehicles = this.vehicles.filter((v) => !v.ids.has(id));
    };
    ids.forEach((id) => free(id, true));
    this.world.loose().forEach((id) => free(id, false));
    sound.crash(ids.length);
  }

  /** Throw a ball from the camera towards a point on the screen. */
  throwBall(ray) {
    if (this.#home) return;
    const radius = 0.95;
    const colors = Object.values(COLORS).filter((c) => !c.kind);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 28, 20), new THREE.MeshStandardMaterial({
      color: colors[Math.floor(Math.random() * colors.length)].hex, roughness: 0.25,
    }));
    mesh.castShadow = mesh.receiveShadow = true;
    const start = ray.origin.clone().addScaledVector(ray.direction, 9).add(new THREE.Vector3(0, -1.2, 0));
    // Aim at what the ray meets, or far along it, and lead a little for the fall.
    const hit = this.world.raycast([ray.origin.x + HALF, ray.origin.y, ray.origin.z + HALF], ray.direction.toArray());
    const goal = hit ? new THREE.Vector3(hit.point[0] - HALF, hit.point[1], hit.point[2] - HALF) : ray.origin.clone().addScaledVector(ray.direction, 60);
    const speed = 58;
    const time = goal.distanceTo(start) / speed;
    const velocity = goal.sub(start).divideScalar(Math.max(time, 0.05));
    velocity.y += 15 * time;
    const body = new CANNON.Body({ mass: 9, shape: new CANNON.Sphere(radius), linearDamping: 0.12, angularDamping: 0.3, sleepSpeedLimit: 0.6 });
    body.position.set(start.x, start.y, start.z);
    body.velocity.set(velocity.x, velocity.y, velocity.z);
    body.addEventListener('collide', (e) => {
      const speedNow = Math.abs(e.contact.getImpactVelocityAlongNormal());
      if (speedNow > 6) this.#queue.push({ body, other: e.body, speed: speedNow });
    });
    this.sim.addBody(body);
    this.group.add(mesh);
    this.balls.push({ mesh, body });
    if (this.balls.length > MAX_BALLS) {
      const old = this.balls.shift();
      this.sim.removeBody(old.body);
      this.group.remove(old.mesh);
    }
    sound.throwIt();
  }

  // Balls break off the bricks around the point they hit.
  #impacts() {
    for (const { body, other, speed } of this.#queue.splice(0)) {
      const target = [...this.bodies.values()].find((i) => i.body === other && !i.loose);
      if (!target) continue;
      const reach = 1.4 + Math.min(speed, 60) * 0.028;
      const near = [...this.bodies].filter(([, i]) => !i.loose && i.body.position.distanceTo(body.position) < reach + 0.9).map(([id]) => id);
      const push = body.velocity.scale(0.35);
      push.y = Math.max(push.y, 3);
      this.#knock(near.length ? near : [target.brick.id], push, 9);
      this.stage.fx.puff([body.position.x, body.position.y, body.position.z], [0, 3, 0], { count: 14, spread: 16, size: 0.16, life: 0.7, fall: 20, from: '#ffffff', to: '#ffd23c' });
    }
  }

  /** Blow everything up, vehicles too. */
  boom() {
    if (this.#home) return;
    this.#park();
    this.vehicles = [];
    const ids = [...this.bodies.keys()].filter((id) => !this.bodies.get(id).loose);
    if (!ids.length) return;
    const middle = ids.reduce((a, id) => a.vadd(this.bodies.get(id).body.position), new CANNON.Vec3()).scale(1 / ids.length);
    this.#knock(ids, new CANNON.Vec3(0, 6, 0), 26);
    for (const id of ids) {
      const { body } = this.bodies.get(id);
      const away = body.position.vsub(middle);
      const force = 24 / (1 + away.length() * 0.05);
      away.y = Math.abs(away.y) + 1.5;
      away.normalize();
      body.velocity.vadd(away.scale(force), body.velocity);
    }
    const at = [middle.x, middle.y, middle.z];
    this.stage.fx.puff(at, [0, 4, 0], { count: 90, spread: 32, size: 0.7, life: 0.7, bright: 1.6 });
    this.stage.fx.puff(at, [0, 5, 0], { count: 40, spread: 20, size: 1, life: 1.6, from: '#d8d3cb', to: '#8f8a84', grow: 1 });
    sound.boom();
  }

  get broken() { return [...this.bodies.values()].some((i) => i.loose); }

  /** Every brick flies back to its place. */
  putBack() {
    if (this.#home) return;
    this.#park();
    for (const { mesh } of this.balls.splice(0)) this.group.remove(mesh);
    this.#from = new Map(this.bricks.map((b) => {
      const m = this.#poses.get(b.id) ?? this.#rest(b);
      const at = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
      m.decompose(at.p, at.q, new THREE.Vector3());
      return [b.id, at];
    }));
    this.#home = 1.5;
    sound.rewind();
  }

  #flyHome(dt) {
    this.#home = Math.max(0, this.#home - dt);
    const done = 1.5 - this.#home;
    const one = new THREE.Vector3(1, 1, 1);
    const { top } = this.bricks.reduce((a, b) => ({ top: Math.max(a.top, b.y) }), { top: 1 });
    for (const b of this.bricks) {
      // Low bricks land first, so the model seems to rebuild itself.
      const t = THREE.MathUtils.smootherstep(done, (b.y / top) * 0.7, (b.y / top) * 0.7 + 0.8);
      const from = this.#from.get(b.id);
      const p = from.p.clone().lerp(partPosition(b), t);
      p.y += Math.sin(t * Math.PI) * 3;
      const q = from.q.clone().slerp(new THREE.Quaternion().setFromAxisAngle(UP, b.rot * Math.PI / 2), t);
      this.#poses.set(b.id, new THREE.Matrix4().compose(p, q, one));
    }
    if (this.#home) return;
    this.#poses.clear();
    this.#spins.clear();
    this.#build();
    sound.snap(12);
  }

  // ---- every frame -----------------------------------------------------------------------

  update(dt) {
    let busy = false;
    if (this.#home) { this.#flyHome(dt); busy = true; } else {
      if (this.active) busy = this.#steer(this.active, dt);
      const awake = [...this.bodies.values()].some((i) => i.loose && i.body.sleepState !== CANNON.Body.SLEEPING)
        || this.balls.some((b) => b.body.sleepState !== CANNON.Body.SLEEPING);
      if (awake) {
        // Fixed steps keep the physics steady when the picture is slow.
        this.#left = Math.min(this.#left + dt, 0.05);
        while (this.#left >= 1 / 60) { this.sim.step(1 / 60); this.#left -= 1 / 60; this.#impacts(); }
        for (const [id, { body, brick, loose }] of this.bodies) {
          if (!loose) continue;
          const m = new THREE.Matrix4().compose(
            new THREE.Vector3().copy(body.position), new THREE.Quaternion().copy(body.quaternion), new THREE.Vector3(1, 1, 1),
          );
          this.#poses.set(id, m.multiply(new THREE.Matrix4().makeTranslation(0, -(PARTS[brick.type].h * PLATE) / 2, 0)));
        }
        for (const { mesh, body } of this.balls) {
          mesh.position.copy(body.position);
          mesh.quaternion.copy(body.quaternion);
        }
        busy = true;
      }
    }
    this.#follow(dt);
    sound.hum(this.active && busy ? Math.min(1, (Math.abs(this.active.speed) + Math.abs(this.active.climb)) / 24 + this.active.power * 0.3) : 0, this.active?.kind);
    if (busy) this.stage.repose();
    return busy;
  }

  #follow(dt) {
    const v = this.active;
    const { rig } = this.stage;
    if (!v) return;
    rig.goal.x = v.at.x;
    rig.goal.y = v.at.y + v.half.y;
    rig.goal.z = v.at.z;
    this.stage.focus.set(v.at.x, 0, v.at.z);
    // Swing round behind while moving forwards, unless the player is looking around.
    if (v.speed > 3 && performance.now() - rig.touched > 1500) {
      const behind = v.yaw + v.heading + Math.PI;
      const gap = Math.atan2(Math.sin(behind - rig.goal.theta), Math.cos(behind - rig.goal.theta));
      rig.goal.theta += gap * (1 - Math.exp(-dt * 1.5));
    }
  }

  stop() {
    this.stage.scene.remove(this.group);
    this.stage.poses = null;
    this.stage.spins = null;
    this.stage.focus.set(0, 0, 0);
    this.stage.fx.clear();
    sound.hum(0);
  }
}
