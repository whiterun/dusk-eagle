import { CylinderGeometry, Group } from 'three';
import { G, glow, M, mesh, slab } from '../../engine/assets';
import { range } from '../../engine/math';
import type { Theme } from '../../types';

/* Gunung api di cakrawala */
const volcano = new Group();
const cone = mesh(new CylinderGeometry(26, 150, 170, 9), glow(0x3a1420), 0, 78, 0), lip = mesh(new CylinderGeometry(27, 31, 7, 9), M.lava, 0, 162, 0);
cone.scale.z = lip.scale.z = .12;
const flow = (outline: [number, number][]) => mesh(slab(outline.map(([x, y]) => [x, y, 24]), [0, 0, 1]), M.lava);
volcano.add(cone, lip, flow([[-16, 162], [-4, 162], [-14, 112], [-34, 58], [-26, 108]]), flow([[6, 162], [18, 162], [32, 100], [66, 34], [22, 104]]));
for (const [x, y, size] of [[4, 184, 24], [26, 208, 32], [62, 232, 40], [112, 250, 46]]) {
  const smoke = mesh(G.puff, glow(0x55202a), x, y, -6);
  smoke.scale.set(size * 1.4, size * .8, 4);
  volcano.add(smoke);
}
volcano.position.set(70, 0, -545);

/** Tiga sungai lava yang berkelok sepanjang lembah. */
const isLava = (a: number, b: number) =>
  Math.abs(a - Math.round(Math.sin(b * .23) * 3)) < 1 || Math.abs(a - 9 - Math.round(Math.sin(b * .17) * 2)) < 1 || Math.abs(a + 9 - Math.round(Math.cos(b * .2) * 2)) < 1;
const bump = (a: number, b: number) => Math.abs(Math.sin(a * 12.9 + b * 78.2) * 43758.5) % 1;

/** Lembah lava di malam hari. */
export const theme: Theme = {
  sky: [[-1, 0xd4552f], [0, 0xe8693a], [.13, 0xa8332f], [.36, 0x4c1a30], [1, 0x1c0d1f]],
  fog: 0xb8442c,
  hemisphere: [0xe7a48c, 0x8a2f1a, .8],
  light: [0xffd2b0, .7],
  sun: { color: 0xffe6c4, x: -190, y: 215, scale: .5 },
  ground: { color: 0x4a2c33, specular: 0x3a1a12 },
  peaks: [0x6e2430, 0x7d2a30, 0x5a1c2a, 0x6e2430, 0x8a3030],
  materials: { rock: 0x6a3f42, rock2: 0x4b2c38, green: 0x8a3216, cloud: 0x54303a, foam: 0xffb04a, plum: 0x35c2ae, dark: 0x14555a, eye: 0xff5fd2, shot: 0xff5fd2, laser: 0x8fe9ff },
  emissive: { green: 0x9a3000, plum: 0x0f4a42, cloud: 0x1a0a10 },
  sight: { near: 0xfff3dc, far: 0xffe27a },
  hills: { near: 46, far: 96, height: 1.9 },
  horizon: volcano,
  // Bara yang beterbangan
  placeStreak(m, z) {
    m.position.set(range(-70, 70), range(1, 26), z);
    m.scale.set(.14, .14, range(.6, 2));
  },
  terrain: {
    animated: false,
    height: (a, b) => isLava(a, b) ? -1.8 : bump(a, b) * 2 - 1.6,
    color(a, b) {
      if (isLava(a, b)) return [4.2, 1.5, .25];
      const h = bump(a, b);
      return [.75 + h * .4, .7 + h * .35, .75 + h * .35];
    }
  }
};
