// The 3D shape of each part. One stud is one unit. A part is centred on its
// footprint and sits on y = 0. `body` takes the brick's colour; `trim` (tyres,
// eyes) has its own fixed colours.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PARTS, PLATE, studCells } from './parts.js';

const GAP = 0.012; // the hairline seam you see between two real bricks
const EDGE = 0.035;
const STUD_R = 0.3;
const STUD_H = 0.2;

const lathe = (points, segments = 28) =>
  new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);

// A turned shape with crisp faces and a small rounded rim at the top.
function turned(rBottom, rTop, h, segments) {
  const b = 0.03;
  const wall = lathe([[rBottom, 0], [rTop, h - b]], segments);
  const rim = lathe([[rTop, h - b], [rTop - b * 0.3, h - b * 0.3], [rTop - b, h]], segments);
  const cap = lathe([[rTop - b, h], [0, h]], segments);
  return merge([wall, rim, cap]);
}

export const studGeometry = (segments = 24) => turned(STUD_R, STUD_R, STUD_H, segments);

function merge(list) {
  const clean = list.map((g) => {
    const out = g.index ? g.toNonIndexed() : g.clone();
    out.deleteAttribute('uv');
    return out;
  });
  return mergeGeometries(clean);
}

function paint(geometry, hex) {
  const c = new THREE.Color(hex);
  const n = geometry.attributes.position.count;
  const data = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(data, i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return geometry;
}

function box(w, h, d, y = 0) {
  return new RoundedBoxGeometry(w - GAP * 2, h, d - GAP * 2, 2, EDGE).translate(0, y + h / 2, 0);
}

// Push a side-on outline through a depth, with softened edges.
function extrude(points, depth, hole) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  if (hole) hole(shape);
  const b = 0.025;
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: depth - GAP * 2 - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b,
    bevelOffset: -b, bevelSegments: 2, curveSegments: 20,
  });
  return g.translate(0, 0, -(depth / 2 - GAP - b));
}

function slope(w, d, h) {
  const back = -d / 2 + GAP;
  const front = d / 2 - GAP;
  const outline = [[back, 0], [front, 0], [front, 0.22], [back + 1, h], [back, h]];
  return extrude(outline, w).rotateY(-Math.PI / 2);
}

function arch(w, h, d) {
  const s = w / 2 - GAP;
  const points = [[-s, 0], [-s, h], [s, h], [s, 0], [1, 0]];
  for (let i = 1; i < 20; i++) {
    const a = (i / 20) * Math.PI;
    points.push([Math.cos(a), Math.sin(a) * 0.86]);
  }
  points.push([-1, 0]);
  return extrude(points.reverse(), d);
}

function wheel(side) {
  const tyre = lathe([
    [0.36, -0.38], [0.5, -0.4], [0.58, -0.34], [0.6, -0.2], [0.6, -0.06], [0.565, -0.05],
    [0.565, 0.05], [0.6, 0.06], [0.6, 0.2], [0.58, 0.34], [0.5, 0.4], [0.36, 0.38],
  ], 36);
  const rim = lathe([[0.37, 0.38], [0.33, 0.38], [0.3, 0.24], [0.14, 0.24], [0.12, 0.34], [0, 0.34]], 28);
  const holes = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    return paint(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 12)
      .translate(Math.cos(a) * 0.22, 0.245, Math.sin(a) * 0.22), '#55595c');
  });
  return merge([paint(tyre, '#17181a'), paint(rim, '#c9cdd0'), ...holes])
    .rotateZ(-side * Math.PI / 2)
    .translate(side * 1.52, 0.6, 0);
}

function eyeTrim() {
  const disc = (r, z, hex, x = 0, y = 0.6) =>
    paint(new THREE.CylinderGeometry(r, r, 0.02, 32).rotateX(Math.PI / 2).translate(x, y, z), hex);
  return merge([
    disc(0.4, 0.49, '#ffffff'), disc(0.23, 0.5, '#111214', 0, 0.58), disc(0.075, 0.51, '#ffffff', 0.08, 0.68),
  ]);
}

function build(type) {
  const { w, d, h, shape } = PARTS[type];
  const height = h * PLATE;
  const studs = studCells(type).map(([x, z]) =>
    studGeometry().translate(x + 0.5 - w / 2, height, z + 0.5 - d / 2));
  let body = [box(w, height, d)];
  let trim = null;
  if (shape === 'slope') body = [slope(w, d, height)];
  if (shape === 'arch') body = [arch(w, height, d)];
  if (shape === 'round') body = [turned(w / 2 - GAP, w / 2 - GAP, height, 40)];
  if (shape === 'cone') body = [turned(0.48, 0.31, height, 32)];
  if (shape === 'eye') trim = eyeTrim();
  if (shape === 'wheels') {
    body = [box(2, height - 0.36, 2, 0.36), box(3.2, 0.24, 0.3, 0.48)];
    trim = merge([wheel(1), wheel(-1)]);
  }
  return { body: merge([...body, ...studs]), trim };
}

const cache = new Map();
export function partGeometry(type) {
  if (!cache.has(type)) cache.set(type, build(type));
  return cache.get(type);
}
