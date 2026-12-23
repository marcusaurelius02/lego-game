// A painted wooden table top, drawn in code so there is no image to download.
import * as THREE from 'three';

function random(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

export function woodTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  const rnd = random(11);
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
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
