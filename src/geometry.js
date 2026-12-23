// The 3D shape of each part. One stud is one unit. A part is centred on its
// footprint and sits on y = 0. `body` takes the brick's colour; `trim` (tyres,
// eyes) has its own fixed colours.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COLORS, PARTS, PLATE, studCells } from './parts.js';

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

// `boost` above 1 makes lamps look lit.
function paint(geometry, hex, boost = 1) {
  const c = new THREE.Color(hex).multiplyScalar(boost);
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
  const r = w / 2 - 1; // half the width of the opening
  const points = [[-s, 0], [-s, h], [s, h], [s, 0], [r, 0]];
  for (let i = 1; i < 24; i++) {
    const a = (i / 24) * Math.PI;
    points.push([Math.cos(a) * r, Math.sin(a) * (h - 0.34)]);
  }
  points.push([-r, 0]);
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

// A low tyre with six silver spokes.
function sportWheel(side, w) {
  const tyre = lathe([[0.72, -0.4], [0.92, -0.42], [1, -0.32], [1, 0.32], [0.92, 0.42], [0.72, 0.4]], 40);
  const spokes = Array.from({ length: 6 }, (_, i) =>
    paint(new RoundedBoxGeometry(0.62, 0.1, 0.17, 1, 0.03).translate(0.4, 0.33, 0).rotateY((i / 6) * Math.PI * 2), '#d5d9dc'));
  return merge([
    paint(tyre, '#17181a'), paint(new THREE.CylinderGeometry(0.72, 0.72, 0.3, 36), '#303338'),
    paint(lathe([[0.72, 0.24], [0.72, 0.4], [0.64, 0.38], [0.62, 0.24]], 40), '#d5d9dc'), ...spokes,
    paint(new THREE.CylinderGeometry(0.15, 0.17, 0.2, 20).translate(0, 0.3, 0), '#d5d9dc'),
  ]).rotateZ(-side * Math.PI / 2).translate(side * (w / 2 - 0.48), 1, 0);
}

// A big low tyre on a deep rim: five pairs of thin spokes over a brake disc.
function racingWheel(side, w, y) {
  const silver = '#dde1e4';
  const tyre = lathe([[0.9, -0.42], [1.16, -0.43], [1.24, -0.34], [1.25, 0], [1.24, 0.34], [1.16, 0.43], [0.92, 0.42], [0.9, 0.38]], 56);
  const spokes = Array.from({ length: 5 }, (_, i) => [-0.12, 0.12].map((off) =>
    paint(new RoundedBoxGeometry(0.74, 0.12, 0.1, 1, 0.03).rotateZ(-0.12).translate(0.52, 0.28, off).rotateY((i / 5) * Math.PI * 2), silver))).flat();
  return merge([
    paint(tyre, '#141517'),
    paint(new THREE.CylinderGeometry(0.9, 0.9, 0.5, 44).translate(0, -0.15, 0), '#1c1e21'),
    paint(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 40).translate(0, 0.12, 0), '#7c8287'),
    paint(lathe([[0.9, 0.1], [0.92, 0.42], [0.86, 0.42], [0.8, 0.12]], 56), silver), ...spokes,
    paint(new THREE.CylinderGeometry(0.15, 0.2, 0.16, 24).translate(0, 0.32, 0), silver),
  ]).rotateZ(-side * Math.PI / 2).translate(side * (w / 2 - 0.47), y, 0);
}

/** A brick split along its diagonal: one half is the brick's colour, the other grey. */
function slash(h, front) {
  const s = 0.5 - GAP;
  const upper = [[-s, 0], [s, h], [-s, h]];
  const lower = [[-s, 0], [s, 0], [s, h]];
  const wedge = (points) => extrude(points, 1).rotateY(-Math.PI / 2);
  return { body: [wedge(front ? upper : lower)], trim: [paint(wedge(front ? lower : upper), COLORS.grey.hex)] };
}

/** A flat sheet through some corner points, given in order. */
function panel(points, thick) {
  const p = points.map((c) => new THREE.Vector3(...c));
  const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize().multiplyScalar(thick / 2);
  const top = p.map((c) => c.clone().add(n));
  const low = p.map((c) => c.clone().sub(n));
  const out = [];
  const tri = (...c) => c.forEach((v) => out.push(v.x, v.y, v.z));
  for (let i = 1; i < p.length - 1; i++) { tri(top[0], top[i], top[i + 1]); tri(low[0], low[i + 1], low[i]); }
  p.forEach((_, i) => {
    const j = (i + 1) % p.length;
    tri(top[i], low[i], low[j]);
    tri(top[i], low[j], top[j]);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  g.computeVertexNormals();
  return g;
}

/** A square bar from one point to another. */
function strut(from, to, size) {
  const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
  const g = new RoundedBoxGeometry(size, a.distanceTo(b) + size * 0.5, size, 1, size * 0.25);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
  const c = a.add(b).multiplyScalar(0.5);
  return g.translate(c.x, c.y, c.z);
}

function eyeTrim() {
  const disc = (r, z, hex, x = 0, y = 0.6) =>
    paint(new THREE.CylinderGeometry(r, r, 0.02, 32).rotateX(Math.PI / 2).translate(x, y, z), hex);
  return merge([
    disc(0.4, 0.49, '#ffffff'), disc(0.23, 0.5, '#111214', 0, 0.58), disc(0.075, 0.51, '#ffffff', 0.08, 0.68),
  ]);
}

const T = THREE;
const cyl = (r1, r2, h, n = 20) => new T.CylinderGeometry(r1, r2, h, n);
const ball = (r, x = 0, y = 0, z = 0) => new T.SphereGeometry(r, 24, 16).translate(x, y, z);
const bar = (w, h, d, x = 0, y = 0, z = 0) => new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * 0.2).translate(x, y, z);

// Each entry returns { body, trim }: lists of shapes, body in the brick's own
// colour and trim already painted.
const SHAPES = {
  slope: (w, d, h) => ({ body: [slope(w, d, h)] }),
  cheese: () => ({ body: [extrude([[-0.488, 0], [0.488, 0], [0.488, 0.14], [-0.488, 0.8]], 1).rotateY(-Math.PI / 2)] }),
  inverted: (w, d, h) => {
    const back = -d / 2 + GAP;
    const front = d / 2 - GAP;
    return { body: [extrude([[back, 0], [back + 1, 0], [front, h - 0.22], [front, h], [back, h]], w).rotateY(-Math.PI / 2)] };
  },
  curve: (w, d, h) => {
    const back = -d / 2 + GAP;
    const points = [[back, 0], [d / 2 - GAP, 0]];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI / 2;
      points.push([back + (d - GAP * 2) * Math.cos(a), 0.12 + (h - 0.12) * Math.sin(a)]);
    }
    return { body: [extrude(points, w).rotateY(-Math.PI / 2)] };
  },
  ridge: (w, d, h) => ({
    body: [extrude([[-d / 2 + GAP, 0], [d / 2 - GAP, 0], [d / 2 - GAP, 0.2], [0.08, h], [-0.08, h], [-d / 2 + GAP, 0.2]], w).rotateY(-Math.PI / 2)],
  }),
  wing: (w, d, h, type) => {
    const side = type === 'wingR' ? 1 : -1;
    const g = GAP;
    const outline = [[-2 + g, -2 + g], [2 - g, -2 + g], [2 - g, -1 - g], [-1 - g, 2 - g], [-2 + g, 2 - g]]
      .map(([x, z]) => [x * side, -z]);
    if (side > 0) outline.reverse();
    return { body: [extrude(outline, h + GAP * 2).rotateX(-Math.PI / 2).translate(0, h / 2, 0)] };
  },
  round: (w, d, h) => ({ body: [turned(w / 2 - GAP, w / 2 - GAP, h, 48)] }),
  cone: (w, d, h) => ({ body: [turned(0.48, 0.31, h, 32)] }),
  cone4: (w, d, h) => ({ body: [turned(1.98, 1.28, h, 48)] }),
  nose: (w, d, h) => ({
    body: [lathe(Array.from({ length: 25 }, (_, i) => {
      const t = i / 24;
      return [Math.max(0, 0.98 * Math.sqrt(1 - t ** 1.7)), h * t];
    }), 40)],
  }),
  dome: (w, d, h) => ({
    body: [lathe(Array.from({ length: 21 }, (_, i) => {
      const a = (i / 20) * Math.PI / 2;
      return [(w / 2 - GAP) * Math.cos(a), 0.1 + (h - 0.1) * Math.sin(a)];
    }), 44), cyl(w / 2 - GAP, w / 2 - GAP, 0.1, 44).translate(0, 0.05, 0)],
  }),
  pillar: (w, d, h) => ({
    body: [turned(0.47, 0.47, 0.4, 28), cyl(0.33, 0.36, h - 0.7, 24).translate(0, h / 2, 0), turned(0.4, 0.47, 0.4, 28).translate(0, h - 0.4, 0)],
  }),
  gem: () => ({ body: [cyl(0.4, 0.16, 0.42, 6).translate(0, 0.21, 0), cyl(0.22, 0.4, 0.26, 6).translate(0, 0.55, 0)] }),
  arch: (w, d, h) => ({ body: [arch(w, h, d)] }),
  window: (w, d, h) => ({
    body: [frame(w, h, 0.9, 0.16, 0.16)],
    trim: [paint(new T.BoxGeometry(w - 0.3, h - 0.3, 0.08).translate(0, h / 2, 0), '#a5d9f2'),
      paint(bar(0.09, h - 0.3, 0.16, 0, h / 2, 0), '#f4f2ea'), paint(bar(w - 0.3, 0.09, 0.16, 0, h / 2, 0), '#f4f2ea')],
  }),
  door: (w, d, h) => ({
    body: [bar(w - 0.36, h - 0.2, 0.24, 0, h / 2, 0.1), bar(1.1, 1.1, 0.1, 0, h * 0.72, 0.25), bar(1.1, 1.1, 0.1, 0, h * 0.3, 0.25)],
    trim: [paint(frame(w, h, 0.9, 0.17, 0.1), '#f1f0ea'), paint(ball(0.1, 0.6, h * 0.5, 0.3), '#c9962b')],
  }),
  fence: (w) => ({
    body: [bar(w - 0.06, 0.16, 0.16, 0, 0.35), bar(w - 0.06, 0.16, 0.16, 0, 0.85),
      ...[-1.5, -0.5, 0.5, 1.5].map((x) => bar(0.34, 1.2, 0.3, x, 0.6))],
  }),
  flag: (w, d, h) => {
    const cloth = new T.BoxGeometry(1.9, 1.15, 0.07, 14, 1, 1).translate(1.02, h - 0.72, 0);
    const p = cloth.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.sin(p.getX(i) * 3.2) * 0.13);
    cloth.computeVertexNormals();
    return { body: [cloth], trim: [paint(cyl(0.07, 0.07, h, 12).translate(0, h / 2, 0), '#d9dcde'), paint(turned(0.42, 0.3, 0.3, 24), '#8f9496'), paint(ball(0.13, 0, h, 0), '#c9962b')] };
  },
  flower: () => ({
    body: Array.from({ length: 6 }, (_, i) => ball(0.17, Math.cos(i * Math.PI / 3) * 0.24, 0.98, Math.sin(i * Math.PI / 3) * 0.24)),
    trim: [paint(cyl(0.05, 0.06, 0.95, 10).translate(0, 0.47, 0), '#2d8a3a'), paint(ball(0.16, 0, 1.04, 0), '#ffd23c'),
      paint(ball(0.2).scale(1, 0.25, 0.5).translate(0.2, 0.32, 0), '#2d8a3a'), paint(ball(0.2).scale(1, 0.25, 0.5).translate(-0.2, 0.42, 0), '#2d8a3a')],
  }),
  bush: () => ({
    body: [[0, 0.75, 0, 0.72], [0.45, 0.45, 0.4, 0.5], [-0.45, 0.5, 0.35, 0.5], [0.4, 0.5, -0.45, 0.5], [-0.42, 0.45, -0.42, 0.52]]
      .map(([x, y, z, r]) => new T.IcosahedronGeometry(r, 2).translate(x, y, z)),
  }),
  pine: () => ({
    body: [[0.98, 0.7, 1.5], [0.8, 1.6, 1.4], [0.58, 2.5, 1.5]].map(([r, y, h]) => lathe([[r * 0.7, y], [r, y + 0.08], [0.03, y + h]], 9)),
    trim: [paint(cyl(0.22, 0.28, 0.9, 12).translate(0, 0.45, 0), '#6d3b1f')],
  }),
  wheels: (w, d, h) => ({
    body: [box(2, h - 0.36, 2, 0.36), box(3.2, 0.24, 0.3, 0.48)], trim: [wheel(1), wheel(-1)],
  }),
  bigwheels: (w, d, h) => ({
    body: [box(2, h - 1.2, 2, 1.2), box(2.6, 0.4, 0.5, 1)],
    trim: [wheel(1), wheel(-1)].map((g) => g.scale(1, 2, 2)),
  }),
  carwheels: (w, d, h) => {
    // Each wing is a side-on outline with a round opening for the wheel.
    const wing = () => {
      const s = d / 2 - GAP;
      const points = [[-s, 0.3], [-s, h], [s, h], [s, 0.3], [1.1, 0.3]];
      for (let i = 0; i <= 24; i++) {
        const a = -0.55 + (i / 24) * (Math.PI + 1.1);
        const [x, y] = [Math.cos(a) * 1.16, 1 + Math.sin(a) * 1.16];
        if (y > 0.32) points.push([x, y]);
      }
      points.push([-1.1, 0.3]);
      return extrude(points.reverse(), 1).rotateY(-Math.PI / 2);
    };
    return {
      body: [box(w - 2, h - 0.3, d, 0.3), wing().translate(w / 2 - 0.5, 0, 0), wing().translate(0.5 - w / 2, 0, 0)],
      trim: [sportWheel(1, w), sportWheel(-1, w)],
    };
  },
  archwheels: (w, d, h) => {
    const y = 1.25;
    const wing = () => {
      const s = d / 2 - GAP;
      const points = [[-s, 0.12], [-s, h], [s, h], [s, 0.12]];
      const dip = Math.asin((y - 0.12) / 1.37);
      for (let i = 0; i <= 32; i++) {
        const a = -dip + (i / 32) * (Math.PI + dip * 2);
        points.push([Math.cos(a) * 1.37, y + Math.sin(a) * 1.37]);
      }
      return extrude(points.reverse(), 1).rotateY(-Math.PI / 2);
    };
    // The raised lip around the wheel opening.
    const lip = (side) => new T.TorusGeometry(1.43, 0.085, 10, 48, Math.PI + 0.9).rotateZ(-0.45).rotateY(Math.PI / 2).translate(side * (w / 2 - 0.02), y, 0);
    return {
      body: [box(w - 2, h - 0.3, d, 0.3), wing().translate(w / 2 - 0.5, 0, 0), wing().translate(0.5 - w / 2, 0, 0), lip(1), lip(-1)],
      trim: [racingWheel(1, w, y), racingWheel(-1, w, y)],
    };
  },
  glassF: (w, d, h) => {
    const [b, t] = [w / 2 - 0.04, w / 2 - 1.04];
    const [front, rail, back] = [d / 2 - 0.04, -d / 2 + 0.96, -d / 2 + GAP];
    const pane = panel([[-b, 0, front], [b, 0, front], [t, h - 0.1, rail], [-t, h - 0.1, rail]], 0.1);
    const side = (s) => panel([[s * b, 0, front], [s * b, 0, back], [s * t, h - 0.1, back], [s * t, h - 0.1, rail]], 0.1);
    const pillar = (s) => paint(strut([s * b, 0.03, front], [s * t, h - 0.08, rail], 0.2), '#1b1d21');
    return {
      body: [pane, side(1), side(-1)],
      trim: [paint(bar(t * 2 + 0.16, 0.18, 0.96, 0, h - 0.09, back + 0.48), '#1b1d21'), pillar(1), pillar(-1),
        paint(strut([-b, 0.05, front], [b, 0.05, front], 0.14), '#1b1d21'),
        ...[1, -1].map((s) => paint(strut([s * b, 0.05, front], [s * b, 0.05, back], 0.14), '#1b1d21'))],
    };
  },
  glassS: (w, d, h) => {
    const s = w / 2 - GAP;
    const [out, top] = [d / 2 - 0.04, -0.04];
    return {
      body: [panel([[-s, 0, out], [s, 0, out], [s, h - 0.1, top], [-s, h - 0.1, top]], 0.1)],
      trim: [paint(bar(w - GAP, 0.18, 0.96, 0, h - 0.09, -0.5), '#1b1d21'), paint(strut([-s, 0.05, out], [s, 0.05, out], 0.14), '#1b1d21'),
        paint(strut([-s + 0.12, 0.03, out], [-s + 0.12, h - 0.08, top], 0.22), '#1b1d21')],
    };
  },
  lowcurve: (w, d, h) => {
    const back = -d / 2 + GAP;
    const low = h * 0.28;
    const points = [[back, 0], [d / 2 - GAP, 0]];
    for (let i = 0; i <= 18; i++) {
      const t = 1 - i / 18;
      points.push([back + (d - GAP * 2) * t, low + (h - low) * Math.sqrt(1 - t ** 2.4)]);
    }
    return { body: [extrude(points, w).rotateY(-Math.PI / 2)] };
  },
  headlight: (w, d, h) => ({
    body: [box(w, h, d)],
    trim: [paint(bar(1.86, 0.98, 0.06, 0, 0.62, 0.48), '#1d2024'),
      ...[-0.45, 0.45].flatMap((x) => [
        paint(new T.TorusGeometry(0.35, 0.055, 10, 32).translate(x, 0.68, 0.53), '#dfe3e6'),
        paint(ball(0.32).scale(1, 1, 0.32).translate(x, 0.68, 0.51), '#fff3d0', 2.4)]),
      paint(bar(1.5, 0.11, 0.05, 0, 0.21, 0.52), '#ff8a1c', 1.6)],
  }),
  taillight: (w, d, h) => ({
    body: [box(w, h, d)],
    trim: [paint(bar(1.86, 0.98, 0.06, 0, 0.6, 0.48), '#1d2024'),
      ...[-0.45, 0.45].flatMap((x) => [
        paint(new T.TorusGeometry(0.34, 0.075, 10, 32).translate(x, 0.6, 0.52), '#e01208', 1.8),
        paint(ball(0.2).scale(1, 1, 0.3).translate(x, 0.6, 0.52), '#ff3a20', 2)])],
  }),
  grille: (w, d, h) => ({
    body: [box(w, h, d)],
    trim: [paint(bar(w - 0.2, h - 0.2, 0.05, 0, h / 2, 0.475), '#0c0d0f'),
      ...[0.28, 0.5, 0.72, 0.94].map((y) => paint(bar(w - 0.34, 0.07, 0.07, 0, y, 0.5), '#5a6066')),
      ...Array.from({ length: 9 }, (_, i) => paint(bar(0.045, h - 0.3, 0.05, (i - 4) * 0.42, h / 2, 0.5), '#3a3f44'))],
  }),
  slashF: (w, d, h) => slash(h, true),
  slashB: (w, d, h) => slash(h, false),
  numberplate: (w, d, h) => ({
    body: [box(w, h, d)],
    trim: [paint(bar(1.7, 0.62, 0.06, 0, 0.6, 0.49), '#f6f4ea'),
      ...[-0.62, -0.38, 0, 0.2, 0.42, 0.64].map((x, i) => paint(bar(0.13, i % 2 ? 0.34 : 0.28, 0.04, x, 0.6, 0.52), '#17181a'))],
  }),
  exhaust: (w, d, h) => ({
    body: [box(w, h, d)],
    trim: [paint(lathe([[0.2, -0.9], [0.26, -0.9], [0.31, 0.3], [0.31, 0.42], [0.25, 0.42], [0.22, -0.2], [0, -0.2]], 28)
      .rotateX(Math.PI / 2).translate(0, 0.32, 0.9), '#c9cdd0')],
  }),
  mirror: (w, d, h, type) => {
    const s = type === 'mirrorL' ? -1 : 1;
    return {
      body: [box(w, 0.2, d), bar(0.5, 0.16, 0.24, s * 0.4, 0.3, 0), bar(0.82, 0.46, 0.4, s * 0.86, 0.5, 0)],
      trim: [paint(bar(0.7, 0.35, 0.04, s * 0.86, 0.5, -0.2), '#bcd3de')],
    };
  },
  aerofoil: (w, d) => ({
    body: [
      extrude([[0.96, 0.2], [0.86, 0.06], [-0.2, 0.08], [-0.96, 0.42], [-0.96, 0.52], [-0.1, 0.34], [0.8, 0.36]], w - 0.3).rotateY(-Math.PI / 2),
      ...[1, -1].map((s) => bar(0.16, 0.78, d - 0.04, s * (w / 2 - 0.1), 0.39, 0)),
    ],
  }),
  seat: () => ({
    body: [bar(1.35, 1.5, 0.34, 0, 0.75, -0.2), bar(0.22, 1.25, 0.6, 0.66, 0.66, -0.05), bar(0.22, 1.25, 0.6, -0.66, 0.66, -0.05), bar(0.72, 0.42, 0.3, 0, 1.72, -0.2)],
    trim: [paint(bar(0.1, 1.1, 0.05, 0.3, 0.85, 0), '#c4141b'), paint(bar(0.1, 1.1, 0.05, -0.3, 0.85, 0), '#c4141b')],
  }),
  screen: (w, d, h) => {
    const [back, front] = [-d / 2 + GAP, d / 2 - GAP];
    const pane = extrude([[front - 0.3, 0], [front, 0], [back + 1, h], [back, h], [back, h - 0.2], [back + 0.86, h - 0.2]], w);
    const side = () => extrude([[back, 0], [front - 0.3, 0], [back + 0.86, h - 0.22], [back, h - 0.22]], 0.16);
    return { body: [pane, side().translate(0, 0, w / 2 - 0.1), side().translate(0, 0, 0.1 - w / 2)].map((g) => g.rotateY(-Math.PI / 2)) };
  },
  pane: (w, d, h) => ({ body: [bar(w - GAP * 2, h - 0.2, 0.22, 0, h / 2 - 0.1), box(w, 0.2, d, h - 0.2)] }),
  driver: () => ({
    body: [bar(1.15, 1.1, 0.66, 0, 0.55, 0), bar(0.3, 0.3, 0.95, 0.72, 0.72, 0.42), bar(0.3, 0.3, 0.95, -0.72, 0.72, 0.42)],
    trim: [paint(ball(0.5, 0, 1.62, 0), '#e9b98f'), paint(ball(0.53).scale(1, 0.62, 1).translate(0, 1.86, -0.08), '#e3b23c'),
      paint(ball(0.065, 0.18, 1.65, 0.46), '#1b1c1f'), paint(ball(0.065, -0.18, 1.65, 0.46), '#1b1c1f'),
      paint(bar(0.24, 0.05, 0.05, 0, 1.43, 0.46), '#a3483c'),
      paint(new T.TorusGeometry(0.5, 0.08, 10, 28).rotateX(-0.45).translate(0, 0.78, 0.98), '#1b1c1f'),
      paint(ball(0.16, 0.6, 0.74, 0.92), '#e9b98f'), paint(ball(0.16, -0.6, 0.74, 0.92), '#e9b98f')],
  }),
  prop: (w, d, h) => ({
    body: [box(w, h, d)],
    trim: [paint(cyl(0.16, 0.2, 0.3, 20).rotateX(Math.PI / 2).translate(0, 0.6, 0.62), '#c4141b'),
      ...[0, 1, 2].map((i) => paint(new T.SphereGeometry(0.5, 16, 10).scale(0.34, 1.05, 0.08).translate(0, 0.62, 0)
        .rotateY(0.35).rotateZ(i * Math.PI * 2 / 3).translate(0, 0.6, 0.66), '#3a3d42'))],
  }),
  rotor: () => ({
    body: [cyl(0.2, 0.3, 0.6, 20).translate(0, 0.3, 0)],
    trim: [paint(cyl(0.3, 0.3, 0.16, 20).translate(0, 0.66, 0), '#8f9496'),
      ...[0, 1, 2, 3].map((i) => paint(bar(2.5, 0.07, 0.42, 1.35, 0.68, 0).rotateY(i * Math.PI / 2), '#33363a'))],
  }),
  jet: (w, d, h) => ({
    body: [box(w, h, d - 0.3).translate(0, 0, -0.15)],
    trim: [paint(cyl(0.56, 0.5, 0.6, 32).rotateX(Math.PI / 2).translate(0, 0.6, 0.72), '#6e7478'),
      paint(cyl(0.44, 0.44, 0.02, 32).rotateX(Math.PI / 2).translate(0, 0.6, 1.03), '#ff8a2a'),
      paint(cyl(0.2, 0.2, 0.03, 24).rotateX(Math.PI / 2).translate(0, 0.6, 1.035), '#fff0a8')],
  }),
  engine: (w, d, h) => ({
    body: [turned(0.7, 0.98, 0.7, 40).translate(0, h - 0.7, 0)],
    trim: [paint(lathe([[0.9, 0], [0.82, 0.25], [0.6, 0.6], [0.45, h - 0.7], [0.36, h - 0.7], [0.5, 0.6], [0.76, 0.02], [0.9, 0]], 40), '#73797d')],
  }),
  lamp: (w, d, h) => ({
    body: [box(w, h, d)],
    trim: [paint(cyl(0.4, 0.4, 0.06, 32).rotateX(Math.PI / 2).translate(0, 0.6, 0.5), '#c9cdd0'),
      paint(ball(0.32).scale(1, 1, 0.35).translate(0, 0.6, 0.52), '#fff2b8')],
  }),
  antenna: (w, d, h) => ({
    body: [ball(0.2, 0, h - 0.2, 0)],
    trim: [paint(turned(0.42, 0.24, 0.35, 24), '#4c5257'), paint(cyl(0.05, 0.07, h - 0.4, 12).translate(0, h / 2, 0), '#c9cdd0')],
  }),
  eye: (w, d, h) => ({ body: [box(w, h, d)], trim: [eyeTrim()] }),
  mouth: (w, d, h) => ({
    body: [box(w, h, d)],
    trim: [paint(bar(1.7, 0.72, 0.05, 0, 0.58, 0.48), '#3a0d12'),
      ...[-0.6, -0.2, 0.2, 0.6].flatMap((x) => [
        paint(cyl(0.17, 0, 0.3, 4).rotateY(Math.PI / 4).scale(1, 1, 0.25).translate(x, 0.78, 0.52), '#ffffff'),
        paint(cyl(0, 0.17, 0.26, 4).rotateY(Math.PI / 4).scale(1, 1, 0.25).translate(x * 0.75, 0.37, 0.52), '#ffffff')])],
  }),
  spike: (w, d, h) => ({ body: [lathe([[0.47, 0], [0.46, 0.12], [0.3, 0.5], [0.03, h], [0, h]], 28)] }),
  figure: () => ({
    body: [bar(1.15, 1.15, 0.66, 0, 1.95, 0), bar(0.32, 1.05, 0.4, 0.76, 1.95, 0.05), bar(0.32, 1.05, 0.4, -0.76, 1.95, 0.05)],
    trim: [paint(bar(0.52, 1.35, 0.62, 0.3, 0.7, 0), '#27477d'), paint(bar(0.52, 1.35, 0.62, -0.3, 0.7, 0), '#27477d'),
      paint(bar(0.54, 0.28, 0.8, 0.3, 0.14, 0.08), '#26282c'), paint(bar(0.54, 0.28, 0.8, -0.3, 0.14, 0.08), '#26282c'),
      paint(ball(0.17, 0.76, 1.38, 0.08), '#e9b98f'), paint(ball(0.17, -0.76, 1.38, 0.08), '#e9b98f'),
      paint(ball(0.55, 0, 3.05, 0), '#e9b98f'), paint(ball(0.58).scale(1, 0.62, 1).translate(0, 3.35, -0.08), '#5a3420'),
      paint(ball(0.07, 0.2, 3.08, 0.51), '#1b1c1f'), paint(ball(0.07, -0.2, 3.08, 0.51), '#1b1c1f'),
      paint(bar(0.26, 0.06, 0.05, 0, 2.84, 0.5), '#a3483c')],
  }),
};

/** An upright rectangular frame. */
function frame(w, h, depth, side, bottom) {
  const x = w / 2 - GAP;
  const cut = (shape) => shape.holes.push(new T.Path(
    [[-x + side, bottom], [x - side, bottom], [x - side, h - 0.16], [-x + side, h - 0.16]].map(([a, b]) => new T.Vector2(a, b))));
  return extrude([[-x, 0], [x, 0], [x, h], [-x, h]], depth, cut);
}

function build(type) {
  const { w, d, h, shape } = PARTS[type];
  const height = h * PLATE;
  const made = SHAPES[shape]?.(w, d, height, type) ?? { body: [box(w, height, d)] };
  const studs = studCells(type).map(([x, z]) =>
    studGeometry().translate(x + 0.5 - w / 2, height, z + 0.5 - d / 2));
  return { body: merge([...made.body, ...studs]), trim: made.trim ? merge(made.trim) : null };
}

const cache = new Map();
export function partGeometry(type) {
  if (!cache.has(type)) cache.set(type, build(type));
  return cache.get(type);
}
