/**
 * AI Cartoon Generator — safe preset edition.
 * Kids pick a character, scene, and sign from big buttons (no free text).
 * The cartoon is drawn on-device with canvas: no external AI service,
 * no accounts, no tracking, nothing leaves the device.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Download, Palette, Sparkles, Volume2, Wand2 } from 'lucide-react';
import { speakWarm } from '../utils/voice';

type Lang = 'en' | 'es';

interface Props {
  lang: Lang;
  sound: boolean;
  vibration: boolean;
  contrast: boolean;
  speechRate: number;
  announce: (msg: string) => void;
}

const CHARACTERS = [
  { id: 'sunny', en: 'Sunny', es: 'Sunny', body: '#fbbf24', belly: '#fef3c7', accent: '#f97316' },
  { id: 'owl', en: 'Ollie the Owl', es: 'Ollie el búho', body: '#8b5cf6', belly: '#ede9fe', accent: '#facc15' },
  { id: 'fox', en: 'Fiona the Fox', es: 'Fiona la zorra', body: '#fb923c', belly: '#fff7ed', accent: '#7c2d12' },
  { id: 'robot', en: 'Robo', es: 'Robo', body: '#38bdf8', belly: '#e0f2fe', accent: '#0369a1' },
] as const;

const SCENES = [
  { id: 'park', en: 'in the park', es: 'en el parque', sky: '#7dd3fc', ground: '#4ade80' },
  { id: 'beach', en: 'at the beach', es: 'en la playa', sky: '#bae6fd', ground: '#fde68a' },
  { id: 'space', en: 'in space', es: 'en el espacio', sky: '#1e1b4b', ground: '#4338ca' },
  { id: 'classroom', en: 'in the classroom', es: 'en la clase', sky: '#fef3c7', ground: '#d97706' },
] as const;

const SIGNS = [
  { id: 'hello', en: 'Hello!', es: '¡Hola!', stepsEn: 'flat hand by the forehead, then out like a friendly wave', stepsEs: 'mano plana junto a la frente y luego hacia afuera saludando' },
  { id: 'friend', en: 'Friend', es: 'Amigo', stepsEn: 'hook the index fingers together, then swap and hook again', stepsEs: 'engancha los dedos índices, cambia y engancha otra vez' },
  { id: 'play', en: 'Play', es: 'Jugar', stepsEn: 'both hands up with thumbs and pinkies out, wiggle them', stepsEs: 'ambas manos arriba con pulgares y meñiques fuera, muévelas' },
  { id: 'love', en: 'I love you', es: 'Te quiero', stepsEn: 'thumb, index, and pinky up, middle fingers down', stepsEs: 'pulgar, índice y meñique arriba, dedos del medio abajo' },
] as const;

type CharacterId = (typeof CHARACTERS)[number]['id'];
type SceneId = (typeof SCENES)[number]['id'];
type SignId = (typeof SIGNS)[number]['id'];

function drawCartoon(canvas: HTMLCanvasElement, characterId: CharacterId, sceneId: SceneId, signId: SignId, lang: Lang) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  const character = CHARACTERS.find((c) => c.id === characterId) ?? CHARACTERS[0];
  const scene = SCENES.find((s) => s.id === sceneId) ?? SCENES[0];
  const sign = SIGNS.find((s) => s.id === signId) ?? SIGNS[0];

  // Background
  ctx.fillStyle = scene.sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = scene.ground;
  ctx.fillRect(0, H * 0.72, W, H * 0.28);

  // Scene decorations
  if (sceneId === 'park') {
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(W * 0.86, H * 0.16, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#166534';
    ctx.beginPath(); ctx.arc(W * 0.14, H * 0.42, 62, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#92400e';
    ctx.fillRect(W * 0.125, H * 0.5, 18, H * 0.24);
  } else if (sceneId === 'beach') {
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(W * 0.12, H * 0.16, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(0, H * 0.58, W, H * 0.16);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(W * (0.12 + i * 0.2), H * 0.62, 26, Math.PI, 0);
      ctx.stroke();
    }
  } else if (sceneId === 'space') {
    ctx.fillStyle = '#ffffff';
    const stars = [[0.08,0.12],[0.2,0.3],[0.85,0.1],[0.7,0.28],[0.92,0.42],[0.3,0.08],[0.55,0.16],[0.12,0.5]];
    for (const [x, y] of stars) {
      ctx.beginPath(); ctx.arc(W * x, H * y, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f472b6';
    ctx.beginPath(); ctx.arc(W * 0.86, H * 0.3, 38, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.ellipse(W * 0.86, H * 0.3, 62, 16, -0.3, 0, Math.PI * 2); ctx.stroke();
  } else {
    ctx.fillStyle = '#065f46';
    ctx.fillRect(W * 0.06, H * 0.1, W * 0.34, H * 0.34);
    ctx.strokeStyle = '#92400e'; ctx.lineWidth = 10;
    ctx.strokeRect(W * 0.06, H * 0.1, W * 0.34, H * 0.34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('A B C', W * 0.11, H * 0.3);
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('1 2 3', W * 0.13, H * 0.4);
  }

  const cx = W * 0.5;
  const cy = H * 0.56;

  // Ears / antenna / rays
  ctx.fillStyle = character.accent;
  if (characterId === 'sunny') {
    ctx.strokeStyle = character.accent; ctx.lineWidth = 14; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 118, cy - 60 + Math.sin(a) * 118);
      ctx.lineTo(cx + Math.cos(a) * 152, cy - 60 + Math.sin(a) * 152);
      ctx.stroke();
    }
  } else if (characterId === 'owl' || characterId === 'fox') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * 92, cy - 132);
      ctx.lineTo(cx + side * 122, cy - 196);
      ctx.lineTo(cx + side * 40, cy - 158);
      ctx.closePath(); ctx.fill();
    }
  } else {
    ctx.strokeStyle = character.accent; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy - 168); ctx.lineTo(cx, cy - 216); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(cx, cy - 228, 16, 0, Math.PI * 2); ctx.fill();
  }

  // Body and belly
  ctx.fillStyle = character.body;
  ctx.beginPath(); ctx.ellipse(cx, cy, 118, 132, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = character.belly;
  ctx.beginPath(); ctx.ellipse(cx, cy + 48, 72, 76, 0, 0, Math.PI * 2); ctx.fill();

  // Arms: one waving up (signing), one down
  ctx.strokeStyle = character.body; ctx.lineCap = 'round'; ctx.lineWidth = 34;
  ctx.beginPath(); ctx.moveTo(cx - 100, cy + 10); ctx.lineTo(cx - 168, cy + 78); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 100, cy - 6); ctx.lineTo(cx + 172, cy - 118); ctx.stroke();
  // Signing hand
  ctx.fillStyle = '#fcd9b8';
  ctx.beginPath(); ctx.arc(cx + 182, cy - 132, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fcd9b8'; ctx.lineWidth = 13;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + 182 + i * 18, cy - 158);
    ctx.lineTo(cx + 182 + i * 24, cy - 196);
    ctx.stroke();
  }
  ctx.fillStyle = '#fcd9b8';
  ctx.beginPath(); ctx.arc(cx - 176, cy + 88, 28, 0, Math.PI * 2); ctx.fill();

  // Face
  ctx.fillStyle = '#1e293b';
  ctx.beginPath(); ctx.arc(cx - 40, cy - 66, 13, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 40, cy - 66, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(cx - 36, cy - 70, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 44, cy - 70, 4, 0, Math.PI * 2); ctx.fill();
  if (characterId === 'owl') {
    ctx.fillStyle = character.accent;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy - 42); ctx.lineTo(cx + 16, cy - 42); ctx.lineTo(cx, cy - 18);
    ctx.closePath(); ctx.fill();
  } else if (characterId === 'fox') {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.ellipse(cx, cy - 34, 15, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(cx, cy - 26, 34, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else {
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(cx, cy - 44, 42, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
  // Rosy cheeks
  ctx.fillStyle = 'rgba(244,114,182,0.65)';
  ctx.beginPath(); ctx.arc(cx - 74, cy - 30, 17, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 74, cy - 30, 17, 0, Math.PI * 2); ctx.fill();

  // Speech bubble with the sign word
  const word = lang === 'es' ? sign.es : sign.en;
  ctx.font = 'black 64px sans-serif';
  const textWidth = ctx.measureText(word).width;
  const bubbleW = textWidth + 72;
  const bubbleX = Math.min(W - bubbleW - 24, cx + 120);
  const bubbleY = H * 0.06;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(bubbleX, bubbleY, bubbleW, 104, 36);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bubbleX + 40, bubbleY + 100);
  ctx.lineTo(cx + 176, cy - 176);
  ctx.lineTo(bubbleX + 96, bubbleY + 100);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0369a1';
  ctx.textAlign = 'center';
  ctx.fillText(word, bubbleX + bubbleW / 2, bubbleY + 72);
  ctx.textAlign = 'left';

  // Footer strip
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillRect(0, H - 64, W, 64);
  ctx.fillStyle = '#0369a1';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Luminous Hand · Learn it. Say it. Sign it. Live it.', W / 2, H - 22);
  ctx.textAlign = 'left';
}

export default function CartoonGenerator({ lang, sound, vibration, contrast, speechRate, announce }: Props) {
  const [characterId, setCharacterId] = useState<CharacterId>('sunny');
  const [sceneId, setSceneId] = useState<SceneId>('park');
  const [signId, setSignId] = useState<SignId>('hello');
  const [made, setMade] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const character = CHARACTERS.find((c) => c.id === characterId) ?? CHARACTERS[0];
  const scene = SCENES.find((s) => s.id === sceneId) ?? SCENES[0];
  const sign = SIGNS.find((s) => s.id === signId) ?? SIGNS[0];

  const description = lang === 'es'
    ? `Tu caricatura: ${character.es} ${scene.es} signando ${sign.es}. Para signar: ${sign.stepsEs}.`
    : `Your cartoon: ${character.en} ${scene.en} signing ${sign.en}. To sign it: ${sign.stepsEn}.`;

  useEffect(() => {
    if (canvasRef.current) drawCartoon(canvasRef.current, characterId, sceneId, signId, lang);
  }, [characterId, sceneId, signId, lang]);

  const say = (line: string) => {
    announce(line);
    if (vibration && 'vibrate' in navigator) navigator.vibrate([80, 60, 80]);
    if (sound) speakWarm(line, lang, speechRate);
  };

  const makeCartoon = () => {
    setMade(true);
    if (canvasRef.current) drawCartoon(canvasRef.current, characterId, sceneId, signId, lang);
    say(description);
  };

  const surprise = () => {
    const pick = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];
    setCharacterId(pick(CHARACTERS).id);
    setSceneId(pick(SCENES).id);
    setSignId(pick(SIGNS).id);
    setMade(true);
    say(lang === 'es' ? '¡Sorpresa! Mira tu nueva caricatura.' : 'Surprise! Look at your new cartoon.');
  };

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `luminous-hand-cartoon-${characterId}-${signId}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    say(lang === 'es' ? 'Caricatura guardada como imagen.' : 'Cartoon saved as a picture.');
  };

  const pickButton = (selected: boolean) =>
    `min-h-20 rounded-[1.75rem] border-4 px-5 py-3 text-xl font-black shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 ${
      contrast
        ? selected ? 'border-yellow-300 bg-yellow-300 text-black' : 'border-yellow-300 bg-black text-yellow-200'
        : selected ? 'border-sky-600 bg-sky-500 text-white ring-4 ring-sky-300' : 'border-sky-200 bg-sky-50 text-slate-950'
    }`;

  return (
    <section id="cartoon" aria-label={lang === 'es' ? 'Creador de caricaturas' : 'Cartoon generator'} className={`mt-5 rounded-[2rem] border-4 p-5 shadow-xl ${contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-white bg-white/95 text-slate-950'}`}>
      <h2 className="flex items-center gap-2 text-3xl font-black">
        <Palette aria-hidden="true" className="h-9 w-9 text-pink-500" />
        {lang === 'es' ? 'Creador de Caricaturas' : 'Cartoon Generator'}
      </h2>
      <p className="mt-2 text-xl font-bold">
        {lang === 'es'
          ? 'Elige un personaje, un lugar y una seña. Sunny dibuja tu caricatura aquí mismo — sin cuentas y nada sale de tu dispositivo.'
          : 'Pick a character, a place, and a sign. Sunny draws your cartoon right here — no accounts, and nothing leaves your device.'}
      </p>

      <h3 className="mt-5 text-2xl font-black">{lang === 'es' ? '1. Elige tu personaje' : '1. Pick your character'}</h3>
      <div className="mt-3 flex flex-wrap gap-3" role="group" aria-label={lang === 'es' ? 'Personaje' : 'Character'}>
        {CHARACTERS.map((c) => (
          <button key={c.id} type="button" aria-pressed={characterId === c.id} onClick={() => { setCharacterId(c.id); say(lang === 'es' ? c.es : c.en); }} className={pickButton(characterId === c.id)}>
            {lang === 'es' ? c.es : c.en}
          </button>
        ))}
      </div>

      <h3 className="mt-5 text-2xl font-black">{lang === 'es' ? '2. Elige el lugar' : '2. Pick the place'}</h3>
      <div className="mt-3 flex flex-wrap gap-3" role="group" aria-label={lang === 'es' ? 'Lugar' : 'Place'}>
        {SCENES.map((s) => (
          <button key={s.id} type="button" aria-pressed={sceneId === s.id} onClick={() => { setSceneId(s.id); say(lang === 'es' ? s.es : s.en); }} className={pickButton(sceneId === s.id)}>
            {lang === 'es' ? s.es : s.en}
          </button>
        ))}
      </div>

      <h3 className="mt-5 text-2xl font-black">{lang === 'es' ? '3. Elige la seña' : '3. Pick the sign'}</h3>
      <div className="mt-3 flex flex-wrap gap-3" role="group" aria-label={lang === 'es' ? 'Seña' : 'Sign'}>
        {SIGNS.map((s) => (
          <button key={s.id} type="button" aria-pressed={signId === s.id} onClick={() => { setSignId(s.id); say(`${lang === 'es' ? s.es : s.en}. ${lang === 'es' ? s.stepsEs : s.stepsEn}.`); }} className={pickButton(signId === s.id)}>
            {lang === 'es' ? s.es : s.en}
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={makeCartoon} className="min-h-20 flex-1 rounded-full bg-pink-500 px-8 py-4 text-2xl font-black text-white shadow-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">
          <Wand2 aria-hidden="true" className="mr-2 inline h-8 w-8" />
          {lang === 'es' ? '¡Dibuja mi caricatura!' : 'Draw my cartoon!'}
        </button>
        <button type="button" onClick={surprise} className="min-h-20 rounded-full bg-violet-500 px-8 py-4 text-2xl font-black text-white shadow-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">
          <Sparkles aria-hidden="true" className="mr-2 inline h-8 w-8" />
          {lang === 'es' ? 'Sorpréndeme' : 'Surprise me'}
        </button>
      </div>

      <figure className="mt-5">
        <canvas
          ref={canvasRef}
          width={960}
          height={720}
          role="img"
          aria-label={description}
          className="w-full rounded-[2rem] border-4 border-sky-200 shadow-lg"
        />
        <figcaption aria-live="polite" className="mt-3 text-xl font-bold">{made ? description : (lang === 'es' ? 'Toca «¡Dibuja mi caricatura!» para escuchar la descripción.' : 'Tap “Draw my cartoon!” to hear the description.')}</figcaption>
      </figure>

      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => say(description)} className="min-h-16 rounded-full bg-amber-400 px-6 py-3 text-lg font-black text-slate-950 shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-500">
          <Volume2 aria-hidden="true" className="mr-2 inline h-6 w-6" />
          {lang === 'es' ? 'Escuchar la descripción' : 'Hear the description'}
        </button>
        <button type="button" onClick={download} className="min-h-16 rounded-full bg-emerald-500 px-6 py-3 text-lg font-black text-white shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">
          <Download aria-hidden="true" className="mr-2 inline h-6 w-6" />
          {lang === 'es' ? 'Guardar mi caricatura' : 'Save my cartoon'}
        </button>
      </div>
    </section>
  );
}
