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
import { COLORS, PARTS, PLATE, footprint } from './parts.js';
import { SIZE } from './world.js';
import { partGeometry, studGeometry } from './geometry.js';
import { woodTexture } from './wood.js';

const HALF = SIZE / 2;
const REFINE = 64; // frames averaged once the picture is still
const DROP_MS = 130;

export const solidMaterial = () => new THREE.MeshStandardMaterial({ roughness: 0.2, envMapIntensity: 1 });
export const clearMaterial = () => new THREE.MeshStandardMaterial({
  roughness: 0.06, transparent: true, opacity: 0.5, envMapIntensity: 1.6,
});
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

export class Stage {
  #dirty = true;
  #samples = 0;
  #batches = new Map(); // "type|solid" -> InstancedMesh
  #drops = new Map(); // brick id -> start time
  #slow = 0;
  #last = 0;
  quality = 2;
  onFrame = () => false; // called each frame; return true to keep drawing

  constructor(canvas, rig) {
    this.rig = rig;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color('#d9c7ae');
    scene.fog = new THREE.Fog('#d9c7ae', 60, 150);
    scene.environment = environment(this.renderer);
    scene.environmentIntensity = 0.34;

    this.sun = this.#light('#fff1dc', 2.7, [-19, 25, 9]);
    this.sky = this.#light('#e6f0ff', 1.05, [10, 34, 8]);
    this.#table();

    this.materials = { solid: solidMaterial(), clear: clearMaterial(), trim: trimMaterial() };
    this.held = new THREE.Group();
    this.ghosts = new THREE.Group();
    scene.add(this.held, this.ghosts);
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
    this.scene.add(light);
    return light;
  }

  #table() {
    const wood = woodTexture();
    wood.anisotropy = 8;
    const table = new THREE.Mesh(
      new THREE.PlaneGeometry(320, 320).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: wood, roughness: 0.5, envMapIntensity: 0.6 }),
    );
    table.position.y = -0.36;
    table.receiveShadow = true;

    const plastic = new THREE.MeshStandardMaterial({ color: '#2f8f46', roughness: 0.3 });
    const base = new THREE.Mesh(new RoundedBoxGeometry(SIZE, 0.36, SIZE, 3, 0.12).translate(0, -0.18, 0), plastic);
    base.castShadow = base.receiveShadow = true;
    const studs = new THREE.InstancedMesh(studGeometry(16), plastic, SIZE * SIZE);
    const m = new THREE.Matrix4();
    for (let i = 0; i < SIZE * SIZE; i++) {
      studs.setMatrixAt(i, m.makeTranslation((i % SIZE) + 0.5 - HALF, 0, Math.floor(i / SIZE) + 0.5 - HALF));
    }
    studs.castShadow = studs.receiveShadow = true;
    this.scene.add(table, base, studs);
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

  #fill() {
    const now = performance.now();
    const groups = new Map();
    for (const b of this.bricks ?? []) {
      const k = `${b.type}|${COLORS[b.color].clear ? 'clear' : 'solid'}`;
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
        color.set(COLORS[b.color].hex);
        const mark = this.tint(b);
        if (mark) color.lerp(new THREE.Color(mark.color), mark.amount);
        for (const mesh of batch) mesh.setMatrixAt(i, obj.matrix);
        batch[0].setColorAt(i, color);
      });
      for (const mesh of batch) {
        mesh.count = list.length;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    }
    this.draw();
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
      const look = COLORS[b.color];
      const material = look.clear ? clearMaterial() : solidMaterial();
      material.color.set(look.hex);
      const meshes = [new THREE.Mesh(body, material)];
      if (trim) meshes.push(new THREE.Mesh(trim, trimMaterial()));
      for (const mesh of meshes) {
        partPosition(b, mesh.position).sub(from);
        mesh.rotation.y = b.rot * Math.PI / 2;
        mesh.castShadow = opacity === 1;
        mesh.receiveShadow = true;
        if (opacity < 1) Object.assign(mesh.material, { transparent: true, opacity, depthWrite: false });
        group.add(mesh);
      }
      if (glow) {
        // An empty spot in a guide: pale, lit from within, with a crisp outline.
        material.color.lerp(new THREE.Color('#ffffff'), 0.35);
        material.emissive.set('#fff3b0');
        material.emissiveIntensity = 0.5;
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
    const spread = (light, u, v, disc) => {
      const { home } = light.userData;
      if (n === 0) return light.position.copy(home);
      const r = Math.sqrt(u);
      const a = v * Math.PI * 2;
      if (disc) light.position.set(home.x + Math.cos(a) * r * disc, home.y, home.z + Math.sin(a) * r * disc);
      // The sky light comes from the whole dome, weighted towards straight up.
      else light.position.set(Math.cos(a) * r, Math.sqrt(1 - u * 0.94), Math.sin(a) * r).multiplyScalar(38);
      return light.position;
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
