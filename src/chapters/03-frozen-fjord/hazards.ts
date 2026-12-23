import { Group } from 'three';
import { eye, G, group, M, matte, mesh } from '../../engine/assets';
import { tone } from '../../engine/audio';
import { fireAt } from '../../engine/combat';
import { registerCommand } from '../../engine/commands';
import { tuning } from '../../engine/difficulty';
import { burst } from '../../engine/effects';
import { clamp, lerp, vec } from '../../engine/math';
import { P, S } from '../../engine/state';
import { registerFoe, spawnFoe } from '../../entities/foes';
import { spawnThing } from '../../entities/things';

declare module '../../engine/commands' {
  interface Commands {
    /** Gerbang es yang membuka dan menutup: x celah, lalu fase awal. */
    gate: [x: number, phase?: number];
    /** Pasangan x, y tiap kristal yang pecah saat ditembak. */
    prism: number[];
    /** Pasangan x, y tiap penjaga bercangkang es. */
    sentry: number[];
  }
}

export const ICE = matte(0xb9e6f5, { emissive: 0x174058 });
export const ICE_COLORS = [0xffffff, 0xb9e6f5, 0x6fc3e0];

/* Gerbang es: dua dinding selebar arena; celahnya tidak pernah tertutup penuh */
const WALL = 10, HEIGHT = 24;
registerCommand('gate', (x, phase = 0) => {
  const wall = () => {
    const g = new Group();
    for (let i = 0; i < 4; i++) {
      const column = mesh(G.pillar, i % 2 ? M.rock : ICE, i * 5 - 7.5, HEIGHT / 2 - 1 - i % 2 * 1.5);
      column.scale.set(2.8, HEIGHT, 2.8);
      g.add(column);
    }
    return g;
  };
  const left = wall(), right = wall();
  let t = phase;
  spawnThing(group(left, right), x, 0, {
    boxes: [], d: 2.4,
    tick(o, dt) {
      t += dt;
      const gap = 5.8 + Math.sin(t * 1.7) * 2.2;
      left.position.x = -gap - WALL; right.position.x = gap + WALL;
      o.boxes = [[-gap - WALL, HEIGHT / 2, WALL, HEIGHT / 2], [gap + WALL, HEIGHT / 2, WALL, HEIGHT / 2]];
    }
  });
});

/* Kristal es: pecah menjadi tiga serpihan yang mengejar pemain */
registerFoe('splinter', {
  hp: 1, points: 50, radius: 2.2, scale: 1, cooldown: [9, 9],
  make() {
    const shard = mesh(G.octa, ICE), heart = mesh(G.octa, M.eye, 0, 0, 1);
    shard.scale.set(.6, .6, 2.1); heart.scale.setScalar(.45);
    return group(shard, heart);
  },
  move(e, dt) {
    const { p } = e;
    p.z += (S.speed * .45 + 30) * dt;
    if (e.t < .5) p.addScaledVector(e.v!, dt);
    else { p.x += clamp(P.p.x - p.x, -6, 6) * dt; p.y += clamp(P.p.y - p.y, -5, 5) * dt; }
    e.g!.rotation.z += dt * 9;
  }
});

registerFoe('prism', {
  hp: 3, points: 150, radius: 3.4, scale: 1, cooldown: [9, 9],
  make() {
    const crystal = mesh(G.octa, ICE), spike = mesh(G.octa, ICE), heart = eye(1.1, 0, 1.7);
    crystal.scale.set(2.3, 3.2, 2.3); spike.scale.set(3.4, 1.2, 1.2);
    return group(crystal, spike, heart);
  },
  move(e, dt) {
    e.p.z += S.speed * .85 * dt;
    e.p.y = e.y + Math.sin(e.t * 1.3 + e.ph) * 1.2;
    e.g!.rotation.z += dt * .9;
  },
  died(e) {
    burst(e.p, 14, 14, ICE_COLORS);
    if (e.p.z > -28) return; // terlalu dekat untuk dihindari
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3 + Math.PI / 2;
      spawnFoe('splinter', e.p.x, e.p.y, { z: e.p.z, cool: 99, extra: true, v: vec(Math.cos(a) * 11, Math.sin(a) * 8, 0) });
    }
  }
});

export const spawnPrism = (x: number, y: number, z?: number, extra = false) => spawnFoe('prism', x, y, { ...(z !== undefined && { z }), cool: 99, ph: x, extra });
registerCommand('prism', (...a) => { for (let i = 0; i < a.length; i += 2) spawnPrism(a[i], a[i + 1]); }, (...a) => a.length / 2);

/* Penjaga es: kebal selama cangkangnya tertutup, dan membukanya hanya untuk menembak.
   e.ph dipakai sebagai jam siklus: tertutup, membuka, menembak, lalu menutup lagi. */
const CYCLE = 3, OPENS = 1.4, FIRES = 1.95;
registerFoe('sentry', {
  hp: 5, points: 300, radius: 3.1, scale: 1.25, cooldown: [9, 9],
  make() {
    const hull = mesh(G.ball, M.dark), top = mesh(G.cone, ICE, 0, 1.2), bottom = mesh(G.cone, ICE, 0, -1.2);
    hull.scale.setScalar(1.35);
    top.scale.set(2.3, 2.6, 2.3); bottom.scale.set(2.3, 2.6, 2.3); bottom.rotation.x = Math.PI;
    const wings = [-1, 1].map(side => { const m = mesh(G.octa, M.plum, side * 2.6); m.scale.set(1.3, .5, .8); return m; });
    return group(top, bottom, hull, eye(.8, 0, 1.2), ...wings);
  },
  move(e, dt) {
    const { p } = e, g = e.g!, before = e.ph % CYCLE;
    if (e.t > 13) { p.y += 18 * dt; p.z += 25 * dt; }
    else {
      if (p.z < -60) p.z += 75 * dt;
      p.x = e.x + Math.sin(e.t * .9) * 3; p.y = e.y + Math.sin(e.t * 1.4) * 1.3;
    }
    e.ph += dt / tuning.cooldown;
    const now = e.ph % CYCLE, open = now > OPENS;
    if (e.armor && open) tone('triangle', 500, 900, .12, .08);
    e.armor = !open;
    if (before < FIRES && now >= FIRES && p.z > -170 && p.z < -32) for (const x of [-4, 0, 4]) fireAt(p, x, 0, 60);
    const [top, bottom] = g.children, y = lerp(top.position.y, open ? 3.1 : 1.2, 1 - Math.exp(-12 * dt));
    top.position.y = y; bottom.position.y = -y;
    g.lookAt(P.p);
  }
});
registerCommand('sentry', (...a) => { for (let i = 0; i < a.length; i += 2) spawnFoe('sentry', a[i], a[i + 1], { cool: 1e9, ph: i * .35, armor: true }); }, (...a) => a.length / 2);

/** Baris duri es yang merambat di tanah dari (x, z) ke arah pemain; hindari ke samping atau terbang di atasnya. */
export function sendSpikes(x: number, z: number) {
  const spikes = [-1.5, 0, 1.5].map((dx, i) => { const m = mesh(G.cone, ICE, dx, i === 1 ? 5 : 3.2, i - 1); m.scale.set(1.5, i === 1 ? 11 : 7.5, 1.5); return m; });
  const tip = mesh(G.octa, M.eye, 0, 10.6); tip.scale.set(.5, 1, .5);
  spawnThing(group(...spikes, tip), x, 0, {
    z, boxes: [[0, 5, 2, 5]], d: 1.8,
    tick(o, dt) { o.p.z += 14 * dt; burst(o.p, 1, 9, ICE_COLORS); }
  });
}
