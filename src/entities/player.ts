import { CircleGeometry, EdgesGeometry, Group, LineBasicMaterial, LineSegments, MeshBasicMaterial, PlaneGeometry } from 'three';
import { flip, G, group, M, mesh, slab } from '../engine/assets';
import { tone } from '../engine/audio';
import { shoot, shootSeeker } from '../engine/combat';
import { clamp, lerp, range } from '../engine/math';
import { BOOST, BRAKE, CRUISE, held, keys, LIMITS, options, P, S, stick, world } from '../engine/state';
import { scene } from '../engine/view';
import type { Point, Theme } from '../types';

/* Pesawat: sayap menyapu ke depan */
const wing: Point[] = [[.4, .1, .1], [.4, .1, 1.9], [3.7, -.35, -.5], [3.7, -.35, -1.5]];
const tip: Point[] = [[3.5, -.35, -2.1], [3.5, -.35, -.1], [4.2, .5, .5], [4.2, .5, -.6]];
const fin: Point[] = [[.55, .3, 1], [.55, .3, 2.2], [1.15, 1.7, 2.7], [1.15, 1.7, 2.1]];
const body = group(
  mesh(G.nose, M.white, 0, 0, -2.4), mesh(G.hull, M.white, 0, 0, .4),
  mesh(slab(wing, [0, .22, 0]), M.white), mesh(slab(flip(wing), [0, .22, 0]), M.white),
  mesh(slab(tip, [.14, 0, 0]), M.red), mesh(slab(flip(tip), [.14, 0, 0]), M.red),
  mesh(slab(fin, [.12, 0, 0]), M.red), mesh(slab(flip(fin), [.12, 0, 0]), M.red));
const canopy = mesh(G.octa, M.glass, 0, .45, -.7); canopy.scale.set(.36, .34, 1.1);
const jet = mesh(G.cone, M.fire, 0, 0, 2.3); jet.rotation.x = Math.PI / 2;
const orb = mesh(G.ball, M.lock, 0, 0, -4.6); orb.visible = false;
body.add(canopy, jet, orb);
const ship = new Group();
ship.add(body);
const shadow = mesh(new CircleGeometry(2.4, 8).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0x04222a, transparent: true, opacity: .4, depthWrite: false }));
scene.add(ship, shadow);

/* Bingkai bidikan */
function frame(size: number, color: number) {
  const l = new LineSegments(new EdgesGeometry(new PlaneGeometry(size, size)), new LineBasicMaterial({ color, depthTest: false, fog: false, transparent: true }));
  l.renderOrder = 9;
  scene.add(l);
  return l;
}
const nearSight = frame(2.6, 0x0a333d), farSight = frame(3.4, 0xe8401c), lockSight = frame(6, 0x00ff88);
lockSight.rotation.z = Math.PI / 4;

export function tintSights({ sight }: Theme) { nearSight.material.color.set(sight.near); farSight.material.color.set(sight.far); }

export function resetPlayer() { P.p.set(0, 7, 0); P.a.set(0, 0, -1); }

/** Musuh terdekat dengan garis bidik, untuk peluru pelacak. */
function findLock() {
  let best = 8, target = null;
  for (const f of world.foes) {
    if (f.p.z > -12 || f.p.z < -190 || f.armor) continue;
    const k = (f.p.z - P.p.z) / P.a.z, d = Math.hypot(P.p.x + P.a.x * k - f.p.x, P.p.y + P.a.y * k - f.p.y);
    if (d < best) { best = d; target = f; }
  }
  return target;
}

export function controlPlayer(dt: number) {
  let x = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), y = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0);
  if (stick.on) { x = stick.x; y = stick.y; }
  if (options.invert) y = -y;

  const boost = keys.ShiftLeft || keys.ShiftRight || held.boost, engaged = (boost || keys.KeyX) && !S.tired;
  S.en = clamp(S.en + (engaged ? -.42 : .28) * dt, 0, 1);
  if (S.en <= 0) S.tired = true;
  if (S.en > .35) S.tired = false;
  S.speed = lerp(S.speed, engaged ? boost ? BOOST : BRAKE : CRUISE, 1 - Math.exp(-4 * dt));

  const ease = 1 - Math.exp(-7 * dt);
  S.sx = lerp(S.sx, x, ease); S.sy = lerp(S.sy, y, ease);
  P.p.x = clamp(P.p.x + (S.sx * 21 + (S.roll > 0 ? S.rd * 14 : 0)) * dt, -LIMITS.x, LIMITS.x);
  P.p.y = clamp(P.p.y + S.sy * 16 * dt, LIMITS.bottom, LIMITS.top);
  P.a.set(S.sx * .3, S.sy * .24, -1).normalize();
  S.roll -= dt; S.safe -= dt; S.bombT -= dt; S.cool -= dt;

  if (keys.KeyC || keys.KeyK || held.charge) {
    S.ch += dt;
    S.lock = S.ch > .45 ? findLock() : null;
    if (S.lock && S.lock !== S.last) tone('sine', 1200, 1600, .1, .15);
    S.last = S.lock;
  } else {
    if (S.ch > .45) shootSeeker(S.lock);
    S.ch = 0; S.lock = S.last = null;
    if ((options.autoFire || keys.Space || keys.KeyJ) && S.cool <= 0) { S.cool = .12; shoot(); }
  }
}

/** Sesuaikan model pesawat dan bidikan dengan keadaan saat ini. */
export function posePlayer(dt: number) {
  const title = S.mode === 'title', { sx, sy } = S;
  if (title) { P.p.set(0, 9 + Math.sin(S.t * 1.3) * .5, 0); body.rotation.set(.04, 0, Math.sin(S.t * .8) * .22); }
  else body.rotation.set(sy * .42, -sx * .38, -sx * .6 - (S.roll > 0 ? S.rd * (1 - S.roll / .62) * Math.PI * 4 : 0));
  ship.position.copy(P.p);
  if (S.mode === 'down') ship.visible = false;
  else if (S.mode !== 'over') ship.visible = title || S.safe <= 0 || S.safe > .88 || Math.floor(S.t * 18) % 2 === 0; // berkedip selama kebal
  shadow.position.set(P.p.x, .55, P.p.z); shadow.visible = ship.visible;

  const f = S.speed / CRUISE;
  jet.scale.set(.36 * f, (1.4 + range(0, 1) * .7) * f, .36 * f); jet.position.z = 1.5 + jet.scale.y / 2;
  orb.visible = S.ch > .15 && S.mode === 'play'; orb.scale.setScalar(Math.min(.6, S.ch * .8));

  nearSight.visible = farSight.visible = S.mode === 'play' || S.mode === 'pause';
  nearSight.position.copy(P.p).addScaledVector(P.a, 26); farSight.position.copy(P.p).addScaledVector(P.a, 56);
  lockSight.visible = !!S.lock && S.mode === 'play';
  if (S.lock) { lockSight.position.copy(S.lock.p); lockSight.rotation.z += dt * 3; }
}
