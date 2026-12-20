/**
 * LuminousHand storybook landing + chapters (Belinda's Dec 20 design,
 * rebuilt into the real app). No fake controls: every button speaks
 * through the shared warm voice, announces to screen readers, and
 * buzzes where vibration is on. Sunny is an on-device guide with
 * canned answers — no external AI, images, fonts, or tracking.
 */
import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Hand, Volume2 } from 'lucide-react';
import { speakWarm } from '../utils/voice';
import { playBraillePattern, playBrailleDot } from '../utils/sound';

type Lang = 'en' | 'es';
export type StoryPage = 'welcome' | 'ch1' | 'ch2' | 'ch3';
export type StoryGo = 'letters' | 'numbers' | 'colors' | 'mirror' | 'games';

interface Props {
  lang: Lang;
  sound: boolean;
  vibration: boolean;
  contrast: boolean;
  speechRate: number;
  page: StoryPage;
  announce: (msg: string) => void;
  onChapter: (id: StoryPage) => void;
  onGo: (action: StoryGo) => void;
}

const INK = '#0C1B21';
const sticker = 'border-2 shadow-[4px_4px_0_0_#0C1B21]';
const stickerBtn = `${sticker} transition-transform hover:translate-x-0.5 hover:translate-y-0.5 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1753D5]`;

const SIGNS = [
  { name: 'Hello', es: 'Hola', steps: 'Open flat palm. Touch near your forehead like a salute, then wave outward.', stepsEs: 'Palma abierta. Toca cerca de tu frente como un saludo y mueve la mano hacia afuera.', tip: 'Try waving hello in the mirror. Your eyebrows lift a little when you greet a friend in ASL.' },
  { name: 'Friend', es: 'Amigo', steps: 'Hook both index fingers like little hooks. Link them together, flip your hands, and link them the other way.', stepsEs: 'Dobla los dos dedos índices como ganchitos. Únelos, gira las manos y únelos al revés.', tip: 'Think of two buddies linking arms. That is why friend links twice.' },
  { name: 'Thank You', es: 'Gracias', steps: 'Flat hand, fingers together. Touch your fingertips to your chin, then move your hand forward toward the person.', stepsEs: 'Mano plana, dedos juntos. Toca tu barbilla con las puntas y mueve la mano hacia la persona.', tip: 'Move your hand smoothly outward, like sending the thank-you to your friend.' },
  { name: 'I Love You', es: 'Te quiero', steps: 'Hold up your thumb, index finger, and pinky at the same time. Fold your middle and ring fingers down.', stepsEs: 'Levanta pulgar, índice y meñique a la vez. Dobla los dedos del medio.', tip: 'This handshape mixes the letters I, L, and Y in one sign.' },
];

const LUMI: Record<string, { dots: number[]; shape: string; shapeEs: string }> = {
  A: { dots: [1], shape: 'Make a fist with your thumb resting along the side.', shapeEs: 'Haz un puño con el pulgar al lado.' },
  B: { dots: [1, 2], shape: 'Four fingers straight up, thumb folded across your palm.', shapeEs: 'Cuatro dedos hacia arriba, pulgar doblado.' },
  L: { dots: [1, 2, 3], shape: 'Index finger straight up, thumb stretched out to the side, like the letter L.', shapeEs: 'Índice hacia arriba y pulgar hacia el lado, como la letra L.' },
  U: { dots: [1, 3, 6], shape: 'Index and middle fingers straight up, pressed together.', shapeEs: 'Índice y dedo medio hacia arriba, pegados.' },
  M: { dots: [1, 3, 4], shape: 'Fold three fingers down over your thumb.', shapeEs: 'Dobla tres dedos sobre tu pulgar.' },
  I: { dots: [2, 4], shape: 'Make a soft fist and pop only your pinky finger straight up.', shapeEs: 'Haz un puño suave y levanta solo el meñique.' },
};

const SCENES = [
  { name: 'Whispering Brook', es: 'Arroyo que susurra', desc: 'Cool spring water splashes over round river pebbles on your left, while pine needles crunch under your sneakers.', descEs: 'El agua fresca salpica sobre piedras redondas a tu izquierda.', cues: ['Smooth river stone', 'Cool cedar mist', 'Bubbling water chime'], prompt: 'Imagine dipping one fingertip into the cool brook. Can you hear which side the songbird is on?', ears: { left: 'Left ear: cool brook water bubbling over smooth pebbles.', center: 'Center: Sunny humming a gentle lantern melody.', right: 'Right ear: a tiny wren chirping from a cedar branch.' } },
  { name: 'Mossy Oak Bridge', es: 'Puente de roble', desc: 'Soft velvet moss cushions the wooden handrail as your boots tap across the wide oak planks.', descEs: 'Musgo suave cubre el barandal mientras cruzas el puente de roble.', cues: ['Velvet green moss', 'Warm oak handrail', 'Hollow plank echo'], prompt: 'Run your palm along the rail. Feel bumpy bark turn into soft moss in the middle of the bridge.', ears: { left: 'Left ear: ferns rustling in a warm breeze.', center: 'Center: steady footsteps across oak planks.', right: 'Right ear: Sunny tapping a lantern rhythm.' } },
  { name: 'Cedar Wind Chimes', es: 'Campanas de cedro', desc: 'Hollow bamboo and cedar chimes clink in a slow chord whenever the afternoon wind swirls through the treetops.', descEs: 'Campanas de bambú y cedro suenan cuando el viento pasa entre los árboles.', cues: ['Hollow bamboo tube', 'Silky wind ribbon', 'Warm brass bell'], prompt: 'Count three chime notes in a row. Longer tubes play deeper notes.', ears: { left: 'Left ear: a deep hollow cedar chime.', center: 'Center: a high silver bell ring.', right: 'Right ear: leaves clapping softly overhead.' } },
  { name: 'Starlight Clearing', es: 'Claro de estrellas', desc: 'Evening crickets sing in a steady chorus while raised star dots on the page trace the Big Dipper.', descEs: 'Los grillos cantan mientras puntos en relieve forman la Osa Mayor.', cues: ['Raised star dots', 'Warm woven blanket', 'Evening cricket song'], prompt: 'Trace the seven raised stars with your fingertips. You found the Big Dipper.', ears: { left: 'Left ear: gentle evening crickets.', center: 'Center: Sunny reading the bedtime star map.', right: 'Right ear: a distant owl hoot.' } },
];

const PAGES3 = [
  { name: 'Sunlit Meadow', es: 'Prado soleado', story: 'Mia and Leo unlatched the golden book clasp on their picnic blanket. Out fluttered three paper butterflies, led by Sunny!', storyEs: 'Mia y Leo abrieron el libro dorado. ¡Salieron tres mariposas de papel con Sunny!', clue: 'Count the butterflies. Where are they leading Mia and Leo next?', bonus: 'Sign for butterfly: hook your thumbs together and flutter your fingers like wings.' },
  { name: 'Cloud Castle', es: 'Castillo de nubes', story: 'With a soft paper-fold whoosh, a tall cardboard castle sprang up between the daisies, complete with a tiny drawbridge.', storyEs: 'Un castillo de cartón apareció entre las flores, con un puentecito.', clue: 'Peek in the tower window. Sunny is waving from the highest balcony.', bonus: 'Sign for house: fingertips touch like a roof, then hands come down like walls.' },
  { name: 'Oak Tree Picnic', es: 'Picnic bajo el roble', story: 'Under the shady oak tree, a polite hedgehog traded three funny riddles for sweet red strawberries and story cards.', storyEs: 'Bajo el roble, un erizo amable cambió adivinanzas por fresas dulces.', clue: 'Why did the hedgehog love the storybook? Every page had a sharp ending!', bonus: 'Sign for share: slide one flat hand back and forth over the other.' },
  { name: 'Lantern Dusk', es: 'Farol al anochecer', story: 'As fireflies blinked awake, Sunny lit a warm paper lantern so Mia and Leo could finish the very last page.', storyEs: 'Sunny encendió un farol de papel para terminar la última página.', clue: 'Great reading today. Tap Finished This Page to collect your meadow star.', bonus: 'Sign for star: brush your two index fingers upward past each other, twice, like twinkling.' },
];

export default function Storybook({ lang, sound, vibration, contrast, speechRate, page, announce, onChapter, onGo }: Props) {
  const es = lang === 'es';
  const [mode, setMode] = useState<'asl' | 'blind' | 'kids'>('asl');
  const [signIdx, setSignIdx] = useState(0);
  const [practiced, setPracticed] = useState<Set<number>>(new Set());
  const [slow, setSlow] = useState(false);
  const [mirror, setMirror] = useState(false);
  const [letter, setLetter] = useState('L');
  const [sceneIdx, setSceneIdx] = useState(0);
  const [explored, setExplored] = useState<Set<number>>(new Set());
  const [calm, setCalm] = useState(false);
  const [sounds, setSounds] = useState<Record<string, boolean>>({ brook: false, breeze: false, crickets: false });
  const [pageIdx, setPageIdx] = useState(0);
  const [readPages, setReadPages] = useState<Set<number>>(new Set());
  const [bonus, setBonus] = useState(false);
  const [quizMsg, setQuizMsg] = useState('');
  const audioRef = useRef<{ ctx: AudioContext; nodes: Record<string, { stop: () => void }> } | null>(null);

  const say = (text: string, rate = speechRate) => {
    announce(text);
    if (sound) speakWarm(text, lang, rate * (slow || calm ? 0.8 : 1));
  };
  const buzz = (pattern: number | number[] = 50) => {
    if (vibration && typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(pattern);
  };

  // Braille MUST be hearable (Belinda Dec 20: "You can't hear the brail").
  // Notes first — whole pattern, loud, distinct per dot — then Sunny
  // speaks letter + dots + count after the notes finish. An explicit
  // Braille tap always sounds/speaks, even if sound guidance is off.
  const brailleToken = useRef(0);
  const hearBraille = (ch: string) => {
    const dots = LUMI[ch].dots;
    const my = ++brailleToken.current;
    const ms = playBraillePattern(dots);
    buzz(dots.flatMap(() => [80, 120]).slice(0, -1));
    const line = es
      ? `Letra ${ch}. ${dots.length} ${dots.length === 1 ? 'punto levantado' : 'puntos levantados'}: ${dots.map((d) => `punto ${d}`).join(', ')}.`
      : `Letter ${ch}. ${dots.length} raised ${dots.length === 1 ? 'dot' : 'dots'}: ${dots.map((d) => `dot ${d}`).join(', ')}.`;
    announce(line);
    window.setTimeout(() => { if (brailleToken.current === my) speakWarm(line, lang, speechRate); }, ms + 120);
  };
  const hearBrailleDot = (ch: string, dot: number) => {
    const raised = LUMI[ch].dots.includes(dot);
    const my = ++brailleToken.current;
    const ms = playBrailleDot(dot, raised);
    buzz(raised ? [80, 60, 80] : 35);
    const line = es ? `Punto ${dot}, ${raised ? 'levantado' : 'vacío'}. Letra ${ch}.` : `Dot ${dot}, ${raised ? 'raised' : 'empty'}. Letter ${ch}.`;
    announce(line);
    window.setTimeout(() => { if (brailleToken.current === my) speakWarm(line, lang, speechRate); }, ms + 80);
  };

  // Real generated nature sounds (on-device WebAudio, no files/tracking).
  const toggleSound = (key: string, label: string) => {
    const next = !sounds[key];
    setSounds((prev) => ({ ...prev, [key]: next }));
    say(`${label}: ${next ? (es ? 'encendido' : 'on') : (es ? 'apagado' : 'off')}`);
    buzz(40);
    if (typeof window === 'undefined') return;
    if (!audioRef.current) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      audioRef.current = { ctx: new AC(), nodes: {} };
    }
    const { ctx, nodes } = audioRef.current;
    void ctx.resume();
    if (!next) { nodes[key]?.stop(); delete nodes[key]; return; }
    const gain = ctx.createGain(); gain.gain.value = 0.05; gain.connect(ctx.destination);
    if (key === 'crickets') {
      const osc = ctx.createOscillator(); osc.frequency.value = 4200;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 13;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.04;
      lfo.connect(lfoGain); lfoGain.connect(gain.gain);
      osc.connect(gain); osc.start(); lfo.start();
      nodes[key] = { stop: () => { osc.stop(); lfo.stop(); gain.disconnect(); } };
    } else {
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = key === 'brook' ? 'bandpass' : 'lowpass';
      filter.frequency.value = key === 'brook' ? 900 : 400;
      const lfo = ctx.createOscillator(); lfo.frequency.value = key === 'brook' ? 0.7 : 0.15;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 250;
      lfo.connect(lfoGain); lfoGain.connect(filter.frequency);
      src.connect(filter); filter.connect(gain); src.start(); lfo.start();
      nodes[key] = { stop: () => { src.stop(); lfo.stop(); gain.disconnect(); } };
    }
  };
  useEffect(() => () => {
    if (audioRef.current) { Object.values(audioRef.current.nodes).forEach((n) => n.stop()); void audioRef.current.ctx.close(); }
  }, []);

  const card = contrast ? 'bg-black text-yellow-200 border-yellow-300' : 'bg-white text-[#0C1B21] border-[#0C1B21]';
  const soft = contrast ? 'bg-black text-yellow-200' : 'bg-[#F3F6FD] text-[#0C1B21]';

  const chapters = [
    { id: 'ch1' as const, num: '01', title: es ? 'Capítulo 1 · ASL' : 'Chapter 1 · ASL', head: es ? 'Manos que brillan' : 'Hands That Shine', desc: es ? 'Aprende señas de cada día y deletrea con los dedos con Sunny.' : 'Learn everyday ASL signs and fingerspelling with Sunny.', meta: es ? '4 señas de práctica + lecciones reales de letras A–Z' : '4 practice signs + the real A–Z lessons page', bg: '#FF7A66', softBg: '#FFDAD6' },
    { id: 'ch2' as const, num: '02', title: es ? 'Capítulo 2 · Ciegos' : 'Chapter 2 · Blind', head: es ? 'Bosque de sonido y tacto' : 'Sound & Touch Forest', desc: es ? 'Narración hablada, sonidos Braille y navegación por sonido.' : 'Spoken narration, Braille sounds, and sound-first navigation.', meta: es ? '4 escenas + celda Braille que suena' : '4 scenes + a Braille cell that sounds', bg: '#006B5A', softBg: '#B7FFEB' },
    { id: 'ch3' as const, num: '03', title: es ? 'Capítulo 3 · Niños' : 'Chapter 3 · Kids', head: es ? 'Prado del libro ilustrado' : 'Picture Book Meadow', desc: es ? 'Cuentos para leer en voz alta, con señas extra y preguntas.' : 'Read-aloud stories with sign-along bonuses and a quiz.', meta: es ? '4 páginas + pregunta del cuento' : '4 pages + story quiz', bg: '#1753D5', softBg: '#DBE1FF' },
  ];

  const modes = {
    asl: { label: es ? 'Señas ASL' : 'ASL Signs', line: es ? 'Mira mis dedos. ¡Signemos HOLA juntos!' : '"Watch my fingers — let\'s sign HELLO together!"', desc: es ? 'En el Capítulo 1, Sunny dice cada forma de la mano paso a paso.' : 'In Chapter 1, Sunny says each handshape step by step and cheers you on.' },
    blind: { label: es ? 'Ciegos · Audio' : 'Blind · Audio', line: es ? 'Escucha: el arroyo suena a tu izquierda y un búho adelante.' : '"Listen closely: the brook bubbles on your left, and an owl hoots ahead."', desc: es ? 'En el Capítulo 2, todo se narra y los puntos Braille hacen sonidos.' : 'In Chapter 2, everything is narrated and Braille dots make distinct sounds.' },
    kids: { label: es ? 'Libro ilustrado' : 'Picture Book', line: es ? 'Toca el farol brillante y descubre qué hay tras el roble.' : '"Tap the glowing lantern to uncover what hides behind the oak tree!"', desc: es ? 'En el Capítulo 3, Sunny lee en voz alta con preguntas y señas extra.' : 'In Chapter 3, Sunny reads aloud with sign-along bonuses and a quiz.' },
  };

  const prompts = [
    { q: es ? '¿Cómo se signa Amigo?' : '"How do I sign Friend?"', a: es ? 'Dobla los dos dedos índices como ganchitos, únelos, gira las manos y únelos al revés. Esa es la seña de AMIGO.' : 'Hook your two index fingers together like buddies linking arms, flip, and link again. That is the ASL sign for FRIEND.', tag: 'Chapter 01 · ASL' },
    { q: es ? 'Describe los sonidos del bosque' : '"Describe the forest sounds"', a: es ? 'La lluvia suave toca las hojas como tamborcitos y una brisa de cedro pasa sobre el puente.' : 'Soft rain taps the fern leaves like tiny drums, while a warm cedar breeze hums across the mossy bridge.', tag: 'Chapter 02 · Audio' },
    { q: es ? '¡Dame una pista del cuento!' : '"Give me a story clue!"', a: es ? 'Tengo cinco dedos brillantes y brillo cuando pasas una página. ¿Quién soy? ¡Sunny!' : 'I have five bright fingers, no bones at all, and I glow when you turn a page. Who am I? Sunny!', tag: 'Chapter 03 · Story' },
  ];
  const [promptIdx, setPromptIdx] = useState(0);

  const hearInstructions = (text: string) => (
    <button type="button" onClick={() => { say(text); buzz(40); }} className={`${stickerBtn} ${contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-[#FFB82E] text-[#0C1B21]'} inline-flex min-h-14 items-center gap-2 rounded-full px-5 py-3 font-black`}>
      <Volume2 aria-hidden="true" className="h-5 w-5" />{es ? 'Escuchar instrucciones' : 'Hear instructions'}
    </button>
  );

  if (page === 'welcome') {
    return (
      <section aria-label={es ? 'Libro Luminous Hand' : 'Luminous Hand storybook'} className="mt-5 text-left">
        <div className={`rounded-3xl ${sticker} ${card} p-5 sm:p-8`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`rounded-full ${sticker} ${contrast ? 'border-yellow-300 bg-black' : 'border-[#0C1B21] bg-white'} px-4 py-1 text-xs font-black uppercase tracking-widest`}>☀ {es ? 'Sunny, tu guía en el dispositivo' : 'Sunny, your on-device guide'}</span>
            <span className="text-xs font-black uppercase tracking-widest opacity-70">{es ? 'Sin anuncios · Sin rastreo · Sin cuentas' : 'No ads · No tracking · No accounts'}</span>
          </div>
          <div aria-hidden="true" className="mx-auto mt-5 flex h-36 w-36 items-center justify-center rounded-full border-2 border-[#0C1B21] bg-gradient-to-br from-[#FFB82E] via-[#FF7A66] to-[#1753D5] shadow-[4px_4px_0_0_#0C1B21]">
            <Hand className="h-20 w-20 text-white" />
          </div>
          <h2 className="mt-5 text-center text-4xl font-black uppercase leading-tight sm:text-5xl">{es ? 'Cada mano cuenta una historia.' : 'Every hand tells a story.'}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-lg font-semibold">
            {es ? 'Luminous Hand es un libro interactivo donde Sunny adapta cada página: lengua de señas, audio y tacto, o cuentos ilustrados. Todo habla.' : 'Luminous Hand is an interactive learning book where Sunny adapts every page — American Sign Language, audio-and-touch adventures, or illustrated picture tales. Everything talks.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {hearInstructions(es ? 'Bienvenidos a Luminous Hand. Elige un capítulo: Capítulo 1, señas ASL. Capítulo 2, ciegos y Braille. Capítulo 3, libro ilustrado. O pasa a las páginas de Lecciones y Juegos. Toca a Sunny en la esquina cuando quieras.' : 'Welcome to Luminous Hand. Choose a chapter. Chapter 1, ASL signs. Chapter 2, blind and Braille. Chapter 3, picture book. Or turn to the Lessons and Games pages. Tap Sunny in the corner any time.')}
            <button type="button" onClick={() => { say(es ? 'Empecemos a leer. Capítulo 1, Manos que brillan.' : "Let's start reading. Chapter 1, Hands That Shine."); buzz(60); onChapter('ch1'); }} className={`${stickerBtn} inline-flex min-h-14 items-center gap-2 rounded-full border-[#0C1B21] bg-[#1753D5] px-6 py-3 font-black text-white`}>
              <BookOpen aria-hidden="true" className="h-5 w-5" />{es ? 'Empezar a leer' : 'Start Reading'}
            </button>
          </div>

          <div className={`mt-7 rounded-2xl ${sticker} ${contrast ? 'border-yellow-300 bg-black' : 'border-[#0C1B21] bg-[#FFEEDA]'} p-4 sm:p-5`}>
            <p className="text-xs font-black uppercase tracking-widest">{es ? 'Escucha cómo Sunny se adapta' : 'Hear how Sunny adapts'}</p>
            <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label={es ? 'Modo de aprendizaje' : 'Learning mode preview'}>
              {(Object.keys(modes) as Array<keyof typeof modes>).map((key) => (
                <button key={key} type="button" role="tab" aria-selected={mode === key} onClick={() => { setMode(key); say(`${modes[key].label}. ${modes[key].line} ${modes[key].desc}`); buzz(40); }} className={`${stickerBtn} min-h-12 rounded-full px-4 py-2 text-sm font-black uppercase ${mode === key ? 'border-[#0C1B21] bg-[#FF7A66] text-[#0C1B21]' : contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-white text-[#0C1B21]'}`}>
                  {modes[key].label}
                </button>
              ))}
            </div>
            <div role="tabpanel" aria-live="polite" className={`mt-3 rounded-xl border-2 ${contrast ? 'border-yellow-300 bg-black' : 'border-[#0C1B21] bg-white'} p-4`}>
              <p className="text-xl font-black">{modes[mode].line}</p>
              <p className="mt-1 font-semibold opacity-80">{modes[mode].desc}</p>
            </div>
          </div>

          <h3 className="mt-7 border-b-2 border-current pb-2 text-2xl font-black">{es ? 'Elige un capítulo' : 'Choose a Chapter'} <span className="float-right text-xs uppercase tracking-widest opacity-70">3 {es ? 'capítulos' : 'Chapters'}</span></h3>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {chapters.map((ch) => (
              <article key={ch.id} className={`flex flex-col rounded-2xl ${sticker} ${card} p-4`}>
                <span aria-hidden="true" className="flex h-24 items-center justify-center rounded-xl border-2 border-[#0C1B21]" style={{ background: ch.softBg }}>
                  <Hand className="h-12 w-12" style={{ color: INK }} />
                </span>
                <p className="mt-3 text-xs font-black uppercase tracking-widest" style={{ color: contrast ? undefined : ch.bg }}>{ch.title}</p>
                <h4 className="text-xl font-black">{ch.head}</h4>
                <p className="mt-1 flex-1 font-semibold opacity-80">{ch.desc}</p>
                <p className="mt-2 text-xs font-black uppercase tracking-wide opacity-70">{ch.meta}</p>
                <button type="button" onClick={() => { say(`${ch.title}. ${ch.head}. ${ch.desc}`); buzz(60); onChapter(ch.id); }} aria-label={`${es ? 'Abrir' : 'Open'} ${ch.title}: ${ch.head}`} className={`${stickerBtn} mt-3 min-h-14 rounded-full border-[#0C1B21] px-5 py-3 font-black text-white`} style={{ background: ch.bg }}>
                  {es ? 'Abrir' : 'Open'} {ch.title.split('·')[0].trim()} →
                </button>
              </article>
            ))}
          </div>

          <div className={`mt-7 rounded-2xl ${sticker} ${contrast ? 'border-yellow-300 bg-black' : 'border-[#0C1B21] bg-[#E8EEFA]'} p-4 sm:p-5`}>
            <h3 className="text-2xl font-black">{es ? 'Una guía, tres formas de leer juntos.' : 'One guide, three ways to read together.'}</h3>
            <p className="mt-1 font-semibold opacity-80">{es ? 'Toca una pregunta y Sunny responde hablando, en este dispositivo.' : 'Tap a question and Sunny answers out loud, right on this device.'}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {prompts.map((p, i) => (
                <button key={p.q} type="button" aria-pressed={promptIdx === i} onClick={() => { setPromptIdx(i); say(p.a); buzz(40); }} className={`${stickerBtn} min-h-12 rounded-full px-4 py-2 font-black ${promptIdx === i ? 'border-[#0C1B21] bg-[#FFB82E] text-[#0C1B21]' : contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-white text-[#0C1B21]'}`}>{p.q}</button>
              ))}
            </div>
            <div aria-live="polite" className={`mt-3 rounded-xl border-2 ${contrast ? 'border-yellow-300 bg-black' : 'border-[#0C1B21] bg-white'} p-4`}>
              <p className="text-xs font-black uppercase tracking-widest opacity-70">Sunny · {prompts[promptIdx].tag}</p>
              <p className="mt-1 text-lg font-bold">“{prompts[promptIdx].a}”</p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (page === 'ch1') {
    const sign = SIGNS[signIdx];
    return (
      <section aria-label={es ? 'Capítulo 1: Manos que brillan' : 'Chapter 1: Hands That Shine'} className="mt-5 text-left">
        <div className={`rounded-3xl ${sticker} ${card} p-5 sm:p-8`}>
          <p className="text-xs font-black uppercase tracking-widest" style={{ color: contrast ? undefined : '#FF7A66' }}>{es ? 'Capítulo 01 · ASL' : 'Chapter 01 · ASL Learning'} · {es ? 'Seña' : 'Sign'} {signIdx + 1} {es ? 'de' : 'of'} 4</p>
          <h2 className="mt-1 text-4xl font-black">{es ? 'Manos que brillan' : 'Hands That Shine'}</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {hearInstructions(es ? 'Capítulo 1. Toca una seña para escuchar los pasos. Toca Ya la signé cuando practiques. Pasa a la página de Lecciones para letras, números y colores reales.' : 'Chapter 1. Tap a sign to hear the hand steps. Tap I Signed It when you practice. Turn to the Lessons page for real letters, numbers, and colors.')}
            <button type="button" aria-pressed={slow} onClick={() => { setSlow(!slow); say(slow ? (es ? 'Velocidad normal.' : 'Normal speed.') : (es ? 'Cámara lenta. Sunny hablará más despacio.' : 'Slow motion. Sunny will speak more slowly.')); buzz(40); }} className={`${stickerBtn} min-h-14 rounded-full px-5 py-3 font-black ${slow ? 'border-[#0C1B21] bg-[#FFB82E] text-[#0C1B21]' : contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-white text-[#0C1B21]'}`}>{es ? 'Cámara lenta' : 'Slow Motion'}: {slow ? (es ? 'sí' : 'on') : (es ? 'no' : 'off')}</button>
            <button type="button" aria-pressed={mirror} onClick={() => { setMirror(!mirror); say(mirror ? (es ? 'Espejo apagado.' : 'Mirror off.') : (es ? 'Espejo encendido. La mano se voltea como en un espejo.' : 'Mirror on. The hand flips like a mirror.')); buzz(40); }} className={`${stickerBtn} min-h-14 rounded-full px-5 py-3 font-black ${mirror ? 'border-[#0C1B21] bg-[#FFB82E] text-[#0C1B21]' : contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-white text-[#0C1B21]'}`}>{es ? 'Espejo' : 'Mirror'}: {mirror ? (es ? 'sí' : 'on') : (es ? 'no' : 'off')}</button>
          </div>

          <div className={`mt-5 rounded-2xl ${sticker} ${soft} ${contrast ? 'border-yellow-300' : 'border-[#0C1B21]'} p-5 text-center`}>
            <span aria-hidden="true" className="mx-auto flex h-32 w-32 items-center justify-center rounded-full border-2 border-[#0C1B21] bg-[#FFDAD6]" style={{ transform: mirror ? 'scaleX(-1)' : undefined }}>
              <Hand className="h-16 w-16 text-[#0C1B21]" />
            </span>
            <h3 className="mt-3 text-4xl font-black uppercase">{es ? sign.es : sign.name}</h3>
            <p className="mx-auto mt-2 max-w-xl text-lg font-semibold">{es ? sign.stepsEs : sign.steps}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={() => { say(`${es ? sign.es : sign.name}. ${es ? sign.stepsEs : sign.steps}`); buzz([50, 60, 50]); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#FF7A66] px-6 py-3 font-black text-[#0C1B21]`}><Volume2 aria-hidden="true" className="mr-2 inline h-5 w-5" />{es ? 'Escuchar la seña' : 'Hear the sign'}</button>
              <button type="button" onClick={() => { const next = (signIdx + 1) % SIGNS.length; setSignIdx(next); say(`${es ? 'Siguiente seña' : 'Next sign'}: ${es ? SIGNS[next].es : SIGNS[next].name}. ${es ? SIGNS[next].stepsEs : SIGNS[next].steps}`); buzz(60); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#FFB82E] px-6 py-3 font-black text-[#0C1B21]`}>{es ? 'Siguiente seña' : 'Next Sign'} →</button>
              <button type="button" onClick={() => { const nextSet = new Set(practiced).add(signIdx); setPracticed(nextSet); say(`${es ? '¡Muy bien! Practicaste' : 'Awesome signing! You practiced'} ${nextSet.size} ${es ? 'de 4 señas.' : 'of 4 signs.'} ${sign.tip}`); buzz([60, 80, 60, 80, 140]); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#1753D5] px-6 py-3 font-black text-white`}>✓ {es ? '¡Ya la signé!' : 'I Signed It!'} ({practiced.size}/4)</button>
            </div>
            <p aria-live="polite" className="mt-3 font-bold opacity-80">{sign.tip}</p>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {SIGNS.map((s, i) => (
              <button key={s.name} type="button" aria-pressed={signIdx === i} onClick={() => { setSignIdx(i); say(`${es ? s.es : s.name}. ${es ? s.stepsEs : s.steps}`); buzz(40); }} className={`${stickerBtn} min-h-20 rounded-2xl p-4 text-left ${signIdx === i ? 'border-[#0C1B21] bg-[#FFDEAC] text-[#0C1B21]' : contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-white text-[#0C1B21]'}`}>
                <span className="text-xs font-black uppercase tracking-widest opacity-70">{es ? 'Seña' : 'Sign'} 0{i + 1}{practiced.has(i) ? ' ✓' : ''}</span>
                <span className="block text-xl font-black">{es ? s.es : s.name}</span>
                <span className="block font-semibold opacity-80">{es ? s.stepsEs : s.steps}</span>
              </button>
            ))}
          </div>

          <div className={`mt-5 rounded-2xl ${sticker} ${soft} ${contrast ? 'border-yellow-300' : 'border-[#0C1B21]'} p-4`}>
            <h3 className="font-black">{es ? 'Deletrea en ASL — toca una letra y escucha su Braille' : 'Fingerspell in ASL — tap a letter and hear its Braille'}</h3>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {Object.keys(LUMI).map((ch) => (
                <button key={ch} type="button" aria-pressed={letter === ch} onClick={() => { setLetter(ch); hearBraille(ch); const shapeLine = `${es ? 'Forma de la mano' : 'Handshape'}: ${es ? LUMI[ch].shapeEs : LUMI[ch].shape}`; window.setTimeout(() => { announce(shapeLine); speakWarm(shapeLine, lang, speechRate); }, 60 + LUMI[ch].dots.length * 340 + 2600); }} className={`${stickerBtn} min-h-16 rounded-xl text-3xl font-black ${letter === ch ? 'border-[#0C1B21] bg-[#FFB82E] text-[#0C1B21]' : contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-white text-[#0C1B21]'}`}>{ch}</button>
              ))}
            </div>
            <p aria-live="polite" className="mt-2 font-semibold">{es ? 'Letra' : 'Letter'} {letter}: {es ? LUMI[letter].shapeEs : LUMI[letter].shape}</p>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={() => { say(es ? 'Letras A a Z, en la página de Lecciones.' : 'Letters A to Z, on the Lessons page.'); onGo('letters'); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#1753D5] px-6 py-3 font-black text-white`}>{es ? 'Lección de letras A–Z' : 'Letters A–Z lesson'}</button>
            <button type="button" onClick={() => { say(es ? 'Página de juegos. Pop-and-Count y Sign Match hablan.' : 'Games page. Pop-and-Count and Sign Match both talk.'); onGo('games'); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#006B5A] px-6 py-3 font-black text-white`}>{es ? 'Jugar' : 'Play games'}</button>
            <button type="button" onClick={() => { say(es ? 'Capítulo 2, Bosque de sonido y tacto.' : 'Chapter 2, Sound and Touch Forest.'); buzz(60); onChapter('ch2'); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#FFB82E] px-6 py-3 font-black text-[#0C1B21]`}>{es ? 'Capítulo 2' : 'Chapter 2'} →</button>
          </div>
        </div>
      </section>
    );
  }

  if (page === 'ch2') {
    const scene = SCENES[sceneIdx];
    const dots = LUMI[letter].dots;
    return (
      <section aria-label={es ? 'Capítulo 2: Bosque de sonido y tacto' : 'Chapter 2: Sound and Touch Forest'} className="mt-5 text-left">
        <div className={`rounded-3xl ${sticker} ${card} p-5 sm:p-8`}>
          <p className="text-xs font-black uppercase tracking-widest" style={{ color: contrast ? undefined : '#006B5A' }}>{es ? 'Capítulo 02 · Ciegos y Braille' : 'Chapter 02 · Blind & Braille'} · {es ? 'Escena' : 'Scene'} {sceneIdx + 1} {es ? 'de' : 'of'} 4</p>
          <h2 className="mt-1 text-4xl font-black">{es ? 'Bosque de sonido y tacto' : 'Sound & Touch Forest'}</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {hearInstructions(es ? 'Capítulo 2. Toca Escuchar la escena y Sunny la narra. Toca izquierda, centro o derecha para oír dónde está cada sonido. Toca la celda Braille para sentir y oír los puntos.' : 'Chapter 2. Tap Listen to Scene and Sunny narrates it. Tap left, center, or right to hear where each sound is. Tap the Braille cell to hear and feel the dots.')}
            <button type="button" aria-pressed={calm} onClick={() => { setCalm(!calm); say(calm ? (es ? 'Ritmo normal.' : 'Normal voice pace.') : (es ? 'Ritmo tranquilo. Sunny hablará más despacio.' : 'Calm pace. Sunny will speak more slowly.')); buzz(40); }} className={`${stickerBtn} min-h-14 rounded-full px-5 py-3 font-black ${calm ? 'border-[#0C1B21] bg-[#FFB82E] text-[#0C1B21]' : contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-white text-[#0C1B21]'}`}>{es ? 'Tranquilo 0.8x' : 'Calm 0.8x'}: {calm ? (es ? 'sí' : 'on') : (es ? 'no' : 'off')}</button>
          </div>

          <div className={`mt-5 rounded-2xl ${sticker} ${soft} ${contrast ? 'border-yellow-300' : 'border-[#0C1B21]'} p-5`}>
            <h3 className="text-3xl font-black uppercase">{es ? scene.es : scene.name}</h3>
            <p className="mt-2 max-w-2xl text-lg font-semibold">{es ? scene.descEs : scene.desc}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" onClick={() => { say(`${es ? scene.es : scene.name}. ${es ? scene.descEs : scene.desc} ${scene.prompt}`); buzz([50, 60, 50]); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#006B5A] px-6 py-3 font-black text-white`}>▶ {es ? 'Escuchar la escena' : 'Listen to Scene'}</button>
              {(['left', 'center', 'right'] as const).map((ear) => (
                <button key={ear} type="button" onClick={() => { say(scene.ears[ear]); buzz(ear === 'left' ? [90, 40, 40] : ear === 'right' ? [40, 40, 90] : 70); }} className={`${stickerBtn} min-h-14 rounded-full px-5 py-3 font-black ${contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-white text-[#0C1B21]'}`}>
                  {ear === 'left' ? (es ? 'Izquierda' : 'Left') : ear === 'right' ? (es ? 'Derecha' : 'Right') : (es ? 'Centro' : 'Center')}
                </button>
              ))}
              <button type="button" onClick={() => { const next = (sceneIdx + 1) % SCENES.length; setSceneIdx(next); say(`${es ? 'Siguiente escena' : 'Next scene'}: ${es ? SCENES[next].es : SCENES[next].name}. ${es ? SCENES[next].descEs : SCENES[next].desc}`); buzz(60); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#FFB82E] px-6 py-3 font-black text-[#0C1B21]`}>{es ? 'Siguiente escena' : 'Next Scene'} →</button>
              <button type="button" onClick={() => { const nextSet = new Set(explored).add(sceneIdx); setExplored(nextSet); say(`${es ? '¡Buen oído! Exploraste' : 'Great listening! You explored'} ${nextSet.size} ${es ? 'de 4 escenas.' : 'of 4 scenes.'}`); buzz([60, 80, 60, 80, 140]); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#1753D5] px-6 py-3 font-black text-white`}>✓ {es ? 'Exploré esta escena' : 'I Explored This Scene'} ({explored.size}/4)</button>
            </div>
            <ul className="mt-4 grid gap-2 sm:grid-cols-3">
              {scene.cues.map((cue) => (
                <li key={cue}><button type="button" onClick={() => { say(cue); buzz(50); }} className={`${stickerBtn} min-h-14 w-full rounded-xl px-4 py-3 text-left font-bold ${contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-white text-[#0C1B21]'}`}>✋ {cue}</button></li>
              ))}
            </ul>
            <p aria-live="polite" className="mt-3 font-bold opacity-80">{scene.prompt}</p>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {SCENES.map((s, i) => (
              <button key={s.name} type="button" aria-pressed={sceneIdx === i} onClick={() => { setSceneIdx(i); say(`${es ? s.es : s.name}. ${es ? s.descEs : s.desc}`); buzz(40); }} className={`${stickerBtn} min-h-20 rounded-2xl p-4 text-left ${sceneIdx === i ? 'border-[#0C1B21] bg-[#B7FFEB] text-[#0C1B21]' : contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-white text-[#0C1B21]'}`}>
                <span className="text-xs font-black uppercase tracking-widest opacity-70">{es ? 'Escena' : 'Scene'} 0{i + 1}{explored.has(i) ? ' ✓' : ''}</span>
                <span className="block text-xl font-black">{es ? s.es : s.name}</span>
                <span className="block font-semibold opacity-80">{s.cues.join(' · ')}</span>
              </button>
            ))}
          </div>

          <div className={`mt-5 rounded-2xl ${sticker} ${soft} ${contrast ? 'border-yellow-300' : 'border-[#0C1B21]'} p-4`}>
            <h3 className="font-black">{es ? 'Celda Braille — toca A, luego B, y escucha la diferencia' : 'Braille cell — tap A, then B, and hear the difference'}</h3>
            <div className="mt-3 flex flex-wrap items-center gap-5">
              <div className={`grid grid-cols-2 gap-3 rounded-2xl border-2 p-4 ${contrast ? 'border-yellow-300 bg-black' : 'border-[#0C1B21] bg-white'}`} role="group" aria-label={`${es ? 'Celda Braille, letra' : 'Braille cell, letter'} ${letter}, ${es ? 'puntos' : 'dots'} ${dots.join(', ')}`}>
                {[1, 4, 2, 5, 3, 6].map((dot) => {
                  const raised = dots.includes(dot);
                  return (
                    <button key={dot} type="button" aria-label={`${es ? 'Punto' : 'Dot'} ${dot}, ${raised ? (es ? 'levantado' : 'raised') : (es ? 'vacío' : 'empty')}`} onClick={() => hearBrailleDot(letter, dot)} className={`h-12 w-12 rounded-full border-2 border-[#0C1B21] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1753D5] ${raised ? 'bg-[#0C1B21]' : 'bg-white'}`} />
                  );
                })}
              </div>
              <div className="min-w-56 flex-1">
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {Object.keys(LUMI).map((ch) => (
                    <button key={ch} type="button" aria-pressed={letter === ch} onClick={() => { setLetter(ch); hearBraille(ch); }} className={`${stickerBtn} min-h-14 rounded-xl text-2xl font-black ${letter === ch ? 'border-[#0C1B21] bg-[#006B5A] text-white' : contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-white text-[#0C1B21]'}`}>{ch}</button>
                  ))}
                </div>
                <p aria-live="polite" className="mt-2 font-semibold">{es ? 'Letra' : 'Letter'} {letter}: {es ? 'puntos' : 'dots'} {dots.join(', ')}.</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" onClick={() => hearBraille(letter)} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#FFB82E] px-5 py-2 font-black text-[#0C1B21]`}><Volume2 aria-hidden="true" className="mr-2 inline h-5 w-5" />{es ? 'Escuchar el Braille' : 'Hear the Braille'} ({letter})</button>
                  <button type="button" onClick={() => { setLetter('A'); hearBraille('A'); window.setTimeout(() => { setLetter('B'); hearBraille('B'); }, 2600); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-white px-5 py-2 font-black text-[#0C1B21]`}>{es ? 'Comparar A y B' : 'Compare A and B'}</button>
                </div>
                <button type="button" onClick={() => { say(es ? 'Las celdas Braille reales están en cada lección de letras, en la página de Lecciones. Un sonido por cada punto levantado.' : 'The real Braille cells are in every letter lesson, on the Lessons page. One sound for every raised dot.'); onGo('letters'); }} className={`${stickerBtn} mt-2 min-h-12 rounded-full border-[#0C1B21] bg-[#1753D5] px-5 py-2 font-black text-white`}>{es ? 'Braille en las lecciones' : 'Braille in the lessons'}</button>
              </div>
            </div>
          </div>

          <div className={`mt-5 rounded-2xl ${sticker} ${contrast ? 'border-yellow-300 bg-black' : 'border-[#0C1B21] bg-[#E8EEFA]'} p-4`}>
            <h3 className="text-xl font-black">{es ? 'Mezcla sonidos del bosque' : 'Forest Soundscape Mixer'}</h3>
            <p className="font-semibold opacity-80">{es ? 'Enciende o apaga capas de sonido de verdad, hechas en tu dispositivo.' : 'Turn real sound layers on or off, made right on your device.'}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {([['brook', es ? 'Arroyo' : 'Brook Ripples'], ['breeze', es ? 'Brisa' : 'Fern Breeze'], ['crickets', es ? 'Grillos' : 'Night Crickets']] as const).map(([key, label]) => (
                <button key={key} type="button" aria-pressed={sounds[key]} onClick={() => toggleSound(key, label)} className={`${stickerBtn} min-h-14 rounded-full px-5 py-3 font-black ${sounds[key] ? 'border-[#0C1B21] bg-[#006B5A] text-white' : contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-white text-[#0C1B21]'}`}>{label}: {sounds[key] ? (es ? 'sí' : 'On') : (es ? 'no' : 'Off')}</button>
              ))}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={() => { say(es ? 'Página de juegos que hablan.' : 'Talking games page.'); onGo('games'); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#006B5A] px-6 py-3 font-black text-white`}>{es ? 'Juegos que hablan' : 'Talking games'}</button>
            <button type="button" onClick={() => { say(es ? 'Capítulo 3, Prado del libro ilustrado.' : 'Chapter 3, Picture Book Meadow.'); buzz(60); onChapter('ch3'); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#FFB82E] px-6 py-3 font-black text-[#0C1B21]`}>{es ? 'Capítulo 3' : 'Chapter 3'} →</button>
          </div>
        </div>
      </section>
    );
  }

  const storyPage = PAGES3[pageIdx];
  const quizOptions = [
    { label: es ? 'Un dragón dormido' : 'A Sleepy Dragon', correct: false },
    { label: es ? 'Un erizo amable' : 'A Friendly Hedgehog', correct: true },
    { label: es ? 'Una trompeta' : 'A Brass Trumpet', correct: false },
  ];
  return (
    <section aria-label={es ? 'Capítulo 3: Prado del libro ilustrado' : 'Chapter 3: Picture Book Meadow'} className="mt-5 text-left">
      <div className={`rounded-3xl ${sticker} ${card} p-5 sm:p-8`}>
        <p className="text-xs font-black uppercase tracking-widest" style={{ color: contrast ? undefined : '#1753D5' }}>{es ? 'Capítulo 03 · Libro ilustrado' : 'Chapter 03 · Picture Book'} · {es ? 'Página' : 'Page'} {pageIdx + 1} {es ? 'de' : 'of'} 4</p>
        <h2 className="mt-1 text-4xl font-black">{es ? 'Prado del libro ilustrado' : 'Picture Book Meadow'}</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          {hearInstructions(es ? 'Capítulo 3. Toca Leer en voz alta y Sunny lee la página. Toca Pasar página para seguir. Al final hay una pregunta con opciones habladas.' : 'Chapter 3. Tap Read Aloud and Sunny reads the page. Tap Turn Page to keep going. At the end is a quiz with spoken options.')}
          <button type="button" aria-pressed={bonus} onClick={() => { setBonus(!bonus); say(bonus ? (es ? 'Seña extra apagada.' : 'ASL bonus off.') : storyPage.bonus); buzz(40); }} className={`${stickerBtn} min-h-14 rounded-full px-5 py-3 font-black ${bonus ? 'border-[#0C1B21] bg-[#FFB82E] text-[#0C1B21]' : contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-white text-[#0C1B21]'}`}>{es ? 'Seña extra' : 'ASL Bonus'}: {bonus ? (es ? 'sí' : 'on') : (es ? 'no' : 'off')}</button>
        </div>

        <div className={`mt-5 rounded-2xl ${sticker} ${soft} ${contrast ? 'border-yellow-300' : 'border-[#0C1B21]'} p-5`}>
          <span aria-hidden="true" className="flex h-28 items-center justify-center rounded-xl border-2 border-[#0C1B21] bg-[#DBE1FF]">
            <BookOpen className="h-14 w-14 text-[#1753D5]" />
          </span>
          <h3 className="mt-3 text-3xl font-black uppercase">{es ? storyPage.es : storyPage.name}</h3>
          <p className="mt-2 max-w-2xl text-lg font-semibold">{es ? storyPage.storyEs : storyPage.story}</p>
          {bonus ? <p aria-live="polite" className="mt-3 rounded-xl border-2 border-[#0C1B21] bg-[#FFDAD6] p-3 font-bold text-[#0C1B21]">✋ {storyPage.bonus}</p> : null}
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={() => { say(`${es ? storyPage.es : storyPage.name}. ${es ? storyPage.storyEs : storyPage.story} ${storyPage.clue}`); buzz([50, 60, 50]); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#1753D5] px-6 py-3 font-black text-white`}><Volume2 aria-hidden="true" className="mr-2 inline h-5 w-5" />{es ? 'Leer en voz alta' : 'Read Aloud'}</button>
            <button type="button" onClick={() => { const next = (pageIdx + 1) % PAGES3.length; setPageIdx(next); say(`${es ? 'Página' : 'Page'} ${next + 1}: ${es ? PAGES3[next].es : PAGES3[next].name}. ${es ? PAGES3[next].storyEs : PAGES3[next].story}`); buzz(60); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#FFB82E] px-6 py-3 font-black text-[#0C1B21]`}>{es ? 'Pasar página' : 'Turn Page'} →</button>
            <button type="button" onClick={() => { const nextSet = new Set(readPages).add(pageIdx); setReadPages(nextSet); say(`${es ? '¡Buena lectura! Leíste' : 'Great reading! You read'} ${nextSet.size} ${es ? 'de 4 páginas.' : 'of 4 pages.'}`); buzz([60, 80, 60, 80, 140]); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#006B5A] px-6 py-3 font-black text-white`}>✓ {es ? 'Terminé esta página' : 'Finished This Page'} ({readPages.size}/4)</button>
          </div>
          <p aria-live="polite" className="mt-3 font-bold opacity-80">{storyPage.clue}</p>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {PAGES3.map((p, i) => (
            <button key={p.name} type="button" aria-pressed={pageIdx === i} onClick={() => { setPageIdx(i); say(`${es ? p.es : p.name}. ${es ? p.storyEs : p.story}`); buzz(40); }} className={`${stickerBtn} min-h-20 rounded-2xl p-4 text-left ${pageIdx === i ? 'border-[#0C1B21] bg-[#DBE1FF] text-[#0C1B21]' : contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-white text-[#0C1B21]'}`}>
              <span className="text-xs font-black uppercase tracking-widest opacity-70">{es ? 'Página' : 'Page'} 0{i + 1}{readPages.has(i) ? ' ✓' : ''}</span>
              <span className="block text-xl font-black">{es ? p.es : p.name}</span>
            </button>
          ))}
        </div>

        <div className={`mt-5 rounded-2xl ${sticker} ${contrast ? 'border-yellow-300 bg-black' : 'border-[#0C1B21] bg-[#E8EEFA]'} p-4 sm:p-5`}>
          <h3 className="text-2xl font-black">{es ? '¿Quién llegó al picnic bajo el roble?' : 'Who joined the picnic under the oak tree?'}</h3>
          <button type="button" onClick={() => { say(`${es ? 'Pregunta: ¿quién llegó al picnic bajo el roble? Opción 1' : 'Quiz: who joined the picnic under the oak tree? Option 1'}: ${quizOptions[0].label}. ${es ? 'Opción 2' : 'Option 2'}: ${quizOptions[1].label}. ${es ? 'Opción 3' : 'Option 3'}: ${quizOptions[2].label}.`); buzz(40); }} className={`${stickerBtn} mt-3 min-h-12 rounded-full border-[#0C1B21] bg-[#FFB82E] px-5 py-2 font-black text-[#0C1B21]`}><Volume2 aria-hidden="true" className="mr-2 inline h-5 w-5" />{es ? 'Escuchar las opciones' : 'Hear the options'}</button>
          <div className="mt-3 flex flex-wrap gap-2">
            {quizOptions.map((opt, i) => (
              <button key={opt.label} type="button" onClick={() => { const msg = opt.correct ? (es ? '¡Correcto! Un erizo amable. Ganaste tu estrella de explorador.' : 'Correct! A friendly hedgehog. You earned your Chapter 3 Explorer star!') : (es ? `No, no fue ${opt.label}. Escucha las opciones otra vez e inténtalo.` : `Not quite — it was not ${opt.label}. Hear the options again and try once more.`); setQuizMsg(msg); say(msg); buzz(opt.correct ? [60, 80, 60, 80, 160] : [120, 60, 120]); }} className={`${stickerBtn} min-h-14 rounded-full px-5 py-3 font-black ${contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-white text-[#0C1B21]'}`}>{i + 1}. {opt.label}</button>
            ))}
          </div>
          <p aria-live="polite" className="mt-3 text-lg font-bold">{quizMsg || (es ? 'Elige una respuesta para ganar tu estrella.' : 'Pick an answer to earn your Chapter 3 Explorer star!')}</p>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={() => { say(es ? 'Espejo de práctica, en la página de Lecciones. Tu cámara se queda en tu dispositivo.' : 'Practice mirror, on the Lessons page. Your camera stays on your device.'); onGo('mirror'); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#1753D5] px-6 py-3 font-black text-white`}>{es ? 'Espejo de práctica' : 'Practice mirror'}</button>
          <button type="button" onClick={() => { say(es ? 'Colores, en la página de Lecciones.' : 'Colors, on the Lessons page.'); onGo('colors'); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#FF7A66] px-6 py-3 font-black text-[#0C1B21]`}>{es ? 'Colores' : 'Colors'}</button>
          <button type="button" onClick={() => { say(es ? 'Volver a la portada del libro.' : 'Back to the book home.'); buzz(60); onChapter('welcome'); }} className={`${stickerBtn} min-h-14 rounded-full border-[#0C1B21] bg-[#FFB82E] px-6 py-3 font-black text-[#0C1B21]`}>{es ? 'Inicio del libro' : 'Book Home'}</button>
        </div>
      </div>
    </section>
  );
}
