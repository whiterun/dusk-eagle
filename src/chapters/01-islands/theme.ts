import { range } from '../../engine/math';
import type { Theme } from '../../types';

/** Laut kepulauan saat senja. */
export const theme: Theme = {
  sky: [[-1, 0xffcf9f], [0, 0xffdfae], [.16, 0xf6a27a], [.42, 0x4d93a0], [1, 0x12505e]],
  fog: 0xffcf9f,
  hemisphere: [0xffe6c8, 0x2a6470, .75],
  light: [0xffd9a8, .75],
  sun: { color: 0xfff4cf, x: -50, y: 62, scale: 1 },
  ground: { color: 0x14747e, specular: 0xffb27a },
  peaks: [0xe89a7c, 0xeea583, 0xdf8c74, 0xe89a7c, 0xf0ad89],
  materials: { rock: 0xb2694f, rock2: 0x7f4a4a, green: 0x3f7d4e, cloud: 0xfff0dc, foam: 0x9fd6c8, plum: 0x6b2a55, dark: 0x3b1c36, eye: 0xff2e63, shot: 0xff1f5a, laser: 0x00b7ff },
  emissive: { green: 0, plum: 0, cloud: 0x6b4a3a },
  sight: { near: 0x0a333d, far: 0xe8401c },
  hills: { near: 52, far: 130, height: 1 },
  // Buih ombak
  placeStreak(m, z) {
    m.position.set(range(-70, 70), .35, z);
    m.scale.set(range(.25, .6), .05, range(3, 9));
  },
  terrain: {
    animated: true,
    height: (a, b, t) => Math.sin(a * 1.7 + b * 2.3 + t * 1.6) * 1.1 + Math.sin(a * 3.1 - b * 1.3 + t) * .9 - 1.7,
    color: () => [1, 1, 1]
  }
};
