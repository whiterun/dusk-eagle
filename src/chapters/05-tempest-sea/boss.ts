import { CircleGeometry, Group, MeshBasicMaterial, TorusGeometry, type Mesh } from 'three';
import { eye, flip, G, glow, M, mesh, slab } from '../../engine/assets';
import { boom, hiss, tone } from '../../engine/audio';
import { fireAt, hurt } from '../../engine/combat';
import { tuning } from '../../engine/difficulty';
import { burst } from '../../engine/effects';
import { chance, clamp, lerp, range, vec } from '../../engine/math';
import { P, S } from '../../engine/state';
import { scene } from '../../engine/view';
import { bossPart } from '../../entities/foes';
import { say } from '../../ui/hud';
import type { Boss, Point } from '../../types';
import { spawnWhirl } from '../04-amber-desert/hazards';
import { chase, FOAM_COLORS, sendSwell } from './hazards';

/** Jarak antar ruas tubuh. */
const GAP = 2.5;
/** Lama tiap tahap dalam detik. Dari menyelam sampai menyergap kurang dari empat detik. */
const HUNT = 6, DIVE = .8, STALK = 1.9, BOIL = 1.1, FEINT = .8, BREACH = 1.55, STUN = 3.8;
type Phase = 'hunt' | 'dive' | 'stalk' | 'boil' | 'breach' | 'stun';

function buildHead() {
  const head = new Group(), crest: Point[] = [[.5, 1.2, 1], [3.8, 3.4, -2.6], [3.4, .4, -3], [1.4, .2, -1.6]];
  const skull = mesh(G.octa, M.plum, 0, .5, 0), snout = mesh(G.octa, M.plum, 0, .2, 2.8), gullet = mesh(G.octa, M.shot, 0, -.6, 2.4);
  skull.scale.set(2.4, 1.8, 3.6); snout.scale.set(1.5, .9, 2.8); gullet.scale.set(1, .7, 2);
  const jaw = mesh(slab([[-1.6, -.8, -1], [1.6, -.8, -1], [.8, -1.1, 5], [-.8, -1.1, 5]], [0, .45, 0]), M.dark);
  const stalk = mesh(G.box, M.dark, 0, 3, 1.4), lure = mesh(G.octa, M.lock, 0, 4.3, 2.6);
  stalk.scale.set(.18, 2.8, .18); stalk.rotation.x = .7; lure.scale.setScalar(.8);
  head.add(skull, snout, gullet, jaw, stalk, lure, mesh(slab(crest, [0, .2, 0]), M.green), mesh(slab(flip(crest), [0, .2, 0]), M.green));
  for (const side of [-1, 1]) {
    const e = eye(.5, 1.1, 1.8); e.position.x = side * 1.2; head.add(e);
    for (let i = 0; i < 3; i++) { const tooth = mesh(G.cone, M.white, side * (1.1 - i * .2), -.4, 2 + i * 1.2); tooth.scale.set(.2, .9, .2); tooth.rotation.x = Math.PI; head.add(tooth); }
  }
  head.scale.setScalar(1.4);
  return { head, skull, jaw };
}

/** Ruas tubuh; tiga di antaranya membawa lentera yang bisa ditembak. */
function buildBody() {
  const lanterns: Mesh[] = [], sail: Point[] = [[0, .8, 1.4], [0, 3.4, -.6], [0, .8, -1.4]];
  const segments = Array.from({ length: 13 }, (_, i) => {
    const o = new Group(), ball = mesh(G.ball, i % 2 ? M.dark : M.plum);
    ball.scale.set(1.9, 1.8, 2.3);
    o.add(ball);
    if (i === 1 || i === 4 || i === 7) { const c = mesh(G.octa, M.eye, 0, 2, 0); c.scale.set(1.6, 2, 1.6); o.add(c); lanterns.push(c); }
    else o.add(mesh(slab(sail, [.3, 0, 0]), M.green));
    o.scale.setScalar(1.3 - i * .06);
    return o;
  });
  return { segments, lanterns };
}

/** Abyss Serpent: menyelam, menguntit, lalu menyergap dari bawah. Bom saat ia menyelam memaksanya keluar. */
export function startAbyssSerpent(): Boss {
  const g = new Group(), { head, skull, jaw } = buildHead(), { segments, lanterns } = buildBody(), tmp = vec(0, 0, 0), goal = vec(0, 0, 0);
  const shade = mesh(new CircleGeometry(1, 12).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0x04161c, transparent: true, opacity: .55, depthWrite: false }));
  const fin = mesh(slab([[0, -.5, 2.2], [0, 4.4, -1.6], [0, -.5, -2.4]], [.45, 0, 0]), M.plum), boil = mesh(new TorusGeometry(1, .16, 4, 14).rotateX(Math.PI / 2), glow(0xff2e63));
  shade.visible = fin.visible = boil.visible = false;
  boil.name = 'boil';
  fin.scale.setScalar(1.8);
  g.add(head, ...segments, shade, fin, boil);
  scene.add(g);
  const nodes = lanterns.map(m => bossPart(m, 26, 3.5)), core = bossPart(skull, 115, 4.2), parts = [...nodes, core], at = head.position;
  core.armor = true;
  at.set(0, -14, -90);
  segments.forEach((o, i) => o.position.set(0, -14, -92 - i * GAP));
  let phase: Phase = 'hunt', since = 0, pattern = 0, rage = false, full = 1, feints = 0, dives = 0, x = 0, locked = false;

  const go = (next: Phase) => { phase = next; since = 0; };
  const hidden = () => phase === 'stalk' || phase === 'boil' || (phase === 'dive' && since > .4);
  const splash = (px: number, pz: number, size: number) => { burst(tmp.set(px, 1, pz), size, 9 + size * .4, FOAM_COLORS); hiss(.6, .35, 2400); };

  /** Kepala memimpin; tiap ruas ditarik ruas di depannya sehingga tubuh selalu mengikuti jalurnya. */
  function dragBody(dt: number) {
    const { t } = boss, afloat = phase === 'hunt' || phase === 'stun';
    segments.forEach((o, i) => {
      const lead = i ? segments[i - 1].position : at, p = o.position;
      if (afloat) { // melengkung keluar masuk air di belakang kepala
        p.z -= 9 * dt;
        p.y = lerp(p.y, 2.2 + Math.sin(t * 2.4 - i * .75) * 3.1 + Math.max(0, 3 - i) * .9, 1 - Math.exp(-5 * dt));
      }
      tmp.copy(p).sub(lead);
      const d = tmp.length();
      if (d > GAP) p.copy(lead).addScaledVector(tmp, GAP / d);
      if (lead.distanceToSquared(p) > .01) o.lookAt(lead);
    });
  }

  function attack() {
    const n = ++pattern % (rage ? 4 : 3);
    if (n === 1) { for (const a of [-10, -5, 0, 5, 10]) fireAt(at, a, 0, 60); boss.cool = 1.5; }
    else if (n === 2) { sendSwell(6, at.z + 14, 8); splash(at.x, at.z + 12, 12); tone('sawtooth', 60, 140, .6, .25); boss.cool = 1.7; }
    else if (n === 3) { spawnWhirl(-10, 5, at.z - 6, range(0, 6)); spawnWhirl(10, 5, at.z - 30, range(0, 6)); boss.cool = 1.7; }
    else { for (let i = 0; i < 10; i++) fireAt(at, Math.cos(i * Math.PI / 5) * 8, Math.sin(i * Math.PI / 5) * 6, 50); boss.cool = 1.5; }
  }

  const steps: Record<Phase, (dt: number) => void> = {
    hunt(dt) {
      const { t } = boss;
      goal.set(Math.sin(t * .7) * 13, 9 + Math.sin(t * 1.3) * 3, -60 + Math.sin(t * .5) * 5);
      at.lerp(goal, 1 - Math.exp(-3 * dt));
      head.lookAt(P.p);
      if (boss.t < 3) return;
      if (since > HUNT) {
        go('dive');
        if (!dives++) say('Sari', 'It dives! Watch the fin, or drop a bomb to force it up.');
        return;
      }
      if (since > 1.2 && (boss.cool -= dt / tuning.cooldown) < 0) attack();
    },
    dive(dt) {
      if (since - dt < .4 && since >= .4) splash(at.x, at.z, 22);
      goal.set(at.x, -14, at.z - 6);
      at.lerp(goal, 1 - Math.exp(-5 * dt));
      head.lookAt(at.x, -30, at.z - 4);
      if (since > DIVE) { x = at.x; feints = rage && core.hp < full * .5 ? 1 : 0; go('stalk'); }
    },
    stalk(dt) {
      x = chase(x, 15, dt);
      at.set(x, -14, lerp(-58, -14, clamp(since / STALK, 0, 1)));
      if (chance(.6)) burst(tmp.set(x, 1, at.z), 1, 6, FOAM_COLORS);
      if (since > STALK) { locked = false; go('boil'); }
    },
    // Air bergolak: lajurnya mengikuti pemain sebentar, lalu terkunci
    boil(dt) {
      const span = feints ? FEINT : BOIL;
      if (since < span * .3) x = chase(x, 24, dt);
      else if (!locked) { locked = true; tone('sine', 90, 420, span * .7, .3); }
      at.set(x, -14, -2);
      burst(tmp.set(x + range(-2.5, 2.5), 1, range(-6, -1)), 1, 6 + since * 12, FOAM_COLORS);
      if (since < span) return;
      if (feints--) { splash(x, -4, 14); locked = false; since = 0; return; } // golakan palsu: hanya cipratan
      feints = 0;
      segments.forEach((o, i) => o.position.set(x, -14 - i * GAP, -2));
      splash(x, -4, 26); boom(true); S.shake = Math.max(S.shake, .6);
      go('breach');
    },
    breach() {
      // Kurva Bézier: tegak dari bawah pemain, lalu jatuh melengkung ke depan
      const k = clamp(since / BREACH, 0, 1), n = 1 - k, a = n * n * n, b = 3 * n * n * k, c = 3 * n * k * k, d = k * k * k;
      goal.set(x, -14 * a + 28 * b + 25 * c - 14 * d, -2 * a + 3 * b - 38 * c - 50 * d);
      head.lookAt(tmp.copy(goal).multiplyScalar(2).sub(at));
      at.copy(goal);
      if (at.y < 1 && k > .6 && chance(.5)) burst(tmp.set(x, 1, at.z), 4, 14, FOAM_COLORS);
      for (const o of [head, ...segments]) if (o.position.z > -5 && Math.hypot(o.position.x - P.p.x, o.position.y - P.p.y) < 3.7) hurt(20);
      if (since > BREACH + .45) go('hunt');
    },
    stun(dt) {
      goal.set(x + Math.sin(boss.t * 3) * 1.5, 6 + Math.sin(boss.t * 2), -46);
      at.lerp(goal, 1 - Math.exp(-4 * dt));
      head.lookAt(P.p); head.rotateZ(Math.sin(boss.t * 5) * .5);
      if (chance(.3)) burst(tmp.copy(at).setY(at.y + 4), 1, 5, [0xfff07a, 0xffffff]);
      if (since > STUN) go('hunt');
    }
  };

  const boss: Boss = {
    g, pos: at, t: 0, cool: 3.4, ringT: 9, parts, core, max: 0,
    open() { rage = true; full = core.hp; say('Sari', 'Its lanterns are out! Now aim for the head.'); },
    die() { shade.visible = fin.visible = boil.visible = false; },
    tick(dt) {
      since += dt;
      if (S.bombT > .9 && hidden()) {
        x = clamp(x, -11, 11); at.z = -46;
        segments.forEach((o, i) => o.position.set(x, -8, -46 - i * GAP));
        splash(x, -46, 26);
        go('stun');
      }
      steps[phase](dt);
      dragBody(dt);
      const under = hidden();
      shade.visible = fin.visible = phase === 'stalk';
      shade.position.set(x, 1.5, at.z - 5); shade.scale.set(3.4, 1, 10);
      fin.position.set(x, .9 + Math.sin(boss.t * 6) * .3, at.z);
      boil.visible = phase === 'boil';
      boil.position.set(x, 1.6, -4); boil.scale.setScalar(lerp(5.5, 2.6, clamp(since / BOIL, 0, 1)));
      jaw.rotation.x = lerp(jaw.rotation.x, phase === 'breach' || boss.cool < .4 ? .55 : .05, .15);
      for (const e of nodes) e.armor = under;
      core.armor = !rage || under;
      g.updateMatrixWorld(true);
      for (const e of parts) e.m!.getWorldPosition(e.p);
    }
  };
  say('Komodo', 'Feed on that plane, Abyss Serpent!');
  setTimeout(() => { if (S.boss === boss && S.mode === 'play' && !rage) say('Sari', 'Its head is armored. Put out the three lanterns on its back!'); }, 4500);
  return boss;
}
