import { ConeGeometry, Group } from 'three';
import { eye, G, group, M, matte, mesh } from '../../engine/assets';
import { boom, hiss } from '../../engine/audio';
import { registerCommand } from '../../engine/commands';
import { burst } from '../../engine/effects';
import { chance, clamp, lerp, vec } from '../../engine/math';
import { P, S } from '../../engine/state';
import { registerFoe, spawnFoe } from '../../entities/foes';
import { spawnThing } from '../../entities/things';

declare module '../../engine/commands' {
  interface Commands {
    /** Pusaran angin: pasangan x awal dan lebar geserannya. */
    whirl: number[];
    /** Obelisk yang roboh: pasangan x dan arah roboh (-1 kiri, 1 kanan). */
    obelisk: number[];
    /** Pasangan x, y tiap kumbang cermin. */
    scarab: number[];
    /** Posisi x tiap pemangsa yang melompat dari pasir. */
    leaper: number[];
  }
}

export const SAND_COLORS = [0xffe3a3, 0xdfae62, 0xb9803f];
const MIRROR = matte(0xe6eef2, { emissive: 0x4a565e, shininess: 90, specular: 0xffffff });
const tmp = vec(0, 0, 0);

/* Kumbang cermin: laser biasa tidak mempan; perlu peluru pelacak, bom, atau peluru pantulan */
registerFoe('scarab', {
  hp: 7, points: 350, radius: 3.2, scale: 1.2, cooldown: [1.7, 2.6],
  make() {
    const hull = mesh(G.ball, M.dark), horn = mesh(G.cone, M.gold, 0, 1.4, 2.2);
    hull.scale.set(1.9, 1.1, 2); horn.scale.set(.35, 1.8, .35); horn.rotation.x = .9;
    const shells = [-1, 1].map(side => { const m = mesh(G.octa, MIRROR, side * 1.25, .5, .1); m.scale.set(1.7, 1.7, 2.3); m.rotation.z = side * -.35; return m; });
    const wings = [-1, 1].map(side => { const m = mesh(G.octa, M.plum, side * 3, .3, -.6); m.scale.set(1.6, .15, .8); return m; });
    return group(hull, horn, ...shells, ...wings, eye(.6, -.3, 2));
  },
  move(e, dt) {
    const { p } = e, g = e.g!;
    if (e.t > 12) { p.y += 18 * dt; p.z += 25 * dt; }
    else {
      if (p.z < -62) p.z += 75 * dt;
      p.x = e.x + Math.sin(e.t * .8 + e.ph) * 3.5; p.y = e.y + Math.sin(e.t * 1.5 + e.ph) * 1.2;
    }
    g.lookAt(P.p);
    for (const [i, side] of [[4, -1], [5, 1]]) g.children[i].rotation.z = side * Math.sin(e.t * 26) * .5;
  }
});
registerCommand('scarab', (...a) => { for (let i = 0; i < a.length; i += 2) spawnFoe('scarab', a[i], a[i + 1], { ph: i, mirror: true }); }, (...a) => a.length / 2);

/* Pemangsa pasir: menggali sambil menerbangkan pasir, lalu melompat ke arah pemain. e.ph = lama melompat. */
const JUMP = 1.7;
registerFoe('leaper', {
  hp: 2, points: 200, radius: 3, scale: 1.25, cooldown: [9, 9],
  make() {
    const hull = mesh(G.octa, M.plum), fin = mesh(G.cone, M.dark, 0, 1.6, -.3), tail = mesh(G.octa, M.dark, 0, 0, -3);
    hull.scale.set(1.2, 1.2, 3); fin.scale.set(.35, 1.8, .9); tail.scale.set(1.5, .3, .9);
    const jaws = [-1, 1].map(side => { const m = mesh(G.octa, M.white, side * .8, -.2, 2.7); m.scale.set(.25, .3, 1); return m; });
    return group(hull, fin, tail, ...jaws, eye(.55, .5, 2));
  },
  move(e, dt) {
    const { p } = e, g = e.g!;
    if (!e.ph) {
      p.z += S.speed * dt; p.y = -.6; g.rotation.set(0, 0, 0);
      if (p.z > -190 && chance(.5)) burst(tmp.copy(p).setY(.8), 1, 7, SAND_COLORS);
      if (p.z < -92) return;
      e.tx = P.p.x; e.ty = p.z; e.armor = false;
      burst(tmp.copy(p).setY(1), 14, 15, SAND_COLORS); hiss(.4, .3, 1500);
    }
    e.ph += dt;
    const k = e.ph / JUMP;
    p.set(lerp(e.x, e.tx!, Math.min(1, k * 1.15)), 56 * k * (1 - k), lerp(e.ty!, 14, k));
    g.rotation.x = lerp(-.8, .8, clamp(k, 0, 1));
    if (k < 1) return;
    burst(tmp.copy(p).setY(1), 6, 10, SAND_COLORS);
    e.p.z = 21; // masuk lagi ke pasir di belakang pemain
  }
});
registerCommand('leaper', (...a) => a.forEach((x, i) => spawnFoe('leaper', x, 0, { z: -230 - i * 22, cool: 99, armor: true })), (...a) => a.length);

/** Pusaran angin yang bergeser ke kiri dan kanan; tidak bisa dilewati dari atas. */
export function spawnWhirl(x: number, drift: number, z?: number, phase = 0) {
  const RINGS = 7, HEIGHT = 24, g = new Group();
  for (let i = 0; i < RINGS; i++) {
    const m = mesh(G.puff, i % 2 ? M.green : M.rock), w = 1.3 + i * .42;
    m.scale.set(w, 2.3, w);
    g.add(m);
  }
  let t = phase;
  spawnThing(g, x, 0, {
    z, d: 1.8, boxes: [[0, HEIGHT / 2, 2.1, HEIGHT / 2]],
    tick(o, dt) {
      t += dt;
      o.p.x = x + Math.sin(t * 1.15) * drift;
      g.children.forEach((m, i) => { m.position.set(Math.sin(t * 5 + i * .8) * (.3 + i * .13), 1.4 + i * 3.5, Math.cos(t * 5 + i * .8) * .4); m.rotation.y = t * 9 + i; });
      if (o.p.z > -150 && chance(.3)) burst(tmp.copy(o.p).setY(1), 1, 10, SAND_COLORS);
    }
  });
}
registerCommand('whirl', (...a) => { for (let i = 0; i < a.length; i += 2) spawnWhirl(a[i], a[i + 1], undefined, i); });

/* Obelisk: miring sebentar sebagai peringatan, lalu roboh melintangi jalur */
const cap = new ConeGeometry(1, 1, 4).rotateY(Math.PI / 4), LENGTH = 25;
registerCommand('obelisk', (...a) => {
  for (let i = 0; i < a.length; i += 2) {
    const [x, side] = [a[i], a[i + 1]], shaft = mesh(G.box, M.rock, 0, LENGTH / 2 - 1), top = mesh(cap, M.gold, 0, LENGTH), band = mesh(G.box, M.plum, 0, LENGTH * .75);
    shaft.scale.set(3, LENGTH, 3); top.scale.set(2.2, 3, 2.2); band.scale.set(3.3, 1.4, 3.3);
    const beam = group(shaft, top, band), base = mesh(G.box, M.rock2, 0, .6);
    base.scale.set(6, 2.4, 6);
    let t = -1, fallen = false;
    const boxes = () => [.1, .3, .5, .7, .9].map((k): [number, number, number, number] => {
      const angle = -beam.rotation.z, along = LENGTH * k;
      return [Math.sin(angle) * along, Math.cos(angle) * along + 1, 1.5 + Math.abs(Math.cos(angle)) * .2 + Math.abs(Math.sin(angle)) * 1.2, 1.5 + Math.abs(Math.cos(angle)) * 1.2];
    });
    spawnThing(group(beam, base), x, 0, {
      d: 1.9, boxes: boxes(),
      tick(o, dt) {
        if (o.p.z < -125 || fallen) return;
        if (t < 0) { t = 0; hiss(.6, .2, 700); }
        t += dt;
        const k = clamp((t - .6) / .8, 0, 1);
        beam.rotation.z = -side * (Math.min(t, .6) * .16 + Math.sin(t * 40) * .01 + k * k * 1.36);
        o.boxes = boxes();
        if (k < 1) return;
        fallen = true;
        boom(false);
        for (const d of [8, 16, 24]) burst(tmp.set(o.p.x + side * d, 1.5, o.p.z), 7, 12, SAND_COLORS);
      }
    });
  }
});

/** Ombak pasir selebar arena; harus dilewati dari atas. */
export function sendWave(z: number) {
  const crest = Array.from({ length: 13 }, (_, i) => {
    const m = mesh(G.hill, i % 2 ? M.green : M.rock, (i - 6) * 3.7, 2.4);
    m.scale.set(3.4, 6.6 + (i % 3) * .5, 2.6);
    return m;
  });
  spawnThing(group(...crest), 0, 0, {
    z, d: 1.5, boxes: [[0, 2.7, 24, 2.8]],
    tick(o, dt) {
      o.p.z += 8 * dt;
      crest.forEach((m, i) => { m.position.y = 2.2 + Math.sin(S.t * 9 + i) * .4; });
      if (chance(.6)) burst(tmp.set((Math.sin(S.t * 37) * 20), 5, o.p.z), 1, 9, SAND_COLORS);
    }
  });
}
