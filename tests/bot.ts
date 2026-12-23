import { bomb, roll } from '../src/engine/combat';
import { random } from '../src/engine/math';
import { keys, P, S, world } from '../src/engine/state';
import { update } from '../src/game';

/** Angka acak berbenih, supaya setiap permainan bisa diulang persis. */
export function seed(value: number) {
  let a = value >>> 0;
  random.next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (n: number) => Math.round(n * 1000) / 1000;
const nearest = (a: { p: { z: number } }, b: { p: { z: number } }) => b.p.z - a.p.z;

function steer(frame: number) {
  const target = world.foes.filter(e => e.p.z < -15 && !e.armor && e.type !== 'meteor').sort(nearest)[0] ?? world.things.filter(o => o.pick && o.p.z < 0).sort(nearest)[0];
  let tx = target ? target.p.x : 0, ty = target ? Math.max(4, target.p.y) : 7;
  const blocks = world.things.filter(o => o.boxes && o.p.z < 3 && o.p.z > -70);
  if (blocks.length) { // cari kolom yang bebas rintangan
    let best = Infinity, column = tx;
    for (let x = -16; x <= 16; x++) {
      let cost = Math.abs(x - tx) * .3 + Math.abs(x - P.p.x) * .2;
      for (const o of blocks) for (const [bx, by, hw, hh] of o.boxes!) {
        if (by - hh > 8) { ty = Math.min(ty, 8); continue; }
        if (Math.abs(x - o.p.x - bx) - hw < 3) cost += 100;
      }
      if (cost < best) { best = cost; column = x; }
    }
    tx = column;
  }
  keys.ArrowRight = tx - P.p.x > 1; keys.ArrowLeft = tx - P.p.x < -1;
  keys.ArrowUp = ty - P.p.y > 1; keys.ArrowDown = ty - P.p.y < -1;
  keys.Space = true;
  keys.KeyC = frame % 700 > 600; keys.ShiftLeft = frame % 900 > 840; keys.KeyX = frame % 1300 > 1250;
  if (frame % 2000 === 1999) bomb();
  if (S.roll < -.5 && world.eshots.some(s => s.p.distanceTo(P.p) < 9)) roll(1);
}

/** Mainkan penerbangan yang sudah dimulai sampai selesai; hasilnya catatan keadaan tiap detik. */
export function play({ invincible = false, seconds = 400 } = {}) {
  const trace: string[] = [];
  S.t = 0; S.sx = S.sy = 0;
  for (let f = 0; f < seconds * 60 && S.mode !== 'over'; f++) {
    steer(f);
    if (invincible) S.safe = 1e9;
    update(1 / 60);
    if (f % 60 === 0 || S.mode as string === 'over') {
      trace.push([f, S.mode, round(S.dist), round(P.p.x), round(P.p.y), round(S.hp), S.score, S.kills, S.bombs, world.foes.length, world.eshots.length, world.shots.length,
        round(world.foes.reduce((n, e) => n + e.p.x + e.p.z + e.hp, 0))].join(' '));
    }
  }
  return trace;
}
