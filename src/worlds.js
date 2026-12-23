// The places you can build in: sky, ground, baseplate and light.
export const WORLDS = {
  room: {
    name: 'Playroom', ground: 'wood', plate: '#2f8f46', sky: ['#efe3d0', '#d9c7ae'],
    sun: ['#fff1dc', 2.7], fill: ['#e6f0ff', 1.05], env: 0.34,
  },
  space: {
    name: 'Moon', ground: 'moon', plate: '#8b9095', sky: ['#05060d', '#141826'], stars: 700,
    sun: ['#ffffff', 3.4], fill: ['#8fa6d8', 0.5], env: 0.2,
  },
  sea: {
    name: 'Ocean', ground: 'water', plate: '#1668b3', sky: ['#4f9fe0', '#cfe9f7'],
    sun: ['#fff6df', 3], fill: ['#d5ecff', 1.1], env: 0.36,
  },
  desert: {
    name: 'Desert', ground: 'sand', plate: '#d8b876', sky: ['#e58a4e', '#f7d9a4'],
    sun: ['#ffd9a0', 3.1], fill: ['#ffd9c2', 0.85], env: 0.3,
  },
  night: {
    name: 'Night city', ground: 'street', plate: '#2b2f3a', sky: ['#070a1c', '#23284a'], stars: 220,
    sun: ['#a9bdff', 1.25], fill: ['#6f80d8', 0.6], env: 0.2, dark: true,
  },
};
