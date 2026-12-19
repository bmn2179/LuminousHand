/**
 * AI Cartoon Teacher — Sunny and friends teach ASL step by step.
 * Animated cartoon teacher demonstrates each sign: watch, handshape,
 * movement, your turn. Spoken steps in the shared warm voice, big
 * buttons, vibration, praise and stars. All on-device: no external
 * AI service, no accounts, no tracking, no kid data leaves the device.
 */
import React, { useMemo, useState } from 'react';
import { GraduationCap, Play, RotateCcw, Sparkles, Star, Volume2 } from 'lucide-react';
import { speakWarm } from '../utils/voice';

type Lang = 'en' | 'es';

interface Props {
  lang: Lang;
  sound: boolean;
  vibration: boolean;
  contrast: boolean;
  reducedMotion: boolean;
  speechRate: number;
  announce: (msg: string) => void;
}

const TEACHERS = [
  { id: 'sunny', en: 'Sunny', es: 'Sunny', body: '#fbbf24', belly: '#fef3c7', accent: '#f97316' },
  { id: 'owl', en: 'Ollie the Owl', es: 'Ollie el búho', body: '#8b5cf6', belly: '#ede9fe', accent: '#facc15' },
  { id: 'fox', en: 'Fiona the Fox', es: 'Fiona la zorra', body: '#fb923c', belly: '#fff7ed', accent: '#7c2d12' },
  { id: 'robot', en: 'Robo', es: 'Robo', body: '#38bdf8', belly: '#e0f2fe', accent: '#0369a1' },
] as const;

type TeacherId = (typeof TEACHERS)[number]['id'];

interface Lesson {
  id: string;
  kind: 'letter' | 'word';
  en: string;
  es: string;
  glyph: string;
  handEn: string;
  handEs: string;
  moveEn: string;
  moveEs: string;
}

const LETTERS: Array<[string, string, string]> = [
  ['A', 'Make a fist with your thumb resting up along the side.', 'Haz un puño con el pulgar hacia arriba al lado.'],
  ['B', 'Hold four fingers straight up together, thumb tucked across your palm.', 'Mantén cuatro dedos rectos hacia arriba, con el pulgar cruzado en la palma.'],
  ['C', 'Curve your hand like the letter C, thumb below and fingers above.', 'Curva la mano como la letra C, pulgar abajo y dedos arriba.'],
  ['D', 'Point your index finger up and touch your thumb to your middle finger.', 'Apunta el índice hacia arriba y toca el dedo medio con el pulgar.'],
  ['E', 'Curl your fingers down tight with your thumb tucked across them.', 'Dobla los dedos bien cerrados con el pulgar cruzado sobre ellos.'],
  ['F', 'Touch index finger to thumb in a circle; keep the other three fingers up.', 'Toca el índice con el pulgar en círculo; deja los otros tres dedos arriba.'],
  ['G', 'Point your index finger sideways, thumb close beside it.', 'Apunta el índice de lado, con el pulgar cerca.'],
  ['H', 'Point index and middle fingers sideways together.', 'Apunta el índice y el dedo medio de lado, juntos.'],
  ['I', 'Raise only your pinky finger, other fingers folded.', 'Levanta solo el meñique, con los demás dedos doblados.'],
  ['J', 'Raise your pinky finger, other fingers folded.', 'Levanta el meñique, con los demás dedos doblados.'],
  ['K', 'Raise index and middle fingers; place your thumb between them.', 'Levanta índice y dedo medio; coloca el pulgar entre ellos.'],
  ['L', 'Raise your thumb and index finger to make an L shape.', 'Levanta pulgar e índice para formar una L.'],
  ['M', 'Fold three fingers down over your thumb.', 'Dobla tres dedos sobre el pulgar.'],
  ['N', 'Fold two fingers down over your thumb.', 'Dobla dos dedos sobre el pulgar.'],
  ['O', 'Curve all fingers to touch your thumb, making an O.', 'Curva todos los dedos hasta tocar el pulgar, formando una O.'],
  ['P', 'Make a K handshape: index and middle up, thumb between them.', 'Haz la forma de la K: índice y dedo medio arriba, pulgar entre ellos.'],
  ['Q', 'Make a G handshape: index finger pointing, thumb close beside it.', 'Haz la forma de la G: índice apuntando, pulgar cerca.'],
  ['R', 'Cross your index and middle fingers, both pointing up.', 'Cruza índice y dedo medio, ambos hacia arriba.'],
  ['S', 'Make a fist with your thumb across the front of your fingers.', 'Haz un puño con el pulgar cruzado al frente de los dedos.'],
  ['T', 'Make a fist with your thumb poking up between index and middle fingers.', 'Haz un puño con el pulgar asomando entre índice y dedo medio.'],
  ['U', 'Raise index and middle fingers together, touching.', 'Levanta índice y dedo medio juntos, tocándose.'],
  ['V', 'Raise index and middle fingers apart in a V.', 'Levanta índice y dedo medio separados en V.'],
  ['W', 'Raise index, middle, and ring fingers spread apart.', 'Levanta índice, dedo medio y anular separados.'],
  ['X', 'Hook your index finger like a small claw.', 'Dobla el índice como una pequeña garra.'],
  ['Y', 'Stretch your thumb and pinky out, middle fingers folded.', 'Estira pulgar y meñique, con los dedos del medio doblados.'],
  ['Z', 'Point your index finger up, other fingers folded.', 'Apunta el índice hacia arriba, con los demás dedos doblados.'],
];

const MOVES: Record<string, [string, string]> = {
  J: ['Now draw the letter J in the air with your pinky.', 'Ahora dibuja la letra J en el aire con el meñique.'],
  Z: ['Now draw the letter Z in the air with your index finger.', 'Ahora dibuja la letra Z en el aire con el índice.'],
  P: ['Now point the whole handshape downward.', 'Ahora apunta toda la mano hacia abajo.'],
  Q: ['Now point the whole handshape downward.', 'Ahora apunta toda la mano hacia abajo.'],
};

const WORDS: Lesson[] = [
  { id: 'word-hello', kind: 'word', en: 'Hello', es: 'Hola', glyph: '👋', handEn: 'Open your hand flat, fingers together, thumb out.', handEs: 'Abre la mano plana, dedos juntos, pulgar fuera.', moveEn: 'Start by your forehead, then move your hand out like a friendly wave.', moveEs: 'Empieza junto a tu frente y mueve la mano hacia afuera saludando.' },
  { id: 'word-thankyou', kind: 'word', en: 'Thank you', es: 'Gracias', glyph: '🙏', handEn: 'Open your hand flat, fingers together.', handEs: 'Abre la mano plana, dedos juntos.', moveEn: 'Touch your fingertips to your chin, then move your hand out and down toward your friend.', moveEs: 'Toca tu barbilla con las puntas de los dedos y mueve la mano hacia afuera y abajo, hacia tu amigo.' },
  { id: 'word-please', kind: 'word', en: 'Please', es: 'Por favor', glyph: '🤲', handEn: 'Open your hand flat on your chest.', handEs: 'Pon la mano abierta y plana sobre tu pecho.', moveEn: 'Rub your hand in a circle on your chest.', moveEs: 'Frota tu mano en círculo sobre tu pecho.' },
  { id: 'word-friend', kind: 'word', en: 'Friend', es: 'Amigo', glyph: '🤝', handEn: 'Hook both index fingers, one over the other.', handEs: 'Engancha los dos dedos índices, uno sobre el otro.', moveEn: 'Swap which finger is on top and hook them again.', moveEs: 'Cambia qué dedo queda arriba y engánchalos otra vez.' },
  { id: 'word-play', kind: 'word', en: 'Play', es: 'Jugar', glyph: '🎲', handEn: 'Both hands up: thumbs and pinkies out, middle fingers folded. That is the Y handshape.', handEs: 'Ambas manos arriba: pulgares y meñiques fuera, dedos del medio doblados. Es la forma de la Y.', moveEn: 'Wiggle both hands side to side, like you are having fun.', moveEs: 'Mueve ambas manos de lado a lado, como divirtiéndote.' },
  { id: 'word-more', kind: 'word', en: 'More', es: 'Más', glyph: '➕', handEn: 'Pinch all your fingertips together on both hands.', handEs: 'Junta las puntas de todos los dedos en ambas manos.', moveEn: 'Tap the fingertips of both hands together, twice.', moveEs: 'Toca las puntas de los dedos de ambas manos, dos veces.' },
  { id: 'word-love', kind: 'word', en: 'I love you', es: 'Te quiero', glyph: '🤟', handEn: 'Thumb, index finger, and pinky up. Middle and ring fingers folded down.', handEs: 'Pulgar, índice y meñique arriba. Dedo medio y anular doblados.', moveEn: 'Hold it up high and show your friend. That one sign says all three words.', moveEs: 'Levanta la mano y muéstrasela a tu amigo. Esa seña dice las tres palabras.' },
  { id: 'word-yes', kind: 'word', en: 'Yes', es: 'Sí', glyph: '👍', handEn: 'Make a fist, like the letter S.', handEs: 'Haz un puño, como la letra S.', moveEn: 'Nod your fist up and down, like a head nodding yes.', moveEs: 'Mueve el puño arriba y abajo, como una cabeza diciendo sí.' },
  { id: 'word-no', kind: 'word', en: 'No', es: 'No', glyph: '🚫', handEn: 'Index and middle fingers together, thumb below them.', handEs: 'Índice y dedo medio juntos, pulgar debajo de ellos.', moveEn: 'Snap the two fingers down to touch your thumb, twice.', moveEs: 'Cierra los dos dedos hasta tocar el pulgar, dos veces.' },
  { id: 'word-help', kind: 'word', en: 'Help', es: 'Ayuda', glyph: '🆘', handEn: 'Make a thumbs-up fist and set it on your other open palm.', handEs: 'Haz un puño con el pulgar arriba y apóyalo en tu otra palma abierta.', moveEn: 'Lift both hands up together, like lifting someone up.', moveEs: 'Levanta ambas manos juntas, como levantando a alguien.' },
];

const LESSONS: Lesson[] = [
  ...LETTERS.map(([letter, handEn, handEs]): Lesson => ({
    id: `letter-${letter}`,
    kind: 'letter',
    en: `Letter ${letter}`,
    es: `Letra ${letter}`,
    glyph: letter,
    handEn,
    handEs,
    moveEn: MOVES[letter]?.[0] ?? 'Hold the handshape still and show it proudly. Letters hold still so your friend can read them.',
    moveEs: MOVES[letter]?.[1] ?? 'Mantén la forma quieta y muéstrala con orgullo. Las letras se quedan quietas para que tu amigo las lea.',
  })),
  ...WORDS,
];

const PRAISE: Array<[string, string]> = [
  ['You did it! Super signing!', '¡Lo lograste! ¡Señas súper!'],
  ['Wow, great hands! You earned a star!', '¡Guau, manos geniales! ¡Ganaste una estrella!'],
  ['Yes! That is how a signing star does it!', '¡Sí! ¡Así lo hace una estrella de las señas!'],
  ['Amazing! Your friends will understand you!', '¡Increíble! ¡Tus amigos te van a entender!'],
];

export default function CartoonTeacher({ lang, sound, vibration, contrast, reducedMotion, speechRate, announce }: Props) {
  const [teacherId, setTeacherId] = useState<TeacherId>('sunny');
  const [kind, setKind] = useState<'letter' | 'word'>('letter');
  const [lessonId, setLessonId] = useState('letter-A');
  const [step, setStep] = useState(0); // 0 watch, 1 handshape, 2 movement, 3 your turn, 4 praise
  const [started, setStarted] = useState(false);
  const [stars, setStars] = useState(0);
  const [praiseIndex, setPraiseIndex] = useState(0);

  const teacher = TEACHERS.find((t) => t.id === teacherId) ?? TEACHERS[0];
  const lesson = LESSONS.find((l) => l.id === lessonId) ?? LESSONS[0];
  const teacherName = lang === 'es' ? teacher.es : teacher.en;
  const lessonName = lang === 'es' ? lesson.es : lesson.en;

  const steps = useMemo(() => {
    if (lang === 'es') {
      return [
        `¡Hola! Soy ${teacherName}, tu maestro de caricatura. Hoy aprendemos: ${lessonName}. Mira mi mano.`,
        `Paso 1, la forma de la mano. ${lesson.handEs}`,
        `Paso 2, el movimiento. ${lesson.moveEs}`,
        `¡Tu turno! Haz la seña de ${lessonName} conmigo. Despacio está bien. Cuando termines, toca: ¡Lo hice!`,
      ];
    }
    return [
      `Hi! I am ${teacherName}, your cartoon teacher. Today we learn: ${lessonName}. Watch my hand.`,
      `Step 1, the handshape. ${lesson.handEn}`,
      `Step 2, the movement. ${lesson.moveEn}`,
      `Your turn! Sign ${lessonName} with me. Slow is great. When you finish, tap: I did it!`,
    ];
  }, [lang, teacherName, lessonName, lesson]);

  const say = (line: string, buzz: number[] = [80, 60, 80]) => {
    announce(line);
    if (vibration && 'vibrate' in navigator) navigator.vibrate(buzz);
    if (sound) speakWarm(line, lang, speechRate);
  };

  const pickLesson = (next: Lesson) => {
    setLessonId(next.id);
    setStep(0);
    setStarted(false);
    say(lang === 'es' ? next.es : next.en);
  };

  const startLesson = () => {
    setStarted(true);
    setStep(0);
    say(steps[0]);
  };

  const nextStep = () => {
    const next = Math.min(step + 1, 3);
    setStep(next);
    say(steps[next]);
  };

  const didIt = () => {
    const praise = PRAISE[praiseIndex % PRAISE.length];
    setPraiseIndex((i) => i + 1);
    setStars((s) => s + 1);
    setStep(4);
    say(lang === 'es' ? praise[1] : praise[0], [120, 80, 120, 80, 200]);
  };

  const surprise = () => {
    const pool = LESSONS.filter((l) => l.kind === kind);
    const next = pool[Math.floor(Math.random() * pool.length)];
    setLessonId(next.id);
    setStep(0);
    setStarted(true);
    const name = lang === 'es' ? next.es : next.en;
    say(lang === 'es' ? `¡Sorpresa! Aprendemos: ${name}. Mira mi mano.` : `Surprise lesson! We learn: ${name}. Watch my hand.`);
  };

  const armAngle = [-38, -14, 26, -38, -58][step] ?? -38;
  const currentLine = step === 4
    ? (lang === 'es' ? PRAISE[(praiseIndex - 1 + PRAISE.length) % PRAISE.length][1] : PRAISE[(praiseIndex - 1 + PRAISE.length) % PRAISE.length][0])
    : steps[step];

  const pickButton = (selected: boolean) =>
    `min-h-20 rounded-[1.75rem] border-4 px-5 py-3 text-xl font-black shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 ${
      contrast
        ? selected ? 'border-yellow-300 bg-yellow-300 text-black' : 'border-yellow-300 bg-black text-yellow-200'
        : selected ? 'border-sky-600 bg-sky-500 text-white ring-4 ring-sky-300' : 'border-sky-200 bg-sky-50 text-slate-950'
    }`;

  return (
    <section id="teacher" aria-label={lang === 'es' ? 'Maestro de caricatura de ASL' : 'Cartoon ASL teacher'} className={`mt-5 rounded-[2rem] border-4 p-5 shadow-xl ${contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-white bg-white/95 text-slate-950'}`}>
      <h2 className="flex items-center gap-2 text-3xl font-black">
        <GraduationCap aria-hidden="true" className="h-9 w-9 text-violet-500" />
        {lang === 'es' ? 'Maestro de Caricatura' : 'Cartoon Teacher'}
      </h2>
      <p className="mt-2 text-xl font-bold">
        {lang === 'es'
          ? 'Elige tu maestro y una letra o palabra. Tu maestro te enseña la seña paso a paso, con voz. Todo pasa en tu dispositivo.'
          : 'Pick your teacher and a letter or word. Your teacher shows you the sign step by step, out loud. Everything happens on your device.'}
      </p>
      <p className="mt-2 text-xl font-black" aria-live="polite">
        <Star aria-hidden="true" className="mr-1 inline h-6 w-6 text-amber-500" />
        {lang === 'es' ? `Estrellas: ${stars}` : `Stars: ${stars}`}
      </p>

      <h3 className="mt-5 text-2xl font-black">{lang === 'es' ? '1. Elige tu maestro' : '1. Pick your teacher'}</h3>
      <div className="mt-3 flex flex-wrap gap-3" role="group" aria-label={lang === 'es' ? 'Maestro' : 'Teacher'}>
        {TEACHERS.map((t) => (
          <button key={t.id} type="button" aria-pressed={teacherId === t.id} onClick={() => { setTeacherId(t.id); say(lang === 'es' ? `¡Hola! Soy ${t.es}.` : `Hi! I am ${t.en}.`); }} className={pickButton(teacherId === t.id)}>
            {lang === 'es' ? t.es : t.en}
          </button>
        ))}
      </div>

      <h3 className="mt-5 text-2xl font-black">{lang === 'es' ? '2. ¿Letras o palabras?' : '2. Letters or words?'}</h3>
      <div className="mt-3 flex flex-wrap gap-3" role="group" aria-label={lang === 'es' ? 'Tipo de lección' : 'Lesson type'}>
        <button type="button" aria-pressed={kind === 'letter'} onClick={() => { setKind('letter'); say(lang === 'es' ? 'Letras A a Z' : 'Letters A to Z'); }} className={pickButton(kind === 'letter')}>
          {lang === 'es' ? 'Letras A–Z' : 'Letters A–Z'}
        </button>
        <button type="button" aria-pressed={kind === 'word'} onClick={() => { setKind('word'); say(lang === 'es' ? 'Palabras' : 'Words'); }} className={pickButton(kind === 'word')}>
          {lang === 'es' ? 'Palabras' : 'Words'}
        </button>
        <button type="button" onClick={surprise} className="min-h-20 rounded-[1.75rem] border-4 border-violet-600 bg-violet-500 px-5 py-3 text-xl font-black text-white shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">
          <Sparkles aria-hidden="true" className="mr-2 inline h-6 w-6" />
          {lang === 'es' ? 'Lección sorpresa' : 'Surprise lesson'}
        </button>
      </div>

      <h3 className="mt-5 text-2xl font-black">{lang === 'es' ? '3. Elige qué aprender' : '3. Pick what to learn'}</h3>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={lang === 'es' ? 'Lección' : 'Lesson'}>
        {LESSONS.filter((l) => l.kind === kind).map((l) => (
          <button
            key={l.id}
            type="button"
            aria-pressed={lessonId === l.id}
            aria-label={lang === 'es' ? l.es : l.en}
            onClick={() => pickLesson(l)}
            className={`min-h-16 min-w-16 rounded-3xl border-4 px-4 py-2 text-2xl font-black shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 ${
              contrast
                ? lessonId === l.id ? 'border-yellow-300 bg-yellow-300 text-black' : 'border-yellow-300 bg-black text-yellow-200'
                : lessonId === l.id ? 'border-pink-600 bg-pink-500 text-white ring-4 ring-pink-300' : 'border-sky-200 bg-sky-50 text-slate-950'
            }`}
          >
            {l.kind === 'letter' ? l.glyph : (lang === 'es' ? l.es : l.en)}
          </button>
        ))}
      </div>

      <div className={`mt-6 rounded-[2rem] border-4 p-5 ${contrast ? 'border-yellow-300 bg-black' : 'border-sky-200 bg-gradient-to-b from-sky-100 to-cyan-50'}`}>
        <div className="flex flex-wrap items-center gap-5">
          <svg
            viewBox="0 0 260 260"
            role="img"
            aria-label={lang === 'es' ? `${teacherName} enseñando ${lessonName}` : `${teacherName} teaching ${lessonName}`}
            className={`h-52 w-52 shrink-0 ${reducedMotion ? '' : step === 4 ? 'animate-bounce' : 'animate-pulse'}`}
          >
            {teacherId === 'sunny' ? (
              <g stroke={teacher.accent} strokeWidth="10" strokeLinecap="round">
                {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                  <line key={a} x1={130 + Math.cos((a * Math.PI) / 180) * 86} y1={118 + Math.sin((a * Math.PI) / 180) * 86} x2={130 + Math.cos((a * Math.PI) / 180) * 108} y2={118 + Math.sin((a * Math.PI) / 180) * 108} />
                ))}
              </g>
            ) : teacherId === 'robot' ? (
              <g>
                <line x1="130" y1="34" x2="130" y2="8" stroke={teacher.accent} strokeWidth="8" strokeLinecap="round" />
                <circle cx="130" cy="8" r="9" fill="#facc15" />
              </g>
            ) : (
              <g fill={teacher.accent}>
                <polygon points="62,52 44,4 96,30" />
                <polygon points="198,52 216,4 164,30" />
              </g>
            )}
            <ellipse cx="130" cy="132" rx="82" ry="92" fill={teacher.body} />
            <ellipse cx="130" cy="166" rx="50" ry="54" fill={teacher.belly} />
            <line x1="58" y1="146" x2="18" y2="196" stroke={teacher.body} strokeWidth="26" strokeLinecap="round" />
            <circle cx="14" cy="202" r="19" fill="#fcd9b8" />
            <g style={{ transform: `rotate(${armAngle}deg)`, transformOrigin: '196px 128px', transition: reducedMotion ? 'none' : 'transform 700ms ease-in-out' }}>
              <line x1="196" y1="128" x2="238" y2="70" stroke={teacher.body} strokeWidth="26" strokeLinecap="round" />
              <circle cx="242" cy="58" r="24" fill="#fcd9b8" />
              <g stroke="#fcd9b8" strokeWidth="9" strokeLinecap="round">
                <line x1="230" y1="42" x2="224" y2="16" />
                <line x1="244" y1="38" x2="244" y2="10" />
                <line x1="257" y1="44" x2="263" y2="18" />
              </g>
            </g>
            <circle cx="102" cy="104" r="10" fill="#1e293b" />
            <circle cx="158" cy="104" r="10" fill="#1e293b" />
            <circle cx="105" cy="100" r="3.5" fill="#ffffff" />
            <circle cx="161" cy="100" r="3.5" fill="#ffffff" />
            {teacherId === 'owl' ? (
              <polygon points="118,122 142,122 130,140" fill={teacher.accent} />
            ) : (
              <path d="M 100 128 A 34 34 0 0 0 160 128" fill="none" stroke="#1e293b" strokeWidth="7" strokeLinecap="round" />
            )}
            <circle cx="78" cy="128" r="12" fill="rgba(244,114,182,0.65)" />
            <circle cx="182" cy="128" r="12" fill="rgba(244,114,182,0.65)" />
          </svg>
          <div className="min-w-56 flex-1">
            <p className="text-6xl font-black" aria-hidden="true">{lesson.glyph}</p>
            <p className="mt-1 text-3xl font-black">{lessonName}</p>
            <div className="mt-3 flex gap-2" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={`h-5 w-5 rounded-full border-2 ${step >= i ? 'border-amber-500 bg-amber-400' : 'border-slate-400 bg-white'}`} />
              ))}
              {step === 4 ? <Star className="h-6 w-6 text-amber-500" aria-hidden="true" /> : null}
            </div>
            <p aria-live="polite" className="mt-3 rounded-3xl border-4 border-sky-300 bg-white p-4 text-2xl font-bold text-slate-950">
              {started || step === 4 ? currentLine : (lang === 'es' ? `Toca «Empezar la lección» y ${teacherName} te enseña ${lessonName}.` : `Tap “Start the lesson” and ${teacherName} will teach you ${lessonName}.`)}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          {!started ? (
            <button type="button" onClick={startLesson} className="min-h-20 flex-1 rounded-full bg-pink-500 px-8 py-4 text-2xl font-black text-white shadow-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">
              <Play aria-hidden="true" className="mr-2 inline h-8 w-8" />
              {lang === 'es' ? 'Empezar la lección' : 'Start the lesson'}
            </button>
          ) : step < 3 ? (
            <button type="button" onClick={nextStep} className="min-h-20 flex-1 rounded-full bg-pink-500 px-8 py-4 text-2xl font-black text-white shadow-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">
              <Play aria-hidden="true" className="mr-2 inline h-8 w-8" />
              {lang === 'es' ? 'Siguiente paso' : 'Next step'}
            </button>
          ) : step === 3 ? (
            <button type="button" onClick={didIt} className="min-h-20 flex-1 rounded-full bg-emerald-500 px-8 py-4 text-2xl font-black text-white shadow-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">
              <Star aria-hidden="true" className="mr-2 inline h-8 w-8" />
              {lang === 'es' ? '¡Lo hice!' : 'I did it!'}
            </button>
          ) : (
            <button type="button" onClick={() => { setStep(0); setStarted(false); say(lang === 'es' ? 'Elige otra letra o palabra.' : 'Pick another letter or word.'); }} className="min-h-20 flex-1 rounded-full bg-pink-500 px-8 py-4 text-2xl font-black text-white shadow-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">
              <Sparkles aria-hidden="true" className="mr-2 inline h-8 w-8" />
              {lang === 'es' ? 'Aprender otra seña' : 'Learn another sign'}
            </button>
          )}
          <button type="button" onClick={() => say(started || step === 4 ? currentLine : steps[0])} className="min-h-20 rounded-full bg-amber-400 px-6 py-4 text-xl font-black text-slate-950 shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-500">
            <Volume2 aria-hidden="true" className="mr-2 inline h-7 w-7" />
            {lang === 'es' ? 'Escuchar otra vez' : 'Hear it again'}
          </button>
          <button type="button" onClick={startLesson} className="min-h-20 rounded-full bg-sky-500 px-6 py-4 text-xl font-black text-white shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">
            <RotateCcw aria-hidden="true" className="mr-2 inline h-7 w-7" />
            {lang === 'es' ? 'Otra vez' : 'Again'}
          </button>
        </div>
      </div>
    </section>
  );
}
