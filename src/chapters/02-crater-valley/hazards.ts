import { eye, flip, G, group, M, mesh, slab } from '../../engine/assets';
import { hiss } from '../../engine/audio';
import { harm } from '../../engine/combat';
import { registerCommand } from '../../engine/commands';
import { burst } from '../../engine/effects';
import { chance, clamp, lerp, range, vec } from '../../engine/math';
import { P, S } from '../../engine/state';
import { registerFoe, spawnFoe } from '../../entities/foes';
import { spawnThing } from '../../entities/things';
import type { Point } from '../../types';

declare module '../../engine/commands' {
  interface Commands {
    /** Pasangan x, y tujuan tiap kelelawar. */
    bat: number[];
    /** Posisi x jatuhnya tiap meteor. */
    meteor: number[];
    /** Posisi x tiap semburan lava. */
    geyser: number[];
  }
}

/* Kelelawar baja: menyalip dari belakang, menembak, lalu menukik */
const membrane: Point[] = [[.4, .2, .8], [2.4, 1.5, .4], [4.2, .3, -.6], [2.6, .1, -.9], [.4, -.2, -1.2]];
registerFoe('bat', {
  hp: 2, points: 200, radius: 3, scale: 1.2, cooldown: [1.3, 2.2],
  make() {
    const hull = mesh(G.octa, M.dark);
    hull.scale.set(.8, .8, 1.7);
    return group(hull, mesh(slab(membrane, [0, .25, .1]), M.plum), mesh(slab(flip(membrane), [0, .25, .1]), M.plum), eye(.45, .1, 1.5));
  },
  move(e, dt) {
    const { p } = e, g = e.g!, k = clamp(e.t / 1.6, 0, 1), q = k * k * (3 - 2 * k), sway = Math.sin(e.t * 1.6 + e.ph) * 4 * k;
    if (e.t < 5.5) p.set(lerp(e.x, e.tx!, q) + sway, lerp(e.y, e.ty!, q) + Math.sin(e.t * 2.3) * k, lerp(14, -72, q));
    else { p.z += 82 * dt; p.x += clamp(P.p.x - p.x, -9, 9) * dt; p.y += clamp(P.p.y - p.y, -7, 7) * dt; }
    if (k < 1) g.rotation.set(0, Math.PI, 0); else g.lookAt(P.p);
    g.scale.x = 1.2 * (1 + Math.sin(e.t * 11) * .18);
  }
});
registerCommand('bat', (...a) => {
  for (let i = 0; i < a.length; i += 2) spawnFoe('bat', a[i] < 0 ? -26 : 26, 18, { z: 14, tx: a[i], ty: a[i + 1], ph: i });
}, (...a) => a.length / 2);

registerFoe('meteor', {
  hp: 2, points: 80, radius: 3, scale: 1.2, cooldown: [1.3, 2.2],
  make() {
    const stone = mesh(G.puff, M.ember), heat = mesh(G.octa, M.lava);
    stone.scale.setScalar(2.1); heat.scale.setScalar(2.45);
    return group(stone, heat);
  },
  move(e, dt) {
    e.p.addScaledVector(e.v!, dt);
    e.g!.rotation.x += dt * 3; e.g!.rotation.y += dt * 2;
    if (chance(.35)) burst(e.p, 1, 3, [0xffb04a]);
    if (e.p.y >= .5) return;
    burst(e.p, 8, 12);
    harm(e, 9);
    return true;
  }
});

export function dropMeteors(...targets: number[]) {
  targets.forEach((x, i) => {
    const time = 2.7 + i * .35, from = x + range(-22, 22);
    spawnFoe('meteor', from, 43, { z: -200, cool: 99, extra: true, v: vec((x - from) / time, -36 / time, 200 / time) });
  });
}
registerCommand('meteor', dropMeteors);

/* Semburan lava: menggelegak dulu, lalu menyembur saat pemain mendekat */
const tmp = vec(0, 0, 0);
registerCommand('geyser', (...a) => a.forEach(x => {
  const column = mesh(G.pillar, M.lava), mound = mesh(G.hill, M.ember, 0, .6);
  mound.scale.set(4.4, 3.2, 4.4); column.scale.set(1.6, .1, 1.6);
  let up = 0;
  spawnThing(group(mound, column), x, 0, {
    boxes: [[0, 1, 2, 1]], d: 2,
    tick(o, dt) {
      if (o.p.z > -150 && o.p.z < 10 && chance(.3)) burst(tmp.copy(o.p).setY(3), 1, 9, [0xffe27a, 0xff8a1f]);
      if (o.p.z > -88) { if (!up) hiss(.7, .25, 1600); up = Math.min(1, up + dt * 2.2); }
      const h = 2 + up * 26;
      column.scale.set(1.6 + Math.sin(S.t * 20) * .2, h, 1.6); column.position.y = h / 2;
      o.boxes = [[0, h / 2, 1.7, h / 2]];
    }
  });
}));
