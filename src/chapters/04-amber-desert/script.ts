import './hazards';
import type { Step } from '../../engine/commands';

/** [jarak, perintah, ...argumen], urut menurut jarak. */
export const script: Step[] = [
  [20, 'say', 'Sari', 'The Amber Desert. Stay clear of the whirlwinds, they drift.'],
  [120, 'vee', 5, 0, 9], [250, 'whirl', -8, 5], [330, 'whirl', 8, 5], [380, 'ring', 0, 8], [440, 'snake', 6, 9, 11],
  [560, 'say', 'Sari', 'Something is tunneling under us. Watch the sand!'], [590, 'leaper', -7, 7], [720, 'leaper', 0, -10, 10], [820, 'ring', 5, 10], [860, 'vee', 5, -5, 10],
  [980, 'say', 'Sari', 'Mirror scarabs! Lasers are useless. Lock on, or drop a bomb.'], [1010, 'bomb', 0, 7], [1040, 'scarab', 0, 9], [1230, 'scarab', -8, 8, 8, 10], [1420, 'boat', -10, 0, 10],
  [1520, 'say', 'Sari', 'Those obelisks are about to fall. Fly away from the lean.'], [1560, 'obelisk', -14, 1], [1680, 'obelisk', 14, -1], [1700, 'ring', 0, 12], [1800, 'obelisk', -16, 1, 16, -1], [1840, 'vee', 7, 0, 11],
  [1960, 'say', 'Komodo', 'This desert has buried better pilots than you.'],
  [2020, 'whirl', 0, 9], [2100, 'whirl', -10, 5, 10, 5], [2180, 'ring', 0, 6], [2240, 'snake', 10, 8, 13], [2360, 'leaper', -9, 0, 9], [2480, 'scarab', -9, 11, 9, 7], [2560, 'vee', 5, 0, 6],
  [2680, 'arch', 0, 7, 13], [2680, 'bomb', 0, 6], [2760, 'arch', -6, 7, 13], [2760, 'ring', -6, 6], [2860, 'obelisk', 0, 1], [2940, 'obelisk', 0, -1], [3020, 'hover', -9, 7, 0, 12, 9, 7],
  [3160, 'whirl', -6, 8], [3240, 'whirl', 6, 8], [3280, 'ring', 0, 9], [3340, 'leaper', -12, -4, 4, 12], [3480, 'scarab', -10, 7, 0, 12, 10, 7], [3520, 'bomb', 6, 6],
  [3660, 'say', 'Sari', 'The sand is rising ahead. That is no dune.'],
  [3700, 'vee', 7, 0, 10], [3800, 'obelisk', -15, 1], [3880, 'obelisk', 15, -1], [3900, 'ring', 0, 12], [3980, 'snake', 10, 9, 12], [4100, 'whirl', -9, 4, 9, 4], [4180, 'boat', -12, -4, 4, 12], [4260, 'leaper', -8, 8],
  [4360, 'ring', -8, 7], [4400, 'ring', 8, 9], [4440, 'bomb', 0, 6]
];
