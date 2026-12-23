import type { Object3D } from 'three';
import { G, group, M, mesh } from '../engine/assets';
import { later, tone } from '../engine/audio';
import { hurt } from '../engine/combat';
import { registerCommand } from '../engine/commands';
import { tuning } from '../engine/difficulty';
import { burst } from '../engine/effects';
import { P, S, SPAWN, world } from '../engine/state';
import { scene } from '../engine/view';
import type { Thing } from '../types';

declare module '../engine/commands' {
  interface Commands {
    pillar: [x: number, height?: number, width?: number];
    arch: [x: number, gap?: number, height?: number];
    ring: [x: number, y: number];
    bomb: [x: number, y: number];
  }
}

export function spawnThing(g: Object3D, x: number, y: number, { z = SPAWN, ...rest }: Omit<Thing, 'g' | 'p'> & { z?: number }) {
  g.position.set(x, y, z);
  scene.add(g);
  world.things.push({ g, p: g.position, ...rest });
}

export function moveThings(dt: number, advance: number) {
  const playing = S.mode === 'play';
  for (const o of world.things) {
    o.p.z += advance;
    o.tick?.(o, dt);
    const dx = P.p.x - o.p.x, dy = P.p.y - o.p.y;
    if (o.pick) {
      o.g.rotation[o.pick === 'ring' ? 'z' : 'y'] += dt * 3;
      if (Math.abs(o.p.z) < 2 + advance && Math.hypot(dx, dy) < 4 && playing) collect(o);
    } else for (const [bx, by, hw, hh] of o.boxes!) {
      const depth = o.d!;
      if (Math.abs(o.p.z) < depth + 1.5 && Math.abs(dx - bx) < hw + 1.3 && Math.abs(dy - by) < hh + .4) hurt(16);
      for (const s of world.shots) if (Math.abs(s.p.z - o.p.z) < depth + 2 && Math.abs(s.p.x - o.p.x - bx) < hw && Math.abs(s.p.y - by) < hh) { s.l = 0; burst(s.p, 3, 6, [0xb2694f]); }
    }
    if (o.p.z > 22) o.off = true;
    if (o.off) scene.remove(o.g);
  }
  world.things = world.things.filter(o => !o.off);
}

function collect(o: Thing) {
  o.off = true;
  burst(o.p, 12, 10, [0xffc02e, 0xfff3dc]);
  S.score += 50;
  tone('sine', 660, 660, .1, .2); tone('sine', 990, 990, .25, .2, later(.09));
  if (o.pick === 'ring') S.hp = Math.min(100, S.hp + tuning.heal); else S.bombs = Math.min(5, S.bombs + 1);
}

const rock = (width: number, height: number, x: number, y: number, material = M.rock) => {
  const o = mesh(G.pillar, material, x, y);
  o.scale.set(width, height, width);
  return o;
};

export function spawnRing(x: number, y: number) { spawnThing(mesh(G.ring, M.gold), x, y, { pick: 'ring' }); }
export function spawnBomb(x: number, y: number) {
  const m = mesh(G.octa, M.red);
  m.scale.setScalar(1.5);
  spawnThing(group(m), x, y, { pick: 'bomb' });
}

registerCommand('ring', spawnRing);
registerCommand('bomb', spawnBomb);
registerCommand('pillar', (x, h = 30, w = 3) => spawnThing(group(rock(w, h, 0, h / 2 - 1)), x, 0, { boxes: [[0, h / 2, w * .85, h / 2]], d: w }));
registerCommand('arch', (x, gap = 8, h = 15) => {
  const top = rock(3, gap * 2 + 13, 0, h + 2);
  top.rotation.z = Math.PI / 2;
  spawnThing(group(rock(3.4, h + 4, -gap - 2.6, h / 2, M.rock2), rock(3.4, h + 4, gap + 2.6, h / 2, M.rock2), top), x, 0,
    { boxes: [[-gap - 2.6, h / 2, 2.8, h / 2 + 2], [gap + 2.6, h / 2, 2.8, h / 2 + 2], [0, h + 2, gap + 6, 2.4]], d: 3 });
});
