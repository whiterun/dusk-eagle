import { AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial } from 'three';
import { range } from '../../engine/math';
import type { Theme } from '../../types';

/** Tirai aurora: terang di tepi bawah, lalu memudar ke atas. */
function curtain(x0: number, x1: number, y: number, height: number, phase: number, low: number, high: number) {
  const STEPS = 48, positions: number[] = [], colors: number[] = [], index: number[] = [], a = new Color(low), b = new Color(high);
  for (let i = 0; i <= STEPS; i++) {
    const k = i / STEPS, x = x0 + (x1 - x0) * k, base = y + Math.sin(k * 5 + phase) * 26, fade = Math.sin(k * Math.PI), ray = .65 + .35 * Math.sin(i * 1.9 + phase);
    positions.push(x, base, 0, x, base + height * .35, 0, x, base + height * (.8 + ray * .3), 0);
    for (const [c, light] of [[a, .75], [b, .4], [b, 0]] as const) colors.push(c.r * fade * ray * light, c.g * fade * ray * light, c.b * fade * ray * light);
    if (i < STEPS) for (const r of [0, 1]) { const q = i * 3 + r; index.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  return new Mesh(g, new MeshBasicMaterial({ vertexColors: true, blending: AdditiveBlending, transparent: true, depthWrite: false, fog: false, side: DoubleSide }));
}
const aurora = new Group();
aurora.add(curtain(-330, 180, 190, 150, 0, 0x4dffb0, 0x3a7dff), curtain(-60, 340, 235, 170, 2, 0x5affd0, 0xa04dff));
aurora.position.z = -590;

const noise = (a: number, b: number) => Math.abs(Math.sin(a * 12.9 + b * 78.2) * 43758.5) % 1;
/** Retakan sempit berisi air laut di antara lempeng es. */
const isCrack = (a: number, b: number) => a === Math.round(Math.sin(b * .31) * 3 + Math.sin(b * .13) * 2) || (b % 9 === 0 && Math.abs(a) < 6);

/** Fyord beku di bawah aurora. */
export const theme: Theme = {
  sky: [[-1, 0x7fbccd], [0, 0x8fcbd4], [.13, 0x4a8db3], [.38, 0x1e3f74], [1, 0x0a1535]],
  fog: 0x7fbccd,
  hemisphere: [0xd3e8ff, 0x2f5a86, .8],
  light: [0xdfeaff, .6],
  sun: { color: 0xf4f8ff, x: -170, y: 235, scale: .42 },
  ground: { color: 0x6ba3c9, specular: 0x6fa8c8 },
  peaks: [0x5a94b8, 0x6aa5c4, 0x4c84ab, 0x5a94b8, 0x76b0ca],
  materials: { rock: 0x7f9fc8, rock2: 0x5c7cae, green: 0xe4f1fb, cloud: 0x8fabd0, foam: 0xf4fbff, plum: 0xf0842a, dark: 0x452442, eye: 0xff2e63, shot: 0xff1f5a, laser: 0xffe24d },
  emissive: { green: 0x1a2c40, plum: 0x4a1c00, cloud: 0x16263f },
  sight: { near: 0xf4fbff, far: 0xffe24d },
  hills: { near: 48, far: 110, height: 1.4 },
  horizon: aurora,
  // Butiran salju
  placeStreak(m, z) {
    m.position.set(range(-70, 70), range(1, 28), z);
    m.scale.set(.16, .16, range(.4, 1.3));
  },
  terrain: {
    animated: false,
    height: (a, b) => isCrack(a, b) ? -1.6 : Math.abs(a) > 4 ? noise(a, b) * 2.4 - .8 : noise(a, b) * .5 - .7,
    color(a, b) {
      if (isCrack(a, b)) return [.2, .42, .62];
      const h = noise(a, b) * .25, snow = Math.abs(a) > 4 ? .45 : 0;
      return [.85 + h + snow, .88 + h + snow * .7, .92 + h + snow * .4];
    }
  }
};
