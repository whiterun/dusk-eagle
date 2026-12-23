import { Group } from 'three';
import { G, glow, mesh } from '../../engine/assets';
import { range } from '../../engine/math';
import type { Theme } from '../../types';

/* Siluet benteng di cakrawala, dengan jendela menyala */
const citadel = new Group(), WALL = glow(0x2a1c45), SHADE = glow(0x211638), LIGHT = glow(0xc6f26b);
const tower = (x: number, width: number, height: number, z: number, material = WALL) => {
  const body = mesh(G.box, material, x, height / 2 - 6, z), roof = mesh(G.cone, material, x, height + 4, z);
  body.scale.set(width, height, 8); roof.scale.set(width * .62, 26, 5);
  citadel.add(body, roof);
  for (let i = 0; i < Math.floor(height / 22); i++) {
    const window = mesh(G.box, LIGHT, x + ((i * 7) % 3 - 1) * width * .22, 18 + i * 20, z + 5);
    window.scale.set(width * .1, 6, 1);
    citadel.add(window);
  }
};
for (const [x, width, height] of [[-190, 44, 96], [-128, 34, 140], [120, 38, 128], [186, 48, 84]]) tower(x, width, height, -552, SHADE);
for (const [x, width, height] of [[-62, 40, 150], [0, 58, 215], [64, 40, 165]]) tower(x, width, height, -545);

const noise = (a: number, b: number) => Math.abs(Math.sin(a * 12.9 + b * 78.2) * 43758.5) % 1;
/** Jalur lampu di antara pelat baja. */
const isLight = (a: number) => Math.abs(a) === 3 || Math.abs(a) === 9;

/** Geladak benteng di atas awan, menjelang malam. */
export const theme: Theme = {
  sky: [[-1, 0x8a4a74], [0, 0xc9647c], [.13, 0x84437c], [.4, 0x37255f], [1, 0x130e30]],
  fog: 0x8a4a74,
  hemisphere: [0xdcc4f0, 0x4a2c5c, .8],
  light: [0xffd6d0, .7],
  sun: { color: 0xffd9b0, x: -120, y: 60, scale: .8 },
  ground: { color: 0x59527c, specular: 0x8a6a9a },
  peaks: [0x6d3a6b, 0x7a4272, 0x5c3162, 0x6d3a6b, 0x854a78],
  materials: { rock: 0x5e5a8c, rock2: 0x454270, green: 0x3a3d60, cloud: 0xa8688c, foam: 0xc6f26b, plum: 0x9ccc3c, dark: 0x263140, eye: 0xff2e63, shot: 0xff6a2a, laser: 0x6ff2ff },
  emissive: { green: 0x141c10, plum: 0x1c3000, cloud: 0x3a1a30 },
  sight: { near: 0xfff3dc, far: 0x6ff2ff },
  hills: { near: 48, far: 105, height: 2.1 },
  horizon: citadel,
  // Lampu landasan yang melesat
  placeStreak(m, z) {
    m.position.set(range(-70, 70), .7, z);
    m.scale.set(.3, .08, range(3, 10));
  },
  terrain: {
    animated: false,
    height: (a, b) => isLight(a) ? -1.2 : noise(Math.floor(a / 2), Math.floor(b / 3)) * .7 - .8,
    color(a, b) {
      if (isLight(a)) return [1.9, 2.6, .8];
      const h = noise(Math.floor(a / 2), Math.floor(b / 3)) * .35;
      return [.75 + h, .75 + h, .8 + h];
    }
  }
};
