import { S } from './engine/state';
import { camera, createRenderer, scene } from './engine/view';
import { setChapter, update } from './game';
import { language } from './i18n';
import { $ } from './ui/dom';
import { setupInput } from './ui/input';
import { changeLanguage, setupMenu } from './ui/menu';

const renderer = createRenderer($<HTMLCanvasElement>('c'));
setChapter(0);
setupMenu();
setupInput();
changeLanguage(language());
$<HTMLButtonElement>('start').disabled = false;

let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.min(.04, Math.max(0, (now - last) / 1000));
  last = now;
  if (S.mode !== 'pause') update(dt);
  renderer.render(scene, camera);
});

// Pegangan untuk memeriksa permainan dari konsol, hanya saat pengembangan
if (import.meta.env.DEV) {
  const [game, state, combat] = await Promise.all([import('./game'), import('./engine/state'), import('./engine/combat')]);
  Object.assign(window, { game: { ...game, ...state, ...combat, draw: () => renderer.render(scene, camera) } });
}
