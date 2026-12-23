import '../04-amber-desert/hazards';
import './hazards';
import type { Step } from '../../engine/commands';

/** [jarak, perintah, ...argumen], urut menurut jarak. */
export const script: Step[] = [
  [20, 'say', 'Sari', 'The Tempest Sea. Climb over the big waves, or they will drag you down.'],
  [120, 'vee', 5, 0, 10], [240, 'swell', 5.5], [310, 'ring', 0, 11], [360, 'fish', -1, 5], [470, 'swell', 6], [540, 'boat', -10, 0, 10],
  [640, 'say', 'Sari', 'Lightning rods! Pass while the bolt is thin.'], [680, 'rod', -7, 0, 7, 1.2], [760, 'rod', 0, .6], [840, 'rod', -11, 0, 0, 1.2, 11, 0], [880, 'ring', -5, 8], [940, 'fish', 1, 6],
  [1060, 'say', 'Sari', 'Submarines. You can only hit them while they are up.'], [1100, 'sub', 0], [1260, 'sub', -8, 8], [1300, 'bomb', 0, 8], [1440, 'vee', 7, 0, 11],
  [1540, 'jelly', 0, 9], [1700, 'jelly', -9, 8, 9, 11], [1860, 'swell', 6.5], [1900, 'ring', 0, 12],
  [1960, 'say', 'Komodo', 'No one has ever crossed this sea in a storm.'],
  [2020, 'whirl', -8, 5, 8, 5], [2100, 'pillar', -6], [2140, 'pillar', 7], [2190, 'ring', 0, 6], [2260, 'fish', -1, 6], [2300, 'fish', 1, 6], [2420, 'sub', -9, 0, 9], [2600, 'snake', 10, 10, 12],
  [2720, 'rod', -8, 0, 8, 0], [2790, 'rod', 0, 1.2], [2860, 'swell', 6], [2920, 'bomb', 6, 9], [2980, 'jelly', -8, 11, 8, 7], [3140, 'arch', 0, 7, 13], [3140, 'ring', 0, 7], [3220, 'arch', 5, 7, 13], [3300, 'hover', -9, 8, 0, 12, 9, 8],
  [3440, 'say', 'Sari', 'Radar shows something under the water. It is longer than a ship.'],
  [3480, 'swell', 6.5], [3560, 'whirl', 0, 9], [3640, 'ring', -6, 9], [3700, 'sub', -10, 10], [3780, 'fish', -1, 7], [3900, 'rod', -12, 0, -4, 1.2, 4, 0, 12, 1.2], [4000, 'swell', 6], [4060, 'vee', 7, 0, 11], [4160, 'jelly', -10, 9, 0, 12, 10, 9],
  [4360, 'ring', -8, 7], [4400, 'ring', 8, 9], [4440, 'bomb', 0, 6], [4500, 'bomb', 0, 9]
];
