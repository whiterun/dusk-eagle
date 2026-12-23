import type { Chapter } from '../../types';
import { startIronKomodo } from './boss';
import { script } from './script';
import { theme } from './theme';

export const ironCitadel: Chapter = {
  id: 'iron-citadel',
  name: 'Iron Citadel',
  theme,
  script,
  boss: { name: 'Iron Komodo', at: 5000, start: startIronKomodo },
  music: [98, 77.8, 87.3, 92.5],
  tuning: { 2: { damage: 1.2, cooldown: .75, shotSpeed: 1.2, bossHp: 1.1, heal: 15 } },
  victory: { title: 'Citadel destroyed', text: 'The Iron Komodo is scrap, and the war is over.' },
  ending: {
    title: 'Dusk over the islands',
    text: [
      'The Iron Citadel sank into the clouds, and its engines fell silent for the first time in years.',
      'Commodore Komodo climbed out of the wreck without a fleet. The islanders offered no prison, only a broom and a long list of beaches to clean.',
      '"Eagle, the sky is clear from the islands to the desert," Sari calls over the radio. "Come home. The dusk is beautiful tonight."',
      'Thank you for playing.'
    ]
  }
};
