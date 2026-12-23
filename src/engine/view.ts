import './assets';
import { DirectionalLight, Fog, HemisphereLight, LinearSRGBColorSpace, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { range } from './math';
import { CRUISE, options, P, S } from './state';

export const scene = new Scene();
export const camera = new PerspectiveCamera(60, 1, .1, 900);
export const fog = new Fog(0xffcf9f, 90, 330);
scene.fog = fog;

export const hemisphere = new HemisphereLight(0xffe6c8, 0x2a6470);
export const sunlight = new DirectionalLight(0xffd9a8);
sunlight.position.set(-6, 9, 5);
scene.add(hemisphere, sunlight);

let baseFov = 60;

export function createRenderer(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.outputColorSpace = LinearSRGBColorSpace; // pasangan dari ColorManagement yang dimatikan di assets.ts
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    baseFov = innerWidth < innerHeight ? 78 : 60;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  resize();
  return renderer;
}

export function moveCamera(dt: number) {
  const title = S.mode === 'title';
  if (title) {
    const a = .62 + Math.sin(S.t * .15) * .2, wide = innerWidth > 800;
    camera.position.set(Math.sin(a) * 11, 11, -Math.cos(a) * 3 + 11);
    camera.lookAt(wide ? -11 : 0, wide ? 9.2 : 2.5, -4);
  } else {
    camera.position.set(P.p.x * .78, P.p.y * .72 + 4.4, 14);
    camera.lookAt(P.p.x * .86, P.p.y * .8 + 2, -30);
    camera.rotateZ(-S.sx * .035);
    S.shake = Math.max(0, S.shake - dt * 2);
    if (S.shake && !options.calm) { camera.position.x += range(-1, 1) * S.shake * .5; camera.position.y += range(-1, 1) * S.shake * .5; }
  }
  const fov = baseFov + (options.calm || title ? 0 : (S.speed - CRUISE) * .22);
  if (Math.abs(camera.fov - fov) > .05) { camera.fov = fov; camera.updateProjectionMatrix(); }
}
