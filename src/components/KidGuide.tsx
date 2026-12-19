/**
 * Sunny — kid-friendly guide for Luminous Hand.
 * Safe by design: every answer is canned and on-device. No external AI,
 * no accounts, no tracking, nothing a kid types or says leaves the device.
 */
import React, { useState } from 'react';
import { Gamepad2, Hand, HelpCircle, Palette, Camera, Sparkles, Type, Volume2 } from 'lucide-react';
import { speakWarm } from '../utils/voice';

type Lang = 'en' | 'es';
export type GuideAction = 'letters' | 'numbers' | 'colors' | 'mirror' | 'games';

interface Props {
  lang: Lang;
  sound: boolean;
  vibration: boolean;
  contrast: boolean;
  speechRate: number;
  onGo: (action: GuideAction) => void;
  announce: (msg: string) => void;
}

const COPY = {
  en: {
    title: 'Ask Sunny',
    intro: "Hi! I'm Sunny, your Luminous Hand friend. Tap a big button and I'll talk you through it.",
    safety: 'Sunny answers on this device only. No accounts, no tracking.',
    hearAgain: 'Hear Sunny again',
    askLabel: 'Type a question for Sunny',
    askPlaceholder: 'Ask Sunny… try: how do I sign hello?',
    askButton: 'Ask',
    buttons: [
      { key: 'letters', label: 'Teach me letters', line: "Let's learn letters! Tap any letter and I'll say it and tell you the hand steps." },
      { key: 'numbers', label: 'Teach me numbers', line: "Numbers time! Tap a number to hear it and learn the sign." },
      { key: 'colors', label: 'Teach me colors', line: "Colors! Tap a color and I'll tell you its sign." },
      { key: 'games', label: 'Play a game', line: 'Games! Pop-and-Count pops and counts out loud. Sign Match reads every choice. Pick one and listen.' },
      { key: 'mirror', label: 'Practice mirror', line: 'Practice mirror! Your camera stays on this device. Hold up your hand and try a sign.' },
    ] as Array<{ key: GuideAction; label: string; line: string }>,
    questions: [
      { q: 'How do I sign hello?', a: 'To sign hello: put your flat hand by your forehead, like a salute, then move it out and away, like a friendly wave.' },
      { q: 'What is Braille?', a: 'Braille is reading by touch. Raised dots in a little cell stand for letters. Tap a Braille cell here and you will hear one note for every raised dot.' },
      { q: 'How do blind kids learn signs?', a: 'By touch, sound, and steps. Here, every sign is spoken step by step, Braille dots make sounds, and the phone can buzz patterns you can feel.' },
      { q: 'How do deaf kids use this?', a: 'Everything spoken is also written in big text, with sign pictures and written steps. Nothing important is sound only.' },
      { q: 'What game should I play?', a: 'Try Pop-and-Count first. Pop the bubbles and I will count with you out loud. Then try Sign Match.' },
    ],
    fallback: "Good question! I know about signs, letters, numbers, colors, Braille, and our games. Try tapping a big button, or ask me how to sign hello.",
    personal: "You don't need to tell me your name or where you live. Let's keep that private and learn a sign instead!",
    sad: "I'm sorry you're feeling that way. Please tell a grown-up you trust. I'm here, and we can take it slow, one sign at a time.",
  },
  es: {
    title: 'Pregúntale a Sunny',
    intro: '¡Hola! Soy Sunny, tu amiga de Luminous Hand. Toca un botón grande y te guío hablando.',
    safety: 'Sunny responde solo en este dispositivo. Sin cuentas, sin rastreo.',
    hearAgain: 'Escuchar a Sunny otra vez',
    askLabel: 'Escribe una pregunta para Sunny',
    askPlaceholder: 'Pregunta… prueba: ¿cómo se dice hola en señas?',
    askButton: 'Preguntar',
    buttons: [
      { key: 'letters', label: 'Enséñame letras', line: '¡Aprendamos letras! Toca una letra y te la digo con los pasos de la mano.' },
      { key: 'numbers', label: 'Enséñame números', line: '¡Números! Toca un número para escucharlo y aprender la seña.' },
      { key: 'colors', label: 'Enséñame colores', line: '¡Colores! Toca un color y te digo su seña.' },
      { key: 'games', label: 'Jugar un juego', line: '¡Juegos! Pop-and-Count cuenta en voz alta. Sign Match lee cada opción. Elige uno y escucha.' },
      { key: 'mirror', label: 'Espejo de práctica', line: '¡Espejo de práctica! Tu cámara se queda en este dispositivo. Levanta la mano y prueba una seña.' },
    ] as Array<{ key: GuideAction; label: string; line: string }>,
    questions: [
      { q: '¿Cómo se dice hola en señas?', a: 'Para decir hola: pon la mano plana junto a la frente, como un saludo, y muévela hacia afuera, como saludando.' },
      { q: '¿Qué es el Braille?', a: 'El Braille es leer con el tacto. Los puntos en relieve forman letras. Toca una celda aquí y escucharás una nota por cada punto.' },
      { q: '¿Cómo aprenden señas los niños ciegos?', a: 'Con tacto, sonido y pasos. Aquí cada seña se dice paso a paso, el Braille suena y el teléfono vibra con patrones.' },
      { q: '¿Cómo lo usan los niños sordos?', a: 'Todo lo hablado también está escrito en texto grande, con dibujos y pasos escritos. Nada importante es solo sonido.' },
      { q: '¿Qué juego juego?', a: 'Prueba Pop-and-Count primero. Revienta las burbujas y cuento contigo en voz alta.' },
    ],
    fallback: '¡Buena pregunta! Sé de señas, letras, números, colores, Braille y nuestros juegos. Toca un botón grande o pregúntame cómo decir hola.',
    personal: 'No necesitas decirme tu nombre ni dónde vives. Mantengámoslo privado y aprendamos una seña.',
    sad: 'Siento que te sientas así. Cuéntaselo a un adulto de confianza. Estoy aquí, despacio, una seña a la vez.',
  },
} as const;

function cannedAnswer(raw: string, lang: Lang): string {
  const t = COPY[lang];
  const s = raw.toLowerCase();
  if (/(my name is|i live|my address|my school|phone number|me llamo|vivo en|mi escuela)/.test(s)) return t.personal;
  if (/(sad|scared|hurt|bully|triste|miedo|duele)/.test(s)) return t.sad;
  if (/(hello|hola|hi\b)/.test(s) && /(sign|seña|say|dice)/.test(s)) return t.questions[0].a;
  if (/braille/.test(s)) return t.questions[1].a;
  if (/(blind|cieg)/.test(s)) return t.questions[2].a;
  if (/(deaf|sord)/.test(s)) return t.questions[3].a;
  if (/(game|play|juego|jugar)/.test(s)) return t.questions[4].a;
  if (/(letter|letra|abc|alphabet)/.test(s)) return t.buttons[0].line;
  if (/(number|count|número|contar)/.test(s)) return t.buttons[1].line;
  if (/(color)/.test(s)) return t.buttons[2].line;
  if (/(who are you|your name|quién eres|tu nombre)/.test(s)) return t.intro;
  if (/(thank|gracias)/.test(s)) return lang === 'es' ? '¡De nada! Lo estás haciendo muy bien.' : "You're welcome! You're doing great.";
  return t.fallback;
}

const ICONS: Record<GuideAction, React.ReactNode> = {
  letters: <Type aria-hidden="true" className="h-9 w-9 text-sky-600" />,
  numbers: <span aria-hidden="true" className="text-4xl font-black text-violet-600">5</span>,
  colors: <Palette aria-hidden="true" className="h-9 w-9 text-pink-500" />,
  games: <Gamepad2 aria-hidden="true" className="h-9 w-9 text-rose-500" />,
  mirror: <Camera aria-hidden="true" className="h-9 w-9 text-emerald-600" />,
};

export default function KidGuide({ lang, sound, vibration, contrast, speechRate, onGo, announce }: Props) {
  const t = COPY[lang];
  const [message, setMessage] = useState<string>(t.intro);
  const [question, setQuestion] = useState('');

  const say = (line: string) => {
    setMessage(line);
    announce(line);
    if (vibration && 'vibrate' in navigator) navigator.vibrate([80, 60, 80]);
    if (sound) speakWarm(line, lang, speechRate);
  };

  const ask = () => {
    if (!question.trim()) { say(t.fallback); return; }
    say(cannedAnswer(question, lang));
    setQuestion('');
  };

  return (
    <section id="guide" aria-label={t.title} className={`mt-5 rounded-[2rem] border-4 p-5 shadow-xl ${contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-white bg-white/95 text-slate-950'}`}>
      <div className="flex flex-wrap items-center gap-4">
        <span aria-hidden="true" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-400 shadow-lg ring-4 ring-amber-200">
          <Hand className="h-11 w-11 text-white" aria-hidden="true" />
        </span>
        <div className="min-w-56 flex-1">
          <h2 className="flex items-center gap-2 text-3xl font-black"><Sparkles aria-hidden="true" />{t.title}</h2>
          <p aria-live="polite" className="mt-1 text-xl font-bold">{message}</p>
          <p className="mt-1 font-semibold">{t.safety}</p>
        </div>
        <button type="button" onClick={() => say(message)} className="min-h-16 rounded-full bg-amber-400 px-6 py-3 text-lg font-black text-slate-950 shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-500">
          <Volume2 className="mr-2 inline h-6 w-6" aria-hidden="true" />{t.hearAgain}
        </button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {t.buttons.map((b) => (
          <button key={b.key} type="button" aria-label={`${b.label}. ${b.line}`} onClick={() => { say(b.line); onGo(b.key); }} className={`flex min-h-28 flex-col items-center justify-center gap-2 rounded-[2rem] border-4 p-4 text-center text-lg font-black shadow-lg transition hover:-translate-y-0.5 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 ${contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-amber-200 bg-amber-50 text-slate-950'}`}>
            {ICONS[b.key]}
            <span>{b.label}</span>
          </button>
        ))}
      </div>

      <h3 className="mt-5 flex items-center gap-2 text-xl font-black"><HelpCircle aria-hidden="true" />{lang === 'es' ? 'Preguntas para Sunny' : 'Questions for Sunny'}</h3>
      <div className="mt-3 flex flex-wrap gap-3">
        {t.questions.map((item) => (
          <button key={item.q} type="button" aria-label={item.q} onClick={() => say(item.a)} className="min-h-16 rounded-full bg-sky-600 px-6 py-3 text-lg font-black text-white shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">
            {item.q}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="sr-only" htmlFor="sunny-question">{t.askLabel}</label>
        <input id="sunny-question" value={question} onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') ask(); }} placeholder={t.askPlaceholder} autoComplete="off" className="min-h-16 min-w-64 flex-1 rounded-full border-4 border-amber-300 bg-white px-6 text-lg font-bold text-slate-950 focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-500" />
        <button type="button" onClick={ask} className="min-h-16 rounded-full bg-pink-500 px-8 py-3 text-lg font-black text-white shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">{t.askButton}</button>
      </div>
    </section>
  );
}
