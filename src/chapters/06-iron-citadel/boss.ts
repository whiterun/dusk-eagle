import { Group, type Mesh, type Vector3 } from 'three';
import { eye, flip, G, glow, M, mesh, slab } from '../../engine/assets';
import { boom, hiss, tone } from '../../engine/audio';
import { fireAt, hurt } from '../../engine/combat';
import { tuning } from '../../engine/difficulty';
import { burst, shock } from '../../engine/effects';
import { chance, clamp, lerp, range, vec } from '../../engine/math';
import { P, S } from '../../engine/state';
import { scene } from '../../engine/view';
import { bossPart } from '../../entities/foes';
import { say } from '../../ui/hud';
import type { Boss, Point } from '../../types';
import { launchMissile, sendFence, spawnMine } from './hazards';

const DEPTH = -68, CORE_HP = 145;
/** Sinar penjepit: aba-aba, menutup, bertahan, membuka. */
const WARN = 1, CLOSE = 1.1, HOLD = 1.3, OPEN = .5;

function buildBody() {
  const body = new Group(), chest: Point[] = [[-5, 4, 1.6], [5, 4, 1.6], [3.4, -3.6, 2.6], [-3.4, -3.6, 2.6]], thigh: Point[] = [[2, -3, 1], [5.6, -3.4, 0], [5, -8, 1.4], [3, -8, 1.8]];
  const torso = mesh(G.octa, M.dark); torso.scale.set(6.4, 6.4, 4.4);
  body.add(torso, mesh(slab(chest, [0, 0, .8]), M.plum), mesh(slab(thigh, [0, 0, 1.1]), M.dark), mesh(slab(flip(thigh), [0, 0, 1.1]), M.dark));

  // Kepala kadal, dengan sang Komodor di kokpit
  const head = new Group(), skull = mesh(G.octa, M.plum), snout = mesh(G.box, M.plum, 0, -.3, 3), crown = mesh(G.octa, M.glass, 0, 1.5, .6);
  skull.scale.set(2.7, 2, 3.4); snout.scale.set(2.2, 1.2, 3.4); crown.scale.set(1.3, 1, 1.5);
  const jaw = mesh(slab([[-1.4, -1, 0], [1.4, -1, 0], [1, -1.3, 5], [-1, -1.3, 5]], [0, .45, 0]), M.dark);
  head.add(skull, snout, crown, jaw);
  for (const side of [-1, 1]) {
    const e = eye(.5, .8, 2.5); e.position.x = side * 1.5;
    const tooth = mesh(G.cone, M.white, side * .8, -1.2, 4.4); tooth.scale.set(.25, 1, .25); tooth.rotation.x = Math.PI;
    head.add(e, tooth);
  }
  for (let i = 0; i < 3; i++) { const spine = mesh(G.cone, M.red, 0, 2.2 - i * .3, -.8 - i * 1.3); spine.scale.set(.35, 2.2 - i * .4, .7); head.add(spine); }
  head.position.set(0, 7.4, 2);
  body.add(head);

  const jets = [-1, 1].map(side => { const m = mesh(G.cone, M.fire, side * 4.1, -10, 1.4); m.rotation.x = Math.PI; body.add(m); return m; });
  const cannons = [-1, 1].map(side => {
    const arm = new Group(), joint = mesh(G.ball, M.grey), barrel = mesh(G.box, M.dark, 0, 0, 2.6), muzzle = eye(1.4, 0, 5);
    joint.scale.setScalar(2.3); barrel.scale.set(2.2, 2.2, 5);
    arm.add(joint, barrel, muzzle);
    arm.position.set(side * 8.4, 3, 0);
    body.add(arm);
    return { arm, muzzle };
  });
  const heart = eye(2, .4, 4), shell = mesh(G.puff, M.grey, 0, .4, 4); shell.scale.set(2.8, 2.6, 1.8);
  body.add(heart, shell);
  return { body, head, jaw, jets, cannons, heart, shell };
}

/** Iron Komodo: hancurkan dua meriam dan ekornya, lalu reaktornya; di bawah separuh tenaga ia mengamuk. */
export function startIronKomodo(): Boss {
  const g = new Group(), { body, head, jaw, jets, cannons, heart, shell } = buildBody(), tmp = vec(0, 0, 0);
  const tail = Array.from({ length: 9 }, (_, i) => { const m = mesh(G.ball, i % 2 ? M.dark : M.plum); m.scale.setScalar(1.9 - i * .12); g.add(m); return m; });
  const sting = mesh(G.octa, M.eye); sting.scale.set(1.6, 1.6, 2.4);
  const blades = [-1, 1].map(() => { const m: Mesh = mesh(G.box, glow(0xff2e63, { transparent: true, opacity: .2, depthWrite: false })); m.visible = false; g.add(m); return m; });
  g.add(body, sting);
  scene.add(g);
  const guns = cannons.map(c => bossPart(c.muzzle, 40, 3.8)), lash = bossPart(sting, 32, 3.6), core = bossPart(heart, CORE_HP, 4.3);
  core.armor = true;
  const parts = [...guns, lash, core];
  let pattern = 0, volley = 0, gap = 0, opened = -1, full = 1, fury = false, pinch = -99, mouth = 0;

  /** Jarak sinar penjepit dari tengah arena, atau null bila tidak aktif. */
  function pinchAt() {
    const s = boss.t - pinch;
    if (s > WARN + CLOSE + HOLD + OPEN) return null;
    if (s < WARN) return { x: 19, hot: false };
    const k = s < WARN + CLOSE ? (s - WARN) / CLOSE : s < WARN + CLOSE + HOLD ? 1 : 1 - (s - WARN - CLOSE - HOLD) / OPEN;
    return { x: lerp(19, 6, k * k * (3 - 2 * k)), hot: true };
  }

  function moveBlades() {
    const now = pinchAt();
    blades.forEach((m, i) => {
      m.visible = !!now;
      if (!now) return;
      // Bilah tegak dari reaktor menuju bidang pemain, diteruskan sampai ke belakang kamera
      const from = core.p, x = lerp(from.x, (i ? 1 : -1) * now.x, 1.25), z = from.z * -.25;
      m.position.set((from.x + x) / 2, 9, (from.z + z) / 2);
      m.scale.set(now.hot ? .5 : .12, 22, Math.hypot(x - from.x, z - from.z));
      m.lookAt(x, 9, z);
      (m.material as ReturnType<typeof glow>).opacity = now.hot ? .32 : .16; // sengaja tidak berkedip: bidangnya memenuhi layar
    });
    if (now?.hot && Math.abs(P.p.x) > now.x - 1.2) hurt(16);
    return !!now;
  }

  const attacks = {
    volley() { volley = fury ? 8 : 6; gap = 0; boss.cool = 1.7; },
    missiles() {
      const from = lash.hp > 0 ? lash.p : core.p;
      for (const vx of fury ? [-22, 0, 22] : [-18, 18]) launchMissile(from, vx, 8);
      boss.cool = 2;
    },
    fences() {
      // Pagar setinggi pemain, atau sepasang pagar dengan celah di tengah
      sendFence(pattern % 2 ? [clamp(P.p.y, 4, 14)] : [3.5, 13.5], DEPTH + 8, 6);
      tone('square', 200, 800, .4, .1);
      boss.cool = 1.8;
    },
    ring() {
      for (let i = 0; i < 12; i++) fireAt(core.p, Math.cos(i * Math.PI / 6) * 9, Math.sin(i * Math.PI / 6) * 7, 50);
      boss.cool = 1.5;
    },
    pinch() { pinch = boss.t; tone('sine', 1500, 300, WARN, .2); boss.cool = .8; },
    mines() {
      for (const x of [-12, -4, 4, 12]) spawnMine(x + range(-2, 2), range(4, 14), DEPTH + 4);
      boss.cool = 1.6;
    }
  };

  function attack() {
    pattern++;
    mouth = .8;
    if (core.armor) {
      const ready = [...(guns.some(e => e.hp > 0) ? [attacks.volley] : []), ...(lash.hp > 0 ? [attacks.missiles] : []), attacks.fences];
      ready[pattern % ready.length]();
      return;
    }
    const order = fury ? [attacks.pinch, attacks.missiles, attacks.mines, attacks.volley, attacks.fences] : [attacks.pinch, attacks.ring, attacks.fences, attacks.missiles];
    order[pattern % order.length]();
    if (fury) boss.cool *= .8;
  }

  const boss: Boss = {
    g, pos: body.position as Vector3, t: 0, cool: 3.6, ringT: 10, parts, core, max: 0,
    open() {
      opened = boss.t; full = core.hp; shell.visible = false; volley = 0; pattern = -1;
      shock(core.p, 14, 0xc6f26b);
      say('Sari', 'Reactor exposed! When the beams close in, stay in the middle.');
    },
    die() { blades.forEach(m => { m.visible = false; }); },
    tick(dt) {
      const { t } = boss, k = clamp(t / 3, 0, 1), rise = k * (2 - k), rage = opened >= 0, at = body.position;
      at.set(Math.sin(t * (fury ? .9 : .55)) * (rage ? 9 : 7) * rise, lerp(42, 8.6 + Math.sin(t * 1.2) * 1.8, rise), lerp(-190, DEPTH, rise));
      body.rotation.set(0, Math.sin(t * .55) * -.1, Math.cos(t * .55) * -.1);
      head.lookAt(P.p);
      mouth -= dt;
      jaw.rotation.x = lerp(jaw.rotation.x, mouth > 0 ? .4 : 0, .15);
      for (const m of jets) m.scale.set(1.1, 4 + Math.sin(t * 40) * .8, 1.1);
      cannons.forEach((c, i) => { c.arm.lookAt(P.p); if (guns[i].hp <= 0) { c.arm.scale.setScalar(.75); if (chance(.12)) burst(guns[i].p, 1, 5, [0x3b1c36, 0xff7a2e]); } });
      // Ekor melengkung dari balik tubuh ke atas kepala
      const sway = Math.sin(t * 1.1) * 7;
      tail.forEach((m, i) => {
        const u = (i + 1) / 10;
        m.visible = lash.hp > 0 || i < 4;
        m.position.set(at.x + sway * u * u + Math.sin(u * 3) * 5, at.y - 4 + Math.sin(u * 2.3) * 12, at.z - 7 + u * u * 7);
      });
      sting.position.set(at.x + sway + .7, at.y + 5.4, at.z + 1.5);
      sting.lookAt(P.p);
      if (rage) heart.scale.setScalar(2 + Math.sin(t * (fury ? 16 : 9)) * .25);
      g.updateMatrixWorld(true);
      for (const e of parts) e.m!.getWorldPosition(e.p);
      if (t < 3) return;

      if (rage && !fury && core.hp < full * .5) {
        fury = true;
        boom(true); shock(core.p, 24, 0xff2e63); S.shake = 1;
        say('Komodo', 'Impossible! All power to the reactor!');
      }
      if (fury && chance(.2)) burst(tmp.copy(at).add(vec(range(-6, 6), range(-5, 7), 3)), 1, 6, [0xffe27a, 0xff7a2e]);
      if (volley > 0) {
        if ((gap -= dt) < 0) {
          gap = .17; volley--;
          const alive = guns.filter(e => e.hp > 0), from = alive.length ? alive[volley % alive.length] : core;
          fireAt(from.p, (volley % 3 - 1) * 3, 0, 66);
        }
        return;
      }
      if (moveBlades()) {
        if (boss.t - pinch > WARN + .4 && (gap -= dt) < 0) { gap = .55; fireAt(core.p, 0, 0, 56); }
        return;
      }
      if (rage && t - opened < 1.6) return;
      if ((boss.cool -= dt / tuning.cooldown) < 0) attack();
    }
  };
  hiss(1.5, .4, 900);
  say('Komodo', 'Enough. I will finish this myself!');
  setTimeout(() => { if (S.boss === boss && S.mode === 'play' && core.armor) say('Sari', 'Take out both cannons and the tail to open the reactor!'); }, 4500);
  return boss;
}
