import { BufferGeometry, Float32BufferAttribute, Group } from 'three';
import { glow, mesh } from '../../engine/assets';
import { range } from '../../engine/math';
import type { Theme } from '../../types';

/* Piramida di cakrawala: sisi terang dan sisi teduh */
const pyramids = new Group();
function face(points: number[], color: number) {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(points, 3));
  pyramids.add(mesh(g, glow(color, { side: 2 })));
}
for (const [x, width, height, z] of [[-210, 105, 128, -548], [-95, 62, 74, -544], [235, 80, 96, -548]]) {
  const ridge = x + width * .28;
  face([x - width, -4, z, ridge, -4, z, x, height, z], 0xefc583);
  face([ridge, -4, z, x + width, -4, z, x, height, z], 0xc98f58);
}

const noise = (a: number, b: number) => Math.abs(Math.sin(a * 12.9 + b * 78.2) * 43758.5) % 1;
/** Punggung bukit pasir yang melintang miring. */
const dune = (a: number, b: number) => Math.sin(b * .7 + a * .45 + Math.sin(a * .6) * .8);

/** Gurun di siang bolong. */
export const theme: Theme = {
  sky: [[-1, 0xf3dca6], [0, 0xf8e6b8], [.14, 0xa9dbd0], [.4, 0x3fa3c2], [1, 0x176a9c]],
  fog: 0xf3dca6,
  hemisphere: [0xfff3da, 0xb27a3c, .72],
  light: [0xfff0cc, .72],
  sun: { color: 0xfffdf0, x: 95, y: 255, scale: .7 },
  ground: { color: 0xd9a056, specular: 0x3a2a14 },
  peaks: [0xe3ab73, 0xe9b984, 0xd99c66, 0xe3ab73, 0xeec392],
  materials: { rock: 0xc87a42, rock2: 0xa05a36, green: 0xdfae62, cloud: 0xfffaf0, foam: 0xfff0c8, plum: 0x2f66b8, dark: 0x1b2a4d, eye: 0xff2e63, shot: 0xd80f45, laser: 0x0058d8 },
  emissive: { green: 0x2a1a00, plum: 0x061a3a, cloud: 0x5a5040 },
  sight: { near: 0x0a333d, far: 0xc4141f },
  hills: { near: 50, far: 120, height: 1.1 },
  horizon: pyramids,
  // Pasir yang terbawa angin
  placeStreak(m, z) {
    m.position.set(range(-70, 70), range(.6, 14), z);
    m.scale.set(.12, .12, range(2, 6));
  },
  terrain: {
    animated: false,
    height: (a, b) => Math.abs(a) > 4 ? dune(a, b) * 1.8 + .6 : dune(a, b) * .7 - .8,
    color(a, b) {
      const h = dune(a, b) * .16 + noise(a, b) * .1;
      return [.96 + h, .93 + h, .88 + h * .8];
    }
  }
};
