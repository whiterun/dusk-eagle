import { eye, flip, G, glow, group, M, mesh, slab } from '../../engine/assets';
import { hiss, tone } from '../../engine/audio';
import { fireAt } from '../../engine/combat';
import { registerCommand } from '../../engine/commands';
import { tuning } from '../../engine/difficulty';
import { burst } from '../../engine/effects';
import { chance, clamp, lerp, vec } from '../../engine/math';
import { P, S, SPAWN } from '../../engine/state';
import { registerFoe, spawnFoe } from '../../entities/foes';
import { spawnThing } from '../../entities/things';
import type { Point } from '../../types';

declare module '../../engine/commands' {
  interface Commands {
    /** Tiang penangkal petir: pasangan x dan fase awal. */
    rod: number[];
    /** Ombak besar selebar arena, dengan tinggi puncaknya. */
    swell: [height?: number];
    /** Kawanan ikan terbang yang melompat menyilang: sisi asal (-1 atau 1), jumlah. */
    fish: [side: number, count: number];
    /** Pasangan x, y tiap ubur-ubur badai. */
    jelly: number[];
    /** Posisi x tiap kapal selam. */
    sub: number[];
  }
}

export const FOAM_COLORS = [0xffffff, 0xd8ebe4, 0x7fb0a8];
const tmp = vec(0, 0, 0);

/* Tiang petir: garis tipis berarti aman, kolom tebal berarti menyambar */
const BOLT = glow(0xe8f4ff), PERIOD = 2.4, SAFE = 1.4;
registerCommand('rod', (...a) => {
  for (let i = 0; i < a.length; i += 2) {
    const mast = mesh(G.cone, M.dark, 0, 2.4), float = mesh(G.ball, M.plum, 0, .6), orb = mesh(G.octa, M.gold, 0, 5.4), bolt = mesh(G.pillar, BOLT, 0, 16);
    mast.scale.set(.8, 5, .8); float.scale.set(2.2, 1.1, 2.2);
    let t = a[i + 1];
    spawnThing(group(mast, float, orb, bolt), a[i], 0, {
      boxes: [], d: 1.4,
      tick(o, dt) {
        const before = t % PERIOD;
        t += dt;
        const now = t % PERIOD, live = now > SAFE;
        if (live && before <= SAFE && o.p.z > -110) hiss(.35, .2, 6000);
        bolt.scale.set(live ? 1.3 : .12, 24, live ? 1.3 : .12);
        bolt.rotation.y += dt * 12;
        orb.scale.setScalar(.7 + Math.min(1, now / SAFE) * .7);
        o.boxes = [live ? [0, 14, 1.5, 14] : [0, 2.5, .8, 2.5]];
      }
    });
  }
});

/** Ombak besar; harus dilewati dari atas. */
export function sendSwell(height = 6, z?: number, extraSpeed = 6) {
  const crest = Array.from({ length: 13 }, (_, i) => {
    const water = mesh(G.hill, M.rock2, (i - 6) * 3.7, height * .4), foam = mesh(G.puff, M.green, (i - 6) * 3.7, height * .82);
    water.scale.set(3.6, height, 3.2); foam.scale.set(1.9, .6, 1.2);
    return group(water, foam);
  });
  spawnThing(group(...crest), 0, 0, {
    z, d: 1.6, boxes: [[0, height * .43, 24, height * .43]],
    tick(o, dt) {
      o.p.z += extraSpeed * dt;
      crest.forEach((m, i) => { m.position.y = Math.sin(S.t * 5 + i * .9) * .35; });
      if (chance(.5)) burst(tmp.set(Math.sin(S.t * 41) * 20, height * .85, o.p.z), 1, 7, FOAM_COLORS);
    }
  });
}
registerCommand('swell', height => sendSwell(height));

/* Ikan terbang: melompat menyilang arena dalam satu lengkungan */
const fin: Point[] = [[.3, .1, .5], [2.2, .9, -.4], [1.6, .3, -.9], [.3, 0, -.5]], LEAP = 2.2;
registerFoe('fish', {
  hp: 1, points: 80, radius: 2.4, scale: 1.2, cooldown: [9, 9],
  make() {
    const body = mesh(G.octa, M.plum), tail = mesh(G.octa, M.dark, 0, 0, -2);
    body.scale.set(.6, .8, 2); tail.scale.set(.15, 1.1, .6);
    return group(body, tail, mesh(slab(fin, [0, .15, 0]), M.green), mesh(slab(flip(fin), [0, .15, 0]), M.green), eye(.35, .2, 1.4));
  },
  move(e, dt) {
    const { p } = e, g = e.g!;
    p.z += S.speed * .8 * dt;
    if (p.z < -118 && !e.ph) { p.y = -4; return; }
    if (!e.ph) burst(tmp.set(e.x, 1, p.z), 5, 10, FOAM_COLORS);
    e.ph += dt;
    const k = e.ph / LEAP;
    p.x = lerp(e.x, -e.x, k); p.y = -2 + e.amp * 4 * k * (1 - k);
    g.rotation.set(0, e.x < 0 ? Math.PI / 2 : -Math.PI / 2, 0);
    g.rotateX(lerp(-.7, .7, k));
    if (k >= 1) { burst(tmp.set(p.x, 1, p.z), 4, 8, FOAM_COLORS); p.z = 21; }
  }
});
registerCommand('fish', (side, count) => { for (let i = 0; i < count; i++) spawnFoe('fish', side * 20, -4, { z: SPAWN - i * 11, amp: 12 + (i % 3) * 3, cool: 99 }); }, (_, count) => count);

/* Ubur-ubur badai: melayang naik turun, melepas lingkaran peluru lambat. e.ph = jam tembakan. */
registerFoe('jelly', {
  hp: 5, points: 300, radius: 3.2, scale: 1.2, cooldown: [9, 9],
  make() {
    const bell = mesh(G.ball, M.plum, 0, .8), rim = mesh(G.puff, M.green, 0, 0);
    bell.scale.set(2.2, 1.7, 2.2); rim.scale.set(2.4, .5, 2.4);
    const arms = Array.from({ length: 5 }, (_, i) => { const a = i / 5 * Math.PI * 2, m = mesh(G.octa, M.dark, Math.cos(a) * 1.3, -2, Math.sin(a) * 1.3); m.scale.set(.25, 2, .25); return m; });
    return group(bell, rim, ...arms, eye(.8, .5, 2));
  },
  move(e, dt) {
    const { p } = e, g = e.g!;
    if (e.t > 12) { p.y += 18 * dt; p.z += 25 * dt; }
    else {
      if (p.z < -62) p.z += 75 * dt;
      p.x = e.x + Math.sin(e.t * .7 + e.amp) * 2.5; p.y = e.y + Math.sin(e.t * 1.8 + e.amp) * 2.4;
    }
    const pulse = Math.sin(e.t * 3.6);
    g.children[0].scale.set(2.2 + pulse * .25, 1.7 - pulse * .25, 2.2 + pulse * .25);
    for (let i = 2; i < 7; i++) g.children[i].rotation.x = Math.sin(e.t * 3 + i) * .25;
    if ((e.ph -= dt / tuning.cooldown) > 0 || p.z < -170 || p.z > -32) return;
    e.ph = 3.2;
    for (let i = 0; i < 6; i++) fireAt(p, Math.cos(i * Math.PI / 3) * 6, Math.sin(i * Math.PI / 3) * 5, 42);
  }
});
registerCommand('jelly', (...a) => { for (let i = 0; i < a.length; i += 2) spawnFoe('jelly', a[i], a[i + 1], { cool: 1e9, ph: 1.5 + i * .6, amp: i }); }, (...a) => a.length / 2);

/* Kapal selam: kebal di bawah air, muncul sebentar untuk menembak. e.ph = jam siklus. */
const DIVE = 3.6, UP = 1.5;
registerFoe('sub', {
  hp: 5, points: 350, radius: 3.2, scale: 1.25, cooldown: [9, 9], hitY: 1.4,
  make() {
    const hull = mesh(G.octa, M.dark), tower = mesh(G.box, M.plum, 0, 1.7, -.3), scope = mesh(G.box, M.grey, 0, 3.6, -.3);
    hull.scale.set(1.8, 1.4, 4.4); tower.scale.set(1.5, 1.8, 2); scope.scale.set(.3, 2.4, .3);
    const lens = eye(.35, 4.7, 0);
    return group(hull, tower, scope, lens, eye(.7, 1.8, .9));
  },
  move(e, dt) {
    const { p } = e, before = e.ph % DIVE;
    p.z += (p.z < -72 ? S.speed : 9) * dt;
    if (p.z < -110) { p.y = -3.5; return; }
    e.ph += dt / tuning.cooldown;
    const now = e.ph % DIVE, up = now > UP;
    if (e.armor && up) { burst(tmp.copy(p).setY(1), 9, 11, FOAM_COLORS); tone('sine', 180, 320, .2, .12); }
    e.armor = !up;
    p.y = lerp(p.y, up ? 1.4 : -4, 1 - Math.exp(-6 * dt));
    p.x = e.x + Math.sin(e.t * .5) * 4;
    for (const at of [2.1, 2.5]) if (before < at && now >= at && p.z < -28) fireAt(tmp.copy(p).setY(p.y + 2.2), 0, 0, 64);
    if (!up && chance(.3)) burst(tmp.copy(p).setY(1), 1, 4, FOAM_COLORS);
  }
});
registerCommand('sub', (...a) => a.forEach((x, i) => spawnFoe('sub', x, 0, { z: SPAWN - i * 12, cool: 1e9, ph: i * .9, armor: true })), (...a) => a.length);

/** Geseran x menuju pemain dengan laju terbatas. */
export const chase = (x: number, speed: number, dt: number) => x + clamp(P.p.x - x, -speed * dt, speed * dt);
