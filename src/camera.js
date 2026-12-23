// An orbit camera with soft follow-through. It never goes under the table.
import * as THREE from 'three';

const LIMITS = { phi: [0.12, 1.5], radius: [7, 75] };
const HOME = { theta: 0.62, phi: 1.02, radius: 34 };

export class CameraRig {
  camera = new THREE.PerspectiveCamera(32, 1, 0.5, 300);
  goal = { ...HOME, x: 0, y: 1, z: 0 };
  now = { ...HOME, x: 0, y: 1, z: 0 };

  touched = -Infinity; // when the player last turned the camera

  orbit(dx, dy) {
    this.touched = performance.now();
    this.goal.theta -= dx;
    this.goal.phi = THREE.MathUtils.clamp(this.goal.phi - dy, ...LIMITS.phi);
  }

  zoom(factor) {
    this.goal.radius = THREE.MathUtils.clamp(this.goal.radius * factor, ...LIMITS.radius);
  }

  pan(dx, dy) {
    const k = this.goal.radius * 0.0011;
    const { theta } = this.goal;
    const move = (v, d) => THREE.MathUtils.clamp(v + d, -16, 16);
    this.goal.x = move(this.goal.x, (-dx * Math.cos(theta) - dy * Math.sin(theta)) * k);
    this.goal.z = move(this.goal.z, (dx * Math.sin(theta) - dy * Math.cos(theta)) * k);
  }

  /** Look at a box of bricks: centre x, y, z and overall size, in studs. */
  frame({ x, y, z, size }, angles = HOME) {
    const radius = THREE.MathUtils.clamp(size * 2 + 10, 16, 60);
    // Take the short way round instead of unwinding every spin so far.
    const lap = Math.PI * 2;
    const theta = angles.theta + Math.round((this.goal.theta - angles.theta) / lap) * lap;
    Object.assign(this.goal, { theta, phi: angles.phi, radius, x, y, z });
  }

  jump() { Object.assign(this.now, this.goal); }

  /** Ease towards the goal. Returns true while still moving. */
  update(dt) {
    let moving = false;
    const k = 1 - Math.exp(-dt * 13);
    for (const p of Object.keys(this.goal)) {
      const gap = this.goal[p] - this.now[p];
      if (Math.abs(gap) > (p === 'radius' ? 0.01 : 0.0008)) { this.now[p] += gap * k; moving = true; } else this.now[p] = this.goal[p];
    }
    const { theta, phi, radius, x, y, z } = this.now;
    this.camera.position.set(
      x + radius * Math.sin(phi) * Math.sin(theta),
      Math.max(0.6, y + radius * Math.cos(phi)),
      z + radius * Math.sin(phi) * Math.cos(theta),
    );
    this.camera.lookAt(x, y, z);
    this.camera.updateMatrixWorld();
    return moving;
  }
}
