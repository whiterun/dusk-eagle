import { expect, it } from 'vitest';
import { chapters } from '../src/chapters';
import { harm } from '../src/engine/combat';
import { S } from '../src/engine/state';
import { begin, bossCheckpoint, update } from '../src/game';
import { setupGame } from './replay';

setupGame();
const $ = (id: string) => document.getElementById(id)!;

it('hanya chapter terakhir yang punya penutup', () => {
  expect(chapters.map(c => !!c.ending)).toEqual(chapters.map((_, i) => i === chapters.length - 1));
});

it('mengalahkan bos terakhir membuka layar penutup, lalu kembali ke peta', () => {
  const chapter = chapters.length - 1;
  begin({ chapter });
  begin({ chapter, dist: bossCheckpoint() });
  const fly = (frames: number) => { for (let i = 0; i < frames; i++) { S.safe = 1e9; update(1 / 60); } };
  fly(300);
  const boss = S.boss!;
  for (const e of boss.parts) if (e !== boss.core) harm(e, 9999);
  harm(boss.core, 9999);
  fly(240);
  expect($('toending').hidden).toBe(false);
  $('toending').click();
  expect([$('end').hidden, $('ending').hidden]).toEqual([true, false]);
  expect($('endingtext').children.length).toBe(chapters[chapter].ending!.text.length);
  $('endingmap').click();
  expect([$('ending').hidden, $('map').hidden]).toEqual([true, false]);
});
