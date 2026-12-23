import { options, S } from './state';

export interface Tuning {
  /** Pengali kerusakan yang diterima pemain. */
  damage: number;
  /** Pengali jeda tembakan musuh. */
  cooldown: number;
  /** Pengali kecepatan peluru musuh. */
  shotSpeed: number;
  /** Pengali ketahanan bos. */
  bossHp: number;
  /** Perisai yang dipulihkan cincin emas. */
  heal: number;
  bombs: number;
}

export interface Difficulty extends Tuning { name: string; note: string }

export const DIFFICULTIES: Difficulty[] = [
  { name: 'Easy', note: 'Your shield lasts longer and enemies fire less often.', damage: .55, cooldown: 1.6, shotSpeed: .8, bossHp: .7, heal: 28, bombs: 4 },
  { name: 'Normal', note: 'A balanced challenge.', damage: 1, cooldown: 1, shotSpeed: 1, bossHp: 1, heal: 18, bombs: 3 },
  { name: 'Hard', note: 'Faster, denser shots, tougher bosses, fewer bombs.', damage: 1.4, cooldown: .65, shotSpeed: 1.25, bossHp: 1.3, heal: 12, bombs: 2 }
];

/** Tingkat yang sedang berlaku, sudah termasuk penyesuaian dari chapter. */
export let tuning: Difficulty = DIFFICULTIES[options.difficulty];

export function retune() {
  tuning = { ...DIFFICULTIES[options.difficulty], ...S.chapter?.tuning?.[options.difficulty] };
}

/** Rekor dipisah per tingkat; Normal memakai kunci lama. */
export const bestKey = () => options.difficulty === 1 ? 'best' : 'best-' + options.difficulty;
