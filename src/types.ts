import type { Mesh, Object3D, Vector3 } from 'three';
import type { ThemeMaterials } from './engine/assets';
import type { Step } from './engine/commands';
import type { Tuning } from './engine/difficulty';

export type Mode = 'title' | 'play' | 'pause' | 'dying' | 'down' | 'over';
export type Point = [x: number, y: number, z: number];
export type Speaker = 'Sari' | 'Komodo';

/** Jenis musuh. Chapter mendaftarkan jenisnya sendiri lewat registerFoe(). */
export interface FoeKind {
  hp: number;
  points: number;
  radius: number;
  scale: number;
  /** Rentang jeda tembakan dalam detik. */
  cooldown: [min: number, max: number];
  /** Ketinggian moncong bila berbeda dari titik tengah model. */
  muzzleY?: number;
  /** Geseran titik kena terhadap posisi model. */
  hitY?: number;
  make(): Object3D;
  /** Kembalikan true bila musuh sudah habis dan sisa pembaruan dilewati. */
  move(foe: Foe, dt: number): boolean | void;
  /** Dipanggil sekali saat musuh ini dihancurkan. */
  died?(foe: Foe): void;
}

export interface Foe {
  /** Nama jenis; 'part' untuk bagian bos. */
  type: string;
  kind?: FoeKind;
  /** Model milik musuh; bagian bos memakai `m`, yang menempel pada model bos. */
  g?: Object3D;
  m?: Object3D;
  p: Vector3;
  hp: number;
  r: number;
  t: number;
  x: number;
  y: number;
  amp: number;
  ph: number;
  cool: number;
  /** Tidak dihitung dalam jumlah musuh tertembak. */
  extra?: boolean;
  /** Mengejar pemain. */
  home?: boolean;
  /** Kebal tembakan. */
  armor?: boolean;
  /** Kebal laser biasa; hanya mempan serangan yang lebih kuat. */
  mirror?: boolean;
  flash?: number;
  tx?: number;
  ty?: number;
  v?: Vector3;
}

export type Box = [x: number, y: number, halfWidth: number, halfHeight: number];

/** Benda yang ikut bergerak bersama dunia: rintangan dan barang yang bisa diambil. */
export interface Thing {
  g: Object3D;
  p: Vector3;
  pick?: 'ring' | 'bomb';
  boxes?: Box[];
  d?: number;
  off?: boolean;
  tick?(thing: Thing, dt: number): void;
}

export interface Shot {
  g: Object3D;
  p: Vector3;
  v: Vector3;
  l: number;
  dmg: number;
  seek?: Foe | null;
  area?: number;
}

export interface EnemyShot {
  g: Object3D;
  p: Vector3;
  v: Vector3;
  l: number;
  back?: boolean;
}

export interface Boss {
  g: Object3D;
  /** Pusat bos, untuk ledakan saat ia tumbang. */
  pos: Vector3;
  t: number;
  cool: number;
  ringT: number;
  parts: Foe[];
  /** Inti; terlindung sampai semua bagian lain hancur. */
  core: Foe;
  max: number;
  tick(dt: number): void;
  /** Dipanggil sekali saat inti terbuka. */
  open(): void;
  /** Dipanggil sekali saat inti hancur, sebelum ledakan penutup. */
  die?(): void;
}

export interface Theme {
  /** Warna langit dari bawah (-1) ke puncak (1). */
  sky: [height: number, color: number][];
  fog: number;
  hemisphere: [sky: number, ground: number, intensity: number];
  light: [color: number, intensity: number];
  sun: { color: number; x: number; y: number; scale: number };
  ground: { color: number; specular: number };
  peaks: [number, number, number, number, number];
  materials: ThemeMaterials;
  emissive: { green: number; plum: number; cloud: number };
  sight: { near: number; far: number };
  /** Jarak samping dan pengali tinggi pulau atau tebing. */
  hills: { near: number; far: number; height: number };
  /** Hiasan cakrawala khusus chapter. */
  horizon?: Object3D;
  /** Tempatkan satu garis penanda kecepatan, misalnya buih atau bara. */
  placeStreak(mesh: Mesh, z: number): void;
  terrain: Terrain;
}

export interface Terrain {
  /** true bila permukaan bergerak setiap bingkai. */
  animated: boolean;
  height(column: number, row: number, time: number): number;
  color(column: number, row: number): [r: number, g: number, b: number];
}

export interface Chapter {
  /** Kunci kemajuan yang tersimpan; jangan diubah setelah dirilis. */
  id: string;
  name: string;
  theme: Theme;
  script: Step[];
  boss: { name: string; at: number; start(): Boss };
  /** Nada dasar musik per birama. */
  music: [number, number, number, number];
  /** Penyesuaian kesulitan khusus chapter, dengan indeks tingkat kesulitan. */
  tuning?: Partial<Record<0 | 1 | 2, Partial<Tuning>>>;
  victory: { title: string; text: string };
  /** Penutup cerita, hanya untuk chapter terakhir. */
  ending?: { title: string; text: string[] };
}
