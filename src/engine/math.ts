import { MathUtils, Vector3 } from 'three';

/** Sumber angka acak permainan; uji otomatis menggantinya dengan yang berbenih tetap. */
export const random = { next: () => Math.random() };

export const range = (a: number, b: number) => a + random.next() * (b - a);
export const chance = (p: number) => random.next() < p;
export const vec = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const { clamp, lerp } = MathUtils;
