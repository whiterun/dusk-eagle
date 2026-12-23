import { chapters } from '../chapters';
import { DIFFICULTIES } from '../engine/difficulty';
import { clearOf, currentChapter, isOpen, RANKS } from '../engine/progress';
import { S } from '../engine/state';
import { begin, setChapter } from '../game';
import { tr } from '../i18n';
import { $ } from './dom';

let selected = 0;
const css = (color: number) => '#' + color.toString(16).padStart(6, '0');
/** Letak titik pada peta dalam persen; naik turun supaya terbaca sebagai rute. */
const spot = (i: number) => ({ x: 12 + i / (chapters.length - 1) * 76, y: i % 2 ? 28 : 72 });
const nodes = () => [...$('route').querySelectorAll('button')];

const status = (i: number) => {
  const done = clearOf(i);
  if (done) return tr('Cleared: {level}, {rank}', { level: tr(DIFFICULTIES[done.level].name), rank: RANKS[done.rank] });
  return tr(isOpen(i) ? 'Not cleared yet' : 'Locked');
};

export function drawMap() {
  const { name, boss } = chapters[selected];
  $('mapname').textContent = `${selected + 1}. ${name}`;
  $('mapinfo').textContent = `${tr('Boss: {name}', { name: boss.name })}. ${status(selected)}.`;
  nodes().forEach((b, i) => {
    b.disabled = !isOpen(i);
    b.className = clearOf(i) ? 'done' : '';
    b.setAttribute('aria-pressed', String(i === selected));
    b.setAttribute('aria-label', `${i + 1}. ${chapters[i].name}. ${status(i)}`);
  });
  $('route').querySelectorAll('line').forEach((l, i) => l.classList.toggle('open', isOpen(i + 1)));
}

/** Pilih chapter; dunianya langsung tampil di latar. */
function select(i: number) {
  selected = i;
  if (S.index !== i) setChapter(i);
  drawMap();
}

export function openMap(index = currentChapter()) {
  $('title').hidden = true; $('map').hidden = false;
  select(index);
  nodes()[selected].focus();
}

export function setupMap() {
  const lines = chapters.slice(1).map((_, i) => { const a = spot(i), b = spot(i + 1); return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`; });
  $('route').innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines.join('')}</svg>` + chapters.map(({ theme }, i) => {
    const { x, y } = spot(i);
    return `<button type="button" style="left:${x}%;top:${y}%;--from:${css(theme.sky[2][1])};--to:${css(theme.ground.color)}">${i + 1}</button>`;
  }).join('');
  nodes().forEach((b, i) => { b.onclick = () => select(i); });
  $('route').addEventListener('keydown', e => {
    const next = selected + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0);
    if (next === selected || !chapters[next] || !isOpen(next)) return;
    e.preventDefault();
    select(next);
    nodes()[next].focus();
  });
  $('mapfly').onclick = () => begin({ chapter: selected });
}
