import {
  BoxGeometry, BufferGeometry, ColorManagement, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry,
  Mesh, MeshBasicMaterial, MeshPhongMaterial, OctahedronGeometry, TorusGeometry,
  type Material, type MeshBasicMaterialParameters, type MeshPhongMaterialParameters, type Object3D
} from 'three';
import type { Point } from '../types';

// Palet ditulis sebagai warna layar apa adanya, jadi konversi ruang warna dimatikan.
// Harus dijalankan sebelum warna pertama dibuat.
ColorManagement.enabled = false;

export const matte = (color: number, extra?: MeshPhongMaterialParameters) =>
  new MeshPhongMaterial({ color, flatShading: true, shininess: 8, specular: 0x222222, side: DoubleSide, ...extra });
export const glow = (color: number, extra?: MeshBasicMaterialParameters) => new MeshBasicMaterial({ color, fog: false, ...extra });

/** Bahan bersama. Tema chapter mengganti warna sebagian di antaranya. */
export const M = {
  white: matte(0xfff6e8), red: matte(0xe8401c), glass: matte(0x0c6f8c), grey: matte(0x8e9aa0), dark: matte(0x3b1c36), plum: matte(0x6b2a55),
  eye: glow(0xff2e63), fire: glow(0xffe27a), laser: glow(0x00b7ff), lock: glow(0x2dff9e), shot: glow(0xff1f5a), gold: matte(0xffc02e, { emissive: 0x7a4a00 }),
  rock: matte(0xb2694f), rock2: matte(0x7f4a4a), green: matte(0x3f7d4e), cloud: matte(0xfff0dc, { emissive: 0x6b4a3a }), flash: glow(0xffffff),
  foam: new MeshBasicMaterial({ color: 0x9fd6c8 }), lava: glow(0xff8a1f, { side: DoubleSide }), ember: matte(0x5a2a26, { emissive: 0x7a2400 })
};

/** Setiap tema wajib mengisi semua warna ini, supaya tidak ada yang tertinggal dari chapter sebelumnya. */
export type ThemeMaterials = Record<'rock' | 'rock2' | 'green' | 'cloud' | 'foam' | 'plum' | 'dark' | 'eye' | 'shot' | 'laser', number>;

export function mesh<T extends Material>(geometry: BufferGeometry, material: T, x = 0, y = 0, z = 0): Mesh<BufferGeometry, T> {
  const o = new Mesh(geometry, material);
  o.position.set(x, y, z);
  return o;
}

export function group(...children: Object3D[]) {
  const g = new Group();
  g.add(...children);
  return g;
}

/** Lempeng bersegi: garis tepi ditambah dua puncak di kedua sisinya. */
export function slab(outline: Point[], offset: Point) {
  const center = outline.reduce<number[]>((a, q) => a.map((v, i) => v + q[i] / outline.length), [0, 0, 0]);
  const out: number[] = [];
  for (const side of [1, -1]) outline.forEach((q, i) => out.push(...q, ...outline[(i + 1) % outline.length], ...center.map((v, k) => v + offset[k] * side)));
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(out, 3));
  g.computeVertexNormals();
  return g;
}

export const flip = (outline: Point[]) => outline.map(([x, y, z]): Point => [-x, y, z]);

/** Goyangkan titik berdasarkan posisinya, supaya sambungan antar segitiga tidak robek. */
function rough(g: BufferGeometry, amount: number) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const jitter = (k: number) => {
      const s = Math.sin(Math.round(x * 50) * 12.9 + Math.round(y * 50) * 78.2 + Math.round(z * 50) * 37.7 + k) * 43758.5;
      return (s - Math.floor(s) - .5) * amount;
    };
    p.setXYZ(i, x + jitter(1), y + jitter(2), z + jitter(3));
  }
  return g;
}

export const G = {
  nose: new ConeGeometry(.62, 3.4, 5).rotateX(-Math.PI / 2), hull: new CylinderGeometry(.62, .42, 2.2, 5).rotateX(-Math.PI / 2),
  octa: new OctahedronGeometry(1), box: new BoxGeometry(1, 1, 1), cone: new ConeGeometry(1, 1, 6), ball: new IcosahedronGeometry(1, 1),
  ring: new TorusGeometry(2.6, .32, 5, 12), bolt: new BoxGeometry(.2, .2, 5),
  pillar: rough(new CylinderGeometry(.8, 1.1, 1, 7, 4), .22), hill: rough(new ConeGeometry(1, 1, 8, 4), .2), puff: rough(new IcosahedronGeometry(1, 1), .25)
};

/** Mata menyala milik musuh. */
export function eye(size: number, y: number, z: number) {
  const m = mesh(G.octa, M.eye, 0, y, z);
  m.scale.setScalar(size);
  return m;
}
