import { options, S } from './state';

/* Semua suara disintesis; tidak ada berkas audio. */
let ac: AudioContext | null = null, out: GainNode, noise: AudioBuffer;
let step = 0, nextNote = 0;

/** Harus dipanggil dari klik atau ketukan, sesuai aturan browser. */
export function startAudio() {
  if (ac) { void ac.resume(); return; }
  try {
    ac = new AudioContext();
    out = ac.createGain(); out.gain.value = options.muted ? 0 : .5; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { ac = null; }
}

export function applyMute() { if (ac) out.gain.value = options.muted ? 0 : .5; }

/** Waktu audio beberapa detik dari sekarang. */
export const later = (seconds: number) => ac ? ac.currentTime + seconds : 0;

export function tone(type: OscillatorType, from: number, to: number, duration: number, volume: number, at = 0) {
  if (!ac) return;
  const t = at || ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + duration);
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.001, t + duration);
  o.connect(g).connect(out); o.start(t); o.stop(t + duration);
}

export function hiss(duration: number, volume: number, cutoff: number, at = 0) {
  if (!ac) return;
  const t = at || ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime(cutoff, t); f.frequency.exponentialRampToValueAtTime(Math.max(60, cutoff / 8), t + duration);
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.001, t + duration);
  s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + duration);
}

export function boom(big: boolean) {
  hiss(big ? 1 : .4, big ? .7 : .35, big ? 1400 : 2200);
  tone('triangle', big ? 130 : 180, 35, big ? .7 : .25, .4);
}

const BOSS_MUSIC = [98, 98, 103.8, 92.5], ARPEGGIO = [1, 1.5, 2, 3, 2, 1.5, 2, 4];

export function playMusic() {
  if (!ac || options.muted) return;
  if (nextNote < ac.currentTime) nextNote = ac.currentTime + .05;
  const roots = S.boss ? BOSS_MUSIC : S.chapter.music, beat = S.boss ? .1 : .115;
  while (nextNote < ac.currentTime + .15) {
    const s = step % 16, root = roots[(step >> 4) % 4], note = root * 2 * ARPEGGIO[(s + (step >> 5)) % 8];
    if (s % 2 === 0) tone('sawtooth', root / 2, root / 2, beat * 1.7, .1, nextNote);
    tone('square', note, note, beat * .9, .028, nextNote);
    if (s % 8 === 0) tone('sine', 150, 40, .16, .4, nextNote);
    if (s % 8 === 4) hiss(.12, .16, 5000, nextNote);
    if (s % 2) hiss(.03, .05, 9000, nextNote);
    step++; nextNote += beat;
  }
}
