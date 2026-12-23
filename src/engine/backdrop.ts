import { BackSide, CircleGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, type Object3D } from 'three';
import { G, glow, M, matte, mesh, type ThemeMaterials } from './assets';
import { chance, clamp, range } from './math';
import { S } from './state';
import { camera, fog, hemisphere, scene, sunlight } from './view';
import type { Theme } from '../types';

/* Langit, matahari, dan gunung di cakrawala: mengikuti kamera */
const skyGeometry = new SphereGeometry(700, 24, 24);
const sky = mesh(skyGeometry, new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false, depthWrite: false }));
sky.renderOrder = -3;
const sun = mesh(new CircleGeometry(62, 20), glow(0xfff4cf));
const peaks = [[-330, 150, 110], [-150, 110, 62], [140, 170, 135], [330, 160, 80], [30, 90, 38]].map(([x, w, h]) => {
  const m = mesh(G.hill, glow(0), x, h / 2 - 6, -560);
  m.scale.set(w, h, 20);
  return m;
});
const far = new Group();
far.add(sky, sun, ...peaks);
scene.add(far);
let horizon: Object3D | undefined;

function paintSky(stops: Theme['sky']) {
  const p = skyGeometry.attributes.position, colors: number[] = [], st = stops.map(([h, c]) => [h, new Color(c)] as const);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 700;
    let k = 1;
    while (k < st.length - 1 && y > st[k][0]) k++;
    const [a, c] = st[k - 1], [b, d] = st[k], o = c.clone().lerp(d, clamp((y - a) / (b - a), 0, 1));
    colors.push(o.r, o.g, o.b);
  }
  skyGeometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
}

/* Permukaan laut atau tanah: petak yang bergeser per baris */
const CELL = 12;
const groundGeometry = new PlaneGeometry(CELL * 50, CELL * 36, 50, 36).rotateX(-Math.PI / 2);
groundGeometry.setAttribute('color', new Float32BufferAttribute(new Float32Array(groundGeometry.attributes.position.count * 3).fill(1), 3));
const groundMaterial = matte(0x14747e, { shininess: 60, vertexColors: true });
const ground = mesh(groundGeometry, groundMaterial, 0, 0, -170);
scene.add(ground);
let drawnTheme: Theme | undefined, drawnRow = NaN;

function moveGround() {
  const { theme } = S.chapter, { terrain } = theme, p = groundGeometry.attributes.position, c = groundGeometry.attributes.color;
  const row = Math.floor(S.dist / CELL), moved = theme !== drawnTheme || row !== drawnRow;
  ground.position.z = -170 + S.dist - row * CELL;
  if (!terrain.animated && !moved) return;
  for (let i = 0; i < p.count; i++) {
    const a = Math.round(p.getX(i) / CELL), b = Math.round(p.getZ(i) / CELL) - row;
    p.setY(i, terrain.height(a, b, S.t));
    if (moved) c.setXYZ(i, ...terrain.color(a, b));
  }
  p.needsUpdate = true;
  if (moved) c.needsUpdate = true;
  drawnTheme = theme; drawnRow = row;
}

/* Garis penanda kecepatan, pulau, dan awan yang didaur ulang */
const streaks = Array.from({ length: 70 }, () => { const m: Mesh = mesh(G.box, M.foam); scene.add(m); return m; });

interface Scenery { g: Group; cloud: boolean }
const scenery: Scenery[] = Array.from({ length: 34 }, (_, i) => {
  const cloud = i % 4 === 3, g = new Group();
  if (cloud) {
    for (let k = 0; k < 3; k++) { const m = mesh(G.puff, M.cloud, k * 7 - 7, range(-1, 1), range(-2, 2)); m.scale.set(range(6, 9), range(2, 3.5), range(4, 6)); g.add(m); }
  } else {
    const w = range(9, 22), h = w * range(.7, 1.7), hill = mesh(G.hill, i % 2 ? M.rock : M.rock2, 0, h / 2 - 1.5), base = mesh(G.hill, M.green, 0, h * .14 - 1.5);
    hill.scale.set(w, h, w); hill.rotation.y = range(0, 6);
    base.scale.set(w * 1.25, h * .5, w * 1.25); base.rotation.y = range(0, 6);
    g.add(hill, base);
  }
  scene.add(g);
  return { g, cloud };
});

function place({ g, cloud }: Scenery, z: number) {
  const { hills } = S.chapter.theme, side = chance(.5) ? -1 : 1;
  g.position.set(side * (cloud ? range(20, 110) : range(hills.near, hills.far)), cloud ? range(38, 62) : 0, z);
  g.scale.y = cloud ? 1 : hills.height;
}

export function applyTheme(theme: Theme) {
  paintSky(theme.sky);
  fog.color.set(theme.fog);
  // Three.js modern tidak lagi mengalikan cahaya dengan PI, jadi dikalikan di sini supaya terangnya sama
  hemisphere.color.set(theme.hemisphere[0]); hemisphere.groundColor.set(theme.hemisphere[1]); hemisphere.intensity = theme.hemisphere[2] * Math.PI;
  sunlight.color.set(theme.light[0]); sunlight.intensity = theme.light[1] * Math.PI;
  sun.material.color.set(theme.sun.color); sun.position.set(theme.sun.x, theme.sun.y, -620); sun.scale.setScalar(theme.sun.scale);
  groundMaterial.color.set(theme.ground.color); groundMaterial.specular.set(theme.ground.specular);
  peaks.forEach((m, i) => m.material.color.set(theme.peaks[i]));
  for (const k in theme.materials) M[k as keyof ThemeMaterials].color.set(theme.materials[k as keyof ThemeMaterials]);
  M.green.emissive.set(theme.emissive.green); M.plum.emissive.set(theme.emissive.plum); M.cloud.emissive.set(theme.emissive.cloud);
  if (horizon) far.remove(horizon);
  horizon = theme.horizon;
  if (horizon) far.add(horizon);
  scenery.forEach((o, i) => place(o, -i * 11));
  streaks.forEach((m, i) => theme.placeStreak(m, -i * 4.6));
}

export function moveBackdrop(advance: number) {
  moveGround();
  for (const m of streaks) if ((m.position.z += advance) > 20) S.chapter.theme.placeStreak(m, m.position.z - 322);
  for (const o of scenery) { o.g.position.z += advance; if (o.g.position.z > 45) place(o, o.g.position.z - 375); }
}

export function centerHorizon() { far.position.set(camera.position.x, 0, camera.position.z); }
