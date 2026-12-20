/**
 * Lumi — cartoon guide agent for Luminous Hand.
 * Animated SVG character, canned on-device answers only.
 * No cloud AI, no accounts, no tracking: nothing typed leaves the device.
 */
import React, { useEffect, useRef, useState } from 'react';
import { playLumiNoise, speakWarm } from '../utils/voice';

type Lang = 'en' | 'es';
export type SunnyAction = 'letters' | 'numbers' | 'colors' | 'mirror' | 'games' | 'welcome' | 'ch1' | 'ch2' | 'ch3' | 'lessons' | 'sunny' | 'settings';
type Mood = 'idle' | 'talking' | 'celebrating';

interface Props {
  lang: Lang;
  sound: boolean;
  vibration: boolean;
  contrast: boolean;
  reducedMotion: boolean;
  speechRate: number;
  pageTitle: string;
  pageInstructions: string;
  announce: (msg: string) => void;
  onNavigate: (action: SunnyAction) => void;
}

const COPY = {
  en: {
    tapLumi: 'Tap Lumi, your cartoon guide, to ask for help',
    greeting: "Hi! I'm Lumi! Tap a choice and I'll take you there, or type a question. I answer right here on your device.",
    readPage: 'Read this page to me',
    teachLetter: 'Teach me a letter',
    teachSign: 'Teach me a sign',
    playGame: 'Play a game',
    chapter1: 'Chapter 1: ASL',
    chapter2: 'Chapter 2: Blind and Braille',
    chapter3: 'Chapter 3: Picture book',
    close: 'Close Lumi',
    askLabel: 'Type a question for Lumi',
    askPlaceholder: 'Ask Lumi… how do I sign hello?',
    ask: 'Ask',
    safety: 'Lumi answers on this device only. No accounts, no tracking.',
    letterLine: "Let's learn letters! Tap any letter and I'll say it and tell you the hand steps.",
    signLine: 'Chapter 1! Tap Hello, Friend, Thank You, or I Love You and I will say the hand steps.',
    gameLine: 'Games! Pop-and-Count pops and counts out loud. Sign Match reads every choice.',
    hello: 'To sign hello: flat hand by your forehead like a salute, then wave it outward.',
    friend: 'To sign friend: hook both index fingers, link them, flip, and link again.',
    braille: 'Braille is reading by touch. Raised dots stand for letters. In Chapter 2, tap the Braille cell and feel the buzz for every raised dot.',
    fallback: 'Good question! I know signs, letters, numbers, colors, Braille, and games. Tap a choice, or ask how to sign hello.',
    personal: "You don't need to tell me your name or where you live. Let's keep that private and learn a sign!",
    sad: "I'm sorry you feel that way. Please tell a grown-up you trust. We can go slow, one sign at a time.",
    yay: 'Yay! ',
  },
  es: {
    tapLumi: 'Toca a Lumi, tu guía de caricatura, para pedir ayuda',
    greeting: '¡Hola! Soy Lumi. Toca una opción y te llevo, o escribe una pregunta. Respondo aquí en tu dispositivo.',
    readPage: 'Léeme esta página',
    teachLetter: 'Enséñame una letra',
    teachSign: 'Enséñame una seña',
    playGame: 'Jugar un juego',
    chapter1: 'Capítulo 1: ASL',
    chapter2: 'Capítulo 2: Ciegos y Braille',
    chapter3: 'Capítulo 3: Libro ilustrado',
    close: 'Cerrar Lumi',
    askLabel: 'Escribe una pregunta para Lumi',
    askPlaceholder: 'Pregunta… ¿cómo se dice hola en señas?',
    ask: 'Preguntar',
    safety: 'Lumi responde solo en este dispositivo. Sin cuentas, sin rastreo.',
    letterLine: '¡Aprendamos letras! Toca una letra y te digo los pasos de la mano.',
    signLine: '¡Capítulo 1! Toca Hola, Amigo, Gracias o Te quiero y te digo los pasos.',
    gameLine: '¡Juegos! Pop-and-Count cuenta en voz alta. Sign Match lee cada opción.',
    hello: 'Para decir hola: mano plana junto a la frente, como un saludo, y muévela hacia afuera.',
    friend: 'Para decir amigo: dobla los índices como ganchitos, únelos, gira y únelos otra vez.',
    braille: 'El Braille es leer con el tacto. En el Capítulo 2, toca la celda y siente la vibración de cada punto.',
    fallback: '¡Buena pregunta! Sé de señas, letras, números, colores, Braille y juegos. Toca una opción o pregunta cómo decir hola.',
    personal: 'No necesitas decirme tu nombre ni dónde vives. Mantengámoslo privado y aprendamos una seña.',
    sad: 'Siento que te sientas así. Cuéntaselo a un adulto de confianza. Despacio, una seña a la vez.',
    yay: '¡Bien! ',
  },
} as const;

function canned(raw: string, lang: Lang): string {
  const t = COPY[lang];
  const s = raw.toLowerCase();
  if (/(my name is|i live|address|school|phone|me llamo|vivo en|escuela)/.test(s)) return t.personal;
  if (/(sad|scared|hurt|bully|triste|miedo|duele)/.test(s)) return t.sad;
  if (/friend|amigo/.test(s)) return t.friend;
  if (/(hello|hola)/.test(s)) return t.hello;
  if (/braille/.test(s)) return t.braille;
  if (/(game|play|juego|jugar)/.test(s)) return t.gameLine;
  if (/(letter|letra|abc)/.test(s)) return t.letterLine;
  if (/(sign|seña)/.test(s)) return t.signLine;
  return t.fallback;
}

function SunnyFace({ mood, reducedMotion }: { mood: Mood; reducedMotion: boolean }) {
  const anim = reducedMotion ? '' : mood === 'celebrating' ? 'sunny-celebrate' : mood === 'talking' ? 'sunny-talk' : 'sunny-idle';
  return (
    <svg viewBox="0 0 120 120" className={`h-full w-full ${anim}`} role="img" aria-label="Lumi, a smiling yellow cartoon hand over a rainbow book">
      {/* rainbow book */}
      <path d="M14 92 Q38 78 60 90 Q82 78 106 92 L106 106 Q82 94 60 104 Q38 94 14 106 Z" fill="#1753D5" stroke="#0C1B21" strokeWidth="3" />
      <path d="M20 94 Q40 84 60 93 Q80 84 100 94" fill="none" stroke="#FF7A66" strokeWidth="4" strokeLinecap="round" />
      <path d="M60 90 L60 104" stroke="#0C1B21" strokeWidth="3" />
      {/* hand */}
      <g className={reducedMotion ? '' : 'sunny-wave'} style={{ transformOrigin: '60px 88px' }}>
        <path d="M42 88 L42 52 Q42 44 48 44 Q53 44 53 52 L53 34 Q53 27 58 27 Q63 27 63 34 L63 30 Q63 23 68 23 Q73 23 73 30 L73 38 Q73 31 78 31 Q83 31 83 39 L83 62 Q92 52 97 57 Q101 62 94 72 Q86 84 78 88 Z"
          fill="#FFB82E" stroke="#0C1B21" strokeWidth="3.5" strokeLinejoin="round" />
        {/* face on palm */}
        <circle cx="56" cy="66" r="3.2" fill="#0C1B21" />
        <circle cx="72" cy="66" r="3.2" fill="#0C1B21" />
        {mood === 'talking' ? (
          <ellipse cx="64" cy="76" rx="5" ry="6" fill="#0C1B21" className={reducedMotion ? '' : 'sunny-mouth'} style={{ transformOrigin: '64px 76px' }} />
        ) : mood === 'celebrating' ? (
          <path d="M54 73 Q64 84 74 73 Q64 78 54 73 Z" fill="#0C1B21" />
        ) : (
          <path d="M55 74 Q64 81 73 74" fill="none" stroke="#0C1B21" strokeWidth="3" strokeLinecap="round" />
        )}
        <circle cx="49" cy="73" r="4" fill="#FF7A66" opacity="0.75" />
        <circle cx="79" cy="73" r="4" fill="#FF7A66" opacity="0.75" />
      </g>
      {/* sparkles */}
      <path d="M22 30 l2.5 6 6 2.5 -6 2.5 L22 47 l-2.5-6 -6-2.5 6-2.5 Z" fill="#FF7A66" stroke="#0C1B21" strokeWidth="1.5" />
      <path d="M98 18 l2 5 5 2 -5 2 -2 5 -2-5 -5-2 5-2 Z" fill="#006B5A" stroke="#0C1B21" strokeWidth="1.5" />
    </svg>
  );
}

export default function SunnyAgent({ lang, sound, vibration, contrast, reducedMotion, speechRate, pageTitle, pageInstructions, announce, onNavigate }: Props) {
  const t = COPY[lang];
  const [open, setOpen] = useState(false);
  const [mood, setMood] = useState<Mood>('idle');
  const [message, setMessage] = useState('');
  const [question, setQuestion] = useState('');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  const say = (line: string, celebrate = false) => {
    setMessage(line);
    announce(line);
    setMood(celebrate ? 'celebrating' : 'talking');
    if (vibration && 'vibrate' in navigator) navigator.vibrate(celebrate ? [60, 70, 60, 70, 140] : [70, 50, 70]);
    // Explicit Lumi tap always makes her noise, even with sound off;
    // speech itself still respects the sound setting.
    if (sound) speakWarm(line, lang, speechRate);
    else playLumiNoise();
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMood('idle'), Math.min(9000, 1400 + line.length * 55));
  };

  const go = (action: SunnyAction, line: string) => {
    say(t.yay + line, true);
    window.setTimeout(() => onNavigate(action), reducedMotion ? 60 : 450);
  };

  const ask = () => {
    if (!question.trim()) { say(t.fallback); return; }
    say(canned(question, lang));
    setQuestion('');
  };

  const choiceBtn = `min-h-14 w-full rounded-2xl border-2 px-4 py-3 text-left font-black shadow-[3px_3px_0_0_#0C1B21] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1753D5] ${contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-white text-[#0C1B21]'}`;

  return (
    <div className="no-print fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {open ? (
        <section aria-label={lang === 'es' ? 'Pregúntale a Lumi' : 'Ask Lumi'} className={`w-[min(92vw,24rem)] rounded-3xl border-2 p-4 shadow-[5px_5px_0_0_#0C1B21] ${contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-[#FFF7E6] text-[#0C1B21]'}`}>
          <div className="flex items-start gap-3">
            <div aria-hidden="true" className="h-20 w-20 shrink-0"><SunnyFace mood={mood} reducedMotion={reducedMotion} /></div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-black">Lumi</h2>
              <p aria-live="polite" className="font-bold">{message || t.greeting}</p>
              <p className="mt-1 text-sm font-semibold opacity-75">{t.safety}</p>
            </div>
            <button type="button" aria-label={t.close} onClick={() => { setOpen(false); setMood('idle'); }} className="min-h-11 min-w-11 rounded-full border-2 border-current font-black focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1753D5]">✕</button>
          </div>
          <div className="mt-3 grid gap-2">
            <button type="button" className={choiceBtn} onClick={() => say(`${pageTitle}. ${pageInstructions}`)}>🔊 {t.readPage}</button>
            <button type="button" className={choiceBtn} onClick={() => go('letters', t.letterLine)}>A {t.teachLetter}</button>
            <button type="button" className={choiceBtn} onClick={() => go('ch1', t.signLine)}>✋ {t.teachSign}</button>
            <button type="button" className={choiceBtn} onClick={() => go('games', t.gameLine)}>🎈 {t.playGame}</button>
            <button type="button" className={choiceBtn} onClick={() => go('ch2', t.braille)}>⠿ {t.chapter2}</button>
            <button type="button" className={choiceBtn} onClick={() => go('ch3', lang === 'es' ? '¡Libro ilustrado! Toca Leer en voz alta.' : 'Picture book! Tap Read Aloud and I will read with you.')}>📖 {t.chapter3}</button>
          </div>
          <div className="mt-3 flex gap-2">
            <label className="sr-only" htmlFor="sunny-agent-question">{t.askLabel}</label>
            <input id="sunny-agent-question" value={question} onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') ask(); }} placeholder={t.askPlaceholder} autoComplete="off" className="min-h-14 min-w-0 flex-1 rounded-full border-2 border-[#0C1B21] bg-white px-4 font-bold text-[#0C1B21] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1753D5]" />
            <button type="button" onClick={ask} className="min-h-14 shrink-0 rounded-full border-2 border-[#0C1B21] bg-[#FF7A66] px-5 font-black text-[#0C1B21] shadow-[3px_3px_0_0_#0C1B21] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1753D5]">{t.ask}</button>
          </div>
        </section>
      ) : null}
      <button
        type="button"
        aria-label={t.tapLumi}
        aria-expanded={open}
        onClick={() => { const next = !open; setOpen(next); if (next) say(t.greeting); }}
        className={`h-24 w-24 rounded-full border-2 p-1 shadow-[4px_4px_0_0_#0C1B21] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1753D5] ${contrast ? 'border-yellow-300 bg-black' : 'border-[#0C1B21] bg-white'}`}
      >
        <SunnyFace mood={mood} reducedMotion={reducedMotion} />
        <span className="sr-only">Lumi</span>
      </button>
    </div>
  );
}
