import '../02-crater-valley/hazards';
import '../03-frozen-fjord/hazards';
import '../04-amber-desert/hazards';
import '../05-tempest-sea/hazards';
import './hazards';
import type { Step } from '../../engine/commands';

/** [jarak, perintah, ...argumen], urut menurut jarak. Musuh dari chapter lama muncul lagi di sini. */
export const script: Step[] = [
  [20, 'say', 'Sari', 'The Iron Citadel. Laser fences ahead, go over or under them.'],
  [120, 'vee', 5, 0, 9], [250, 'fence', 5], [330, 'fence', 11], [370, 'ring', 0, 6], [420, 'fence', 3.5, 13.5], [500, 'snake', 8, 9, 12],
  [620, 'say', 'Sari', 'Mines! Shoot one, and the blast takes out the rest.'], [660, 'mine', -8, 7, 0, 7, 8, 7], [740, 'mine', -12, 11, -4, 11, 4, 11, 12, 11], [820, 'bomb', 0, 6], [860, 'vee', 7, 0, 10],
  [980, 'say', 'Sari', 'Elite guards. They block shots while rolling, so wait for it.'], [1020, 'ace', 0, 9], [1220, 'ace', -8, 8, 8, 10], [1400, 'ring', 0, 8],
  [1460, 'say', 'Sari', 'Pistons in the floor. Watch the rhythm.'], [1500, 'piston', -8, 0, 8, 1.6], [1580, 'piston', 0, 0], [1660, 'piston', -12, 1, 0, 2.6, 12, 1], [1700, 'ring', -6, 8], [1780, 'boat', -11, 0, 11],
  [1900, 'say', 'Komodo', 'Islands, lava, ice, sand, sea. And still you come.'],
  [1960, 'bat', -8, 9, 8, 9], [2100, 'fence', 8], [2180, 'fence', 3.5, 13.5], [2260, 'meteor', -8, 0, 8], [2360, 'geyser', -9, 9], [2420, 'ring', 0, 7], [2480, 'sentry', -9, 9, 9, 9], [2660, 'gate', 0], [2740, 'gate', -5, 2], [2740, 'bomb', -5, 7],
  [2840, 'prism', -8, 9, 8, 9], [2940, 'leaper', -9, 0, 9], [3060, 'scarab', -8, 10, 8, 7], [3240, 'whirl', -8, 5, 8, 5], [3320, 'ring', 0, 9],
  [3420, 'say', 'Sari', 'They are throwing everything at us. Stay with me, Eagle.'],
  [3460, 'ace', -10, 8, 0, 11, 10, 8], [3660, 'mine', -10, 6, -5, 10, 0, 6, 5, 10, 10, 6], [3740, 'piston', -6, 0, 6, 0], [3820, 'piston', -12, 1.6, 0, 0, 12, 1.6], [3860, 'ring', 6, 9], [3920, 'snake', 10, 9, 13],
  [4040, 'fence', 5.5], [4110, 'fence', 10.5], [4180, 'fence', 3.5, 13.5], [4220, 'ring', 0, 8], [4280, 'hover', -9, 7, 0, 12, 9, 7], [4400, 'jelly', -8, 10, 8, 10], [4500, 'obelisk', -15, 1, 15, -1],
  [4600, 'ring', -8, 7], [4640, 'ring', 8, 9], [4680, 'bomb', 0, 6]
];
