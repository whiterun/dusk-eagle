import { Group, type Vector3 } from 'three';
import { G, M, group, mesh } from './assets';
import { boom, hiss, tone } from './audio';
import { tuning } from './difficulty';
import { burst, shock } from './effects';
import { range, vec } from './math';
import { P, S, world } from './state';
import { scene } from './view';
import { say } from '../ui/hud';
import type { Foe } from '../types';

const tmp = vec(0, 0, 0);

/** Musuh menembak ke arah pemain, dengan geseran bidikan (ox, oy). */
export function fireAt(from: Vector3, ox = 0, oy = 0, speed = 66) {
  const v = P.p.clone().add(vec(ox, oy, 0)).sub(from).normalize().multiplyScalar(speed * tuning.shotSpeed), g = mesh(G.octa, M.shot);
  g.scale.set(.7, .7, 1.3); g.position.copy(from); g.lookAt(P.p);
  scene.add(g);
  world.eshots.push({ g, p: g.position, v, l: 6 });
}

export function shoot() {
  const g: Group = group(mesh(G.bolt, M.laser, -1.5, -.2, 0), mesh(G.bolt, M.laser, 1.5, -.2, 0)), v = P.a.clone().multiplyScalar(210);
  g.position.copy(P.p).addScaledVector(P.a, 3); g.lookAt(g.position.clone().add(v));
  scene.add(g);
  world.shots.push({ g, p: g.position, v, l: 1.5, dmg: 1 });
  tone('square', 900, 220, .09, .07);
}

/** Peluru pelacak; ledakannya mengenai musuh di sekitar. */
export function shootSeeker(target: Foe | null) {
  const g = mesh(G.ball, M.lock);
  g.position.copy(P.p).addScaledVector(P.a, 4);
  scene.add(g);
  world.shots.push({ g, p: g.position, v: P.a.clone().multiplyScalar(130), l: 3, dmg: 7, seek: target, area: 11 });
  tone('sawtooth', 300, 1100, .3, .12);
}

export function roll(direction?: number) {
  if (S.mode !== 'play' || S.roll > 0) return;
  S.roll = .62; S.rd = direction || (P.a.x > 0 ? 1 : -1);
  hiss(.35, .2, 3000);
}

export function clearEnemyShots() {
  for (const s of world.eshots) scene.remove(s.g);
  world.eshots = [];
}

export function bomb() {
  if (S.mode !== 'play' || !S.bombs || S.bombT > 0) return;
  S.bombs--; S.bombT = 1; S.shake = 1;
  shock(P.p.clone().addScaledVector(P.a, 60), 60, 0xfff0c0);
  boom(true);
  for (const s of world.eshots) burst(s.p, 2, 5, [0xff1f5a]);
  clearEnemyShots();
  for (const e of [...world.foes]) if (e.p.z > -150) harm(e, 16);
}

/** Kurangi ketahanan musuh atau bagian bos. */
export function harm(e: Foe, damage: number) {
  if (e.hp <= 0) return;
  if (e.armor || (e.mirror && damage < 2)) { tone('square', 160, 120, .05, .05); return; }
  e.hp -= damage; e.flash = .07;
  if (e.hp > 0) { tone('square', 420, 300, .04, .05); return; }
  const part = e.type === 'part';
  boom(part);
  burst(e.p, part ? 40 : 16, part ? 24 : 15);
  world.foes = world.foes.filter(f => f !== e);
  if (!part) {
    scene.remove(e.g!);
    S.score += e.kind!.points;
    if (!e.extra) S.kills++;
    e.kind!.died?.(e);
    return;
  }
  S.score += 1000;
  const boss = S.boss!;
  if (e === boss.core) {
    S.mode = 'dying'; S.end = 2.6; S.score += 5000 + Math.round(S.hp) * 20;
    clearEnemyShots();
    boss.die?.();
    return;
  }
  e.m!.visible = false;
  if (boss.core.armor && boss.parts.every(x => x === boss.core || x.hp <= 0)) { boss.core.armor = false; boss.cool = 2; boss.open(); }
}

/** Pemain terkena. */
export function hurt(damage: number) {
  if (S.safe > 0 || S.mode !== 'play') return;
  S.hp -= damage * tuning.damage; S.safe = .9; S.shake = .7; S.red = .45;
  hiss(.3, .5, 900);
  if (S.hp <= 0) {
    S.hp = 0; S.mode = 'down'; S.end = 1.9;
    burst(P.p, 40, 18); boom(true);
  } else if (S.hp < 30 && !S.warned) { S.warned = true; say('Sari', 'Your shield is low! Look for gold rings.'); }
}

export function moveShots(dt: number) {
  for (const s of world.shots) {
    s.l -= dt;
    if (s.seek) {
      if (world.foes.includes(s.seek)) s.v.lerp(tmp.copy(s.seek.p).sub(s.p).normalize().multiplyScalar(150), 1 - Math.exp(-9 * dt));
      else s.seek = null;
    }
    s.p.addScaledVector(s.v, dt);
    if (s.l > 0) for (const e of world.foes) {
      if (Math.abs(e.p.z - s.p.z) >= e.r + 2.2 || Math.hypot(e.p.x - s.p.x, e.p.y + (e.kind?.hitY ?? 0) - s.p.y) >= e.r + (s.area ? 1 : 0)) continue;
      s.l = 0;
      burst(s.p, 4, 8, [0xffffff, 0x00b7ff]);
      const at = s.p.clone();
      harm(e, s.dmg);
      if (s.area) {
        shock(at, s.area, 0x9effd0);
        for (const f of [...world.foes]) if (f !== e && f.p.distanceTo(at) < s.area) { harm(f, 4); S.score += 50; }
      }
      break;
    }
    if (s.p.y < -.5) s.l = 0;
    if (s.l <= 0) scene.remove(s.g);
  }
  world.shots = world.shots.filter(s => s.l > 0);
}

export function moveEnemyShots(dt: number) {
  for (const s of world.eshots) {
    s.l -= dt; s.p.addScaledVector(s.v, dt); s.g.rotation.z += dt * 8;
    const d = s.p.distanceTo(P.p);
    if (S.roll > 0 && d < 5 && !s.back) { // barrel roll memantulkan peluru
      s.back = true; s.l = 0;
      const g = mesh(G.octa, M.lock);
      g.position.copy(s.p);
      scene.add(g);
      world.shots.push({ g, p: g.position, v: s.v.clone().multiplyScalar(-2), l: 2, dmg: 2 });
      S.score += 10;
      tone('triangle', 1400, 700, .08, .15);
    } else if (d < 1.7) { s.l = 0; hurt(8); }
    if (s.p.z > 16) s.l = 0;
    if (s.l <= 0) scene.remove(s.g);
  }
  world.eshots = world.eshots.filter(s => s.l > 0);
}

/** Letupan beruntun saat bos tumbang. */
export function moveDyingBoss(dt: number) {
  const boss = S.boss!;
  if (range(0, 1) < dt * 14) {
    burst(boss.pos.clone().add(vec(range(-10, 10), range(-3, 3), range(-3, 6))), 14, 18);
    boom(false);
  }
  boss.g.position.y -= dt * 4; boss.g.rotation.z += dt * .3;
}
