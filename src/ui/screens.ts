import { tuning } from '../engine/difficulty';
import { RANKS } from '../engine/progress';
import { S } from '../engine/state';
import { language, num, tr } from '../i18n';
import type { Chapter } from '../types';
import { $ } from './dom';

export function showFlight() {
  $('title').hidden = $('map').hidden = $('end').hidden = $('ending').hidden = true;
  $('hud').hidden = $('mini').hidden = false;
  $('pad').classList.add('on');
  (document.activeElement as HTMLElement | null)?.blur();
}

export function showTitle() {
  $('title').hidden = false;
  $('map').hidden = $('ending').hidden = $('end').hidden = $('hud').hidden = $('mini').hidden = true;
  $('start').focus();
}

/** Tombol yang tersedia di panel; yang pertama mendapat fokus. */
type Action = 'next' | 'toending' | 'resume' | 'again' | 'toboss';

function showPanel(title: string, text: string, actions: Action[], pickDifficulty: boolean) {
  $('etitle').textContent = title; $('etext').textContent = text;
  $('end').hidden = false; $('mini').hidden = true;
  $('pad').classList.remove('on');
  for (const id of ['next', 'toending', 'resume', 'again', 'toboss'] as const) $(id).hidden = !actions.includes(id);
  $('ediff').hidden = !pickDifficulty;
  $('tomap').hidden = S.mode !== 'over';
  $(actions[0]).focus();
}

/** Layar penutup cerita, di atas pemandangan terbang pulang. */
export function showEnding({ title, text }: NonNullable<Chapter['ending']>) {
  $('title').hidden = true; $('ending').hidden = false;
  $('endingtitle').textContent = tr(title);
  $('endingtext').replaceChildren(...text.map(s => { const p = document.createElement('p'); p.textContent = tr(s); return p; }));
  $('endingmap').focus();
}

export function showPause() {
  $('again').textContent = tr('Restart stage');
  showPanel(tr('Paused'), tr('Your plane is waiting in the air.'), ['resume', 'again'], false);
}

export function showResult({ won, record, total, rank, last }: { won: boolean; record: boolean; total: number; rank: number; last: boolean }) {
  const { victory } = S.chapter;
  const level = language() === 'id' ? tr(tuning.name).toLowerCase() : tr(tuning.name);
  const text = won ? [tr(victory.text), tr('Your rank: {rank}.', { rank: RANKS[rank] })] : [];
  text.push(tr('Difficulty: {level}. Score {score}, {kills} of {total} enemies shot down.', { level, score: num(S.score), kills: S.kills, total }));
  text.push(record ? tr('New record!') : tr('Best: {best}.', { best: num(S.best) }));
  const more = won && !last;
  $('again').textContent = tr(won && last ? 'Play from the start' : 'Restart stage');
  $('next').textContent = tr('Continue to stage {n}', { n: S.index + 2 });
  showPanel(tr(won ? victory.title : 'Plane down'), text.join(' '), more ? ['next', 'again'] : won && S.chapter.ending ? ['toending', 'again'] : won || !S.reached ? ['again'] : ['again', 'toboss'], !more);
}
