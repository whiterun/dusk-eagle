import { Group, type Vector3 } from 'three';
import { eye, flip, G, M, mesh, slab } from '../../engine/assets';
import { boom, hiss, tone } from '../../engine/audio';
import { fireAt, hurt } from '../../engine/combat';
import { tuning } from '../../engine/difficulty';
import { burst } from '../../engine/effects';
import { chance, clamp, lerp, range, vec } from '../../engine/math';
import { P, S } from '../../engine/state';
import { scene } from '../../engine/view';
import { bossPart } from '../../entities/foes';
import { say } from '../../ui/hud';
import type { Boss, Point } from '../../types';
import { SAND_COLORS, sendWave, spawnWhirl } from './hazards';

const DEPTH = -72;
/** Pukulan: aba-aba, lalu maju, lalu kembali. Sasarannya dikunci sebelum tangan meluncur, supaya sempat dihindari. */
const WARN = .95, LOCK = .6, OUT = .6, BACK = 1.1;
/** Hantaman tangan ke tanah: naik, lalu jatuh. */
const SLAM = .95;

const block = (width: number, height: number, depth: number, x: number, y: number, z: number, material = M.rock) => {
  const m = mesh(G.box, material, x, y, z);
  m.scale.set(width, height, depth);
  return m;
};

function buildHead() {
  const head = new Group(), cloth: Point[] = [[2.6, 4.4, 0], [5.4, 1.5, -1], [5.2, -5, -.6], [2.8, -4.4, .8]];
  const heart = eye(2.3, 0, 1.9), mask = new Group();
  mask.add(block(5.2, 6.6, 1.2, 0, 0, 3.2, M.gold), block(1, 2.6, 1.2, 0, -.4, 4, M.gold), block(1.1, 2.8, 1, 0, -4.4, 3, M.plum), block(2.4, .5, .4, 0, -2.3, 3.9, M.dark));
  for (const side of [-1, 1]) { const m = eye(.6, .9, 3.9); m.position.x = side * 1.4; m.scale.set(.85, .4, .4); mask.add(m, block(1.9, .35, .4, side * 1.4, 1.8, 3.9, M.dark)); }
  head.add(block(5.6, 7, 4.4, 0, 0, -.6, M.rock2), mesh(slab(cloth, [0, 0, .9]), M.plum), mesh(slab(flip(cloth), [0, 0, .9]), M.plum),
    block(6.2, 1.3, 5, 0, 4, 0, M.gold), block(.7, 2, .7, 0, 5.4, 2.4, M.gold), heart, mask);
  head.scale.setScalar(1.15);
  return { head, heart, mask };
}

function buildHand(side: number) {
  const hand = new Group(), fingers = new Group(), palm = mesh(G.octa, M.eye, 0, 0, 1.5);
  palm.scale.set(1.5, 1.5, 1);
  for (let i = 0; i < 4; i++) fingers.add(block(1, 3 - Math.abs(i - 1.4) * .5, 1.3, i * 1.25 - 1.9, 1.5, 0, i % 2 ? M.rock : M.rock2));
  fingers.position.y = 2.2;
  const thumb = block(1.1, 2.6, 1.2, -side * 3.1, .4, .2, M.rock2);
  thumb.rotation.z = side * .7;
  hand.add(block(5, 4.6, 2, 0, 0, 0), block(4.4, 1.2, 2.6, 0, -2.9, 0, M.gold), fingers, thumb, palm);
  hand.scale.setScalar(1.2);
  scene.add(hand);
  return { side, hand, fingers, palm, part: bossPart(palm, 52, 4), at: -9, aim: vec(0, 0, 0), aimed: true };
}

/** Raksasa Pasir: hancurkan kedua tangannya, lalu tembak wajah di balik topengnya. */
export function startSandColossus(): Boss {
  const g = new Group(), { head, heart, mask } = buildHead(), hands = [buildHand(-1), buildHand(1)], core = bossPart(heart, 135, 4.3);
  core.armor = true;
  const chest = mesh(G.puff, M.rock, 0, 0, DEPTH - 8), shoulders = [-1, 1].map(side => { const m = mesh(G.puff, M.rock2, side * 12, 0, DEPTH - 9); m.scale.set(6.5, 6, 5); return m; });
  chest.scale.set(13, 8, 6);
  g.add(head, chest, ...shoulders, ...hands.map(h => h.hand));
  scene.add(g);
  const parts = [...hands.map(h => h.part), core], home = vec(0, 0, 0), tmp = vec(0, 0, 0);
  const alive = () => hands.filter(h => h.part.hp > 0);
  let pattern = 0, slam = -9, slammed = true, spiral = 0, puff = 0, spin = 0, fell = -1;

  function moveHand(h: typeof hands[number], k: number) {
    const { t } = boss, { hand, side } = h, since = t - h.at;
    hand.visible = h.part.hp > 0;
    home.set(head.position.x * .5 + side * 11.5, lerp(-12, 8.5 + Math.sin(t * 1.3 + side) * 2, k), DEPTH + 10);
    hand.position.copy(home);
    let fist = 0;
    if (!h.aimed && since > LOCK) { h.aimed = true; h.aim.set(P.p.x, P.p.y, 3); hiss(.7, .4, 1300); }
    if (since < WARN) { // ditarik ke belakang dan bergetar
      fist = since / WARN;
      hand.position.z -= fist * 7; hand.position.x += Math.sin(t * 55) * .25;
    } else if (since < WARN + OUT + BACK) {
      const out = clamp((since - WARN) / OUT, 0, 1), back = clamp((since - WARN - OUT) / BACK, 0, 1);
      fist = 1 - back;
      home.z -= 7 * (1 - back);
      hand.position.lerpVectors(home, h.aim, back ? 1 - back * back * (3 - 2 * back) : out * out);
      if (hand.visible && hand.position.z > -6 && Math.hypot(hand.position.x - P.p.x, hand.position.y - P.p.y) < 4.4) hurt(18);
    }
    const drop = (t - slam) / SLAM;
    if (!slammed) hand.position.y = drop < .7 ? lerp(hand.position.y, 17, drop / .7) : lerp(17, 2, (drop - .7) / .3);
    else if (drop < 1.7) hand.position.y = lerp(2, hand.position.y, clamp((drop - 1) / .7, 0, 1));
    h.fingers.scale.y = 1 - fist * .6;
    hand.rotation.set(-.1, -side * .15, -side * .12 * (1 - fist));
    if (hand.visible && chance(.25)) burst(tmp.copy(hand.position).setY(hand.position.y - 4), 1, 4, SAND_COLORS);
  }

  function startSlam() { slam = boss.t; slammed = false; tone('sawtooth', 70, 190, .7, .25); }
  function endSlam() {
    slammed = true;
    boom(true);
    S.shake = Math.max(S.shake, .5);
    for (const h of alive()) burst(tmp.copy(h.hand.position).setY(1), 12, 16, SAND_COLORS);
    if (!alive().length) burst(tmp.set(head.position.x, 1, DEPTH + 6), 20, 18, SAND_COLORS);
    sendWave(DEPTH + 14);
  }

  function attack() {
    pattern++;
    if (core.armor) {
      const ready = alive(), h = ready[pattern % ready.length], n = pattern % 4;
      if (n === 1 || n === 3) { h.at = boss.t; h.aimed = false; tone('triangle', 90, 60, .7, .4); boss.cool = 2.3; }
      else if (n === 2) { for (const x of ready) for (const a of [-5, 0, 5]) fireAt(x.part.p, a, 0, 58); boss.cool = 1.6; }
      else { startSlam(); boss.cool = 2.4; }
      return;
    }
    const n = pattern % 3;
    if (n === 1) { spiral = 2; boss.cool = 1.2; }
    else if (n === 2) { startSlam(); boss.cool = 2.2; }
    else {
      spawnWhirl(-9, 6, DEPTH + 4, range(0, 6)); spawnWhirl(9, 6, DEPTH - 24, range(0, 6));
      for (const a of [-8, 0, 8]) fireAt(core.p, a, 0, 55);
      boss.cool = 2;
    }
  }

  const boss: Boss = {
    g, pos: head.position as Vector3, t: 0, cool: 3.6, ringT: 11, parts, core, max: 0,
    open() {
      fell = boss.t; mask.visible = false; slammed = true;
      burst(core.p, 24, 18, [0xffc02e, 0xffe3a3, 0xb2694f]);
      say('Sari', 'The mask is broken! Hit the face, and climb over the sand waves.');
    },
    tick(dt) {
      const { t } = boss, k = clamp(t / 3, 0, 1), rise = k * (2 - k), rage = fell >= 0;
      head.position.set(Math.sin(t * (rage ? .8 : .5)) * (rage ? 10 : 4) * rise, lerp(-14, 11.5 + Math.sin(t * 1.1) * (rage ? 2.5 : 1), rise), DEPTH);
      head.rotation.set(0, Math.sin(t * .5) * -.12, rage ? Math.sin(t * 1.7) * .1 : 0);
      chest.position.set(head.position.x * .5, lerp(-10, -1, rise), DEPTH - 8);
      for (const [i, m] of shoulders.entries()) m.position.set(head.position.x * .5 + (i ? 12 : -12), lerp(-9, 1.5, rise), DEPTH - 9);
      for (const h of hands) moveHand(h, rise);
      if (rage) heart.scale.setScalar(2.3 + Math.sin(t * 9) * .25);
      g.updateMatrixWorld(true);
      for (const e of parts) e.m!.getWorldPosition(e.p);
      if (t < 3) { if (chance(.6)) burst(tmp.set(range(-16, 16), 1, DEPTH + 4), 3, 15, SAND_COLORS); return; }
      if (!slammed) { if (t - slam > SLAM) endSlam(); return; }
      if (spiral > 0) { // dua lengan peluru yang berputar
        spiral -= dt; spin += dt * 2.6;
        if ((puff -= dt) < 0) { puff = .2; for (const s of [0, Math.PI]) fireAt(core.p, Math.cos(spin + s) * 7, Math.sin(spin + s) * 5.5, 52); }
        return;
      }
      if (rage && t - fell < 1.6) return;
      if ((boss.cool -= dt / tuning.cooldown) < 0) attack();
    }
  };
  say('Komodo', 'Wake up, Sand Colossus!');
  setTimeout(() => { if (S.boss === boss && S.mode === 'play' && core.armor) say('Sari', 'Its mask is solid. Destroy both hands first!'); }, 4500);
  return boss;
}
