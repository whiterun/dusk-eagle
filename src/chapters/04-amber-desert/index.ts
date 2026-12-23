import type { Chapter } from '../../types';
import { startSandColossus } from './boss';
import { script } from './script';
import { theme } from './theme';

export const amberDesert: Chapter = {
  id: 'amber-desert',
  name: 'Amber Desert',
  theme,
  script,
  boss: { name: 'Sand Colossus', at: 4700, start: startSandColossus },
  music: [82.4, 87.3, 98, 87.3],
  tuning: { 2: { damage: 1.2, cooldown: .75, shotSpeed: 1.2, bossHp: 1.1, heal: 15 } },
  victory: { title: 'Desert crossed', text: 'The Sand Colossus crumbled to dust, and Commodore Komodo set sail across the Tempest Sea.' }
};
