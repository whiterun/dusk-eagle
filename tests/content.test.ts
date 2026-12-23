import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chapters } from '../src/chapters';
import { countFoes } from '../src/engine/commands';
import { DIFFICULTIES } from '../src/engine/difficulty';
import { RANKS } from '../src/engine/progress';
import { hasTranslation } from '../src/i18n';
import { id } from '../src/i18n/id';

const sources = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.ts')).map(f => readFileSync('src/' + f, 'utf8')).join('\n');
const unquote = (s: string) => s.replace(/\\'/g, "'");

describe('terjemahan', () => {
  it('ada untuk semua dialog', () => {
    const lines = [...sources.matchAll(/(?:'say', |say\()'(?:Sari|Komodo)', '((?:[^'\\]|\\.)+)'/g)].map(m => unquote(m[1]));
    expect(lines.length).toBeGreaterThan(15);
    expect(lines.filter(s => !hasTranslation(s))).toEqual([]);
  });
  it('ada untuk teks antarmuka dan kemenangan', () => {
    const ui = [...sources.matchAll(/\btr\('((?:[^'\\]|\\.)+)'/g)].map(m => unquote(m[1]));
    // 'Normal' sama di kedua bahasa
    const all = [...ui, 'Not cleared yet', 'Locked', 'Continue to stage {n}', ...chapters.flatMap(c => [c.victory.title, c.victory.text, ...(c.ending ? [c.ending.title, ...c.ending.text] : [])]), ...DIFFICULTIES.flatMap(d => [d.name, d.note])].filter(s => s !== 'Normal');
    expect(all.filter(s => !hasTranslation(s))).toEqual([]);
  });
  it('membiarkan nama tokoh, area, bos, dan pangkat dalam bahasa Inggris', () => {
    const names = ['Dusk Eagle', 'Sari', 'Komodo', ...RANKS, ...chapters.flatMap(c => [c.name, c.boss.name])];
    expect(names.filter(hasTranslation)).toEqual([]);
    for (const [en, text] of Object.entries(id)) for (const name of names) if (en.includes(name)) expect(text).toContain(name);
  });
});

describe('chapter', () => {
  it.each(chapters.map(c => [c.id, c] as const))('%s: naskah urut, dikenal, dan selesai sebelum bos', (_, c) => {
    const at = c.script.map(step => step[0]);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(at.at(-1)).toBeLessThan(c.boss.at);
    expect(countFoes(c.script)).toBeGreaterThan(0);
  });
});
