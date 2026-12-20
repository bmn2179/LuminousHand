/**
 * One warm, distinct Luminous Hand voice for every section and game.
 * Picks the most natural warm (female) voice the device offers, same
 * pitch/rate shaping everywhere, and guarantees no overlapping speech:
 * each new line cancels the queue and supersedes any pending line.
 */

const PREFERRED: Record<'en' | 'es', string[]> = {
  en: [
    'samantha', 'aria', 'jenny', 'zira', 'google us english', 'emma',
    'joanna', 'salli', 'karen', 'moira', 'fiona', 'tessa', 'veena',
    'allison', 'ava', 'susan', 'catherine', 'serena', 'kate', 'amy',
  ],
  es: [
    'paulina', 'monica', 'mónica', 'dalia', 'elvira', 'sabina',
    'google español', 'luciana', 'helena', 'laura', 'paloma',
  ],
};

const AVOID = [
  'david', 'mark', 'george', 'daniel', 'alex', 'fred', 'thomas',
  'jorge', 'diego', 'carlos', 'male', 'espeak', 'festival',
];

const cache = new Map<string, SpeechSynthesisVoice | null>();
let listening = false;
let token = 0;
let pending: number | undefined;

function ensureVoiceList() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.getVoices();
  if (!listening) {
    listening = true;
    window.speechSynthesis.addEventListener?.('voiceschanged', () => cache.clear());
  }
}

export function pickWarmVoice(lang: 'en' | 'es'): SpeechSynthesisVoice | null {
  ensureVoiceList();
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const cached = cache.get(lang);
  if (cached !== undefined) return cached;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null; // list not loaded yet; retry next line
  const preferred = PREFERRED[lang];
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -Infinity;
  for (const voice of voices) {
    const name = voice.name.toLowerCase();
    const voiceLang = voice.lang.toLowerCase().replace('_', '-');
    let score = 0;
    if (voiceLang.startsWith(lang)) score += 40;
    else if (lang === 'en' && voiceLang.startsWith('en')) score += 30;
    else score -= 60;
    if (lang === 'en' && voiceLang === 'en-us') score += 10;
    if (lang === 'es' && (voiceLang === 'es-es' || voiceLang === 'es-mx' || voiceLang === 'es-us')) score += 10;
    const prefIndex = preferred.findIndex((p) => name.includes(p));
    if (prefIndex >= 0) score += 100 - prefIndex * 3;
    if (/natural|neural|online|premium|enhanced/.test(name)) score += 25;
    if (/female|woman/.test(name)) score += 20;
    if (AVOID.some((a) => name.includes(a))) score -= 80;
    if (score > bestScore) { bestScore = score; best = voice; }
  }
  cache.set(lang, best);
  return best;
}

/**
 * Lumi's speaking noise (Belinda, Dec 20: "when she speaks can she
 * make a noise"): a soft friendly two-note bloop right before she
 * talks, finished before the words start so it never overlaps speech.
 * Deliberately unlike the Braille notes (loud triangle C5–C6): this is
 * a quiet sine glide at low volume. Throttled so rapid taps (counting
 * games) don't stack bloops.
 */
let lumiCtx: AudioContext | null = null;
let lastLumiNoiseAt = 0;

export function playLumiNoise(): boolean {
  if (typeof window === 'undefined') return false;
  const nowMs = Date.now();
  if (nowMs - lastLumiNoiseAt < 450) return false;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;
    if (!lumiCtx) lumiCtx = new AudioCtx();
    if (lumiCtx.state === 'suspended') void lumiCtx.resume();
    const t0 = lumiCtx.currentTime + 0.02;
    // Two soft sine bloops: 660 -> 880 Hz, gentle attack, low volume.
    [[660, 0], [880, 0.11]].forEach(([freq, offset]) => {
      if (!lumiCtx) return;
      const osc = lumiCtx.createOscillator();
      const gain = lumiCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.92, t0 + offset);
      osc.frequency.exponentialRampToValueAtTime(freq, t0 + offset + 0.07);
      gain.gain.setValueAtTime(0.0001, t0 + offset);
      gain.gain.exponentialRampToValueAtTime(0.055, t0 + offset + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + offset + 0.16);
      osc.connect(gain);
      gain.connect(lumiCtx.destination);
      osc.start(t0 + offset);
      osc.stop(t0 + offset + 0.2);
    });
    lastLumiNoiseAt = nowMs;
    return true;
  } catch {
    return false;
  }
}

export function speakWarm(text: string, lang: 'en' | 'es', rate: number) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) return;
  const synth = window.speechSynthesis;
  const myToken = ++token;
  if (pending !== undefined) window.clearTimeout(pending);
  synth.cancel(); // clear queue: never overlap the previous line
  // Lumi bloops first; speech waits until the noise finishes.
  const noised = playLumiNoise();
  // Chrome drops utterances spoken in the same tick as cancel(); brief gap,
  // and only the newest line (token match) is allowed to start.
  pending = window.setTimeout(() => {
    if (myToken !== token) return;
    const utter = new SpeechSynthesisUtterance(text);
    const voice = pickWarmVoice(lang);
    if (voice) utter.voice = voice;
    utter.lang = voice?.lang ?? (lang === 'es' ? 'es-ES' : 'en-US');
    utter.pitch = 1.12; // warm, distinct from the flat robotic default
    utter.rate = Math.min(1, Math.max(0.75, rate * 0.96));
    utter.volume = 1;
    synth.resume();
    synth.speak(utter);
  }, noised ? 300 : 60);
}

export function stopSpeech() {
  token += 1;
  if (pending !== undefined && typeof window !== 'undefined') window.clearTimeout(pending);
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}

ensureVoiceList();
