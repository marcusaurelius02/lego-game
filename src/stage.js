// Everything you see on the table: lights, baseplate, bricks and the picture.
//
// To look realistic without a fast graphics card, the picture is drawn once
// per frame while things move, and refined while they are still: many frames
// with the lights nudged each time are averaged into soft shadows. After that
// drawing stops completely, so an idle game uses almost no battery.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { COLORS, PARTS, PLATE, footprint, kindOf } from './parts.js';
import { SIZE } from './world.js';
import { partGeometry, studGeometry } from './geometry.js';
import { groundMaterial, skyTexture } from './ground.js';
import { Particles } from './particles.js';
import { WORLDS } from './worlds.js';

const HALF = SIZE / 2;
const REFINE = 64; // frames averaged once the picture is still
const DROP_MS = 130;

const LAMPS = 4; // how many glowing bricks light up what is around them

export function material(kind) {
  if (kind === 'clear') return new THREE.MeshStandardMaterial({ roughness: 0.06, transparent: true, opacity: 0.5, envMapIntensity: 1.6 });
  if (kind === 'tint') return new THREE.MeshStandardMaterial({ roughness: 0.05, transparent: true, opacity: 0.64, envMapIntensity: 2 });
  if (kind === 'glow') return new THREE.MeshBasicMaterial();
  return new THREE.MeshStandardMaterial({ roughness: 0.2 });
}
/** Glowing colours are brighter than white paper, so they still shine by day. */
export const brickColor = (color, out = new THREE.Color()) =>
  out.set(COLORS[color].hex).multiplyScalar(kindOf(color) === 'glow' ? 1.7 : 1);
export const trimMaterial = () => new THREE.MeshStandardMaterial({ roughness: 0.42, vertexColors: true });

/** Where the centre of a part's base sits in the scene. */
export function partPosition({ type, x, y, z, rot }, out = new THREE.Vector3()) {
  const [w, d] = footprint(type, rot);
  return out.set(x + w / 2 - HALF, y * PLATE, z + d / 2 - HALF);
}

export function environment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const { texture } = pmrem.fromScene(new RoomEnvironment(), 0.03);
  pmrem.dispose();
  return texture;
}

// Turn a part's moving half about its own axle.
const axle = new THREE.Matrix4();
function spin(matrix, { axis, y }, angle) {
  matrix.multiply(axle.makeTranslation(0, y, 0));
  matrix.multiply(axis === 'x' ? axle.makeRotationX(angle) : axis === 'y' ? axle.makeRotationY(angle) : axle.makeRotationZ(angle));
  matrix.multiply(axle.makeTranslation(0, -y, 0));
}

export class Stage {
  #dirty = true;
  #samples = 0;
  #batches = new Map(); // "type|solid" -> InstancedMesh
  #drops = new Map(); // brick id -> start time
  #slow = 0;
  #last = 0;
  quality = 2;
  focus = new THREE.Vector3(); // what the shadows are centred on
  onFrame = () => false; // called each frame; return true to keep drawing

  constructor(canvas, rig) {
    this.rig = rig;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    const scene = this.scene = new THREE.Scene();
    scene.fog = new THREE.Fog('#d9c7ae', 60, 150);
    scene.environment = environment(this.renderer);

    this.sun = this.#light('#fff1dc', 2.7, [-19, 25, 9]);
    this.sky = this.#light('#e6f0ff', 1.05, [10, 34, 8]);
    this.lamps = Array.from({ length: LAMPS }, () => new THREE.PointLight('#ffffff', 0, 14, 1.6));
    scene.add(...this.lamps);
    this.#table();
    this.fx = new Particles(scene);
    this.setWorld('room');

    this.materials = { solid: material('solid'), clear: material('clear'), tint: material('tint'), glow: material('glow'), trim: trimMaterial() };
    this.held = new THREE.Group();
    this.ghosts = new THREE.Group();
    this.twin = new THREE.Group(); // mirror image of the ghost
    scene.add(this.held, this.ghosts, this.twin);
    this.#pipeline();
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    this.resize();
    requestAnimationFrame((t) => this.#tick(t));
  }

  #light(color, intensity, position) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.userData.home = new THREE.Vector3(...position);
    light.position.copy(light.userData.home);
    light.castShadow = true;
    light.shadow.mapSize.set(2048, 2048);
    Object.assign(light.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 95 });
    light.shadow.normalBias = 0.025;
    light.shadow.bias = -0.0004;
    this.scene.add(light, light.target);
    return light;
  }

  #table() {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(320, 320).rotateX(-Math.PI / 2));
    ground.position.y = -0.36;
    ground.receiveShadow = true;
    this.ground = ground;
    this.dome = new THREE.Mesh(
      new THREE.SphereGeometry(170, 48, 32),
      new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }),
    );
    const plastic = this.plate = new THREE.MeshStandardMaterial({ color: '#2f8f46', roughness: 0.3 });
    const base = new THREE.Mesh(new RoundedBoxGeometry(SIZE, 0.36, SIZE, 3, 0.12).translate(0, -0.18, 0), plastic);
    base.castShadow = base.receiveShadow = true;
    const studs = new THREE.InstancedMesh(studGeometry(16), plastic, SIZE * SIZE);
    const m = new THREE.Matrix4();
    for (let i = 0; i < SIZE * SIZE; i++) {
      studs.setMatrixAt(i, m.makeTranslation((i % SIZE) + 0.5 - HALF, 0, Math.floor(i / SIZE) + 0.5 - HALF));
    }
    studs.castShadow = studs.receiveShadow = true;
    // The line you see when mirror building is on.
    this.mirrorLine = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.3, SIZE), new THREE.MeshBasicMaterial({ color: '#fff7c9', transparent: true, opacity: 0.85 }),
    );
    this.mirrorLine.position.y = 0.1;
    this.mirrorLine.visible = false;
    this.scene.add(ground, this.dome, base, studs, this.mirrorLine);
  }

  setWorld(id) {
    const world = WORLDS[id] ?? WORLDS.room;
    this.world = world;
    this.ground.material = groundMaterial(world.ground);
    this.dome.material.map?.dispose();
    this.dome.material.map = skyTexture(world);
    this.dome.material.needsUpdate = true;
    this.scene.fog.color.set(world.sky[1]);
    this.plate.color.set(world.plate);
    this.sun.color.set(world.sun[0]);
    this.sun.intensity = world.sun[1];
    this.sky.color.set(world.fill[0]);
    this.sky.intensity = world.fill[1];
    this.scene.environmentIntensity = world.env;
    if (this.bricks) this.#fill();
    this.draw();
  }

  #pipeline() {
    const target = (samples) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples });
    this.frame = target(4);
    this.sum = target(0);
    this.sum.texture.minFilter = this.sum.texture.magFilter = THREE.NearestFilter;
    const vertexShader = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    // Averages frames: each new one is mixed in at 1/n.
    this.mix = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { map: { value: this.frame.texture }, weight: { value: 1 } },
      vertexShader,
      fragmentShader: `uniform sampler2D map; uniform float weight; varying vec2 vUv;
        void main() { gl_FragColor = vec4(min(texture2D(map, vUv).rgb, vec3(12.0)), weight); }`,
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    }));
    this.show = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { map: { value: this.sum.texture } },
      vertexShader,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv;
        void main() {
          vec2 c = vUv - 0.5;
          gl_FragColor = vec4(texture2D(map, vUv).rgb * (1.0 - dot(c, c) * 0.42), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      depthTest: false, depthWrite: false,
    }));
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.renderer.domElement.parentElement;
    if (!w || !h) return;
    const ratio = Math.min(window.devicePixelRatio || 1, [1, 1.25, 2][this.quality]);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.frame.setSize(size.x, size.y);
    this.sum.setSize(size.x, size.y);
    this.rig.camera.aspect = w / h;
    // Keep the whole table in view on narrow windows.
    this.rig.camera.fov = w / h < 1 ? 46 : 32;
    this.rig.camera.updateProjectionMatrix();
    this.draw();
  }

  /** Ask for the picture to be drawn again. */
  draw() { this.#dirty = true; }

  drop(id) { this.#drops.set(id, performance.now()); this.draw(); }

  /**
   * Show these bricks. `tint(brick)` may return { color, amount } to mix a
   * highlight into a brick.
   */
  setBricks(bricks, tint = () => null) {
    this.bricks = [...bricks];
    this.tint = tint;
    this.#fill();
  }

  /** Redraw the same bricks, after `poses` or `spins` changed. */
  repose() { this.#fill(); }

  #fill() {
    const now = performance.now();
    const groups = new Map();
    for (const b of this.bricks ?? []) {
      const k = `${b.type}|${kindOf(b.color)}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(b);
    }
    for (const [k, batch] of this.#batches) if (!groups.has(k)) batch.forEach((m) => { m.count = 0; });
    const obj = new THREE.Object3D();
    const color = new THREE.Color();
    for (const [k, list] of groups) {
      const batch = this.#batch(k, list.length);
      list.forEach((b, i) => {
        partPosition(b, obj.position);
        const t = this.#drops.has(b.id) ? Math.min(1, (now - this.#drops.get(b.id)) / DROP_MS) : 1;
        if (t < 1) obj.position.y += 0.55 * (1 - t * t);
        else this.#drops.delete(b.id);
        obj.rotation.y = b.rot * Math.PI / 2;
        obj.updateMatrix();
        const pose = this.poses?.get(b.id);
        if (pose) obj.matrix.copy(pose);
        brickColor(b.color, color);
        const mark = this.tint(b);
        if (mark) color.lerp(new THREE.Color(mark.color), mark.amount);
        batch[0].setMatrixAt(i, obj.matrix);
        batch[0].setColorAt(i, color);
        if (batch[1]) {
          const angle = this.spins?.get(b.id);
          if (angle) spin(obj.matrix, PARTS[b.type].spin, angle);
          batch[1].setMatrixAt(i, obj.matrix);
        }
      });
      for (const mesh of batch) {
        mesh.count = list.length;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    }
    this.#lightUp();
    this.draw();
  }

  // Let a few glowing bricks, spread out, light their surroundings.
  #lightUp() {
    const chosen = [];
    const add = (b, color, ahead) => {
      if (chosen.length === LAMPS) return;
      const m = this.poses?.get(b.id)
        ?? new THREE.Matrix4().makeRotationY(b.rot * Math.PI / 2).setPosition(partPosition(b));
      const h = PARTS[b.type].h * PLATE;
      const at = new THREE.Vector3(0, ahead ? h / 2 : h + 0.4, ahead).applyMatrix4(m);
      if (chosen.every((c) => c.at.distanceTo(at) > 5)) chosen.push({ at, color });
    };
    const all = this.bricks ?? [];
    // Car lights shine forwards, and only make a difference in the dark.
    if (this.world.dark) for (const b of all) if (PARTS[b.type].light) add(b, PARTS[b.type].light, 2.8);
    for (const b of all) if (kindOf(b.color) === 'glow') add(b, COLORS[b.color].hex, 0);
    this.lamps.forEach((lamp, i) => {
      lamp.intensity = chosen[i] ? (this.world.dark ? 34 : 8) : 0;
      if (chosen[i]) { lamp.position.copy(chosen[i].at); lamp.color.set(chosen[i].color); }
    });
  }

  #batch(k, count) {
    const old = this.#batches.get(k);
    if (old && old[0].instanceMatrix.count >= count) return old;
    old?.forEach((m) => { this.scene.remove(m); m.dispose(); });
    const [type, kind] = k.split('|');
    const { body, trim } = partGeometry(type);
    const room = Math.max(16, count * 2);
    const make = (geometry, material) => {
      const mesh = new THREE.InstancedMesh(geometry, material, room);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false; // its bounds change whenever bricks move
      this.scene.add(mesh);
      return mesh;
    };
    const batch = [make(body, this.materials[kind])];
    if (trim) batch.push(make(trim, this.materials.trim));
    this.#batches.set(k, batch);
    return batch;
  }

  /** Fill a group with stand-alone meshes, placed relative to the first brick. */
  fillGroup(group, bricks, { opacity = 1, origin = null, glow = false } = {}) {
    group.traverse((m) => {
      m.material?.dispose();
      if (m.isLineSegments) m.geometry.dispose(); // part shapes are shared, outlines are not
    });
    group.clear();
    if (!bricks.length) return this.draw();
    const from = origin ?? partPosition(bricks[0]);
    for (const b of bricks) {
      const { body, trim } = partGeometry(b.type);
      const paint = material(glow ? 'solid' : kindOf(b.color));
      brickColor(b.color, paint.color);
      const meshes = [new THREE.Mesh(body, paint)];
      if (trim) meshes.push(new THREE.Mesh(trim, trimMaterial()));
      for (const mesh of meshes) {
        partPosition(b, mesh.position).sub(from);
        mesh.rotation.y = b.rot * Math.PI / 2;
        mesh.castShadow = opacity === 1;
        mesh.receiveShadow = true;
        if (opacity < 1) Object.assign(mesh.material, { transparent: true, opacity: opacity * mesh.material.opacity, depthWrite: false });
        group.add(mesh);
      }
      if (glow) {
        // An empty spot in a guide: pale, lit from within, with a crisp outline.
        paint.color.lerp(new THREE.Color('#ffffff'), 0.35);
        paint.emissive.set('#fff3b0');
        paint.emissiveIntensity = 0.5;
        const [w, d] = [PARTS[b.type].w, PARTS[b.type].d];
        const h = PARTS[b.type].h * PLATE;
        const box = new THREE.BoxGeometry(w + 0.04, h + 0.04, d + 0.04).translate(0, h / 2, 0);
        const outline = new THREE.LineSegments(new THREE.EdgesGeometry(box), new THREE.LineBasicMaterial({ color: '#fffbe6' }));
        box.dispose();
        outline.position.copy(meshes[0].position);
        outline.rotation.copy(meshes[0].rotation);
        group.add(outline);
      }
    }
    this.draw();
  }

  /** Average frames up to the full count right now, for photos. */
  finish(frames = REFINE) {
    if (this.#dirty) this.#samples = 0;
    this.#dirty = false;
    while (this.#samples < frames) this.#sample();
    this.#present();
  }

  photo() {
    const held = this.held.visible;
    this.held.visible = false;
    if (held) this.draw();
    this.finish();
    const url = this.renderer.domElement.toDataURL('image/png');
    this.held.visible = held;
    this.draw();
    return url;
  }

  #sample() {
    const n = this.#samples++;
    const { camera } = this.rig;
    const { width, height } = this.frame;
    const { focus } = this;
    const spread = (light, u, v, disc) => {
      const { home } = light.userData;
      light.target.position.copy(focus);
      if (n === 0) return light.position.copy(home).add(focus);
      const r = Math.sqrt(u);
      const a = v * Math.PI * 2;
      if (disc) light.position.set(home.x + Math.cos(a) * r * disc, home.y, home.z + Math.sin(a) * r * disc);
      // The sky light comes from the whole dome, weighted towards straight up.
      else light.position.set(Math.cos(a) * r, Math.sqrt(1 - u * 0.94), Math.sin(a) * r).multiplyScalar(38);
      return light.position.add(focus);
    };
    // A low-discrepancy sequence covers the lights evenly with few frames.
    const h = (k) => (0.5 + n * k) % 1;
    spread(this.sun, h(0.7548776662), h(0.5698402910), 2.4);
    spread(this.sky, h(0.8191725134), h(0.6710436067), 0);
    if (n > 0) camera.setViewOffset(width, height, h(0.7548776662) - 0.5, h(0.5698402910) - 0.5, width, height);
    this.renderer.setRenderTarget(this.frame);
    this.renderer.render(this.scene, camera);
    if (n > 0) camera.clearViewOffset();

    this.mix.material.uniforms.weight.value = 1 / (n + 1);
    this.renderer.autoClear = false;
    this.renderer.setRenderTarget(this.sum);
    this.mix.render(this.renderer);
    this.renderer.autoClear = true;
  }

  #present() {
    this.renderer.setRenderTarget(null);
    this.show.render(this.renderer);
  }

  #tick(t) {
    requestAnimationFrame((next) => this.#tick(next));
    const gap = t - this.#last;
    const dt = Math.min(0.05, gap / 1000);
    this.#last = t;
    if (this.paused) return;
    if (this.rig.update(dt)) this.#dirty = true;
    if (this.onFrame(dt, t)) this.#dirty = true;
    if (this.fx.update(dt)) this.#dirty = true;
    if (this.#drops.size) this.#fill();
    if (this.#dirty) {
      this.#dirty = false;
      this.#samples = 0;
      this.#watchSpeed(gap);
    } else if (this.#samples >= REFINE || this.quality === 0) return;
    this.#sample();
    this.#present();
  }

  // Step the detail down if this computer cannot keep movement smooth.
  #watchSpeed(gap) {
    if (gap > 250) return; // the first frame after a rest says nothing about speed
    this.#slow = gap > 34 ? this.#slow + 1 : Math.max(0, this.#slow - 0.5);
    if (this.#slow < 24 || this.quality === 0) return;
    this.#slow = 0;
    this.quality -= 1;
    if (this.quality === 0) this.sky.castShadow = false;
    this.resize();
  }
}
