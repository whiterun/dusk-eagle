import { chapters } from '../chapters';
import { load, save } from './storage';

export const RANKS = ['Young Eagle', 'Silver Eagle', 'Gold Eagle'];
export const rankOf = (kills: number, total: number) => kills / total > .85 ? 2 : kills / total > .6 ? 1 : 0;

/** Hasil terbaik sebuah chapter yang sudah ditamatkan: indeks tingkat kesulitan dan pangkat. */
export interface Clear { level: number; rank: number }

/** Tersimpan per id chapter, jadi urutan chapter boleh berubah tanpa merusak kemajuan. */
let clears: Record<string, Clear> = {};

const valid = (n: unknown): n is number => n === 0 || n === 1 || n === 2;

export function loadProgress() {
  clears = {};
  try {
    const saved = JSON.parse(load('progress') ?? '{}');
    for (const { id } of chapters) if (valid(saved?.[id]?.level) && valid(saved[id].rank)) clears[id] = { level: saved[id].level, rank: saved[id].rank };
  } catch { /* data rusak: mulai dari kosong */ }
}

export const clearOf = (index: number): Clear | undefined => clears[chapters[index].id];

/** Catat kemenangan; tingkat kesulitan didahulukan, lalu pangkat. */
export function recordClear(index: number, level: number, rank: number) {
  const old = clearOf(index);
  if (old && old.level * 3 + old.rank >= level * 3 + rank) return;
  clears[chapters[index].id] = { level, rank };
  save('progress', JSON.stringify(clears));
}

// Saat pengembangan, alamat dengan ?unlock membuka semua chapter tanpa mengubah kemajuan
const unlockAll = import.meta.env.DEV && new URLSearchParams(location.search).has('unlock');

/** Chapter terbuka bila chapter sebelumnya, atau chapter itu sendiri, sudah ditamatkan. */
export const isOpen = (index: number) => index === 0 || unlockAll || !!clearOf(index) || !!clearOf(index - 1);

/** Tujuan berikutnya: chapter terbuka pertama yang belum ditamatkan; 0 bila semuanya sudah. */
export const currentChapter = () => Math.max(0, chapters.findIndex((_, i) => isOpen(i) && !clearOf(i)));
