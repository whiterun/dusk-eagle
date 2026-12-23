import { beforeEach, expect, it } from 'vitest';
import { chapters } from '../src/chapters';
import { clearOf, currentChapter, isOpen, loadProgress, recordClear } from '../src/engine/progress';
import { S } from '../src/engine/state';
import { load, save } from '../src/engine/storage';
import { changeLanguage } from '../src/ui/menu';
import { setupGame } from './replay';

setupGame();
const $ = (id: string) => document.getElementById(id) as HTMLButtonElement;
const nodes = () => [...document.querySelectorAll<HTMLButtonElement>('#route button')];

beforeEach(() => { localStorage.clear(); loadProgress(); changeLanguage('en'); $('mapback').click(); });

it('pemain baru hanya bisa memilih chapter pertama', () => {
  expect($('start').textContent).toBe('Fly');
  $('chapters').click();
  expect($('map').hidden).toBe(false);
  expect(nodes().map(b => b.disabled)).toEqual(chapters.map((_, i) => i > 0));
});

it('menamatkan chapter membuka chapter berikutnya, dan tetap tersimpan', () => {
  recordClear(0, 1, 2);
  loadProgress(); // seperti memuat ulang halaman
  expect([isOpen(1), isOpen(2), currentChapter()]).toEqual([true, false, 1]);
  $('mapback').click();
  expect($('start').textContent).toBe('Continue to stage 2');
  $('chapters').click();
  expect($('mapname').textContent).toBe('2. Crater Valley');
  expect(S.index).toBe(1);
  nodes()[0].click();
  expect($('mapinfo').textContent).toBe('Boss: Steel Ray. Cleared: Normal, Gold Eagle.');
  $('mapfly').click();
  expect([S.mode, S.index, $('map').hidden]).toEqual(['play', 0, true]);
});

it('hanya hasil yang lebih baik yang menggantikan catatan lama', () => {
  recordClear(0, 1, 2);
  recordClear(0, 0, 2);
  expect(clearOf(0)).toEqual({ level: 1, rank: 2 });
  recordClear(0, 2, 0);
  expect(clearOf(0)).toEqual({ level: 2, rank: 0 });
});

it('semua chapter tamat: tombol utama kembali ke awal', () => {
  chapters.forEach((_, i) => recordClear(i, 1, 1));
  expect(currentChapter()).toBe(0);
});

it.each(['bukan json', 'null', '{"islands":{"level":9,"rank":"x"}}'])('data rusak diabaikan: %s', text => {
  save('progress', text);
  loadProgress();
  expect(clearOf(0)).toBeUndefined();
  expect(load('progress')).toBe(text);
});
