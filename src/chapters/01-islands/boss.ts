import { Group } from 'three';
import { eye, flip, G, group, M, mesh, slab } from '../../engine/assets';
import { fireAt } from '../../engine/combat';
import { tuning } from '../../engine/difficulty';
import { lerp } from '../../engine/math';
import { S } from '../../engine/state';
import { scene } from '../../engine/view';
import { bossPart, spawnFoe } from '../../entities/foes';
import { say } from '../../ui/hud';
import type { Boss, Point } from '../../types';

/** Pari Baja: hancurkan dua meriam sayap, lalu intinya terbuka. */
export function startSteelRay(): Boss {
  const g = new Group(), wing: Point[] = [[2, 0, 4], [13, 1, -1], [9, 0, -5], [2, 0, -7]];
  const hull = mesh(G.octa, M.dark); hull.scale.set(4.4, 2.6, 8);
  const tail = mesh(G.cone, M.dark, 0, 0, -13); tail.rotation.x = -Math.PI / 2; tail.scale.set(1, 14, 1);
  const cannon = (x: number) => {
    const o = group(mesh(G.ball, M.grey), eye(.9, 0, 1.6));
    o.scale.setScalar(2); o.position.set(x, 0, 2);
    g.add(o);
    return o;
  };
  g.add(hull, tail, mesh(slab(wing, [0, 1.6, 0]), M.plum), mesh(slab(flip(wing), [0, 1.6, 0]), M.plum));
  const shell = mesh(G.puff, M.grey, 0, 0, 5.5); shell.scale.set(2.8, 2.4, 2);
  const heart = eye(2.2, 0, 6);
  g.add(shell, heart);
  g.scale.setScalar(1.4); g.position.set(0, 30, -240);
  scene.add(g);

  const cannons = [bossPart(cannon(-8), 38, 4), bossPart(cannon(8), 38, 4)], core = bossPart(heart, 114, 4.4);
  core.armor = true;
  const parts = [...cannons, core];
  let pattern = 0;

  const boss: Boss = {
    g, pos: g.position, t: 0, cool: 3, ringT: 10, parts, core, max: 0,
    open() { shell.visible = false; say('Sari', 'The core is open! Finish it now!'); },
    tick(dt) {
      const { t } = boss, rage = !core.armor, k = Math.min(1, t / 3);
      g.position.set(Math.sin(t * (rage ? .8 : .5)) * 11 * k, lerp(30, 9 + Math.sin(t * .9) * 4, k), lerp(-240, -68, k * (2 - k)));
      g.rotation.z = Math.cos(t * .5) * -.18;
      g.updateMatrixWorld(true);
      for (const e of parts) e.m!.getWorldPosition(e.p);
      if (rage) heart.scale.setScalar(2.2 + Math.sin(t * 9) * .25);
      if (t < 3 || (boss.cool -= dt / tuning.cooldown) >= 0) return;
      pattern++;
      if (!rage) {
        const armed = cannons.filter(e => e.hp > 0);
        for (const e of armed) for (const a of [-5, 0, 5]) fireAt(e.p, a, 0);
        boss.cool = armed.length > 1 ? 1.7 : 1.3;
      } else if (pattern % 3 === 0) { // lingkaran peluru
        for (let i = 0; i < 12; i++) fireAt(core.p, Math.cos(i * Math.PI / 6) * 9, Math.sin(i * Math.PI / 6) * 7, 50);
        boss.cool = 1.7;
      } else if (pattern % 3 === 1) { // kipas mendatar
        for (const a of [-14, -7, 0, 7, 14]) fireAt(core.p, a, 0, 62);
        boss.cool = 1.2;
      } else { // dua pengejar
        for (const x of [-9, 9]) spawnFoe('dart', g.position.x + x, g.position.y, { z: -70, amp: 3, home: true, extra: true });
        boss.cool = 1.9;
      }
    }
  };
  say('Komodo', 'Steel Ray, swallow them whole!');
  setTimeout(() => { if (S.boss === boss && S.mode === 'play') say('Sari', 'Destroy both wing cannons first to open the core.'); }, 4500);
  return boss;
}
