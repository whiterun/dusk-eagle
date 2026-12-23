import { clamp, vec } from './math';
import { load } from './storage';
import type { Boss, Chapter, EnemyShot, Foe, Mode, Shot, Thing } from '../types';
import type { Step } from './commands';

export const CRUISE = 46, BOOST = 84, BRAKE = 26;
/** Jarak munculnya musuh dan rintangan di depan pemain. */
export const SPAWN = -270;
export const LIMITS = { x: 17, bottom: 1.8, top: 17 };

/** Keadaan satu penerbangan. */
export const S = {
  mode: 'title' as Mode,
  /** Urutan chapter yang aktif, mulai dari 0. */
  index: 0,
  chapter: undefined as unknown as Chapter,
  t: 0, dist: 0, best: 0, score: 0, kills: 0,
  hp: 100, bombs: 3,
  /** Tenaga mesin untuk boost dan rem, 0 sampai 1. */
  en: 1, tired: false, speed: CRUISE,
  sx: 0, sy: 0,
  roll: 0, rd: 1,
  /** Sisa detik kebal setelah terkena. */
  safe: 1,
  shake: 0, red: 0, cool: 0, bombT: 0, end: 0,
  /** Lama tombol kunci ditahan. */
  ch: 0,
  lock: null as Foe | null, last: null as Foe | null,
  boss: null as Boss | null,
  warned: false, reached: false, won: false
};

/** Posisi pemain dan arah bidikannya. */
export const P = { p: vec(0, 7, 0), a: vec(0, 0, 0) };

export const world = {
  foes: [] as Foe[], shots: [] as Shot[], eshots: [] as EnemyShot[], things: [] as Thing[], script: [] as Step[]
};

export const keys: Record<string, boolean> = {};
export const held: Record<string, boolean> = {};
export const stick = { x: 0, y: 0, ox: 0, oy: 0, on: false, id: null as number | null };

export const options = {
  difficulty: clamp(parseInt(load('diff') ?? '1', 10) || 0, 0, 2) as 0 | 1 | 2,
  invert: load('inv') === '1',
  // Tembak otomatis: bawaan nyala di layar sentuh, mati di komputer
  autoFire: (load('auto') ?? (matchMedia('(pointer:coarse)').matches ? '1' : '0')) === '1',
  muted: load('mute') === '1',
  calm: matchMedia('(prefers-reduced-motion:reduce)').matches
};
