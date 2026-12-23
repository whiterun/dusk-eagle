import '../entities/foes';
import '../entities/things';
import type { Chapter } from '../types';
import { islands } from './01-islands';
import { craterValley } from './02-crater-valley';
import { frozenFjord } from './03-frozen-fjord';
import { amberDesert } from './04-amber-desert';
import { tempestSea } from './05-tempest-sea';
import { ironCitadel } from './06-iron-citadel';

/** Urutan chapter. Untuk menambah chapter: buat foldernya, lalu daftarkan di sini. */
export const chapters: Chapter[] = [islands, craterValley, frozenFjord, amberDesert, tempestSea, ironCitadel];
