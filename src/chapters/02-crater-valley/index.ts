import type { Chapter } from '../../types';
import { startCraterDragon } from './boss';
import { script } from './script';
import { theme } from './theme';

export const craterValley: Chapter = {
  id: 'crater-valley',
  name: 'Crater Valley',
  theme,
  script,
  boss: { name: 'Crater Dragon', at: 4200, start: startCraterDragon },
  music: [82.4, 87.3, 82.4, 98],
  // Chapter ini sudah lebih berat, jadi tingkat Hard diringankan
  tuning: { 2: { damage: 1.2, cooldown: .75, shotSpeed: 1.2, bossHp: 1.1, heal: 15 } },
  victory: { title: 'Valley cleared', text: 'The Crater Dragon collapsed into the lava, but Commodore Komodo escaped to the Frozen Fjord.' }
};
