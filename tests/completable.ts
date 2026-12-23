import { expect, it } from 'vitest';
import { chapters } from '../src/chapters';
import { clearOf } from '../src/engine/progress';
import { S } from '../src/engine/state';
import { begin } from '../src/game';
import { setDifficulty } from '../src/ui/menu';
import { play, seed } from './bot';
import { setupGame } from './replay';

/** Tamatkan chapter dalam rentang ini; dibagi per berkas uji supaya berjalan bersamaan. */
export function expectCompletable(from: number, to?: number) {
  setupGame();
  it.each(chapters.map((c, i) => [c.id, i] as const).slice(from, to))('%s bisa ditamatkan sampai bosnya kalah', (_, chapter) => {
    setDifficulty(1);
    begin({ chapter });
    seed(5);
    play({ invincible: true });
    expect(S.mode).toBe('over');
    expect(S.won).toBe(true);
    expect(clearOf(chapter)?.level).toBe(1);
    expect(document.getElementById('etitle')!.textContent).toBe(chapters[chapter].victory.title);
    expect(document.getElementById('next')!.hidden).toBe(chapter === chapters.length - 1);
  });
}
