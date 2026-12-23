import { load, save } from '../engine/storage';
import { id } from './id';

export type Language = 'en' | 'id';

let current: Language = load('lang') === 'id' ? 'id' : 'en';
export const language = () => current;
export function setLanguage(l: Language) { current = l; save('lang', l); }

export const hasTranslation = (text: string) => text in id;

/** Teks di kode ditulis dalam bahasa Inggris; {nama} diisi dari `values`. */
export const tr = (text: string, values: Record<string, string | number> = {}) =>
  ((current === 'id' && id[text]) || text).replace(/\{(\w+)\}/g, (_, k: string) => String(values[k]));

export const num = (n: number) => n.toLocaleString(current === 'id' ? 'id-ID' : 'en-US');
