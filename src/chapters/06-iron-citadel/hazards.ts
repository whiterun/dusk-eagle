import { eye, flip, G, group, M, mesh, slab } from '../../engine/assets';
import { tone } from '../../engine/audio';
import { fireAt, harm, hurt } from '../../engine/combat';
import { registerCommand } from '../../engine/commands';
import { tuning } from '../../engine/difficulty';
import { burst, shock } from '../../engine/effects';
import { clamp, vec } from '../../engine/math';
import { P, S, world } from '../../engine/state';
import { registerFoe, spawnFoe } from '../../entities/foes';
import { spawnThing } from '../../entities/things';
import type { Point } from '../../types';

declare module '../../engine/commands' {
  interface Commands {
    /** Pagar laser mendatar selebar arena, pada tiap ketinggian yang disebut. */
    fence: number[];
    /** Piston lantai yang naik turun: pasangan x dan fase awal. */
    piston: number[];
    /** Pasangan x, y tiap pengawal elite. */
    ace: number[];
    /** Pasangan x, y tiap ranjau; ledakannya merambat. */
    mine: number[];
  }
}

export function sendFence(heights: number[], z?: number, extraSpeed = 0) {
  const posts = [-21, 21].map(x => { const m = mesh(G.box, M.dark, x, 9); m.scale.set(1.8, 22, 1.8); return m; });
  const beams = heights.map(y => { const m = mesh(G.box, M.shot, 0, y); m.scale.set(42, .5, .5); return m; });
  const lamps = heights.flatMap(y => [-19.8, 19.8].map(x => { const m = mesh(G.octa, M.eye, x, y); m.scale.setScalar(1.1); return m; }));
  spawnThing(group(...posts, ...beams, ...lamps), 0, 0, {
    z, d: .6, boxes: heights.map(y => [0, y, 30, .55]),
    tick(o, dt) {
      o.p.z += extraSpeed * dt;
      beams.forEach((m, i) => { m.scale.y = m.scale.z = .5 + Math.sin(S.t * 38 + i) * .12; });
    }
  });
}
registerCommand('fence', (...heights) => sendFence(heights));

registerCommand('piston', (...a) => {
  for (let i = 0; i < a.length; i += 2) {
    const shaft = mesh(G.box, M.rock2), head = mesh(G.box, M.plum), base = mesh(G.box, M.dark, 0, .4);
    base.scale.set(6.4, 1.6, 6.4); head.scale.set(5, 2, 5);
    let t = a[i + 1];
    spawnThing(group(shaft, head, base), a[i], 0, {
      boxes: [], d: 2.5,
      tick(o, dt) {
        t += dt;
        const h = 10.5 + Math.sin(t * 1.9) * 8.5;
        shaft.scale.set(3.4, h, 3.4); shaft.position.y = h / 2; head.position.y = h;
        o.boxes = [[0, h / 2 + .5, 2.3, h / 2 + .5]];
      }
    });
  }
});

/* Pengawal elite: meniru gerak pemain, kebal selama berguling, lalu menembak beruntun. e.ph = jam siklus. */
const wing: Point[] = [[.5, .1, 1.4], [3.6, .7, -1.8], [2.6, .2, -2.2], [.5, 0, -1.4]], CYCLE = 3.2, ROLL = .8;
registerFoe('ace', {
  hp: 6, points: 400, radius: 3, scale: 1.25, cooldown: [9, 9],
  make() {
    const hull = mesh(G.octa, M.dark), crest = mesh(G.cone, M.red, 0, 1, -1.2), canopy = mesh(G.octa, M.glass, 0, .5, .6);
    hull.scale.set(.9, .8, 2.8); crest.scale.set(.25, 1.5, .8); canopy.scale.set(.45, .4, .9);
    return group(hull, mesh(slab(wing, [0, .3, 0]), M.plum), mesh(slab(flip(wing), [0, .3, 0]), M.plum), crest, canopy, eye(.45, -.1, 2.3));
  },
  move(e, dt) {
    const { p } = e, g = e.g!;
    if (e.t > 13) { p.y += 20 * dt; p.z += 25 * dt; }
    else {
      if (p.z < -58) p.z += 75 * dt;
      p.x += clamp(e.x + P.p.x * .6 - p.x, -9, 9) * dt * 1.4;
      p.y += clamp(e.y + (P.p.y - 8) * .4 + Math.sin(e.t * 1.7) - p.y, -7, 7) * dt;
    }
    const before = e.ph % CYCLE;
    e.ph += dt / tuning.cooldown;
    const now = e.ph % CYCLE;
    e.armor = now < ROLL;
    for (const at of [1.5, 1.75, 2]) if (before < at && now >= at && p.z > -170 && p.z < -32) fireAt(p, 0, 0, 68);
    g.lookAt(P.p);
    g.rotateZ(e.armor ? now / ROLL * Math.PI * 4 : Math.sin(e.t * 1.7) * .3);
  }
});
registerCommand('ace', (...a) => { for (let i = 0; i < a.length; i += 2) spawnFoe('ace', a[i], a[i + 1], { cool: 1e9, ph: 1 + i * .5 }); }, (...a) => a.length / 2);

/* Ranjau: ledakannya mengenai musuh dan ranjau lain di dekatnya, juga pemain */
registerFoe('mine', {
  hp: 1, points: 40, radius: 2.7, scale: 1, cooldown: [9, 9],
  make() {
    const ball = mesh(G.ball, M.dark), spikes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(([x, y, z]) => { const m = mesh(G.octa, M.plum); m.scale.set(.35 + x * 1.9, .35 + y * 1.9, .35 + z * 1.9); return m; });
    ball.scale.setScalar(1.35);
    return group(ball, ...spikes, eye(.7, 0, 1.1));
  },
  move(e, dt) {
    e.p.z += S.speed * dt;
    e.p.y = e.y + Math.sin(e.t * 2 + e.ph) * .7;
    e.g!.rotation.z += dt * .8;
  },
  died(e) {
    shock(e.p, 9, 0xffb04a);
    if (e.p.distanceTo(P.p) < 8) hurt(12);
    for (const f of [...world.foes]) if (f.p.distanceTo(e.p) < 11) harm(f, 4);
  }
});
export const spawnMine = (x: number, y: number, z?: number) => spawnFoe('mine', x, y, { ...(z !== undefined && { z }), cool: 99, ph: x, extra: true });
registerCommand('mine', (...a) => { for (let i = 0; i < a.length; i += 2) spawnMine(a[i], a[i + 1]); });

/* Misil bos: berbelok ke arah pemain dan bisa ditembak jatuh */
registerFoe('missile', {
  hp: 1, points: 50, radius: 2.3, scale: 1.1, cooldown: [9, 9],
  make() {
    const body = mesh(G.octa, M.white), fins = mesh(G.octa, M.red, 0, 0, -1), flame = mesh(G.octa, M.fire, 0, 0, -2.2);
    body.scale.set(.5, .5, 2); fins.scale.set(1.2, 1.2, .5); flame.scale.set(.4, .4, 1.1);
    return group(body, fins, flame, eye(.35, 0, 1.7));
  },
  move(e, dt) {
    const { p } = e;
    p.addScaledVector(e.v!, dt);
    e.v!.multiplyScalar(Math.exp(-2 * dt));
    p.z += Math.min(64, 18 + e.t * 40) * dt;
    if (e.t > .4) { p.x += clamp(P.p.x - p.x, -7, 7) * dt; p.y += clamp(P.p.y - p.y, -6, 6) * dt; }
    e.g!.rotation.z += dt * 5;
    if (Math.floor(e.t * 20) !== Math.floor((e.t - dt) * 20)) burst(p, 1, 3, [0xffe27a, 0xb8a0c0]);
  }
});
export function launchMissile(from: { x: number; y: number; z: number }, vx: number, vy: number) {
  spawnFoe('missile', from.x, from.y, { z: from.z, cool: 99, extra: true, v: vec(vx, vy, 0) });
  tone('sawtooth', 200, 700, .3, .1);
}
