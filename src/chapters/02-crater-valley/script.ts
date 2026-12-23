import './hazards';
import type { Step } from '../../engine/commands';

/** [jarak, perintah, ...argumen], urut menurut jarak. */
export const script: Step[] = [
  [20, 'say', 'Sari', 'This is Crater Valley. Careful, the ground erupts as we pass.'],
  [120, 'vee', 5, 0, 9], [240, 'geyser', -8, 8], [300, 'geyser', 0], [360, 'ring', 0, 8], [420, 'snake', 6, 9, 10],
  [540, 'say', 'Sari', 'Steel bats coming from behind! Watch out when they dive.'], [580, 'bat', -8, 9, 8, 9], [700, 'geyser', -12, 0, 12], [760, 'geyser', -6, 6],
  [840, 'say', 'Sari', 'Meteor shower! Shoot them or dodge.'], [880, 'meteor', -6, 4, 11], [960, 'meteor', 0, -10], [1040, 'meteor', 7, -3, 13], [1060, 'ring', -5, 6],
  [1160, 'arch', 4, 7, 13], [1160, 'ring', 4, 6], [1260, 'arch', -6, 7, 13], [1260, 'bomb', -6, 6], [1340, 'hover', -10, 6, 0, 12, 10, 7], [1480, 'bat', -11, 12, 0, 6, 11, 11],
  [1600, 'say', 'Komodo', 'You sank my Steel Ray. This crater will swallow you in return.'],
  [1680, 'pillar', -4], [1710, 'pillar', 10], [1750, 'geyser', -12, 3], [1800, 'pillar', 0, 34, 4], [1850, 'geyser', -9, 9], [1890, 'ring', 0, 5], [1960, 'vee', 7, 0, 10], [2060, 'snake', 10, 8, 13],
  [2180, 'meteor', -9, 0, 9], [2220, 'bat', -8, 6, 8, 12], [2340, 'arch', 0, 6, 12], [2340, 'ring', 0, 6], [2400, 'geyser', -5, 5], [2450, 'geyser', 0], [2520, 'hover', -7, 11, 7, 5], [2640, 'vee', 5, -7, 7], [2680, 'vee', 5, 7, 11],
  [2780, 'say', 'Sari', 'Something huge is moving under the lava. It\'s waking up.'],
  [2840, 'bomb', 9, 6], [2900, 'bat', -12, 7, -4, 12, 4, 12, 12, 7], [3060, 'meteor', -12, -4, 4, 12], [3140, 'geyser', -14, -7, 7, 14], [3200, 'ring', 0, 8], [3260, 'snake', 10, 9, 11],
  [3380, 'arch', -5, 6, 12], [3380, 'ring', -5, 6], [3460, 'geyser', -5, 5], [3500, 'pillar', 0], [3560, 'hover', -11, 9, 0, 6, 11, 12], [3700, 'vee', 7, 0, 9], [3780, 'ring', -8, 7], [3820, 'ring', 8, 9], [3860, 'bomb', 0, 6]
];
