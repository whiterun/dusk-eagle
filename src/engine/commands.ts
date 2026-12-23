import type { Speaker } from '../types';

/**
 * Perintah yang bisa dipakai naskah chapter, beserta argumennya.
 * Chapter menambah perintah sendiri dengan memperluas interface ini:
 *   declare module '../../engine/commands' { interface Commands { bat: number[] } }
 */
export interface Commands {
  say: [who: Speaker, text: string];
}

export type CommandName = keyof Commands;
/** Satu baris naskah: jarak tempuh, perintah, lalu argumennya. */
export type Step = { [K in CommandName]: [at: number, command: K, ...args: Commands[K]] }[CommandName];

interface Entry { run(...args: unknown[]): void; count(...args: unknown[]): number }
const registry = new Map<string, Entry>();

/** `count` memberi tahu berapa musuh yang dihitung dalam skor akhir. */
export function registerCommand<K extends CommandName>(name: K, run: (...args: Commands[K]) => void, count: (...args: Commands[K]) => number = () => 0) {
  registry.set(name, { run, count } as unknown as Entry);
}

function entry(name: string) {
  const e = registry.get(name);
  if (!e) throw new Error(`Perintah naskah belum didaftarkan: ${name}`);
  return e;
}

export function runStep([, name, ...args]: Step) { entry(name).run(...args); }

export const countFoes = (script: Step[]) => script.reduce((n, [, name, ...args]) => n + entry(name).count(...args), 0);
