import { beforeAll, expect, it } from 'vitest';
import { begin, setChapter } from '../src/game';
import { changeLanguage, setDifficulty, setupMenu } from '../src/ui/menu';
import baseline from './fixtures/baseline.json';
import { play, seed } from './bot';

export type Run = [name: keyof typeof baseline, chapter: number, difficulty: 0 | 1 | 2, seed: number, invincible: boolean];

export function setupGame() { beforeAll(() => { setChapter(0); setupMenu(); changeLanguage('en'); }); }

/**
 * Bandingkan permainan dengan rekaman dari versi satu berkas, untuk menjaga agar penyusunan ulang kode tidak mengubah permainan.
 * Kalau keseimbangan memang sengaja diubah, ganti isi baseline.json dengan keluaran play() yang baru.
 */
export function expectBaseline(runs: Run[]) {
  setupGame();
  it.each(runs)('%s sama dengan rekaman acuan', (name, chapter, difficulty, value, invincible) => {
    setDifficulty(difficulty);
    begin({ chapter });
    seed(value);
    expect(play({ invincible })).toEqual(baseline[name]);
  });
}
