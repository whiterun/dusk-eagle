import './hazards';
import type { Step } from '../../engine/commands';

/** [jarak, perintah, ...argumen], urut menurut jarak. */
export const script: Step[] = [
  [20, 'say', 'Sari', 'The Frozen Fjord. Its ice gates keep moving, so time your pass.'],
  [120, 'vee', 5, 0, 9], [240, 'gate', 0], [300, 'ring', 0, 8], [380, 'gate', -5, 2], [460, 'snake', 6, 9, 11],
  [580, 'say', 'Sari', 'Ice crystals ahead. They split when shot, so break them early.'], [620, 'prism', -7, 9, 7, 7], [740, 'prism', 0, 10], [800, 'vee', 3, -9, 6], [840, 'vee', 3, 9, 11], [900, 'bomb', 0, 6],
  [980, 'say', 'Sari', 'Frost sentries! Their shell only opens when they fire.'], [1020, 'sentry', 0, 9], [1180, 'ring', -6, 8], [1240, 'sentry', -9, 7, 9, 11], [1400, 'boat', -11, 0, 11],
  [1500, 'gate', 6, 1], [1500, 'ring', 6, 7], [1580, 'gate', -6, 3], [1660, 'gate', 0, 5], [1740, 'snake', 8, 8, 12],
  [1860, 'say', 'Komodo', 'You followed me this far north? Then freeze here.'],
  [1920, 'vee', 7, 0, 10], [2020, 'prism', -10, 6, 0, 11, 10, 6], [2140, 'pillar', -7], [2170, 'pillar', 7], [2200, 'ring', 0, 6], [2250, 'pillar', 0, 34, 4], [2300, 'sentry', -10, 11, 10, 6], [2420, 'boat', -8, 8],
  [2520, 'gate', -4], [2520, 'bomb', -4, 7], [2600, 'gate', 5, 2.5], [2680, 'hover', -9, 7, 0, 12, 9, 7], [2800, 'ring', 0, 5], [2840, 'snake', 10, 9, 13],
  [2960, 'prism', -9, 10, 9, 10], [3040, 'vee', 5, 0, 6], [3140, 'gate', 0, 4], [3140, 'ring', 0, 8], [3220, 'sentry', -11, 7, 0, 12, 11, 7],
  [3380, 'say', 'Sari', 'I see tracks in the ice. They are huge, and still fresh.'],
  [3420, 'pillar', -11], [3450, 'pillar', 4], [3500, 'pillar', -4], [3540, 'pillar', 11], [3570, 'ring', 0, 9], [3600, 'vee', 7, 0, 11], [3700, 'prism', -12, 7, -4, 12, 4, 7, 12, 12],
  [3820, 'gate', -6, 1], [3900, 'gate', 6, 3], [3900, 'ring', 6, 6], [3980, 'hover', -7, 11, 7, 6], [4080, 'boat', -12, -4, 4, 12], [4180, 'ring', -8, 7], [4220, 'ring', 8, 9], [4260, 'bomb', 0, 6]
];
