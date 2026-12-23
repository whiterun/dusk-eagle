import type { Chapter } from '../../types';
import { startFrostSpider } from './boss';
import { script } from './script';
import { theme } from './theme';

export const frozenFjord: Chapter = {
  id: 'frozen-fjord',
  name: 'Frozen Fjord',
  theme,
  script,
  boss: { name: 'Frost Spider', at: 4500, start: startFrostSpider },
  music: [98, 116.5, 87.3, 130.8],
  tuning: { 2: { damage: 1.2, cooldown: .75, shotSpeed: 1.2, bossHp: 1.1, heal: 15 } },
  victory: { title: 'Fjord freed', text: 'The Frost Spider crashed through the ice, and Commodore Komodo fled into the Amber Desert.' }
};
