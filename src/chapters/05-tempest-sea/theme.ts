import { CylinderGeometry, Group } from 'three';
import { G, glow, mesh, slab } from '../../engine/assets';
import { range } from '../../engine/math';
import type { Theme } from '../../types';

/* Cakrawala: mercusuar yang masih menyala dan dua belalai air */
const horizon = new Group(), STONE = glow(0x2a3f42), SPOUT = glow(0x4d6a68);
const tower = mesh(new CylinderGeometry(7, 13, 92, 8), STONE, -120, 44, -545), lamp = mesh(new CylinderGeometry(8, 8, 12, 8), glow(0xffd98a), -120, 96, -545), cap = mesh(G.cone, STONE, -120, 109, -545), rock = mesh(G.hill, STONE, -120, 4, -546);
cap.scale.set(12, 14, 12); rock.scale.set(62, 34, 10);
const ray = mesh(slab([[-112, 100, -548], [-112, 92, -548], [170, 118, -548], [170, 176, -548]], [0, 0, .5]), glow(0xffd98a, { transparent: true, opacity: .16, depthWrite: false }));
horizon.add(rock, tower, lamp, cap, ray);
for (const [x, lean] of [[150, 1], [255, -1]]) for (let i = 0; i < 9; i++) {
  const puff = mesh(G.puff, SPOUT, x + Math.sin(i * .7) * 7 * lean, 8 + i * 21, -552);
  puff.scale.set(8 + i * i * .75, 14, 5);
  horizon.add(puff);
}

const swell = (a: number, b: number, t: number) => Math.sin(a * .7 + b * .9 + t * 2) + Math.sin(a * 1.9 - b * 1.1 + t * 1.4) * .6;

/** Laut lepas di tengah badai. */
export const theme: Theme = {
  sky: [[-1, 0x5e7f7a], [0, 0x88a596], [.12, 0x4c6b69], [.36, 0x263c43], [1, 0x0d171e]],
  fog: 0x5e7f7a,
  hemisphere: [0xcfe3da, 0x1c3a40, .8],
  light: [0xe8f0dc, .6],
  sun: { color: 0xc9d6c0, x: 60, y: 150, scale: .6 },
  ground: { color: 0x1f5254, specular: 0x9ab8ae },
  peaks: [0x486562, 0x527069, 0x3e5959, 0x486562, 0x5b7a72],
  materials: { rock: 0x55676b, rock2: 0x3d4d54, green: 0xc4dad2, cloud: 0x4a6063, foam: 0xd8ebe4, plum: 0xf06a3a, dark: 0x25233f, eye: 0xff2e63, shot: 0xff2458, laser: 0xfff07a },
  emissive: { green: 0x24302e, plum: 0x4a1400, cloud: 0x0c1618 },
  sight: { near: 0xf0f8f4, far: 0xfff07a },
  hills: { near: 48, far: 120, height: 1.3 },
  horizon,
  // Hujan
  placeStreak(m, z) {
    m.position.set(range(-60, 60), range(1, 30), z);
    m.scale.set(.05, range(1.6, 3.4), .05);
  },
  terrain: {
    animated: true,
    height: (a, b, t) => swell(a, b, t) * (Math.abs(a) > 3 ? 1.7 : .8) - .9,
    color(a, b) {
      const crest = Math.abs(Math.sin(a * 12.9 + b * 78.2) * 43758.5) % 1 > .86;
      return crest ? [2.6, 1.9, 1.8] : [1, 1, 1];
    }
  }
};
