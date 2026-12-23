import type { Chapter } from '../../types';
import { startAbyssSerpent } from './boss';
import { script } from './script';
import { theme } from './theme';

export const tempestSea: Chapter = {
  id: 'tempest-sea',
  name: 'Tempest Sea',
  theme,
  script,
  boss: { name: 'Abyss Serpent', at: 4800, start: startAbyssSerpent },
  music: [73.4, 87.3, 77.8, 110],
  tuning: { 2: { damage: 1.2, cooldown: .75, shotSpeed: 1.2, bossHp: 1.1, heal: 15 } },
  victory: { title: 'Storm weathered', text: 'The Abyss Serpent sank back into the deep. Commodore Komodo has only his fortress left.' }
};
