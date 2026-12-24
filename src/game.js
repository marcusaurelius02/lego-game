// Turns mouse, touch and keyboard input into building. The page around it
// listens to `onChange` and draws the buttons.
import * as THREE from 'three';
import { PARTS, PLATE, footprint, reflect } from './parts.js';
import { World, SIZE, moveTo, turnGroup } from './world.js';
import { partPosition } from './stage.js';
import { Play } from './play.js';
import { CHALLENGES, facts, makeBox } from './challenges.js';
import { WORLDS } from './worlds.js';
import * as store from './store.js';
import * as sound from './sound.js';

const HOVER = 0.5; // how high a held brick floats above its spot
const DRAG_PX = 5;
const GUIDE_SNAP_PX = 80;
const HALF = SIZE / 2;

const STARTER = [
  ['b4x2', 10, 0, 18, 0, 'red'], ['b4x2', 12, 3, 18, 0, 'yellow'], ['b2x2', 12, 6, 18, 0, 'blue'],
];

const strip = ({ id, ...brick }) => brick;

export class Game {
  free = new World();
  world = this.free;
  tool = 'build'; // build | paint | remove
  color = 'red';
  held = null; // { bricks, source: 'tray' | 'table', home, before }
  guide = null; // { model, how: 'screen' | 'real', step, todo }
  onChange = () => {};
  onGuideDone = () => {};
  onHint = () => {};
  onChallengeDone = () => {};

  play = null; // the running Play, while models are alive
  mirror = false;
  scenery = 'room';
  challenge = null; // the mission being tried
  box = null; // mystery box: { type: { color, count } }

  #undo = [];
  #redo = [];
  #press = null;
  #hover = new Set();
  #pointer = null; // last mouse position over the table
  #spot = null;
  #goal = new THREE.Vector3();
  #turned = 0;
  #ray = new THREE.Raycaster();

  constructor(stage) {
    this.stage = stage;
    this.canvas = stage.renderer.domElement;
    this.free.load(store.read('free') ?? STARTER);
    this.setScenery(store.read('scenery') ?? 'room');
    const saved = store.read('challenge');
    this.challenge = CHALLENGES.find((c) => c.id === saved?.id) ?? (saved?.name ? saved : null);
    this.box = store.read('box');
    stage.onFrame = (dt, t) => this.#animate(dt, t);
    this.#listen();
    this.refresh();
  }

  // ---- saving -------------------------------------------------------------

  #store() {
    store.write('free', this.free.save());
  }

  setScenery(id) {
    this.scenery = Object.hasOwn(WORLDS, id) ? id : 'room';
    store.write('scenery', this.scenery);
    this.stage.setWorld(this.scenery);
    this.onChange();
  }

  /** Keep a copy of the table under a name. Returns false if storage is full or off. */
  saveAs(name) {
    const list = store.read('gallery') ?? [];
    list.unshift({ id: Date.now().toString(36), name, scenery: this.scenery, bricks: this.free.save() });
    return store.write('gallery', list);
  }

  /** Replace the table with saved bricks. Undo brings the old table back. */
  open(bricks, scenery) {
    this.stopPlay();
    this.leaveGuide();
    this.putAway();
    const before = this.free.save();
    this.free.load(bricks);
    if (before.length) this.#commit(before);
    else this.#store();
    if (scenery) this.setScenery(scenery);
    this.setBox(null);
    this.lookAtBuild();
  }

  // ---- history --------------------------------------------------------------

  get canUndo() { return !this.guide && !this.play && this.#undo.length > 0; }
  get canRedo() { return !this.guide && !this.play && this.#redo.length > 0; }

  #commit(before) {
    this.#undo.push(before);
    if (this.#undo.length > 200) this.#undo.shift();
    this.#redo = [];
    this.#store();
  }

  undo() { this.#travel(this.#undo, this.#redo); }
  redo() { this.#travel(this.#redo, this.#undo); }

  #travel(from, to) {
    if (this.guide || this.play) return;
    if (this.held) return this.putAway(); // the first undo lets go of what is held
    if (!from.length) return;
    to.push(this.free.save());
    this.free.load(from.pop());
    this.#store();
    sound.lift();
    this.refresh();
  }

  clearTable() {
    if (this.play) return;
    this.putAway();
    if (!this.free.bricks.size) return;
    const before = this.free.save();
    this.free.clear();
    this.#commit(before);
    sound.toss();
    this.refresh();
  }

  // ---- holding and placing ----------------------------------------------------

  /** Pick a new brick out of the tray. */
  take(type, color = this.color) {
    if (this.play) return;
    this.putAway();
    if (this.box && !this.guide && !this.leftInBox(type)) { sound.nope(); return; }
    this.tool = 'build';
    this.#hold({ bricks: [{ type, color, x: 0, y: 0, z: 0, rot: this.#turned % 4 }], source: 'tray' });
    sound.lift();
  }

  #hold(held) {
    this.held = held;
    this.#hover.clear();
    this.#rebuildHeld();
    this.#aim();
    // Start at the pointer instead of flying in from wherever it was last.
    this.stage.held.position.copy(this.#goal);
    this.refresh();
  }

  #lift(id) {
    const before = this.world.save();
    const bricks = this.world.liftedWith(id).map((i) => this.world.bricks.get(i));
    bricks.forEach((b) => this.world.remove(b.id));
    sound.lift();
    this.#hold({ bricks, source: 'table', before });
  }

  #rebuildHeld() {
    this.stage.fillGroup(this.stage.held, this.held?.bricks ?? []);
    this.stage.fillGroup(this.stage.ghosts, []);
    if (this.held && !this.guide) this.stage.fillGroup(this.stage.ghosts, this.held.bricks, { opacity: 0.38 });
    this.stage.fillGroup(this.stage.twin, []);
    this.stage.held.rotation.y = 0;
  }

  /** Let go: new bricks go back in the box, moved bricks go back where they were. */
  putAway() {
    const { held } = this;
    if (!held) return;
    if (held.source === 'table') held.bricks.forEach((b) => this.world.add(b));
    this.#drop();
  }

  /** Throw away what is held. */
  discard() {
    const { held } = this;
    if (!held) return;
    if (held.source === 'table') this.#commit(held.before);
    sound.toss();
    this.#drop();
  }

  #drop() {
    this.held = null;
    this.#spot = null;
    this.#rebuildHeld();
    this.refresh();
  }

  #place({ keep }) {
    const spot = this.#spot;
    if (!spot?.ok) { sound.nope(); return false; }
    if (this.guide) return this.#placeInGuide(spot);
    const before = this.held.before ?? this.world.save();
    const added = spot.bricks.map((b) => this.world.add(b));
    for (const b of this.#twins(spot.bricks)) if (this.world.canPlace([b])) added.push(this.world.add(b));
    added.forEach((b) => this.stage.drop(b.id));
    const [w, d] = footprint(added[0].type);
    sound.snap(w * d * added.length);
    this.#commit(before);
    const { type } = this.held.bricks[0];
    if (keep && this.held.source === 'tray' && (!this.box || this.leftInBox(type))) {
      this.held.bricks = this.held.bricks.map(strip);
      this.#aim();
      this.refresh();
    } else this.#drop();
    return true;
  }

  // The mirror images of bricks about to be placed.
  #twins(bricks) {
    if (!this.mirror || this.guide || this.held?.source !== 'tray') return [];
    return bricks.map(({ id, ...b }) => reflect(b, HALF)).sort((a, b) => a.y - b.y);
  }

  toggleMirror() {
    if (this.guide || this.play) return;
    this.mirror = !this.mirror;
    this.stage.mirrorLine.visible = this.mirror;
    sound.brush();
    if (this.held) this.#aim();
    this.refresh();
  }

  turn() {
    if (!this.held || this.guide) return;
    this.held.bricks = turnGroup(this.held.bricks);
    if (this.held.source === 'tray') this.#turned += 1;
    this.#rebuildHeld();
    this.stage.held.rotation.y = -Math.PI / 2;
    this.#aim();
    sound.brush();
  }

  setColor(color) {
    this.color = color;
    if (this.held && !this.guide) {
      this.held.bricks = this.held.bricks.map((b, i) => (i === 0 ? { ...b, color } : b));
      this.#rebuildHeld();
      this.#aim();
    }
    this.refresh();
  }

  setTool(tool) {
    this.putAway();
    this.tool = tool;
    this.refresh();
  }

  /** Pick up a copy of the brick under the pointer. */
  copy() {
    if (this.guide || this.held || this.play) return;
    const brick = this.world.bricks.get(this.#hit()?.id);
    if (!brick) return;
    this.#turned = brick.rot;
    this.color = brick.color;
    this.take(brick.type, brick.color);
  }

  /** Pick up a copy of the whole model under the pointer. */
  copyModel() {
    if (this.guide || this.held || this.play || this.box) return;
    const id = this.#hit()?.id;
    const model = this.world.structures().find((s) => s.some((b) => b.id === id));
    if (!model) return;
    this.tool = 'build';
    const bricks = model.map(strip).sort((a, b) => a.y - b.y);
    this.#hold({ bricks, source: 'tray', copy: true });
    sound.lift();
  }

  // ---- pointing -------------------------------------------------------------

  #hit() {
    if (!this.#pointer) return null;
    const { width, height } = this.canvas.getBoundingClientRect();
    const { x, y } = this.#pointer;
    this.#ray.setFromCamera(new THREE.Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), this.stage.rig.camera);
    const { origin: o, direction: d } = this.#ray.ray;
    return this.world.raycast([o.x + HALF, o.y, o.z + HALF], [d.x, d.y, d.z]);
  }

  // Work out where the held brick would go.
  #aim() {
    const { held, ghosts } = this.stage;
    const hit = this.held && this.#hit();
    held.visible = Boolean(hit);
    if (!this.guide) ghosts.visible = false;
    this.stage.twin.visible = false;
    this.stage.draw();
    if (!hit) { this.#spot = null; return; }

    if (this.guide) this.#spot = this.#aimInGuide();
    else this.#spot = this.world.findSpot(this.held.bricks, hit);

    if (this.#spot) partPosition(this.#spot.bricks[0], this.#goal);
    else this.#goal.set(hit.point[0] - HALF, hit.point[1], hit.point[2] - HALF);
    if (!this.guide) {
      ghosts.position.copy(this.#goal);
      ghosts.visible = this.#spot.ok;
      const twins = this.#spot.ok ? this.#twins(this.#spot.bricks) : [];
      if (twins.length) {
        const { twin } = this.stage;
        const [first] = twins;
        const look = twins.map((b) => [b.type, b.rot, b.color, b.x - first.x, b.y - first.y, b.z - first.z]).join();
        if (twin.userData.look !== look || !twin.children.length) {
          twin.userData.look = look;
          this.stage.fillGroup(twin, twins, { opacity: 0.45 });
        }
        partPosition(first, twin.position);
        twin.visible = true;
      }
    }
    this.#goal.y += this.#spot?.ok ? HOVER : HOVER * 2;
  }

  #animate(dt, t) {
    if (this.play) return this.play.update(dt);
    let busy = false;
    const { held, ghosts } = this.stage;
    if (held.visible) {
      const k = 1 - Math.exp(-dt * 26);
      if (held.position.distanceTo(this.#goal) > 0.004) { held.position.lerp(this.#goal, k); busy = true; }
      if (Math.abs(held.rotation.y) > 0.004) { held.rotation.y *= 1 - k; busy = true; }
    }
    // In a guide, the empty spots pulse for a few seconds, then rest.
    if (this.guide?.how === 'screen' && t < this.guide.pulseUntil) {
      const glow = 0.55 + Math.sin(t / 190) * 0.25;
      ghosts.children.forEach((m) => { if (m.isMesh) m.material.opacity = glow; });
      busy = true;
    }
    return busy;
  }

  #point(e) {
    const box = this.canvas.getBoundingClientRect();
    this.#pointer = { x: e.clientX - box.left, y: e.clientY - box.top };
  }

  #hoverAt() {
    const next = new Set();
    if (!this.held && !this.guide && !this.play) {
      const id = this.#hit()?.id;
      if (id != null) (this.tool === 'paint' ? [id] : this.world.liftedWith(id)).forEach((i) => next.add(i));
    }
    this.canvas.style.cursor = next.size ? 'pointer' : this.held ? 'none' : this.play ? 'crosshair' : 'grab';
    if (next.size === this.#hover.size && [...next].every((i) => this.#hover.has(i))) return;
    this.#hover = next;
    this.#paintBricks();
  }

  #listen() {
    const { canvas } = this;
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      if (this.#press) return this.#pinchStart(e);
      this.#point(e);
      const act = e.button === 0 && !e.shiftKey;
      const id = act && !this.held && !this.guide && !this.play && this.tool === 'build' ? this.#hit()?.id : null;
      this.#press = {
        pointer: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY,
        act, id, erase: e.button === 2 && !e.shiftKey, pan: e.shiftKey || e.button === 1, moved: false, carrying: false,
      };
      if (e.button === 1) e.preventDefault();
    });

    window.addEventListener('pointermove', (e) => {
      const p = this.#press;
      if (p?.pinch) return this.#pinchMove(e);
      const overTable = document.elementFromPoint(e.clientX, e.clientY) === canvas;
      if (overTable) this.#point(e);
      if (!p) {
        if (!overTable) this.#pointer = null;
        if (this.held) this.#aim();
        this.#hoverAt();
        return;
      }
      if (e.pointerId !== p.pointer) return;
      if (!p.moved && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > DRAG_PX) {
        p.moved = true;
        if (p.id != null) { this.#lift(p.id); p.carrying = true; }
      }
      if (p.carrying) {
        if (!overTable) this.#pointer = null;
        this.#aim();
      } else if (p.moved) {
        const dx = e.clientX - p.x;
        const dy = e.clientY - p.y;
        if (p.pan) this.stage.rig.pan(dx, dy);
        else this.stage.rig.orbit(dx * 0.0065, dy * 0.0055);
        this.stage.held.visible = false;
        if (!this.guide) this.stage.ghosts.visible = false;
        canvas.style.cursor = 'grabbing';
      }
      p.x = e.clientX;
      p.y = e.clientY;
    });

    const end = (e) => {
      const p = this.#press;
      if (!p || (!p.pinch && e.pointerId !== p.pointer)) return;
      this.#press = null;
      if (p.pinch) return;
      if (e.type === 'pointercancel') { this.putAway(); return; }
      const overTable = document.elementFromPoint(e.clientX, e.clientY) === canvas;
      if (overTable) this.#point(e);
      if (p.carrying) {
        if (p.fromTray && (!p.moved || !overTable)) {
          // A plain click on the tray: keep holding it. Dragged back: let go.
          if (p.moved) this.putAway();
        } else if (!overTable) this.discard();
        else {
          this.#aim();
          if (!this.#place({ keep: false })) this.putAway();
        }
      } else if (!p.moved && overTable) {
        if (p.act) this.#click();
        else if (p.erase) this.eraseAt();
      }
      if (this.held) this.#aim();
      this.#hoverAt();
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      // Mice, trackpads and pinches report very different amounts; even them out.
      const lines = e.deltaMode === 1 ? 16 : 1;
      const step = THREE.MathUtils.clamp(e.deltaY * lines * (e.ctrlKey ? 5 : 1), -120, 120);
      this.stage.rig.zoom(Math.exp(step * 0.0013));
    }, { passive: false });
  }

  /** A tray button was pressed; the brick follows until the button is released. */
  pressTray(e, type, color) {
    if (e.button !== 0) return;
    if (this.box && !this.guide && !this.leftInBox(type)) { sound.nope(); return; }
    e.target.releasePointerCapture?.(e.pointerId);
    this.#pointer = null;
    this.take(type, color);
    this.#press = {
      pointer: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY,
      fromTray: true, carrying: true, moved: false,
    };
  }

  #pinchStart(e) {
    const p = this.#press;
    if (p.fromTray || p.pinch || e.pointerType !== 'touch') return;
    if (p.carrying) this.putAway();
    this.#press = {
      pinch: true, pointer: p.pointer,
      at: { [p.pointer]: [p.x, p.y], [e.pointerId]: [e.clientX, e.clientY] },
    };
  }

  #pinchMove(e) {
    const { at } = this.#press;
    if (!(e.pointerId in at)) return;
    const measure = () => {
      const [a, b] = Object.values(at);
      return { gap: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
    };
    const was = measure();
    at[e.pointerId] = [e.clientX, e.clientY];
    const now = measure();
    this.stage.rig.zoom(was.gap / Math.max(now.gap, 1));
    this.stage.rig.pan(now.x - was.x, now.y - was.y);
  }

  #click() {
    if (this.play) {
      this.#hit(); // points the ray
      this.play.throwBall(this.#ray.ray);
      return;
    }
    if (this.held) {
      this.#aim();
      this.#place({ keep: true });
      return;
    }
    if (this.guide) return;
    const id = this.#hit()?.id;
    if (id == null) return;
    if (this.tool === 'build') return this.#lift(id);
    if (this.tool === 'remove') return this.removeAt();
    const brick = this.world.bricks.get(id);
    if (brick.color === this.color) return;
    const before = this.world.save();
    brick.color = this.color;
    this.#commit(before);
    sound.brush();
    this.refresh();
  }

  /** Throw away the held brick, or the one under the pointer. */
  removeAt() {
    if (this.play) return;
    if (this.guide) return this.putAway();
    if (this.held) return this.discard();
    this.#removeBrick(this.#hit()?.id);
  }

  /**
   * A right-click: remove the brick under the pointer, whatever tool is in use.
   * A new brick in the hand stays there, so building can go straight on.
   */
  eraseAt() {
    if (this.play) return;
    if (this.held?.source === 'table') return this.discard();
    const id = this.#hit()?.id;
    if (id == null) return this.putAway();
    if (this.guide) this.#takeBackInGuide(id);
    else this.#removeBrick(id);
  }

  #removeBrick(id) {
    if (id == null) return;
    const before = this.world.save();
    this.world.liftedWith(id).forEach((i) => this.world.remove(i));
    this.#commit(before);
    sound.toss();
    this.#hover.clear();
    this.refresh();
    this.#hoverAt();
  }

  // In a guide, a brick from this step goes back on the list. Finished steps stay.
  #takeBackInGuide(id) {
    const { guide } = this;
    if (guide.how !== 'screen') return;
    const mine = new Set(guide.model.steps[guide.step].bricks.map((b) => [b.x, b.y, b.z].join()));
    const bricks = this.world.liftedWith(id).map((i) => this.world.bricks.get(i));
    if (!bricks.every((b) => mine.has([b.x, b.y, b.z].join()))) { sound.nope(); return; }
    bricks.forEach((b) => this.world.remove(b.id));
    guide.todo.push(...bricks.map(strip));
    sound.toss();
    this.refresh();
  }

  // ---- step-by-step guides -----------------------------------------------------

  startGuide(model, how) {
    this.stopPlay();
    this.putAway();
    this.stage.setWorld(model.world);
    this.stage.mirrorLine.visible = false;
    this.tool = 'build';
    this.world = new World();
    this.guide = { model, how, step: 0, todo: [], pulseUntil: 0 };
    this.showStep(0);
  }

  leaveGuide() {
    if (!this.guide) return;
    this.held = null;
    this.guide = null;
    this.world = this.free;
    this.stage.setWorld(this.scenery);
    this.stage.mirrorLine.visible = this.mirror;
    this.#rebuildHeld();
    this.stage.ghosts.position.set(0, 0, 0);
    this.refresh();
    this.lookAtBuild();
  }

  showStep(index, { animate = true } = {}) {
    const { guide } = this;
    const { steps } = guide.model;
    this.held = null;
    this.#rebuildHeld();
    guide.step = THREE.MathUtils.clamp(index, 0, steps.length - 1);
    this.world.clear();
    steps.slice(0, guide.step).forEach((s) => s.bricks.forEach((b) => this.world.add(b)));
    guide.fresh = new Set();
    guide.todo = [...steps[guide.step].bricks];
    if (guide.how === 'real') {
      guide.todo.forEach((b, i) => {
        const { id } = this.world.add(b);
        guide.fresh.add(id);
        if (animate) { this.stage.drop(id); if (i < 4) sound.snap(4); }
      });
      guide.todo = [];
    }
    this.lookAtBuild();
    this.refresh();
  }

  /** Move on. In a screen build this clips in anything still missing. */
  nextStep() {
    const { guide } = this;
    if (guide.how === 'screen' && guide.todo.length) {
      this.held = null;
      this.#rebuildHeld();
      for (const b of guide.todo.splice(0)) this.stage.drop(this.world.add(b).id);
      sound.snap(6);
      return this.#stepBuilt();
    }
    if (guide.step === guide.model.steps.length - 1) return this.#finish();
    this.showStep(guide.step + 1);
  }

  #stepBuilt() {
    const { guide } = this;
    this.refresh();
    if (guide.step === guide.model.steps.length - 1) return this.#finish();
    const at = guide.step;
    // A short pause lets the last brick land before the view moves on.
    setTimeout(() => { if (this.guide === guide && guide.step === at && !guide.todo.length) this.showStep(at + 1); }, 450);
  }

  #finish() {
    this.guide.fresh = new Set();
    this.refresh();
    sound.cheer();
    this.onGuideDone(this.guide.model);
  }

  // The empty spot that matches the held brick and is closest to the pointer.
  #aimInGuide() {
    const [held] = this.held.bricks;
    const box = this.canvas.getBoundingClientRect();
    let best = null;
    for (const b of this.guide.todo) {
      if (b.type !== held.type || b.color !== held.color) continue;
      // Any part of the empty spot counts, so long bricks can be held by either end.
      const [w, d] = footprint(b.type, b.rot);
      const p = new THREE.Vector3();
      let gap = Infinity;
      for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) {
        p.set(b.x + i + 0.5 - HALF, b.y * PLATE + 0.6, b.z + k + 0.5 - HALF).project(this.stage.rig.camera);
        gap = Math.min(gap, Math.hypot((p.x + 1) / 2 * box.width - this.#pointer.x, (1 - p.y) / 2 * box.height - this.#pointer.y));
      }
      if (gap < GUIDE_SNAP_PX && (!best || gap < best.gap)) best = { gap, brick: b };
    }
    if (!best) return null;
    if (best.brick.rot !== held.rot) {
      this.held.bricks = [{ ...held, rot: best.brick.rot }];
      this.stage.fillGroup(this.stage.held, this.held.bricks);
    }
    return { ok: true, bricks: [best.brick], target: best.brick };
  }

  #placeInGuide({ target }) {
    const { guide } = this;
    guide.todo = guide.todo.filter((b) => b !== target);
    this.stage.drop(this.world.add(target).id);
    const [w, d] = footprint(target.type);
    sound.snap(w * d);
    const more = guide.todo.some((b) => b.type === target.type && b.color === target.color);
    if (!more) { this.held = null; this.#rebuildHeld(); }
    if (!guide.todo.length) this.#stepBuilt();
    else this.refresh();
    if (this.held) this.#aim();
    return true;
  }

  /** Add the finished model to the free-build table. False if there is no room. */
  keepModel() {
    return this.addModel(this.guide.model.steps.flatMap((s) => s.bricks));
  }

  /** Put the first part of a design on the table, to be finished any way you like. */
  headStart(model) {
    const steps = model.steps.slice(0, Math.ceil(model.steps.length * 0.45));
    return this.addModel(steps.flatMap((s) => s.bricks));
  }

  addModel(bricks) {
    this.setBox(null);
    // The example bricks a new player starts with are only in the way.
    const untouched = JSON.stringify(this.free.save()) === JSON.stringify(STARTER);
    const [first] = bricks;
    const spots = [];
    for (let x = 0; x < SIZE; x++) for (let z = 0; z < SIZE; z++) {
      spots.push({ x, z, y: 0, far: Math.hypot(x - first.x, z - first.z) });
    }
    spots.sort((a, b) => a.far - b.far);
    const clear = (s) => moveTo(bricks, s).every((b) => this.free.fits(b));
    // Leave a gap around it if there is room for one.
    const gap = [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]];
    const spot = spots.find((s) => gap.every(([x, z]) => clear({ ...s, x: s.x + x, z: s.z + z }))) ?? spots.find(clear);
    if (!spot) return false;
    const before = this.free.save();
    if (untouched) this.free.clear();
    moveTo(bricks, spot).forEach((b) => this.free.add(b));
    this.#commit(before);
    this.leaveGuide();
    this.refresh();
    this.lookAtBuild();
    return true;
  }

  // ---- play mode ------------------------------------------------------------------

  startPlay() {
    if (this.play) return;
    this.putAway();
    this.#hover.clear();
    this.stage.held.visible = this.stage.twin.visible = false;
    this.stage.ghosts.visible = false;
    this.stage.mirrorLine.visible = false;
    if (!this.guide) this.lookAtBuild();
    this.play = new Play(this.stage, this.world);
    this.onChange();
  }

  stopPlay() {
    if (!this.play) return;
    this.play.stop();
    this.play = null;
    this.stage.mirrorLine.visible = this.mirror && !this.guide;
    this.refresh();
    this.lookAtBuild();
  }

  // ---- challenges and mystery boxes ---------------------------------------------------

  setChallenge(challenge) {
    this.challenge = challenge;
    store.write('challenge', challenge && { id: challenge.id, name: challenge.name, text: challenge.text });
    this.onChange();
  }

  /** How the current challenge is going: [{ label, ok }]. An idea has no rules. */
  progress() {
    if (!this.challenge.check) return [];
    const bricks = [...this.free.bricks.values()];
    return this.challenge.check(facts(bricks, this.free.structures()), this.scenery);
  }

  setBox(box) {
    this.box = box;
    store.write('box', box);
    this.onChange();
  }

  openBox() {
    this.clearTable();
    this.setBox(makeBox());
    sound.cheer();
  }

  leftInBox(type) {
    const used = [...this.free.bricks.values()].filter((b) => b.type === type).length;
    return Math.max(0, (this.box[type]?.count ?? 0) - used);
  }

  // ---- drawing ---------------------------------------------------------------

  lookAtBuild() {
    if (this.play?.active) return;
    const { rig } = this.stage;
    if (this.guide) {
      const { model, step } = this.guide;
      const theta = { back: Math.PI - model.theta, right: -model.theta }[model.steps[step].view] ?? model.theta;
      const built = Math.max(this.world.top, ...this.guide.todo.map((b) => b.y + PARTS[b.type].h));
      rig.frame({ x: 0, z: 0, y: built * 0.19, size: Math.max(model.width, model.height * 0.4) * 0.8 }, { theta, phi: 1.05 });
      return;
    }
    let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const b of this.world.bricks.values()) {
      const [w, d] = footprint(b.type, b.rot);
      x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x + w);
      z0 = Math.min(z0, b.z); z1 = Math.max(z1, b.z + d);
    }
    if (x0 === Infinity) [x0, x1, z0, z1] = [8, 24, 8, 24];
    const tall = this.world.top * 0.4;
    rig.frame({
      x: (x0 + x1) / 2 - HALF, z: (z0 + z1) / 2 - HALF, y: tall * 0.42, size: Math.max(x1 - x0, z1 - z0, tall * 1.3),
    });
  }

  #paintBricks() {
    const { guide, tool } = this;
    const mark = tool === 'remove' ? { color: '#ff2a1a', amount: 0.65 } : { color: '#ffffff', amount: 0.28 };
    const faded = { color: '#cfd2d3', amount: 0.62 };
    this.stage.setBricks(this.world.bricks.values(), (b) => {
      if (guide) return guide.how === 'real' && guide.fresh.size && !guide.fresh.has(b.id) ? faded : null;
      return this.#hover.has(b.id) ? mark : null;
    });
  }

  refresh() {
    if (this.play) { this.onChange(); return; }
    for (const id of this.#hover) if (!this.world.bricks.has(id)) this.#hover.delete(id);
    this.#paintBricks();
    if (this.guide) {
      const { ghosts } = this.stage;
      const origin = new THREE.Vector3();
      const match = this.held?.bricks[0];
      const show = this.guide.todo.filter((b) => !match || (b.type === match.type && b.color === match.color));
      this.stage.fillGroup(ghosts, show, { opacity: 0.6, origin, glow: true });
      ghosts.position.copy(origin);
      ghosts.visible = true;
      this.guide.pulseUntil = performance.now() + 6000;
    }
    this.onChange();
  }
}
