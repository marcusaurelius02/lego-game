// Fire, smoke, sparks and dust: one pool of small glowing balls.
import * as THREE from 'three';

const MAX = 420;

export class Particles {
  #live = [];
  #matrix = new THREE.Matrix4();
  #color = new THREE.Color();

  constructor(scene) {
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), MAX);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.setColorAt(0, this.#color);
    scene.add(this.mesh);
  }

  /** `at` and `push` are [x, y, z]; `spread` is how randomly they scatter. */
  puff(at, push, { count = 1, spread = 1, size = 0.25, life = 0.6, from = '#fff2b0', to = '#ff5a1f', fall = 0, grow = 0, bright = 1 } = {}) {
    const r = () => (Math.random() - 0.5) * spread;
    for (let i = 0; i < count && this.#live.length < MAX; i++) {
      this.#live.push({
        p: [at[0] + r() * 0.2, at[1] + r() * 0.2, at[2] + r() * 0.2], v: [push[0] + r(), push[1] + r(), push[2] + r()],
        age: 0, life: life * (0.6 + Math.random() * 0.7), size: size * (0.6 + Math.random() * 0.8), fall, grow, bright,
        from: new THREE.Color(from), to: new THREE.Color(to),
      });
    }
  }

  clear() { this.#live = []; this.mesh.count = 0; }

  update(dt, floor = -0.36) {
    if (!this.#live.length) return false;
    this.#live = this.#live.filter((q) => (q.age += dt) < q.life);
    this.#live.forEach((q, i) => {
      q.v[1] -= q.fall * dt;
      for (let a = 0; a < 3; a++) q.p[a] += q.v[a] * dt;
      if (q.p[1] < floor + 0.05) { q.p[1] = floor + 0.05; q.v[1] *= -0.3; q.v[0] *= 0.9; q.v[2] *= 0.9; }
      const t = q.age / q.life;
      const s = q.size * (1 + q.grow * t) * (1 - t ** 3);
      this.mesh.setMatrixAt(i, this.#matrix.makeScale(s, s, s).setPosition(...q.p));
      this.mesh.setColorAt(i, this.#color.lerpColors(q.from, q.to, t).multiplyScalar(q.bright));
    });
    this.mesh.count = this.#live.length;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
    return true;
  }
}
