import { later, tone } from '../engine/audio';
import { registerCommand } from '../engine/commands';
import { range } from '../engine/math';
import { S } from '../engine/state';
import { num, tr } from '../i18n';
import type { Speaker } from '../types';
import { $ } from './dom';

const FACES: Record<Speaker, string> = {
  Sari: '<path fill="#fff6e8" d="M14 60 12 28 30 10 48 24 50 60z"/><path fill="#e3d3bd" d="M30 10 48 24 50 60H34z"/><path fill="#fff6e8" d="M24 14 8 4l12 18z"/><path fill="#1c7fd0" d="m26 26 14-4 6 8-12 6z"/><circle cx="36" cy="28" r="3.4" fill="#0a333d"/><path fill="#ffc02e" d="m46 30 13 6-14 5z"/>',
  Komodo: '<path fill="#4b5a3c" d="M6 60 8 22 26 10 44 18 58 36 54 46 34 48 36 60z"/><path fill="#35422b" d="M8 22 26 10 30 26 14 40z"/><path fill="#ff2e63" d="m32 22 9 3-7 4z"/><path fill="#c9b98a" d="m34 48 20-2-3 5-16 4z"/><path fill="#6b2a55" d="M4 60 8 46l28 6 2 8z"/>'
};
let sayTime = 0;

/** Tampilkan pesan radio; `text` ditulis dalam bahasa Inggris dan diterjemahkan di sini. */
export function say(who: Speaker, text: string) {
  $('face').innerHTML = FACES[who];
  $('who').textContent = who; $('say').textContent = tr(text);
  $('comm').hidden = false;
  sayTime = 5;
  for (let i = 0; i < 4; i++) tone('square', who === 'Sari' ? range(700, 1000) : range(140, 220), 400, .05, .04, later(i * .07));
}

registerCommand('say', say);

export function showBoss(name: string | null) {
  $('boss').hidden = !name;
  if (name) $('bossname').textContent = name;
}

export function resetHud() { sayTime = 0; $('comm').hidden = true; showBoss(null); }

const fill = (id: string, amount: number) => { $(id).style.transform = `scaleX(${amount})`; };

export function drawHud(dt: number) {
  fill('hp', S.hp / 100); fill('en', S.en);
  $('score').textContent = num(S.score); $('bombs').textContent = tr('Bombs: {n}', { n: S.bombs });
  S.red = Math.max(0, S.red - dt * 1.5); $('hurt').style.opacity = String(S.red);
  if (S.boss) fill('bosshp', S.boss.parts.reduce((n, e) => n + Math.max(0, e.hp), 0) / S.boss.max);
  if (sayTime > 0 && (sayTime -= dt) <= 0) $('comm').hidden = true;
}
