import { chapters } from './chapters';
import { boom, playMusic, startAudio } from './engine/audio';
import { applyTheme, centerHorizon, moveBackdrop } from './engine/backdrop';
import { moveDyingBoss, moveEnemyShots, moveShots } from './engine/combat';
import { countFoes, runStep } from './engine/commands';
import { bestKey, retune, tuning } from './engine/difficulty';
import { moveEffects, shock } from './engine/effects';
import { chance, range } from './engine/math';
import { rankOf, recordClear } from './engine/progress';
import { CRUISE, held, keys, options, S, world } from './engine/state';
import { save } from './engine/storage';
import { moveCamera, scene } from './engine/view';
import { moveFoes } from './entities/foes';
import { controlPlayer, posePlayer, resetPlayer, tintSights } from './entities/player';
import { moveThings, spawnBomb, spawnRing } from './entities/things';
import { drawHud, resetHud, showBoss } from './ui/hud';
import { showFlight, showPause, showResult, showTitle } from './ui/screens';

export interface Flight { chapter?: number; dist?: number; score?: number; kills?: number; hp?: number; bombs?: number }

export function setChapter(index: number) {
  S.index = index; S.chapter = chapters[index];
  retune();
  applyTheme(S.chapter.theme);
  tintSights(S.chapter.theme);
}

function clearWorld() {
  for (const list of [world.foes, world.shots, world.eshots, world.things]) for (const o of list) if (o.g) scene.remove(o.g);
  if (S.boss) scene.remove(S.boss.g);
  Object.assign(world, { foes: [], shots: [], eshots: [], things: [] });
}

/** Mulai penerbangan; `dist` lebih dari 0 berarti melanjutkan di tengah chapter. */
export function begin(o: Flight = {}) {
  clearWorld();
  startAudio();
  setChapter(o.chapter ?? 0);
  Object.assign(S, {
    mode: 'play', dist: o.dist ?? 0, score: o.score ?? 0, kills: o.kills ?? 0, hp: o.hp || 100, bombs: o.bombs ?? tuning.bombs, en: 1, speed: CRUISE,
    roll: 0, rd: 1, safe: 1, shake: 0, red: 0, cool: 0, ch: 0, lock: null, bombT: 0, boss: null, warned: false, tired: false
  });
  if (!o.dist) S.reached = false;
  resetPlayer();
  world.script = S.chapter.script.filter(step => step[0] >= S.dist);
  for (const k in keys) keys[k] = false;
  for (const k in held) held[k] = false;
  resetHud();
  showFlight();
}

/** Titik ulang tepat sebelum bos. */
export const bossCheckpoint = () => S.chapter.boss.at - 60;
export const nextChapter = () => S.index + 1 < chapters.length ? S.index + 1 : null;

export function togglePause() {
  if (S.mode === 'play') { S.mode = 'pause'; showPause(); }
  else if (S.mode === 'pause') { S.mode = 'play'; startAudio(); showFlight(); }
}

export function toTitle() {
  clearWorld();
  Object.assign(S, { boss: null, lock: null, mode: 'title', sx: 0, sy: 0 });
  resetHud();
  setChapter(0);
  showTitle();
}

function finish(won: boolean) {
  S.mode = 'over'; S.won = won;
  const record = S.score > S.best;
  if (record) { S.best = S.score; save(bestKey(), S.best); }
  const total = countFoes(S.chapter.script), rank = rankOf(S.kills, total);
  if (won) recordClear(S.index, options.difficulty, rank);
  showResult({ won, record, total, rank, last: nextChapter() === null });
}

function startBoss() {
  const boss = S.boss = S.chapter.boss.start();
  for (const e of boss.parts) e.hp = Math.round(e.hp * tuning.bossHp);
  boss.max = boss.parts.reduce((n, e) => n + e.hp, 0);
  S.reached = true;
  showBoss(S.chapter.boss.name);
}

function moveBoss(dt: number) {
  const boss = S.boss!;
  boss.t += dt;
  boss.tick(dt);
  if (boss.t > 3 && (boss.ringT -= dt) < 0) { // bantuan berkala selama pertarungan
    boss.ringT = 13;
    spawnRing(range(-11, 11), range(5, 12));
    if (chance(.4)) spawnBomb(range(-11, 11), range(5, 12));
  }
}

function endFlight() {
  if (S.mode !== 'dying') { finish(false); return; }
  shock(S.boss!.pos, 45, 0xffe27a);
  boom(true);
  scene.remove(S.boss!.g);
  showBoss(null);
  finish(true);
}

/** Satu langkah permainan; dt dalam detik. */
export function update(dt: number) {
  S.t += dt;
  const playing = S.mode === 'play', flying = playing || S.mode === 'dying' || S.mode === 'down';
  if (S.mode === 'title') S.speed = 34;
  if (playing) controlPlayer(dt);
  const advance = S.speed * dt;
  S.dist += advance;
  moveBackdrop(advance);
  if (playing) {
    while (world.script.length && world.script[0][0] <= S.dist) runStep(world.script.shift()!);
    if (!S.boss && S.dist > S.chapter.boss.at) startBoss();
    if (S.boss) moveBoss(dt);
  }
  if (flying) {
    moveFoes(dt);
    moveThings(dt, advance);
    moveShots(dt);
    moveEnemyShots(dt);
    if (S.mode === 'dying') moveDyingBoss(dt);
    if (!playing && (S.end -= dt) < 0) endFlight();
    playMusic();
  }
  moveEffects(dt, advance);
  posePlayer(dt);
  moveCamera(dt);
  centerHorizon();
  if (S.mode !== 'title') drawHud(dt);
}
