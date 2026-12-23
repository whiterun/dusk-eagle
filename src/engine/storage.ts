// Awalan lama dipertahankan supaya rekor yang sudah tersimpan tetap terbaca.
const PREFIX = 'elang-';

export function load(key: string): string | null {
  try { return localStorage.getItem(PREFIX + key); } catch { return null; }
}

export function save(key: string, value: string | number) {
  try { localStorage.setItem(PREFIX + key, String(value)); } catch { /* penyimpanan diblokir: abaikan */ }
}
