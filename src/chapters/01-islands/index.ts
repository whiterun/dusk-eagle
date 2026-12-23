import type { Chapter } from '../../types';
import { startSteelRay } from './boss';
import { script } from './script';
import { theme } from './theme';

export const islands: Chapter = {
  id: 'islands',
  name: 'Dusk Islands',
  theme,
  script,
  boss: { name: 'Steel Ray', at: 3900, start: startSteelRay },
  music: [110, 87.3, 130.8, 98],
  victory: { title: 'Islands saved', text: 'The Steel Ray sank, but Commodore Komodo fled to Crater Valley.' }
};
