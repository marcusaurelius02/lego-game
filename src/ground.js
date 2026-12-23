// Ground and sky pictures, painted in code so there is nothing to download.
import * as THREE from 'three';

function random(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

// Draw something near an edge on the far side too, so the tile has no seams.
function wrapped(size, x, y, r, draw) {
  for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
    if (x + dx > -r && x + dx < size + r && y + dy > -r && y + dy < size + r) draw(x + dx, y + dy);
  }
}

function blot(g, size, x, y, r, color, squash = 1) {
  wrapped(size, x, y, r, (px, py) => {
    const fade = g.createRadialGradient(0, 0, 0, 0, 0, r);
    fade.addColorStop(0, color);
    fade.addColorStop(1, 'transparent');
    g.save();
    g.translate(px, py);
    g.scale(1, squash);
    g.fillStyle = fade;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  });
}

const PAINT = {
  wood(g, size, rnd) {
    const planks = 4;
    const ph = size / planks;
    for (let p = 0; p < planks; p++) {
      const light = 58 + rnd() * 7;
      g.fillStyle = `hsl(${29 + rnd() * 4} 44% ${light}%)`;
      g.fillRect(0, p * ph, size, ph);
      g.save();
      g.beginPath();
      g.rect(0, p * ph, size, ph);
      g.clip();
      const bend = rnd() * 6;
      for (let i = 0; i < 90; i++) {
        const y = p * ph + rnd() * ph;
        const amp = 2 + rnd() * 7;
        g.strokeStyle = `hsla(${24 + rnd() * 6} 50% ${light - 14 - rnd() * 14}% / ${0.06 + rnd() * 0.16})`;
        g.lineWidth = 0.6 + rnd() * 2.6;
        g.beginPath();
        // Whole waves across the width, so the tile repeats without a seam.
        for (let x = 0; x <= size; x += 16) {
          const a = (x / size) * Math.PI * 2;
          g.lineTo(x, y + Math.sin(a + bend) * amp + Math.sin(a * 3 + i) * 1.4);
        }
        g.stroke();
      }
      g.restore();
      g.fillStyle = 'hsla(22 45% 22% / .55)';
      g.fillRect(0, p * ph, size, 2.5);
    }
  },
  moon(g, size, rnd) {
    g.fillStyle = '#83868b';
    g.fillRect(0, 0, size, size);
    for (let i = 0; i < 260; i++) blot(g, size, rnd() * size, rnd() * size, 20 + rnd() * 90, rnd() > 0.5 ? '#9a9da21f' : '#5f63691f');
    for (let i = 0; i < 26; i++) {
      const [x, y, r] = [rnd() * size, rnd() * size, 10 + rnd() ** 2 * 60];
      blot(g, size, x, y, r * 1.5, '#b4b7bb66');
      blot(g, size, x, y, r * 1.05, '#4a4d5399');
      blot(g, size, x + r * 0.16, y + r * 0.16, r * 0.8, '#8d9095aa');
    }
  },
  sand(g, size, rnd) {
    g.fillStyle = '#dfb877';
    g.fillRect(0, 0, size, size);
    for (let i = 0; i < 46; i++) {
      const y = (i / 46) * size;
      for (const [shift, color] of [[0, '#b9874a38'], [9, '#fbe3b045']]) {
        g.strokeStyle = color;
        g.lineWidth = 7;
        g.beginPath();
        for (let x = 0; x <= size; x += 16) {
          const a = (x / size) * Math.PI * 2;
          g.lineTo(x, y + shift + Math.sin(a * 2 + i * 0.5) * 8 + Math.sin(a * 5 + i) * 2.5);
        }
        g.stroke();
      }
    }
    for (let i = 0; i < 60; i++) blot(g, size, rnd() * size, rnd() * size, 40 + rnd() * 90, '#c793501c');
  },
  water(g, size, rnd) {
    g.fillStyle = '#1b7fc0';
    g.fillRect(0, 0, size, size);
    for (let i = 0; i < 220; i++) blot(g, size, rnd() * size, rnd() * size, 30 + rnd() * 110, rnd() > 0.45 ? '#0c5f9f33' : '#5bbbe533', 0.45);
    for (let i = 0; i < 160; i++) blot(g, size, rnd() * size, rnd() * size, 14 + rnd() * 34, '#c9f0ff4d', 0.16);
  },
  street(g, size, rnd) {
    g.fillStyle = '#23252e';
    g.fillRect(0, 0, size, size);
    for (let i = 0; i < 200; i++) blot(g, size, rnd() * size, rnd() * size, 12 + rnd() * 60, rnd() > 0.5 ? '#33364226' : '#15161c33');
    g.fillStyle = '#c9ad4c';
    for (let i = 0; i < 4; i++) g.fillRect(i * size / 4 + 40, size / 2 - 7, size / 4 - 80, 14);
    g.fillStyle = '#8d909c';
    g.fillRect(0, 20, size, 8);
    g.fillRect(0, size - 28, size, 8);
  },
};

const LOOK = {
  wood: { repeat: 8, roughness: 0.5 }, moon: { repeat: 6, roughness: 0.95 }, sand: { repeat: 7, roughness: 0.95 },
  water: { repeat: 6, roughness: 0.34 }, street: { repeat: 7, roughness: 0.7 },
};

const made = {};
export function groundMaterial(kind) {
  if (made[kind]) return made[kind];
  const [c, g] = canvas(1024, 1024);
  PAINT[kind](g, 1024, random(11));
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.setScalar(LOOK[kind].repeat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  made[kind] = new THREE.MeshStandardMaterial({ map, roughness: LOOK[kind].roughness, envMapIntensity: 0.6 });
  return made[kind];
}

/** A dome picture: clear sky above, haze at the horizon, and maybe stars. */
export function skyTexture({ sky: [top, horizon], stars = 0 }) {
  const [c, g] = canvas(2048, 1024);
  const fade = g.createLinearGradient(0, 0, 0, 512);
  fade.addColorStop(0, top);
  fade.addColorStop(0.55, top);
  fade.addColorStop(1, horizon);
  g.fillStyle = fade;
  g.fillRect(0, 0, 2048, 1024);
  g.fillStyle = horizon;
  g.fillRect(0, 510, 2048, 514);
  const rnd = random(5);
  for (let i = 0; i < stars; i++) {
    const y = rnd() * 490;
    g.fillStyle = `rgb(255 255 255 / ${(0.25 + rnd() * 0.75) * (1 - y / 620)})`;
    g.beginPath();
    g.arc(rnd() * 2048, y, 0.5 + rnd() ** 4 * 2.4, 0, 7);
    g.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
