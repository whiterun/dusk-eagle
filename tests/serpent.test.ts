import { expect, it } from 'vitest';
import { bomb } from '../src/engine/combat';
import { P, S, world } from '../src/engine/state';
import { begin, bossCheckpoint, update } from '../src/game';
import { seed } from './bot';
import { setupGame } from './replay';

setupGame();

/** Mulai di bos dan maju sampai air bergolak di bawah pemain. */
function flyToBoil() {
  const chapter = 4;
  begin({ chapter });
  begin({ chapter, dist: bossCheckpoint() });
  seed(3);
  for (let i = 0; i < 3000; i++) {
    S.safe = 1e9;
    update(1 / 60);
    if (S.boss?.g.children.find(m => m.name === 'boil')?.visible) return S.boss;
  }
  throw new Error('bos tidak pernah menyergap');
}

/** Sergapan: diam di lajur, atau menyingkir setelah lajurnya terkunci. */
function ambush(away: number) {
  flyToBoil();
  world.eshots.forEach(q => { q.p.z = 50; });
  S.safe = 0;
  const hp = S.hp, x = P.p.x;
  for (let i = 0; i < 170; i++) { if (i === 40) P.p.x = x + away; update(1 / 60); }
  return hp - S.hp;
}

it('sergapan mengenai pemain yang diam, tetapi bisa dihindari', () => {
  expect(ambush(0)).toBeGreaterThan(0);
  expect(ambush(9)).toBe(0);
});

it('bom memaksa Abyss Serpent muncul saat bersembunyi', () => {
  const boss = flyToBoil();
  const lanterns = boss.parts.filter(e => e !== boss.core);
  expect(lanterns.every(e => e.armor)).toBe(true);
  bomb();
  for (let i = 0; i < 60; i++) { S.safe = 1e9; update(1 / 60); }
  expect(lanterns.every(e => !e.armor)).toBe(true);
  expect(boss.pos.y).toBeGreaterThan(0);
  expect(boss.pos.z).toBeLessThan(-30);
});
