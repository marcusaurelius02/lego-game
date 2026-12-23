// Small pictures of parts and models for the tray, drawn from the same 3D shapes.
import * as THREE from 'three';
import { COLORS, PARTS, PLATE, footprint } from './parts.js';
import { partGeometry } from './geometry.js';
import { clearMaterial, environment, partPosition, solidMaterial, trimMaterial } from './stage.js';

let studio;
const cache = new Map();

function open() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.environment = environment(renderer);
  scene.environmentIntensity = 0.55;
  const sun = new THREE.DirectionalLight('#fff6ea', 2.6);
  sun.position.set(3, 8, 6);
  const fill = new THREE.DirectionalLight('#ffffff', 0.5);
  fill.position.set(-6, 3, 4);
  scene.add(sun, fill);
  return { renderer, scene, camera: new THREE.PerspectiveCamera(18, 1, 0.1, 400) };
}

/** A picture of some bricks, as an image URL. */
export function picture(bricks, { width = 176, height = 132, theta = 0.55, phi = 1.0, fit = 0 } = {}) {
  const id = JSON.stringify([bricks, width, height, theta, phi]);
  if (cache.has(id)) return cache.get(id);
  studio ??= open();
  const { renderer, scene, camera } = studio;
  const group = new THREE.Group();
  const bounds = new THREE.Box3();
  for (const b of bricks) {
    const { body, trim } = partGeometry(b.type);
    const look = COLORS[b.color];
    const material = look.clear ? clearMaterial() : solidMaterial();
    material.color.set(look.hex);
    const position = partPosition(b);
    for (const mesh of [new THREE.Mesh(body, material), trim && new THREE.Mesh(trim, trimMaterial())]) {
      if (!mesh) continue;
      mesh.position.copy(position);
      mesh.rotation.y = b.rot * Math.PI / 2;
      group.add(mesh);
    }
    const [w, d] = footprint(b.type, b.rot);
    bounds.expandByPoint(position.clone().add(new THREE.Vector3(-w / 2, 0, -d / 2)));
    bounds.expandByPoint(position.clone().add(new THREE.Vector3(w / 2, PARTS[b.type].h * PLATE + 0.2, d / 2)));
  }
  scene.add(group);
  const centre = bounds.getCenter(new THREE.Vector3());
  // `fit` sets a shared scale, so a 1×1 looks smaller than a 2×4 in the tray.
  const reach = Math.max(bounds.getSize(new THREE.Vector3()).length() / 2, fit);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  const distance = (reach * 0.84) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  camera.position.set(
    centre.x + distance * Math.sin(phi) * Math.sin(theta),
    centre.y + distance * Math.cos(phi),
    centre.z + distance * Math.sin(phi) * Math.cos(theta),
  );
  camera.lookAt(centre);
  renderer.setSize(width, height, false);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL();
  scene.remove(group);
  group.traverse((m) => m.material?.dispose());
  cache.set(id, url);
  return url;
}

export const partPicture = (type, color) =>
  picture([{ type, color, x: 0, y: 0, z: 0, rot: 0 }], { fit: 1.75 });
