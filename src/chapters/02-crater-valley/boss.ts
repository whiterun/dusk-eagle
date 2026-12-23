import { Group, type Mesh, type Vector3 } from 'three';
import { eye, flip, G, M, mesh, slab } from '../../engine/assets';
import { hiss, tone } from '../../engine/audio';
import { fireAt, hurt } from '../../engine/combat';
import { tuning } from '../../engine/difficulty';
import { burst } from '../../engine/effects';
import { chance, clamp, lerp, range, vec } from '../../engine/math';
import { P, S } from '../../engine/state';
import { scene } from '../../engine/view';
import { bossPart } from '../../entities/foes';
import { say } from '../../ui/hud';
import type { Boss, Point } from '../../types';
import { dropMeteors } from './hazards';

const horn: Point[] = [[.8, 1.4, -.6], [1.7, 1.2, -1], [3.4, 4.4, -4.4]];
const frill: Point[] = [[1.6, .4, -1], [4.6, 2, -2.4], [4, -.6, -2.8], [1.6, -1, -1.6]];
const spine: Point[] = [[0, .9, 1], [0, 3, -.9], [0, .9, -1.1]];

function buildHead() {
  const head = new Group();
  const skull = mesh(G.octa, M.plum, 0, .6, 0); skull.scale.set(2.7, 1.9, 4.2);
  const jaw = mesh(slab([[-1.7, -.7, -1], [1.7, -.7, -1], [.7, -1, 4.4], [-.7, -1, 4.4]], [0, .5, 0]), M.dark);
  const mouth = mesh(G.octa, M.lava, 0, -.3, 2.6); mouth.scale.set(1.1, .9, 1.5);
  const eyes = [-1, 1].map(side => { const m = eye(.5, 1.2, 1.9); m.position.x = side * 1.35; return m; });
  head.add(skull, jaw, mouth, ...eyes,
    mesh(slab(horn, [.3, 0, .3]), M.white), mesh(slab(flip(horn), [.3, 0, .3]), M.white),
    mesh(slab(frill, [0, 0, .3]), M.red), mesh(slab(flip(frill), [0, 0, .3]), M.red));
  head.scale.setScalar(1.35);
  return { head, skull, jaw, mouth };
}

/** Ruas tubuh; setiap ruas keempat membawa kristal yang bisa ditembak. */
function buildBody() {
  const crystals: Mesh[] = [], segments = Array.from({ length: 13 }, (_, i) => {
    const o = new Group(), ball = mesh(G.ball, i % 2 ? M.dark : M.plum);
    ball.scale.set(2.2, 2, 2.6);
    o.add(ball);
    o.scale.setScalar(1.25 - i * .06);
    if (i % 4 === 2) { const c = mesh(G.octa, M.eye, 0, 1.8, 1); c.scale.set(1.7, 2.3, 1.7); o.add(c); crystals.push(c); }
    else o.add(mesh(slab(spine, [.4, 0, 0]), M.red));
    return o;
  });
  return { segments, crystals };
}

/** Naga Kawah: hancurkan tiga kristal di punggungnya, lalu serang kepalanya. */
export function startCraterDragon(): Boss {
  const g = new Group(), { head, skull, jaw, mouth } = buildHead(), { segments, crystals } = buildBody(), tmp = vec(0, 0, 0);
  g.add(head, ...segments);
  scene.add(g);
  const nodes = crystals.map(c => bossPart(c, 32, 3.4)), core = bossPart(skull, 130, 4.2);
  core.armor = true;
  const parts = [...nodes, core];
  let pattern = 0, breath = 0, puff = 0;
  /** Waktu mulai terjangan dan titik yang diincarnya. */
  const lunge = { at: -9, x: 0, y: 7 };

  /** Posisi naga pada waktu t; ruas tubuh memakai waktu yang sedikit tertinggal. */
  function place(t: number, i: number, o: Vector3) {
    const k = clamp(t / 3, 0, 1), e = k * (2 - k);
    o.set(Math.sin(t * .75) * 14 * e, lerp(-26, 10 + Math.sin(t * 1.35) * 4.5, e), -66 + Math.sin(t * .5) * 8 - i * 1.6);
    const u = (boss.t - i * .05 - lunge.at - .9) / 2;
    if (u > 0 && u < 1) {
      const w = Math.sin(u * Math.PI) ** 2, aim = Math.min(1, w * 1.6);
      o.x = lerp(o.x, lunge.x, aim); o.y = lerp(o.y, lunge.y, aim); o.z = lerp(o.z, 3 - i * 3.4, w);
    }
  }

  function attack(rage: boolean) {
    const n = ++pattern % (rage ? 4 : 3);
    if (n === 1) { breath = rage ? 1.5 : 1.1; boss.cool = 1.5; } // semburan api
    else if (n === 2) { dropMeteors(P.p.x, range(-14, 14), ...(rage ? [range(-14, 14)] : [])); boss.cool = 2; }
    else if (n === 3) { // terjangan: hanya setelah zirahnya retak
      Object.assign(lunge, { at: boss.t, x: P.p.x, y: P.p.y });
      boss.cool = 1.3;
      tone('sawtooth', 70, 260, .9, .3); hiss(.9, .4, 1200);
    } else { // lingkaran peluru
      for (let i = 0; i < 10; i++) fireAt(head.position, Math.cos(i * Math.PI / 5) * 9, Math.sin(i * Math.PI / 5) * 7, 50);
      boss.cool = 1.6;
    }
  }

  const boss: Boss = {
    g, pos: head.position, t: 0, cool: 4, ringT: 11, parts, core, max: 0,
    open() { say('Sari', 'Its armor is cracked! Shoot the head, and move aside when it charges.'); },
    tick(dt) {
      const { t } = boss, at = head.position;
      place(t, 0, at);
      head.lookAt(P.p);
      segments.forEach((o, i) => { place(t - .3 * (i + 1.2), i + 1.2, o.position); o.lookAt(i ? segments[i - 1].position : at); });
      g.updateMatrixWorld(true);
      for (const e of parts) e.m!.getWorldPosition(e.p);
      if (t < 3) { if (chance(.4)) burst(tmp.set(range(-5, 5), 0, at.z), 3, 16, [0xffe27a, 0xff8a1f]); return; }

      const since = t - lunge.at, warning = since < .9, lunging = since < 2.9, open = breath > 0 || warning;
      jaw.rotation.x = lerp(jaw.rotation.x, open ? .45 : 0, .15);
      mouth.visible = open || Math.sin(t * 6) > .3;
      if (warning) at.x += Math.sin(t * 60) * .3; // kepala bergetar sebagai peringatan
      if (lunging && !warning && at.z > -5 && Math.hypot(at.x - P.p.x, at.y - P.p.y) < 4.8) hurt(20);

      if (breath > 0) {
        breath -= dt;
        if ((puff -= dt) < 0) { puff = .13; fireAt(at, Math.sin(t * 4) * 7, Math.cos(t * 3) * 3, 62); }
        return;
      }
      if (lunging || (boss.cool -= dt / tuning.cooldown) > 0) return;
      attack(!core.armor);
    }
  };
  say('Komodo', 'Rise, Crater Dragon!');
  setTimeout(() => { if (S.boss === boss && S.mode === 'play') say('Sari', 'The head is armored. Destroy the three crystals on its back first!'); }, 4500);
  return boss;
}
