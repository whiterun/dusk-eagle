import { Color, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, TetrahedronGeometry, type BufferGeometry, type Material, type Vector3 } from 'three';
import { G, glow, M, mesh } from './assets';
import { range, vec } from './math';
import { world } from './state';
import { scene } from './view';

const COUNT = 260;
const parts = Array.from({ length: COUNT }, () => ({ p: vec(0, -99, 0), v: vec(0, 0, 0), life: 0, span: 1, size: 1 }));
const dummy = new Object3D(), tint = new Color();
const cloud = new InstancedMesh(new TetrahedronGeometry(.6), new MeshBasicMaterial({ color: 0xffffff }), COUNT);
cloud.frustumCulled = false;
for (let i = 0; i < COUNT; i++) cloud.setColorAt(i, tint.set(0xffffff));
scene.add(cloud);
let next = 0;

/** Semburan serpihan di titik p. */
export function burst(p: Vector3, count: number, power: number, colors = [0xffe27a, 0xff7a2e, 0xe8401c, 0x3b1c36]) {
  for (let i = 0; i < count; i++) {
    const q = parts[next];
    q.p.copy(p);
    q.v.set(range(-1, 1), range(-1, 1), range(-1, 1)).normalize().multiplyScalar(range(.3, 1) * power);
    q.life = q.span = range(.35, .9);
    q.size = range(.5, 1.5) * (power > 12 ? 1.4 : .7);
    cloud.setColorAt(next, tint.set(colors[i % colors.length]));
    next = (next + 1) % COUNT;
  }
  cloud.instanceColor!.needsUpdate = true;
}

let waves: { m: Mesh<BufferGeometry, MeshBasicMaterial>; radius: number; t: number }[] = [];

/** Bola kejut yang mengembang lalu memudar. */
export function shock(p: Vector3, radius: number, color = 0xffffff) {
  const m = mesh(G.ball, glow(color, { transparent: true, opacity: .7, depthWrite: false }));
  m.position.copy(p);
  scene.add(m);
  waves.push({ m, radius, t: 0 });
}

/** Ganti bahan model menjadi putih sesaat ketika terkena tembakan. */
function paint(target: Object3D, lit: boolean) {
  target.traverse(o => {
    if (!(o instanceof Mesh)) return;
    o.userData.m ??= o.material as Material;
    o.material = lit ? M.flash : o.userData.m;
  });
}

export function moveEffects(dt: number, advance: number) {
  parts.forEach((q, i) => {
    if (q.life > 0) { q.life -= dt; q.p.addScaledVector(q.v, dt); q.p.z += advance * .4; }
    dummy.position.copy(q.p);
    dummy.rotation.set(q.life * 9, q.life * 7, 0);
    dummy.scale.setScalar(q.life > 0 ? q.size * q.life / q.span : 0);
    dummy.updateMatrix();
    cloud.setMatrixAt(i, dummy.matrix);
  });
  cloud.instanceMatrix.needsUpdate = true;
  for (const w of waves) {
    w.t += dt * 2;
    w.m.scale.setScalar(Math.max(.01, w.radius * Math.sqrt(w.t)));
    w.m.material.opacity = Math.max(0, .7 * (1 - w.t));
    if (w.t >= 1) { scene.remove(w.m); w.m.material.dispose(); }
  }
  waves = waves.filter(w => w.t < 1);
  for (const e of world.foes) if (e.flash !== undefined) { e.flash -= dt; paint((e.m ?? e.g)!, e.flash > 0); }
}
