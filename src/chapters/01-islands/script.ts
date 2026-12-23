import type { Step } from '../../engine/commands';

/** [jarak, perintah, ...argumen], urut menurut jarak. */
export const script: Step[] = [
  [20, 'say', 'Sari', 'Eagle, enemy fleet ahead. Keep your fire on the red sight.'],
  [120, 'vee', 3, 0, 9], [260, 'ring', 0, 8], [330, 'vee', 3, -9, 6], [420, 'vee', 3, 9, 11], [520, 'snake', 6, 9, 9],
  [600, 'say', 'Sari', 'You can bounce their shots back. Do a barrel roll!'],
  [660, 'hover', -8, 10, 8, 7], [820, 'pillar', -9], [860, 'pillar', 7], [900, 'ring', -1, 6], [940, 'pillar', -3], [990, 'pillar', 12], [1040, 'vee', 5, 0, 8],
  [1160, 'say', 'Sari', 'Stone gates ahead. Fly through the gap.'],
  [1230, 'arch', 0], [1230, 'ring', 0, 7], [1330, 'arch', -7], [1330, 'ring', -7, 7], [1430, 'arch', 6], [1430, 'bomb', 6, 7],
  [1520, 'boat', -10, 8, -3], [1620, 'vee', 5, 4, 11], [1720, 'snake', 8, 7, 12], [1840, 'hover', -11, 6, 0, 12, 11, 6],
  [1960, 'say', 'Komodo', 'Just one plane? These islands are already mine.'],
  [2040, 'pillar', 0, 34, 4], [2080, 'boat', -12, 12], [2120, 'pillar', -11], [2120, 'pillar', 11], [2170, 'ring', 0, 5], [2210, 'vee', 5, -5, 9], [2310, 'arch', 0, 6, 12], [2310, 'ring', 0, 6],
  [2400, 'hover', -7, 5, 7, 12], [2460, 'snake', 8, 10, 11], [2560, 'bomb', -10, 5], [2600, 'boat', -8, 0, 8], [2700, 'vee', 7, 0, 9],
  [2800, 'say', 'Sari', 'Lock on to targets in a cluster. The blast hits them all.'],
  [2840, 'hover', -4, 8, 1, 11, 5, 8], [2960, 'pillar', -6], [2990, 'pillar', 6], [3020, 'pillar', -14], [3040, 'ring', 0, 9], [3060, 'pillar', 0], [3090, 'pillar', 13],
  [3160, 'snake', 10, 8, 13], [3260, 'arch', 5, 7, 13], [3260, 'ring', 5, 6], [3340, 'boat', -12, -4, 4, 12], [3420, 'vee', 7, 0, 11], [3520, 'ring', -8, 7], [3560, 'ring', 8, 9], [3600, 'bomb', 0, 6]
];
