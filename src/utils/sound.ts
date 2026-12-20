import { speakWarm } from './voice';

let sharedAudioCtx: AudioContext | null = null;

export function playChime(enabled: boolean, kind: 'success' | 'tap' | 'gentle' = 'tap') {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    const now = sharedAudioCtx.currentTime;
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    osc.type = 'sine';

    if (kind === 'success') {
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.16);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    } else if (kind === 'gentle') {
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.14);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    } else {
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.1);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    }

    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  } catch {
    // Ignore audio context blocks
  }
}

export function speakWord(enabled: boolean, text: string) {
  if (!enabled) return;
  speakWarm(text, 'en', 0.9);
}

/**
 * Braille sound path — ONE shared implementation for every Braille cell
 * in the app (Chapter 2 and Lessons). Belinda's Dec 20 test: "You can't
 * hear the brail." Root causes were Chapter 2 dots speaking with no
 * notes at all, and Lessons notes with no speech, gated by settings.
 * An explicit Braille tap therefore ALWAYS sounds and speaks, even if
 * voice guidance / sound toggles are off: the tap itself is the request.
 *
 * Each raised dot gets its own distinct, loud note (dot 1 lowest …
 * dot 6 highest), played as the WHOLE pattern in dot order with wide
 * spacing, so A (dot 1) = 1 note and B (dots 1, 2) = 2 rising notes.
 * Returns how long the pattern lasts so speech can start after it,
 * never talking over the notes.
 */
export const BRAILLE_DOT_NOTES: Record<number, number> = {
  1: 523.25, // C5
  2: 587.33, // D5
  3: 659.25, // E5
  4: 783.99, // G5
  5: 880.0, //  A5
  6: 1046.5, // C6
};
const BRAILLE_NOTE_GAP_MS = 340;
const BRAILLE_NOTE_LEN_S = 0.34;

function brailleCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    // Resume inside the tap handler; notes are scheduled just ahead of
    // currentTime, so they sound as soon as the context runs.
    if (sharedAudioCtx.state === 'suspended') void sharedAudioCtx.resume();
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function brailleNote(ctx: AudioContext, freq: number, startAt: number, peak: number, type: OscillatorType) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(peak, startAt + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + BRAILLE_NOTE_LEN_S);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + BRAILLE_NOTE_LEN_S + 0.05);
}

/** Play the whole cell: one loud distinct note per raised dot, in order. */
export function playBraillePattern(dots: number[]): number {
  const sorted = [...dots].sort((a, b) => a - b);
  const ctx = brailleCtx();
  if (!ctx) return 0;
  const t0 = ctx.currentTime + 0.06;
  if (!sorted.length) {
    brailleNote(ctx, 220, t0, 0.35, 'square'); // empty cell: one low tick
    return 420;
  }
  sorted.forEach((dot, i) => {
    const at = t0 + (i * BRAILLE_NOTE_GAP_MS) / 1000;
    brailleNote(ctx, BRAILLE_DOT_NOTES[dot] ?? 523.25, at, 0.55, 'triangle');
    brailleNote(ctx, (BRAILLE_DOT_NOTES[dot] ?? 523.25) * 2, at, 0.16, 'sine'); // harmonic, carries on phone speakers
  });
  return 60 + (sorted.length - 1) * BRAILLE_NOTE_GAP_MS + BRAILLE_NOTE_LEN_S * 1000;
}

/** One dot: raised = its note, empty = low tick. Returns duration ms. */
export function playBrailleDot(dot: number, raised: boolean): number {
  const ctx = brailleCtx();
  if (!ctx) return 0;
  const t0 = ctx.currentTime + 0.06;
  if (raised) {
    brailleNote(ctx, BRAILLE_DOT_NOTES[dot] ?? 523.25, t0, 0.55, 'triangle');
    brailleNote(ctx, (BRAILLE_DOT_NOTES[dot] ?? 523.25) * 2, t0, 0.16, 'sine');
  } else {
    brailleNote(ctx, 220, t0, 0.3, 'square');
  }
  return 460;
}
