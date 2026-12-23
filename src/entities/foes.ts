import type { Object3D } from 'three';
import { eye, flip, G, group, M, mesh, slab } from '../engine/assets';
import { fireAt, harm, hurt } from '../engine/combat';
import { registerCommand } from '../engine/commands';
import { tuning } from '../engine/difficulty';
import { clamp, range, vec } from '../engine/math';
import { P, S, SPAWN, world } from '../engine/state';
import { scene } from '../engine/view';
import type { Foe, FoeKind, Point } from '../types';

declare module '../engine/commands' {
  interface Commands {
    /** Formasi V: jumlah, x, y. */
    vee: [count: number, x: number, y: number];
    /** Barisan meliuk: jumlah, y, lebar liukan. */
    snake: [count: number, y: number, amplitude: number];
    /** Pasangan x, y untuk tiap musuh yang melayang. */
    hover: number[];
    /** Posisi x tiap kapal. */
    boat: number[];
  }
}

const kinds = new Map<string, FoeKind>();
export function registerFoe(type: string, kind: FoeKind) { kinds.set(type, kind); }

export function spawnFoe(type: string, x: number, y: number, extra: Partial<Foe> & { z?: number } = {}) {
  const kind = kinds.get(type);
  if (!kind) throw new Error(`Jenis musuh belum didaftarkan: ${type}`);
  const g = kind.make(), { z = SPAWN, ...rest } = extra;
  g.scale.setScalar(kind.scale); g.position.set(x, y, z);
  scene.add(g);
  const e: Foe = { type, kind, g, p: g.position, hp: kind.hp, r: kind.radius, t: 0, x, y, amp: 0, ph: 0, cool: range(1, 2.4), ...rest };
  world.foes.push(e);
  return e;
}

/** Bagian bos yang bisa ditembak; posisinya diperbarui oleh bosnya sendiri. */
export function bossPart(m: Object3D, hp: number, radius: number) {
  const e: Foe = { type: 'part', m, p: vec(0, 0, 0), hp, r: radius, t: 0, x: 0, y: 0, amp: 0, ph: 0, cool: 0 };
  world.foes.push(e);
  return e;
}

const tmp = vec(0, 0, 0);

function moveFoe(e: Foe, dt: number) {
  const { kind, p } = e;
  if (!kind || e.hp <= 0) return; // bisa sudah hancur oleh ledakan beruntun di bingkai yang sama
  e.t += dt;
  if (kind.move(e, dt)) return;
  if (p.z > -170 && p.z < -32 && (e.cool -= dt) < 0) {
    e.cool = range(...kind.cooldown) * tuning.cooldown;
    fireAt(kind.muzzleY === undefined ? p : tmp.copy(p).setY(kind.muzzleY));
  }
  if (Math.abs(p.z) < 3 && Math.hypot(p.x - P.p.x, p.y - P.p.y) < 3) { hurt(14); harm(e, 9); }
  if (p.z > 20 || p.y > 45) { scene.remove(e.g!); e.hp = 0; }
}

export function moveFoes(dt: number) {
  for (const e of [...world.foes]) moveFoe(e, dt);
  world.foes = world.foes.filter(e => e.hp > 0);
}

/* ---------- Musuh dasar, tersedia untuk semua chapter ---------- */
const dartWing = slab([[0, 0, 2.4], [2.6, .5, -1.6], [0, 0, -.7], [-2.6, .5, -1.6]], [0, .5, 0]);
const claw: Point[] = [[.7, 0, .4], [2.7, 1.5, 1.2], [3, 0, -.8], [2.2, -1.5, 1]];

registerFoe('dart', {
  hp: 1, points: 100, radius: 2.7, scale: 1.35, cooldown: [2.4, 4.5],
  make() {
    const hull = mesh(G.octa, M.dark, 0, .1, 0);
    hull.scale.set(.7, .6, 1.6);
    return group(mesh(dartWing, M.plum), hull, eye(.38, .2, 1.4));
  },
  move(e, dt) {
    const { p } = e;
    p.z += (S.speed * .45 + 32) * dt;
    if (e.home) { e.x += clamp(P.p.x - e.x, -7, 7) * dt; e.y += clamp(P.p.y - e.y, -6, 6) * dt; }
    p.x = e.x + Math.sin(e.t * 1.5 + e.ph) * e.amp; p.y = e.y + Math.sin(e.t * 2 + e.ph) * .9;
    e.g!.rotation.z = Math.cos(e.t * 1.5 + e.ph) * -.5 * Math.min(1, e.amp);
  }
});

registerFoe('hover', {
  hp: 4, points: 250, radius: 3, scale: 1.2, cooldown: [1.3, 2.2],
  make() {
    const hull = mesh(G.ball, M.dark);
    hull.scale.set(1.5, 1.2, 1.5);
    return group(hull, mesh(slab(claw, [0, 0, .4]), M.plum), mesh(slab(flip(claw), [0, 0, .4]), M.plum), eye(.6, 0, 1.4));
  },
  move(e, dt) {
    const { p } = e;
    if (p.z < -58 && e.t < 11) p.z += 75 * dt; else if (e.t > 11) { p.y += 18 * dt; p.z += 25 * dt; }
    p.x = e.x + Math.sin(e.t * 1.2 + e.ph) * e.amp;
    if (e.t < 11) p.y = e.y + Math.sin(e.t * 1.7) * 1.5;
    e.g!.lookAt(P.p);
  }
});

registerFoe('boat', {
  hp: 4, points: 200, radius: 3, scale: 1.2, cooldown: [1.3, 2.2], muzzleY: 4, hitY: 2,
  make() {
    const hull = mesh(slab([[-1.6, .8, 3.5], [1.6, .8, 3.5], [2, .8, -3], [-2, .8, -3]], [0, 1.4, 0]), M.dark), tower = mesh(G.cone, M.plum, 0, 2.5, -.5);
    tower.scale.set(1.5, 2.6, 1.5);
    return group(hull, tower, eye(.55, 3.6, .4));
  },
  move(e, dt) { e.p.z += S.speed * dt; }
});

registerCommand('vee', (n, x, y) => {
  for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; spawnFoe('dart', x + k * 5, y + Math.abs(k) * 1.6, { z: SPAWN - Math.abs(k) * 7 }); }
}, n => n);
registerCommand('snake', (n, y, amp) => { for (let i = 0; i < n; i++) spawnFoe('dart', 0, y, { z: SPAWN - i * 13, amp, ph: i * .45 }); }, n => n);
registerCommand('hover', (...a) => { for (let i = 0; i < a.length; i += 2) spawnFoe('hover', a[i], a[i + 1], { amp: 4, ph: i }); }, (...a) => a.length / 2);
registerCommand('boat', (...a) => a.forEach((x, i) => spawnFoe('boat', x, 0, { z: SPAWN - i * 16 })), (...a) => a.length);
