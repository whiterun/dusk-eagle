import { Group, type Mesh, type Vector3 } from 'three';
import { eye, G, glow, M, mesh } from '../../engine/assets';
import { boom, tone } from '../../engine/audio';
import { fireAt, hurt } from '../../engine/combat';
import { tuning } from '../../engine/difficulty';
import { burst, shock } from '../../engine/effects';
import { clamp, lerp, range, vec } from '../../engine/math';
import { P, S } from '../../engine/state';
import { scene } from '../../engine/view';
import { bossPart } from '../../entities/foes';
import { say } from '../../ui/hud';
import type { Boss, Foe } from '../../types';
import { ICE, ICE_COLORS, sendSpikes, spawnPrism } from './hazards';

const DEPTH = -64, STRIDE = 4, STEP_TIME = .32;
/** Pose dasar kaki terhadap pusat tubuh: lutut dan telapak. */
const LEGS = [
  { knee: vec(-9, 1.5, 8), foot: vec(-11, 0, 10) }, { knee: vec(9, 1.5, 8), foot: vec(11, 0, 10) },
  { knee: vec(-13, 5, -4), foot: vec(-18, 0, -5) }, { knee: vec(13, 5, -4), foot: vec(18, 0, -5) }
];
const WARN = .95, SWEEP = 1.5;

/** Rentangkan balok atau kristal di antara dua titik. */
function stretch(m: Mesh, a: Vector3, b: Vector3, width: number, length = .5) {
  m.position.copy(a).add(b).multiplyScalar(.5);
  m.scale.set(width, width, Math.max(.01, a.distanceTo(b) * length));
  m.lookAt(b);
}

function buildBody() {
  const body = new Group();
  const hull = mesh(G.octa, M.dark); hull.scale.set(5.6, 3.4, 6.4);
  const belly = mesh(G.ball, M.plum, 0, 1, -7); belly.scale.set(5, 4, 5.4);
  body.add(hull, belly);
  for (const [x, y, z, size] of [[0, 5.4, -7, 3.4], [-3, 4.4, -8.5, 2.4], [3, 4.4, -8.5, 2.4], [0, 3.6, -2, 2]]) {
    const spike = mesh(G.octa, ICE, x, y, z);
    spike.scale.set(size * .35, size, size * .35);
    body.add(spike);
  }
  for (const [x, y] of [[-2.6, 1.5], [2.6, 1.5], [-1.2, 2.2], [1.2, 2.2]]) { const e = eye(.5, y, 3.2); e.position.x = x; body.add(e); }
  const fangs = [-1, 1].map(side => { const m = mesh(G.cone, M.white, side * 1.5, -2.6, 4.4); m.scale.set(.6, 2.6, .6); m.rotation.x = Math.PI; return m; });
  const heart = eye(2.1, -.2, 5), shell = mesh(G.puff, ICE, 0, -.2, 5);
  shell.scale.set(2.9, 2.5, 2.3);
  body.add(...fangs, heart, shell);
  return { body, heart, shell };
}

/** Laba-laba Beku: hancurkan kristal di keempat lututnya sampai ia roboh, lalu tembak intinya. */
export function startFrostSpider(): Boss {
  const g = new Group(), { body, heart, shell } = buildBody(), core = bossPart(heart, 125, 4.2);
  core.armor = true;
  const beam = mesh(G.box, glow(0xff1f5a)); beam.visible = false;
  g.add(body, beam);
  scene.add(g);
  const legs = LEGS.map(({ knee, foot }) => {
    const crystal = mesh(G.octa, M.eye), upper = mesh(G.octa, M.plum), lower = mesh(G.octa, M.dark);
    crystal.scale.set(1.9, 2.5, 1.9);
    g.add(crystal, upper, lower);
    return { base: { knee, foot }, crystal, upper, lower, part: bossPart(crystal, 28, 3.4), foot: vec(foot.x, 0, DEPTH + foot.z), from: vec(0, 0, 0), step: 1, raised: 0 };
  });
  const parts: Foe[] = [...legs.map(l => l.part), core], tmp = vec(0, 0, 0), aim = vec(0, 0, 0);
  let pattern = 0, fell = -1;
  /** Hentakan kaki depan: waktu mulai, kaki yang dipakai, dan lajur sasarannya. */
  const stomp = { at: -9, leg: 0, x: 0, done: true };
  const ray = { at: -9, y: 7, from: 1 };

  function moveLeg(l: typeof legs[number], i: number, dt: number) {
    const { knee, foot } = l.base, broken = l.part.hp <= 0, at = body.position;
    const homeX = at.x + foot.x, homeZ = at.z + foot.z;
    if (l.step >= 1 && Math.hypot(homeX - l.foot.x, homeZ - l.foot.z) > STRIDE && legs.every(o => o.step >= 1)) { l.step = 0; l.from.copy(l.foot); }
    if (l.step < 1) {
      l.step = Math.min(1, l.step + dt / STEP_TIME);
      l.foot.set(lerp(l.from.x, homeX, l.step), Math.sin(l.step * Math.PI) * 3, lerp(l.from.z, homeZ, l.step));
      if (l.step === 1) { l.foot.y = 0; burst(l.foot, 3, 7, ICE_COLORS); }
    }
    const lift = !stomp.done && stomp.leg === i ? Math.sin(clamp((boss.t - stomp.at) / .8, 0, 1) * Math.PI * .5) * 6 : 0;
    l.raised = lerp(l.raised, lift, lift ? 1 : .5);
    l.crystal.position.set(at.x + knee.x, at.y + knee.y + l.raised, at.z + knee.z);
    l.crystal.rotation.y += dt * 2;
    stretch(l.upper, tmp.set(at.x + Math.sign(knee.x) * 3, at.y, at.z + knee.z * .4), l.crystal.position, 1.1);
    l.lower.visible = !broken;
    if (!broken) stretch(l.lower, l.crystal.position, aim.set(l.foot.x, l.foot.y + l.raised * 1.4, l.foot.z), .95);
  }

  /** Dinding peluru dengan satu celah. */
  function fireWall(from: Vector3) {
    const gap = Math.floor(range(1, 7));
    for (let i = 0; i < 9; i++) if (i !== gap && i !== gap + 1) fireAt(from, (i - 4) * 4, 0, 48);
  }

  function startStomp() {
    const alive = [0, 1].filter(i => legs[i].part.hp > 0);
    // Kedua kaki depan patah: durinya muncul langsung dari bawah tubuh
    const leg = alive.length ? alive[pattern % alive.length] : -1;
    Object.assign(stomp, { at: boss.t, leg, x: P.p.x, done: false });
    tone('sawtooth', 60, 160, .7, .25);
  }

  function endStomp() {
    stomp.done = true;
    const foot = legs[stomp.leg]?.foot ?? body.position;
    burst(tmp.set(foot.x, .5, foot.z), 14, 16, ICE_COLORS);
    boom(false);
    S.shake = Math.max(S.shake, .4);
    for (const dx of core.armor ? [0] : [-7, 0, 7]) sendSpikes(clamp(stomp.x + dx, -17, 17), DEPTH + 12);
  }

  function attack() {
    pattern++;
    if (core.armor) {
      const n = pattern % 3;
      if (n === 1) { startStomp(); boss.cool = 1.9; }
      else if (n === 2) { fireWall(body.position); boss.cool = 1.8; }
      else { for (const l of legs) if (l.part.hp > 0) fireAt(l.part.p); boss.cool = 1.5; }
      return;
    }
    const n = pattern % 4;
    if (n === 1) {
      Object.assign(ray, { at: boss.t, y: Math.max(2.5, P.p.y), from: P.p.x > 0 ? -1 : 1 });
      tone('sine', 300, 1500, WARN, .2);
      boss.cool = .7;
    } else if (n === 2) { for (const x of [-9, 9]) spawnPrism(clamp(body.position.x + x, -15, 15), 9, DEPTH - 6, true); boss.cool = 1.8; }
    else if (n === 3) { startStomp(); boss.cool = 2; }
    else {
      for (let i = 0; i < 10; i++) fireAt(core.p, Math.cos(i * Math.PI / 5) * 9, Math.sin(i * Math.PI / 5) * 7, 50);
      boss.cool = 1.5;
    }
  }

  /** Sinar menyapu mendatar pada satu ketinggian: garis tipis menunjukkan jalurnya, baru kemudian sinar yang melukai. */
  function moveRay() {
    const since = boss.t - ray.at, hot = since > WARN;
    if (since > WARN + SWEEP) { beam.visible = false; return false; }
    const k = hot ? (since - WARN) / SWEEP : since / WARN, x = lerp(20, -20, k) * ray.from;
    beam.visible = true;
    // Titik (x, y) berada di bidang pemain; sinarnya diteruskan sampai ke belakang kamera
    stretch(beam, core.p, aim.set(x, ray.y, 0).sub(core.p).multiplyScalar(1.3).add(core.p), hot ? 1.5 + Math.sin(boss.t * 50) * .3 : .16, 1);
    if (hot && Math.abs(P.p.x - x) < 2 && Math.abs(P.p.y - ray.y) < 2) hurt(18);
    return true;
  }

  const boss: Boss = {
    g, pos: body.position, t: 0, cool: 3.6, ringT: 11, parts, core, max: 0,
    open() {
      fell = boss.t; shell.visible = false; stomp.done = true;
      say('Sari', 'It is down! Hit the core, and change height when the beam sweeps.');
    },
    die() { beam.visible = false; },
    tick(dt) {
      const { t } = boss, at = body.position, k = clamp(t / 3, 0, 1), rage = fell >= 0, drop = rage ? clamp((t - fell) / .7, 0, 1) : 0;
      const broken = legs.filter(l => l.part.hp <= 0).length;
      if (rage && drop < 1 && t - fell + dt >= .7) { boom(true); shock(tmp.set(at.x, 1, at.z), 22, 0xb9e6f5); S.shake = 1; }
      const height = 11 + Math.sin(t * 1.6) * .8 - broken * .5;
      at.set(Math.sin(t * (rage ? .7 : .45)) * (rage ? 11 : 6) * k, lerp(height, 5.2 + Math.sin(t * 2.1) * .7, drop * drop), lerp(-250, DEPTH, k * (2 - k)));
      body.rotation.z = lerp(body.rotation.z, rage ? Math.sin(t * 1.3) * .1 : (legs[0].part.hp > 0 ? 0 : .12) - (legs[1].part.hp > 0 ? 0 : .12), .08);
      if (rage) heart.scale.setScalar(2.1 + Math.sin(t * 9) * .25);
      legs.forEach((l, i) => moveLeg(l, i, dt));
      g.updateMatrixWorld(true);
      for (const e of parts) e.m!.getWorldPosition(e.p);
      if (t < 3) return;
      if (!stomp.done) { if (t - stomp.at > .8) endStomp(); return; }
      if (moveRay() || (rage && t - fell < 1.6)) return;
      if ((boss.cool -= dt / tuning.cooldown) < 0) attack();
    }
  };
  say('Komodo', 'Crush that plane, Frost Spider!');
  setTimeout(() => { if (S.boss === boss && S.mode === 'play' && core.armor) say('Sari', 'Its body is shielded. Break the four crystals on its knees!'); }, 4500);
  return boss;
}
