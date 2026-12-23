import { chapters } from '../chapters';
import { applyMute } from '../engine/audio';
import { bestKey, DIFFICULTIES, retune, tuning } from '../engine/difficulty';
import { currentChapter, loadProgress } from '../engine/progress';
import { options, S } from '../engine/state';
import { load, save } from '../engine/storage';
import { begin, bossCheckpoint, nextChapter, togglePause, toTitle } from '../game';
import { hasTranslation, setLanguage, tr, type Language } from '../i18n';
import { $, all } from './dom';
import { drawMap, openMap, setupMap } from './map';
import { showEnding } from './screens';

// Elemen HTML dengan teks tetap, diingat bersama teks Inggrisnya
const fixed = all('span,button,dt,dd,h1,p').filter(e => !e.children.length && hasTranslation(e.textContent)).map(e => [e, e.textContent] as const);
const named = all('[aria-label]').filter(e => hasTranslation(e.getAttribute('aria-label')!)).map(e => [e, e.getAttribute('aria-label')!] as const);

function drawOptions() {
  for (const b of all('.mute')) b.textContent = tr(options.muted ? 'Sound: off' : 'Sound: on');
  $('auto').textContent = tr(options.autoFire ? 'Auto-fire: on' : 'Auto-fire: off');
  $('fire').hidden = options.autoFire;
  $('inv').textContent = tr(options.invert ? 'Y axis: inverted' : 'Y axis: normal');
}

export function setDifficulty(n: 0 | 1 | 2) {
  options.difficulty = n;
  retune();
  save('diff', n);
  S.best = Number(load(bestKey())) || 0;
  for (const g of all('.diff')) {
    g.querySelector('span')!.textContent = tr('Difficulty');
    g.querySelectorAll('button').forEach((b, i) => { b.setAttribute('aria-pressed', String(i === n)); b.textContent = tr(DIFFICULTIES[i].name); });
    g.querySelector('p')!.textContent = tr(tuning.note);
  }
}

/** Tombol utama: chapter pertama untuk pemain baru, atau lanjut dari kemajuan terakhir. */
function drawStart() {
  const n = currentChapter();
  $('start').textContent = n ? tr('Continue to stage {n}', { n: n + 1 }) : tr('Fly');
}

function backToTitle() { drawStart(); toTitle(); }

export function changeLanguage(l: Language) {
  setLanguage(l);
  document.documentElement.lang = l;
  for (const [e, s] of fixed) e.textContent = tr(s);
  for (const [e, s] of named) e.setAttribute('aria-label', tr(s));
  for (const b of all('.lang button')) b.setAttribute('aria-pressed', String(b.dataset.l === l));
  drawStart();
  drawMap();
  drawOptions();
  setDifficulty(options.difficulty);
}

export function toggleMute() { options.muted = !options.muted; save('mute', options.muted ? 1 : 0); applyMute(); drawOptions(); }

export function setupMenu() {
  loadProgress();
  for (const g of all('.diff')) {
    g.innerHTML = '<span></span><div>' + DIFFICULTIES.map(() => '<button type="button"></button>').join('') + '</div><p></p>';
    g.querySelectorAll('button').forEach((b, i) => { b.onclick = () => setDifficulty(i as 0 | 1 | 2); });
  }
  for (const b of all('.lang button')) b.onclick = () => changeLanguage(b.dataset.l as Language);
  for (const b of all('.mute')) b.onclick = () => { toggleMute(); if (S.mode === 'play') b.blur(); };
  $('auto').onclick = () => { options.autoFire = !options.autoFire; save('auto', options.autoFire ? 1 : 0); drawOptions(); };
  $('inv').onclick = () => { options.invert = !options.invert; save('inv', options.invert ? 1 : 0); drawOptions(); };
  $('start').onclick = () => begin({ chapter: currentChapter() });
  $('chapters').onclick = () => openMap();
  $('tomap').onclick = () => { const index = S.won && nextChapter() !== null ? S.index + 1 : S.index; backToTitle(); openMap(index); };
  $('toending').onclick = () => { const { ending } = S.chapter; backToTitle(); showEnding(ending!); };
  $('endingmap').onclick = () => { backToTitle(); openMap(chapters.length - 1); };
  $('mapback').onclick = $('endingmenu').onclick = backToTitle;
  $('map').addEventListener('keydown', e => { if (e.key === 'Escape') backToTitle(); });
  setupMap();
  $('next').onclick = () => begin({ chapter: S.index + 1, score: S.score, bombs: Math.max(tuning.bombs, S.bombs) });
  $('again').onclick = () => begin({ chapter: S.mode === 'over' && S.won && nextChapter() === null ? 0 : S.index });
  $('toboss').onclick = () => begin({ chapter: S.index, dist: bossCheckpoint(), kills: S.kills });
  $('menu').onclick = backToTitle;
  $('resume').onclick = $('bpause').onclick = togglePause;
}
