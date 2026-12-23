import { expect, it } from 'vitest';
import { bomb, harm } from '../src/engine/combat';
import { S, world } from '../src/engine/state';
import { spawnFoe } from '../src/entities/foes';
import { begin } from '../src/game';
import { setupGame } from './replay';

setupGame();

it('kumbang cermin kebal laser, tetapi hancur oleh peluru pelacak dan bom', () => {
  begin({ chapter: 3 });
  const locked = spawnFoe('scarab', 0, 9, { z: -60, mirror: true }), bombed = spawnFoe('scarab', 5, 9, { z: -60, mirror: true });
  for (let i = 0; i < 20; i++) harm(locked, 1);
  expect(locked.hp).toBe(7);
  harm(locked, 7);
  expect(world.foes).toEqual([bombed]);
  bomb();
  expect(world.foes).toEqual([]);
  expect(S.kills).toBe(2);
});

it('ledakan ranjau merambat ke ranjau di dekatnya saja', () => {
  begin({ chapter: 5 });
  const [first, , , far] = [0, 8, 16, 40].map(x => spawnFoe('mine', x, 9, { z: -60, extra: true }));
  harm(first, 1);
  expect(world.foes).toEqual([far]);
});
