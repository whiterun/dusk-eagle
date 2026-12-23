import { bomb, roll } from '../engine/combat';
import { clamp } from '../engine/math';
import { held, keys, S, stick } from '../engine/state';
import { togglePause } from '../game';
import { $, all } from './dom';
import { toggleMute } from './menu';

const SIDE: Record<string, number> = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };

function setupKeyboard() {
  const tapped: Record<number, number> = {};
  addEventListener('keydown', e => {
    if (S.mode === 'title' || S.mode === 'over') return;
    if (e.code === 'KeyP' || e.code === 'Escape') { if (!e.repeat) togglePause(); return; }
    if (e.code === 'KeyM' && !e.repeat) toggleMute();
    if (S.mode === 'pause') return;
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys[e.code] = true;
    if (e.code === 'KeyQ') roll(-1);
    if (e.code === 'KeyE') roll(1);
    if (e.code === 'KeyB' || e.code === 'KeyL') bomb();
    const side = SIDE[e.code];
    if (side) { if (S.t - (tapped[side] ?? -9) < .24) roll(side); tapped[side] = S.t; } // ketuk dua kali untuk barrel roll
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; stick.on = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.mode === 'play') togglePause(); });
}

/** Geser di mana saja pada layar untuk mengemudi. */
function setupStick() {
  const canvas = $('c');
  canvas.addEventListener('pointerdown', e => {
    if (stick.on) return;
    Object.assign(stick, { on: true, id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 });
    try { canvas.setPointerCapture(e.pointerId); } catch { /* penunjuk sudah lepas */ }
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== stick.id || !stick.on) return;
    stick.x = clamp((e.clientX - stick.ox) / 60, -1, 1); stick.y = clamp((stick.oy - e.clientY) / 60, -1, 1);
  });
  for (const n of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(n, e => { if (e.pointerId === stick.id) { stick.on = false; stick.id = null; } });
}

function setupPad() {
  for (const b of all('#pad button')) {
    const k = b.dataset.k!;
    const hold = (on: boolean) => { if (k === 'fire') keys.Space = on; else held[k] = on; };
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (k === 'roll') roll(); else if (k === 'bomb') bomb(); else hold(true);
    });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => hold(false));
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
}

export function setupInput() { setupKeyboard(); setupStick(); setupPad(); }
