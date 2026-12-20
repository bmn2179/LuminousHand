/**
 * Luminous Hand V2.0
 * Accessible ASL learning studio for blind, low-vision, and DeafBlind learners.
 * Zero ads, zero tracking, zero PII collection. Camera frames stay on-device.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  Check,
  Eye,
  Gamepad2,
  Hand,
  Languages,
  Palette,
  PartyPopper,
  Play,
  Puzzle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Type,
  Upload,
  Volume2,
} from 'lucide-react';
import { speakWarm } from './utils/voice';
import { playBraillePattern, playBrailleDot } from './utils/sound';
import KidGuide from './components/KidGuide';
import CartoonGenerator from './components/CartoonGenerator';
import CartoonTeacher from './components/CartoonTeacher';
import Storybook from './components/Storybook';
import SunnyAgent, { type SunnyAction } from './components/SunnyAgent';

type Lang = 'en' | 'es';
type TierId = 'explorers' | 'builders' | 'creators';
type Category = 'letters' | 'numbers' | 'colors';

interface SignItem {
  id: string;
  category: Category;
  label: string;
  labelEs: string;
  glyph: string;
  phonetic: string;
  phoneticEs: string;
  handshape: string;
  handshapeEs: string;
  colorHex?: string;
  word?: string;
  wordEs?: string;
  sentence?: string;
  sentenceEs?: string;
}

interface Tier {
  id: TierId;
  name: string;
  nameEs: string;
  ages: string;
  targetPx: number;
  tolerance: number;
  speechRate: number;
  letters: number;
  numbers: number;
  colors: number;
}

const TIERS: Tier[] = [
  { id: 'explorers', name: 'Explorers', nameEs: 'Exploradores', ages: '2–3', targetPx: 64, tolerance: 24, speechRate: 0.85, letters: 6, numbers: 5, colors: 4 },
  { id: 'builders', name: 'Builders', nameEs: 'Constructores', ages: '4–5', targetPx: 48, tolerance: 16, speechRate: 0.95, letters: 13, numbers: 10, colors: 6 },
  { id: 'creators', name: 'Creators', nameEs: 'Creadores', ages: '6–8+', targetPx: 44, tolerance: 8, speechRate: 1, letters: 26, numbers: 20, colors: 8 },
];

const LETTER_HANDSHAPES: Record<string, [string, string]> = {
  A: ['Make a fist with your thumb resting up along the side.', 'Haz un puño con el pulgar hacia arriba al lado.'],
  B: ['Hold four fingers straight up together, thumb tucked across your palm.', 'Mantén cuatro dedos rectos hacia arriba, con el pulgar cruzado en la palma.'],
  C: ['Curve your hand like the letter C, thumb below and fingers above.', 'Curva la mano como la letra C, pulgar abajo y dedos arriba.'],
  D: ['Point your index finger up and touch your thumb to your middle finger.', 'Apunta el índice hacia arriba y toca el dedo medio con el pulgar.'],
  E: ['Curl your fingers down tight with your thumb tucked across them.', 'Dobla los dedos bien cerrados con el pulgar cruzado sobre ellos.'],
  F: ['Touch index finger to thumb in a circle; keep the other three fingers up.', 'Toca el índice con el pulgar en círculo; deja los otros tres dedos arriba.'],
  G: ['Point your index finger sideways, thumb close beside it.', 'Apunta el índice de lado, con el pulgar cerca.'],
  H: ['Point index and middle fingers sideways together.', 'Apunta el índice y el dedo medio de lado, juntos.'],
  I: ['Raise only your pinky finger, other fingers folded.', 'Levanta solo el meñique, con los demás dedos doblados.'],
  J: ['Raise your pinky and draw the letter J in the air.', 'Levanta el meñique y dibuja la letra J en el aire.'],
  K: ['Raise index and middle fingers; place your thumb between them.', 'Levanta índice y dedo medio; coloca el pulgar entre ellos.'],
  L: ['Raise your thumb and index finger to make an L shape.', 'Levanta pulgar e índice para formar una L.'],
  M: ['Fold three fingers down over your thumb.', 'Dobla tres dedos sobre el pulgar.'],
  N: ['Fold two fingers down over your thumb.', 'Dobla dos dedos sobre el pulgar.'],
  O: ['Curve all fingers to touch your thumb, making an O.', 'Curva todos los dedos hasta tocar el pulgar, formando una O.'],
  P: ['Make a K handshape and point it downward.', 'Haz la forma de la K y apúntala hacia abajo.'],
  Q: ['Make a G handshape and point it downward.', 'Haz la forma de la G y apúntala hacia abajo.'],
  R: ['Cross your index and middle fingers, both pointing up.', 'Cruza índice y dedo medio, ambos hacia arriba.'],
  S: ['Make a fist with your thumb across the front of your fingers.', 'Haz un puño con el pulgar cruzado al frente de los dedos.'],
  T: ['Make a fist with your thumb poking up between index and middle fingers.', 'Haz un puño con el pulgar asomando entre índice y dedo medio.'],
  U: ['Raise index and middle fingers together, touching.', 'Levanta índice y dedo medio juntos, tocándose.'],
  V: ['Raise index and middle fingers apart in a V.', 'Levanta índice y dedo medio separados en V.'],
  W: ['Raise index, middle, and ring fingers spread apart.', 'Levanta índice, dedo medio y anular separados.'],
  X: ['Hook your index finger like a small claw.', 'Dobla el índice como una pequeña garra.'],
  Y: ['Stretch your thumb and pinky out, middle fingers folded.', 'Estira pulgar y meñique, con los dedos del medio doblados.'],
  Z: ['Point your index finger and draw the letter Z.', 'Apunta el índice y dibuja la letra Z.'],
};

const NUMBER_WORDS: Array<[string, string, string, string]> = [
  // label, spanish, handshape en, handshape es
  ['1', 'uno', 'Point your index finger straight up.', 'Apunta el índice recto hacia arriba.'],
  ['2', 'dos', 'Raise index and middle fingers in a V.', 'Levanta índice y dedo medio en V.'],
  ['3', 'tres', 'Raise thumb, index, and middle fingers.', 'Levanta pulgar, índice y dedo medio.'],
  ['4', 'cuatro', 'Raise four fingers, thumb tucked in.', 'Levanta cuatro dedos, pulgar guardado.'],
  ['5', 'cinco', 'Open your whole hand, all five fingers spread.', 'Abre toda la mano, los cinco dedos separados.'],
  ['6', 'seis', 'Touch your thumb tip to your pinky tip.', 'Toca la punta del pulgar con la del meñique.'],
  ['7', 'siete', 'Touch your thumb tip to your ring finger tip.', 'Toca la punta del pulgar con la del anular.'],
  ['8', 'ocho', 'Touch your thumb tip to your middle finger tip.', 'Toca la punta del pulgar con la del dedo medio.'],
  ['9', 'nueve', 'Touch your thumb tip to your index finger tip.', 'Toca la punta del pulgar con la del índice.'],
  ['10', 'diez', 'Raise your thumb up and give it a small shake.', 'Levanta el pulgar y muévelo un poco.'],
  ['11', 'once', 'Flick index and middle fingers up twice.', 'Sube índice y dedo medio dos veces con un movimiento rápido.'],
  ['12', 'doce', 'Rub your thumb across your fingertips.', 'Frota el pulgar sobre las puntas de los dedos.'],
  ['13', 'trece', 'Flick thumb and middle finger up together.', 'Sube pulgar y dedo medio juntos con un movimiento rápido.'],
  ['14', 'catorce', 'Raise four fingers, then fold them down once.', 'Levanta cuatro dedos y dóblalos una vez.'],
  ['15', 'quince', 'Open your hand, then fold the fingers down once.', 'Abre la mano y dobla los dedos una vez.'],
  ['16', 'dieciséis', 'Touch thumb to pinky and twist your wrist.', 'Toca pulgar con meñique y gira la muñeca.'],
  ['17', 'diecisiete', 'Touch thumb to ring finger and twist your wrist.', 'Toca pulgar con anular y gira la muñeca.'],
  ['18', 'dieciocho', 'Touch thumb to middle finger and twist your wrist.', 'Toca pulgar con dedo medio y gira la muñeca.'],
  ['19', 'diecinueve', 'Touch thumb to index finger and twist your wrist.', 'Toca pulgar con índice y gira la muñeca.'],
  ['20', 'veinte', 'Pinch thumb and index finger together twice.', 'Junta pulgar e índice dos veces como una pinza.'],
];

const COLORS: Array<[string, string, string, string, string]> = [
  // label, spanish, hex, handshape en, handshape es
  ['Red', 'Rojo', '#ef4444', 'Brush your index finger down across your lips.', 'Desliza el índice hacia abajo sobre tus labios.'],
  ['Blue', 'Azul', '#3b82f6', 'Make a B handshape and twist it side to side.', 'Haz la forma de la B y gírala de lado a lado.'],
  ['Yellow', 'Amarillo', '#facc15', 'Make a Y handshape and shake it gently.', 'Haz la forma de la Y y muévela suavemente.'],
  ['Green', 'Verde', '#22c55e', 'Make a G handshape and shake it gently.', 'Haz la forma de la G y muévela suavemente.'],
  ['Orange', 'Naranja', '#fb923c', 'Squeeze an open hand closed at your chin, like squeezing fruit.', 'Cierra la mano abierta junto a tu barbilla, como exprimiendo fruta.'],
  ['Purple', 'Morado', '#a855f7', 'Make a P handshape and shake it gently.', 'Haz la forma de la P y muévela suavemente.'],
  ['Pink', 'Rosa', '#ec4899', 'Brush your middle finger down across your chin.', 'Desliza el dedo medio hacia abajo sobre tu barbilla.'],
  ['Teal', 'Verde azulado', '#14b8a6', 'Fingerspell T-E-A-L, the blue-green color.', 'Deletrea T-E-A-L, el color verde azulado.'],
];

const LETTER_PHONETICS: Record<string, [string, string]> = {
  A: ['ay', 'a'], B: ['bee', 'be'], C: ['see', 'ce'], D: ['dee', 'de'], E: ['ee', 'e'], F: ['ef', 'efe'],
  G: ['jee', 'ge'], H: ['aitch', 'hache'], I: ['eye', 'i'], J: ['jay', 'jota'], K: ['kay', 'ka'],
  L: ['el', 'ele'], M: ['em', 'eme'], N: ['en', 'ene'], O: ['oh', 'o'], P: ['pee', 'pe'],
  Q: ['cue', 'cu'], R: ['ar', 'erre'], S: ['es', 'ese'], T: ['tee', 'te'], U: ['you', 'u'],
  V: ['vee', 'uve'], W: ['double-you', 'doble uve'], X: ['ex', 'equis'], Y: ['why', 'ye'], Z: ['zee', 'zeta'],
};

const LETTER_WORDS: Record<string, [string, string]> = {
  A: ['Apple', 'Manzana'], B: ['Ball', 'Pelota'], C: ['Cat', 'Gato'], D: ['Dog', 'Perro'], E: ['Egg', 'Huevo'],
  F: ['Fish', 'Pez'], G: ['Goat', 'Cabra'], H: ['Hat', 'Sombrero'], I: ['Ice', 'Hielo'], J: ['Juice', 'Jugo'],
  K: ['Kite', 'Cometa'], L: ['Lion', 'León'], M: ['Moon', 'Luna'], N: ['Nose', 'Nariz'], O: ['Orange', 'Naranja'],
  P: ['Pig', 'Cerdo'], Q: ['Queen', 'Reina'], R: ['Rain', 'Lluvia'], S: ['Sun', 'Sol'], T: ['Tree', 'Árbol'],
  U: ['Umbrella', 'Paraguas'], V: ['Van', 'Camioneta'], W: ['Water', 'Agua'], X: ['Fox', 'Zorro'], Y: ['Yo-yo', 'Yoyo'], Z: ['Zebra', 'Cebra'],
};

const COLOR_SENTENCES: Record<string, [string, string]> = {
  Red: ['The crunchy apple is bright red.', 'La manzana crujiente es roja brillante.'],
  Blue: ['The sky is bright blue today.', 'El cielo está azul brillante hoy.'],
  Yellow: ['The sun is warm and yellow.', 'El sol es cálido y amarillo.'],
  Green: ['The grass is soft and green.', 'El césped es suave y verde.'],
  Orange: ['The orange is round and sweet.', 'La naranja es redonda y dulce.'],
  Purple: ['The grapes are purple and juicy.', 'Las uvas son moradas y jugosas.'],
  Pink: ['The flower is soft pink.', 'La flor es rosa suave.'],
  Teal: ['The ocean wave is teal.', 'La ola del océano es verde azulada.'],
};

const SIGNS: SignItem[] = [
  ...Object.keys(LETTER_HANDSHAPES).map((letter) => ({
    id: `letter-${letter}`,
    category: 'letters' as Category,
    label: letter,
    labelEs: letter,
    glyph: letter,
    phonetic: LETTER_PHONETICS[letter][0],
    phoneticEs: LETTER_PHONETICS[letter][1],
    handshape: LETTER_HANDSHAPES[letter][0],
    handshapeEs: LETTER_HANDSHAPES[letter][1],
    word: LETTER_WORDS[letter][0],
    wordEs: LETTER_WORDS[letter][1],
  })),
  ...NUMBER_WORDS.map(([label, es, en, esShape]) => ({
    id: `number-${label}`,
    category: 'numbers' as Category,
    label,
    labelEs: label,
    glyph: label,
    phonetic: ['one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'][Number(label) - 1],
    phoneticEs: es,
    handshape: en,
    handshapeEs: esShape,
  })),
  ...COLORS.map(([label, es, hex, en, esShape]) => ({
    id: `color-${label.toLowerCase()}`,
    category: 'colors' as Category,
    label,
    labelEs: es,
    glyph: label,
    phonetic: label.toLowerCase(),
    phoneticEs: es.toLowerCase(),
    handshape: en,
    handshapeEs: esShape,
    colorHex: hex,
    sentence: COLOR_SENTENCES[label][0],
    sentenceEs: COLOR_SENTENCES[label][1],
  })),
];

const BRAILLE_DOTS: Record<string, number[]> = {
  a: [1], b: [1, 2], c: [1, 4], d: [1, 4, 5], e: [1, 5], f: [1, 2, 4], g: [1, 2, 4, 5],
  h: [1, 2, 5], i: [2, 4], j: [2, 4, 5], k: [1, 3], l: [1, 2, 3], m: [1, 3, 4],
  n: [1, 3, 4, 5], o: [1, 3, 5], p: [1, 2, 3, 4], q: [1, 2, 3, 4, 5], r: [1, 2, 3, 5],
  s: [2, 3, 4], t: [2, 3, 4, 5], u: [1, 3, 6], v: [1, 2, 3, 6], w: [2, 4, 5, 6],
  x: [1, 3, 4, 6], y: [1, 3, 4, 5, 6], z: [1, 3, 5, 6],
};
const NUMBER_SIGN = [3, 4, 5, 6];
const DIGIT_TO_LETTER: Record<string, string> = { '1': 'a', '2': 'b', '3': 'c', '4': 'd', '5': 'e', '6': 'f', '7': 'g', '8': 'h', '9': 'i', '0': 'j' };

function brailleCellsFor(sign: SignItem): Array<{ dots: number[]; label: string }> {
  if (sign.category === 'numbers') {
    return [
      { dots: NUMBER_SIGN, label: 'number sign' },
      ...sign.label.split('').map((d) => ({ dots: BRAILLE_DOTS[DIGIT_TO_LETTER[d]] ?? [], label: d })),
    ];
  }
  return sign.label.toLowerCase().replace(/[^a-z]/g, '').split('').map((ch) => ({ dots: BRAILLE_DOTS[ch] ?? [], label: ch.toUpperCase() }));
}

function brailleChar(dots: number[]): string {
  const bits: Record<number, number> = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16, 6: 32 };
  return String.fromCharCode(0x2800 + dots.reduce((sum, d) => sum + (bits[d] ?? 0), 0));
}

function brailleText(sign: SignItem): string {
  return brailleCellsFor(sign).map((c) => brailleChar(c.dots)).join('');
}

const STR = {
  en: {
    tagline: 'Little hands. Bright futures.',
    motto: 'Learn it. Say it. Sign it. Live it.',
    intro: 'Learn ASL signs with sound, touch, tracing, and a practice mirror — built for blind, low-vision, and DeafBlind learners, and fun for everyone.',
    privacy: 'No ads. No tracking. No accounts. Camera frames never leave this device.',
    chooseTier: 'Choose a tier',
    signs: 'Signs',
    letters: 'Letters',
    numbers: 'Numbers',
    colors: 'Colors',
    hearSign: 'Hear the sign',
    hearSteps: 'Hear the steps',
    braille: 'Braille',
    hearFeel: 'Hear & feel the Braille',
    brailleHint: 'Touch a cell, or slide your finger across it: raised dots sing, empty spots tick.',
    trace: 'Trace it',
    traceHint: 'Draw over the shape. Sound pans left–right and rises as you move up.',
    clear: 'Clear',
    mirror: 'Practice mirror',
    startCamera: 'Start camera',
    stopCamera: 'Stop camera',
    uploadVideo: 'Upload a practice video',
    mirrorHint: 'Your camera stays on this device. Nothing is recorded or sent.',
    games: 'Games',
    popCount: 'Pop-and-Count',
    popHint: 'Pop the right number of bubbles.',
    hearInstructions: 'Hear instructions',
    hearOptions: 'Hear the options',
    option: 'Option',
    apple: 'Apple',
    firstGroup: 'first group',
    secondGroup: 'second group',
    check: 'Check',
    newRound: 'New round',
    signMatch: 'Sign Match',
    matchHint: 'Which handshape matches the sign?',
    addition: 'Count the Apples',
    additionHint: 'Tap each apple to count aloud, then pick the total.',
    quiz: 'Recall quiz',
    quizHint: 'Listen, then choose the sign.',
    dashboard: 'Caregiver dashboard',
    gateHint: 'Press and hold the button to open the caregiver dashboard.',
    holdOpen: 'Hold to open',
    profiles: 'Learner profiles (this session only)',
    addProfile: 'Add profile',
    progress: 'Progress',
    plans: 'Plans',
    signIndex: 'ASL & Braille sign index',
    flashcards: 'Flashcards',
    completed: 'completed',
    great: 'Great work!',
    tryAgain: 'Try again — you can do it.',
    traceDone: 'Tracing complete. Great work!',
    dot: 'dot',
    raised: 'raised',
    empty: 'empty',
    access: 'Access',
    contrast: 'High contrast',
    largeText: 'Large text',
    sound: 'Sound',
    vibration: 'Vibration',
    brailleSounds: 'Braille sounds',
    language: 'Español',
    wordExample: 'Word example',
    countingBasket: 'Musical Counting Basket',
    basketHint: 'Tap to add stars and count aloud.',
    tapAddStar: 'Tap to add a star',
    resetBasket: 'Reset basket',
    testSweep: 'Test spatial sweep',
    testHaptic: 'Test haptic pulse',
    reducedMotion: 'Reduced motion',
    assistiveTech: 'Assistive technology',
    assistiveHint: 'Extra tools for screen readers, keyboards, switches, voice guidance, text steps, and bigger tap targets.',
    screenReader: 'Screen reader announcements',
    voiceGuidance: 'Voice guidance',
    focusGuide: 'Focus guide',
    bigTargets: 'Bigger tap targets',
    textSteps: 'Text steps',
    previousSign: 'Previous sign',
    nextSign: 'Next sign',
    skipAccess: 'Skip to access settings',
    skipGames: 'Skip to games',
    skipDashboard: 'Skip to caregiver dashboard',
    assistiveReady: 'Assistive technology is ready.',
    on: 'on',
    off: 'off',
    printFlashcards: 'Print flashcards',
    stars: 'stars',
    speed: 'Speed',
    slow: 'Slow',
    normal: 'Normal',
    steps: (s: SignItem) => `Sign for ${s.label}. Say it: ${s.phonetic}.${s.word ? ` ${s.label} is for ${s.word}.` : ''}${s.sentence ? ` ${s.sentence}` : ''} ${s.handshape} Hold the shape, relax your shoulders, and check your thumb and fingers once more.`,
  },
  es: {
    tagline: 'Manitas pequeñas. Futuros brillantes.',
    motto: 'Apréndelo. Dilo. Haz la seña. Vívelo.',
    intro: 'Aprende señas ASL con sonido, tacto, trazo y un espejo de práctica — creado para estudiantes ciegos, con baja visión y sordociegos, y divertido para todos.',
    privacy: 'Sin anuncios. Sin rastreo. Sin cuentas. La cámara nunca sale de este dispositivo.',
    chooseTier: 'Elige un nivel',
    signs: 'Señas',
    letters: 'Letras',
    numbers: 'Números',
    colors: 'Colores',
    hearSign: 'Escuchar la seña',
    hearSteps: 'Escuchar los pasos',
    braille: 'Braille',
    hearFeel: 'Escuchar y sentir el Braille',
    brailleHint: 'Toca una celda o desliza el dedo: los puntos elevados cantan, los espacios vacíos hacen tic.',
    trace: 'Trazar',
    traceHint: 'Dibuja sobre la forma. El sonido se mueve de izquierda a derecha y sube al moverte hacia arriba.',
    clear: 'Borrar',
    mirror: 'Espejo de práctica',
    startCamera: 'Iniciar cámara',
    stopCamera: 'Detener cámara',
    uploadVideo: 'Subir un video de práctica',
    mirrorHint: 'Tu cámara se queda en este dispositivo. Nada se graba ni se envía.',
    games: 'Juegos',
    popCount: 'Explota y cuenta',
    popHint: 'Explota el número correcto de burbujas.',
    hearInstructions: 'Escuchar instrucciones',
    hearOptions: 'Escuchar las opciones',
    option: 'Opción',
    apple: 'Manzana',
    firstGroup: 'primer grupo',
    secondGroup: 'segundo grupo',
    check: 'Comprobar',
    newRound: 'Nueva ronda',
    signMatch: 'Combina la seña',
    matchHint: '¿Qué forma de mano coincide con la seña?',
    addition: 'Cuenta las manzanas',
    additionHint: 'Toca cada manzana para contar en voz alta y elige el total.',
    quiz: 'Quiz de memoria',
    quizHint: 'Escucha y elige la seña.',
    dashboard: 'Panel del cuidador',
    gateHint: 'Mantén presionado el botón para abrir el panel del cuidador.',
    holdOpen: 'Mantén para abrir',
    profiles: 'Perfiles (solo esta sesión)',
    addProfile: 'Agregar perfil',
    progress: 'Progreso',
    plans: 'Planes',
    signIndex: 'Índice ASL y Braille',
    flashcards: 'Tarjetas',
    completed: 'completado',
    great: '¡Buen trabajo!',
    tryAgain: 'Inténtalo otra vez — tú puedes.',
    traceDone: 'Trazo completo. ¡Buen trabajo!',
    dot: 'punto',
    raised: 'elevado',
    empty: 'vacío',
    access: 'Acceso',
    contrast: 'Contraste alto',
    largeText: 'Texto grande',
    sound: 'Sonido',
    vibration: 'Vibración',
    brailleSounds: 'Sonidos Braille',
    language: 'English',
    wordExample: 'Ejemplo de palabra',
    countingBasket: 'Canasta musical para contar',
    basketHint: 'Toca para agregar estrellas y contar en voz alta.',
    tapAddStar: 'Toca para agregar una estrella',
    resetBasket: 'Reiniciar canasta',
    testSweep: 'Probar barrido espacial',
    testHaptic: 'Probar pulso háptico',
    reducedMotion: 'Movimiento reducido',
    assistiveTech: 'Tecnología asistiva',
    assistiveHint: 'Herramientas extra para lectores de pantalla, teclados, interruptores, guía por voz, pasos en texto y botones más grandes.',
    screenReader: 'Anuncios para lector de pantalla',
    voiceGuidance: 'Guía por voz',
    focusGuide: 'Guía de foco',
    bigTargets: 'Botones más grandes',
    textSteps: 'Pasos en texto',
    previousSign: 'Seña anterior',
    nextSign: 'Seña siguiente',
    skipAccess: 'Saltar a ajustes de acceso',
    skipGames: 'Saltar a juegos',
    skipDashboard: 'Saltar al panel del cuidador',
    assistiveReady: 'La tecnología asistiva está lista.',
    on: 'activado',
    off: 'desactivado',
    printFlashcards: 'Imprimir tarjetas',
    stars: 'estrellas',
    speed: 'Velocidad',
    slow: 'Lento',
    normal: 'Normal',
    steps: (s: SignItem) => `Seña de ${s.labelEs}. Se dice: ${s.phoneticEs}.${s.wordEs ? ` ${s.labelEs} es de ${s.wordEs}.` : ''}${s.sentenceEs ? ` ${s.sentenceEs}` : ''} ${s.handshapeEs} Mantén la forma, relaja los hombros y revisa tu pulgar y dedos una vez más.`,
  },
};

type Strings = typeof STR.en;

interface Settings {
  contrast: boolean;
  largeText: boolean;
  sound: boolean;
  vibration: boolean;
  brailleSounds: boolean;
  reducedMotion: boolean;
  screenReader: boolean;
  voiceGuidance: boolean;
  focusGuide: boolean;
  bigTargets: boolean;
  textSteps: boolean;
}

function useAudio() {
  const ctxRef = useRef<AudioContext | null>(null);
  const ensure = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!ctxRef.current) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctxRef.current = new AC();
    }
    if (ctxRef.current.state === 'suspended') void ctxRef.current.resume();
    return ctxRef.current;
  }, []);
  const tone = useCallback((freq: number, opts?: { pan?: number; dur?: number; type?: OscillatorType; gain?: number }) => {
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts?.type ?? 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(opts?.gain ?? 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (opts?.dur ?? 0.18));
    if (opts?.pan !== undefined && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, opts.pan));
      osc.connect(gain).connect(panner).connect(ctx.destination);
    } else {
      osc.connect(gain).connect(ctx.destination);
    }
    osc.start();
    osc.stop(ctx.currentTime + (opts?.dur ?? 0.18));
  }, [ensure]);
  const pop = useCallback(() => {
    const ctx = ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Balloon-pop: short filtered noise burst + fast pitch-drop thump.
    const dur = 0.12;
    const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 2);
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(250, now + dur);
    filter.Q.value = 0.8;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.5, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    noise.connect(filter).connect(noiseGain).connect(ctx.destination);
    noise.start(now);
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(650, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.1);
    oscGain.gain.setValueAtTime(0.35, now);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(oscGain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }, [ensure]);
  return { tone, pop, ensure };
}

// Every section/game speaks through this one warm voice (utils/voice):
// distinct natural voice, consistent pitch/rate, queue cancelled so
// lines never overlap.
function speak(text: string, lang: Lang, rate: number) {
  speakWarm(text, lang, rate);
}

function say(text: string, lang: Lang, rate: number, settings: Settings) {
  if (settings.sound && settings.voiceGuidance) speak(text, lang, rate);
}

function buzz(pattern: number | number[], enabled: boolean) {
  if (!enabled || typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  try { navigator.vibrate(pattern); } catch { /* ignore */ }
}

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const DOT_NOTES: Record<number, number> = { 1: 523.25, 2: 587.33, 3: 659.25, 4: 783.99, 5: 880.0, 6: 1046.5 };

function BrailleCell({
  dots, label, settings, announce, t, lang, speechRate,
}: {
  dots: number[];
  label: string;
  settings: Settings;
  announce: (msg: string) => void;
  t: Strings;
  lang: Lang;
  speechRate: number;
}) {
  const lastDot = useRef<number>(0);
  const token = useRef(0);
  // Braille MUST be hearable (Belinda Dec 20). Explicit tap always plays
  // the whole pattern loud + then Sunny speaks — even if voice guidance
  // or sound toggles are off. Speech waits until notes finish.
  const speakAfter = (line: string, ms: number) => {
    const my = ++token.current;
    announce(line);
    window.setTimeout(() => { if (token.current === my) speakWarm(line, lang, speechRate); }, ms + 120);
  };
  const playCell = () => {
    const sorted = [...dots].sort((a, b) => a - b);
    const ms = playBraillePattern(sorted);
    buzz(sorted.length ? sorted.flatMap(() => [80, 120]).slice(0, -1) : 40, settings.vibration);
    const line = lang === 'es'
      ? `Braille ${label}. ${sorted.length} ${sorted.length === 1 ? 'punto levantado' : 'puntos levantados'}${sorted.length ? `: ${sorted.map((d) => `punto ${d}`).join(', ')}` : ''}.`
      : `Braille ${label}. ${sorted.length} raised ${sorted.length === 1 ? 'dot' : 'dots'}${sorted.length ? `: ${sorted.map((d) => `dot ${d}`).join(', ')}` : ''}.`;
    speakAfter(line, ms);
  };
  const playDot = (dot: number) => {
    if (dot === lastDot.current) return;
    lastDot.current = dot;
    const raised = dots.includes(dot);
    const ms = playBrailleDot(dot, raised);
    buzz(raised ? [80, 60, 80] : 35, settings.vibration);
    const line = lang === 'es'
      ? `${label}: punto ${dot}, ${raised ? 'levantado' : 'vacío'}.`
      : `${label}: dot ${dot}, ${raised ? 'raised' : 'empty'}.`;
    speakAfter(line, ms);
  };
  const dotFromEvent = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const col = (e.clientX - rect.left) / rect.width < 0.5 ? 0 : 1;
    const row = Math.min(2, Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * 3)));
    return col === 0 ? row + 1 : row + 4;
  };
  return (
    <button
      type="button"
      aria-label={`Braille ${label}: ${dots.length ? dots.map((d) => `${t.dot} ${d}`).join(', ') : t.empty}. ${lang === 'es' ? 'Toca para escuchar los puntos' : 'Tap to hear the dots'}`}
      onPointerDown={(e) => { lastDot.current = dotFromEvent(e); playCell(); }}
      onPointerMove={(e) => { if (e.buttons > 0) playDot(dotFromEvent(e)); }}
      onPointerUp={() => { lastDot.current = 0; }}
      onPointerLeave={() => { lastDot.current = 0; }}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); playCell(); } }}
      className="touch-none rounded-2xl border-2 border-current bg-white/80 p-3 text-slate-900 shadow-sm focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400"
      style={{ minWidth: 88, minHeight: 112 }}
    >
      <span className="grid grid-cols-2 gap-2" aria-hidden="true">
        {[1, 4, 2, 5, 3, 6].map((dot) => (
          <span
            key={dot}
            className={`mx-auto block h-6 w-6 rounded-full border-2 ${dots.includes(dot) ? 'border-slate-900 bg-slate-900' : 'border-slate-300 bg-white'}`}
          />
        ))}
      </span>
      <span className="mt-2 block text-center text-sm font-bold">{label}</span>
      <span className="block text-center text-2xl" aria-hidden="true">{brailleChar(dots)}</span>
      <span className="block text-center text-xs font-black">{lang === 'es' ? '🔊 Toca y escucha' : '🔊 Tap & hear'}</span>
    </button>
  );
}

function TracingBoard({
  sign, tier, settings, tone, announce, onComplete, t,
}: {
  sign: SignItem;
  tier: Tier;
  settings: Settings;
  tone: (f: number, o?: { pan?: number; dur?: number; type?: OscillatorType; gain?: number }) => void;
  announce: (msg: string) => void;
  onComplete: (id: string) => void;
  t: Strings;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskRef = useRef<{ data: Uint8ClampedArray; size: number; cells: Set<string>; total: number } | null>(null);
  const drawing = useRef(false);
  const lastPos = useRef<{ x: number; y: number } | null>(null);
  const [coverage, setCoverage] = useState(0);
  const SIZE = 340;

  const buildMask = useCallback(() => {
    const off = document.createElement('canvas');
    off.width = SIZE; off.height = SIZE;
    const ctx = off.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#000';
    ctx.font = `900 ${sign.glyph.length > 2 ? 120 : 230}px Outfit, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sign.glyph, SIZE / 2, SIZE / 2 + 8);
    const img = ctx.getImageData(0, 0, SIZE, SIZE);
    const cells = new Set<string>();
    const cell = Math.max(10, tier.tolerance);
    for (let y = 0; y < SIZE; y += cell) {
      for (let x = 0; x < SIZE; x += cell) {
        const idx = (y * SIZE + x) * 4 + 3;
        if (img.data[idx] > 40) cells.add(`${Math.floor(x / cell)}:${Math.floor(y / cell)}`);
      }
    }
    maskRef.current = { data: img.data, size: SIZE, cells: new Set<string>(), total: Math.max(1, cells.size) };
    (maskRef.current as unknown as { targetCells: Set<string> }).targetCells = cells;
  }, [sign.glyph, tier.tolerance]);

  const drawGuide = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = settings.contrast ? '#111827' : '#fff7ed';
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.font = `900 ${sign.glyph.length > 2 ? 120 : 230}px Outfit, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = settings.contrast ? 'rgba(250,204,21,0.28)' : 'rgba(59,130,246,0.20)';
    ctx.fillText(sign.glyph, SIZE / 2, SIZE / 2 + 8);
    ctx.strokeStyle = settings.contrast ? '#facc15' : '#2563eb';
    ctx.lineWidth = 2;
    ctx.strokeText(sign.glyph, SIZE / 2, SIZE / 2 + 8);
  }, [settings.contrast, sign.glyph]);

  useEffect(() => {
    setCoverage(0);
    buildMask();
    drawGuide();
  }, [buildMask, drawGuide]);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * SIZE, y: ((e.clientY - rect.top) / rect.height) * SIZE };
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const mask = maskRef.current as unknown as { data: Uint8ClampedArray; cells: Set<string>; total: number; targetCells: Set<string> } | null;
    if (!canvas || !ctx || !mask) return;
    const p = pos(e);
    const last = lastPos.current ?? p;
    ctx.strokeStyle = settings.contrast ? '#facc15' : '#db2777';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    lastPos.current = p;
    const xi = Math.max(0, Math.min(SIZE - 1, Math.floor(p.x)));
    const yi = Math.max(0, Math.min(SIZE - 1, Math.floor(p.y)));
    const onPath = mask.data[(yi * SIZE + xi) * 4 + 3] > 40;
    if (settings.sound) {
      if (onPath) {
        const note = PENTATONIC[Math.min(PENTATONIC.length - 1, Math.floor((1 - p.y / SIZE) * PENTATONIC.length))];
        tone(note, { pan: (p.x / SIZE) * 2 - 1, dur: 0.12, gain: 0.06 });
      } else {
        tone(120, { pan: (p.x / SIZE) * 2 - 1, dur: 0.08, type: 'sawtooth', gain: 0.025 });
      }
    }
    if (onPath) {
      const cell = Math.max(10, tier.tolerance);
      const key = `${Math.floor(p.x / cell)}:${Math.floor(p.y / cell)}`;
      if (mask.targetCells.has(key)) mask.cells.add(key);
      const pct = Math.round((mask.cells.size / mask.total) * 100);
      setCoverage(pct);
      if (pct >= 62) {
        if (settings.sound) [523.25, 659.25, 783.99].forEach((f, i) => window.setTimeout(() => tone(f, { dur: 0.25, gain: 0.08 }), i * 90));
        buzz([40, 60, 40], settings.vibration);
        announce(t.traceDone);
        onComplete(sign.id);
      }
    }
  };

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={SIZE}
        height={SIZE}
        role="img"
        aria-label={`${t.trace}: ${sign.label}. ${t.traceHint}`}
        className="w-full max-w-[340px] touch-none rounded-3xl border-4 border-current shadow"
        onPointerDown={(e) => { drawing.current = true; lastPos.current = pos(e); handleMove(e); }}
        onPointerMove={handleMove}
        onPointerUp={() => { drawing.current = false; lastPos.current = null; }}
        onPointerLeave={() => { drawing.current = false; lastPos.current = null; }}
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <span aria-live="polite" className="font-bold">{coverage}%</span>
        <button type="button" className="rounded-full bg-slate-900 px-4 py-2 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" onClick={() => { setCoverage(0); buildMask(); drawGuide(); }}>
          <RotateCcw className="mr-1 inline h-4 w-4" aria-hidden="true" />{t.clear}
        </button>
      </div>
    </div>
  );
}

declare global {
  interface Window {
    Hands?: new (config: { locateFile: (file: string) => string }) => {
      setOptions: (o: Record<string, unknown>) => void;
      onResults: (cb: (results: { multiHandLandmarks?: Array<Array<{ x: number; y: number }>> }) => void) => void;
      send: (input: { image: HTMLVideoElement }) => Promise<void>;
      close?: () => void;
    };
  }
}

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],
  [9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17],
];

function PracticeMirror({ settings, announce, t }: { settings: Settings; announce: (m: string) => void; t: Strings }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const handsRef = useRef<InstanceType<NonNullable<Window['Hands']>> | null>(null);
  const objectUrlRef = useRef<string>('');
  const [cameraOn, setCameraOn] = useState(false);
  const [status, setStatus] = useState('');

  const stopAll = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = '';
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  }, []);

  useEffect(() => () => stopAll(), [stopAll]);

  const loadHands = useCallback(async () => {
    if (handsRef.current) return handsRef.current;
    if (!window.Hands) {
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/hands.js';
        script.crossOrigin = 'anonymous';
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('hands load failed'));
        document.head.appendChild(script);
      });
    }
    if (!window.Hands) throw new Error('Hands unavailable');
    const hands = new window.Hands({ locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}` });
    hands.setOptions({ maxNumHands: 2, modelComplexity: 0, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
    hands.onResults((results) => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (!canvas || !video) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 3;
      ctx.strokeStyle = settings.contrast ? '#facc15' : '#db2777';
      ctx.fillStyle = settings.contrast ? '#ffffff' : '#2563eb';
      (results.multiHandLandmarks ?? []).forEach((landmarks) => {
        HAND_CONNECTIONS.forEach(([a, b]) => {
          ctx.beginPath();
          ctx.moveTo(landmarks[a].x * canvas.width, landmarks[a].y * canvas.height);
          ctx.lineTo(landmarks[b].x * canvas.width, landmarks[b].y * canvas.height);
          ctx.stroke();
        });
        landmarks.forEach((lm) => {
          ctx.beginPath();
          ctx.arc(lm.x * canvas.width, lm.y * canvas.height, 4, 0, Math.PI * 2);
          ctx.fill();
        });
      });
    });
    handsRef.current = hands;
    return hands;
  }, [settings.contrast]);

  const runLoop = useCallback(async () => {
    try {
      const hands = await loadHands();
      const tick = async () => {
        const video = videoRef.current;
        if (video && video.readyState >= 2 && !video.paused && !video.ended) {
          try { await hands.send({ image: video }); } catch { /* keep preview running */ }
        }
        rafRef.current = requestAnimationFrame(() => { window.setTimeout(() => void tick(), 90); });
      };
      void tick();
    } catch {
      setStatus(t.mirrorHint);
    }
  }, [loadHands, t.mirrorHint]);

  const startCamera = async () => {
    try {
      stopAll();
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraOn(true);
      setStatus(t.mirrorHint);
      announce(t.mirrorHint);
      void runLoop();
    } catch {
      setStatus(t.mirrorHint);
      announce(t.mirrorHint);
    }
  };

  const onUpload = async (file: File | undefined) => {
    if (!file) return;
    stopAll();
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
      videoRef.current.src = url;
      videoRef.current.loop = true;
      await videoRef.current.play().catch(() => undefined);
    }
    setCameraOn(true);
    setStatus(t.mirrorHint);
    void runLoop();
  };

  return (
    <div>
      <div className="relative overflow-hidden rounded-3xl border-4 border-current bg-slate-900">
        <video ref={videoRef} playsInline muted className="aspect-[4/3] w-full -scale-x-100 object-cover" aria-label={t.mirror} />
        <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100" aria-hidden="true" />
      </div>
      <p className="mt-2 text-sm font-semibold" aria-live="polite">{status || t.mirrorHint}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        {!cameraOn ? (
          <button type="button" onClick={() => void startCamera()} className="rounded-full bg-pink-600 px-5 py-3 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">
            <Camera className="mr-2 inline h-5 w-5" aria-hidden="true" />{t.startCamera}
          </button>
        ) : (
          <button type="button" onClick={stopAll} className="rounded-full bg-slate-900 px-5 py-3 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">{t.stopCamera}</button>
        )}
        <label className="cursor-pointer rounded-full bg-blue-600 px-5 py-3 font-bold text-white focus-within:ring-4 focus-within:ring-amber-400">
          <Upload className="mr-2 inline h-5 w-5" aria-hidden="true" />{t.uploadVideo}
          <input type="file" accept="video/*" className="sr-only" onChange={(e) => void onUpload(e.target.files?.[0])} />
        </label>
      </div>
    </div>
  );
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function PopAndCount({ tier, lang, settings, tone, pop, announce, t }: { tier: Tier; lang: Lang; settings: Settings; tone: (f: number, o?: { dur?: number; gain?: number }) => void; pop: () => void; announce: (m: string) => void; t: Strings }) {
  const max = tier.numbers;
  const [target, setTarget] = useState(() => 1 + Math.floor(Math.random() * max));
  const [popped, setPopped] = useState<Set<number>>(new Set());
  const [message, setMessage] = useState('');
  const bubbles = useMemo(() => Array.from({ length: target + 4 }, (_, i) => i), [target]);
  const instructions = (n: number) => `${t.popCount}. ${t.popHint} ${n}.`;
  const reset = (speakIt = false) => { const next = 1 + Math.floor(Math.random() * max); setTarget(next); setPopped(new Set()); setMessage(''); if (speakIt) say(instructions(next), lang, tier.speechRate, settings); };
  useEffect(() => { reset(); }, [tier.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const check = () => {
    const ok = popped.size === target;
    setMessage(ok ? t.great : t.tryAgain);
    announce(ok ? t.great : t.tryAgain);
    if (settings.sound) tone(ok ? 783.99 : 220, { dur: 0.2, gain: 0.08 });
    buzz(ok ? [40, 60, 40] : 80, settings.vibration);
    say(ok ? `${t.great} ${target}` : `${t.tryAgain} ${popped.size} / ${target}`, lang, tier.speechRate, settings);
  };
  return (
    <div>
      <p className="font-bold">{t.popHint} <span className="text-2xl">{target}</span></p>
      <button type="button" className="mt-2 rounded-full bg-blue-600 px-4 py-2 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" onClick={() => say(instructions(target), lang, tier.speechRate, settings)}><Volume2 className="mr-1 inline h-4 w-4" aria-hidden="true" />{t.hearInstructions}</button>
      <div className="mt-3 flex flex-wrap gap-3">
        {bubbles.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={popped.has(n)}
            aria-label={`Bubble ${n + 1}`}
            onClick={() => {
              const adding = !popped.has(n);
              const nextCount = popped.size + (adding ? 1 : -1);
              setPopped((prev) => { const next = new Set(prev); if (next.has(n)) next.delete(n); else next.add(n); return next; });
              if (settings.sound) { if (adding) pop(); else tone(300, { dur: 0.08, gain: 0.06 }); }
              buzz(20, settings.vibration);
              say(String(nextCount), lang, tier.speechRate, settings);
              announce(`${nextCount} / ${target}`);
            }}
            className={`rounded-full border-4 font-black shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 ${popped.has(n) ? 'border-slate-900 bg-slate-900 text-white opacity-70' : 'border-sky-600 bg-sky-200 text-sky-950'}`}
            style={{ width: tier.targetPx, height: tier.targetPx }}
          >
            {popped.has(n) ? '✓' : '●'}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-2 font-bold">{popped.size} / {target} {message}</p>
      <div className="mt-3 flex gap-3">
        <button type="button" onClick={check} className="rounded-full bg-emerald-600 px-5 py-3 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">{t.check}</button>
        <button type="button" onClick={() => reset(true)} className="rounded-full bg-slate-900 px-5 py-3 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">{t.newRound}</button>
      </div>
    </div>
  );
}

function ChoiceGame({
  signs, lang, tier, mode, settings, tone, announce, t,
}: {
  signs: SignItem[];
  lang: Lang;
  tier: Tier;
  mode: 'match' | 'quiz';
  settings: Settings;
  tone: (f: number, o?: { dur?: number; gain?: number }) => void;
  announce: (m: string) => void;
  t: Strings;
}) {
  const [round, setRound] = useState(0);
  const [message, setMessage] = useState('');
  const prompt = useMemo(() => signs[Math.floor(Math.random() * signs.length)], [signs, round]);
  const options = useMemo(() => {
    if (!prompt) return [];
    const others = shuffle(signs.filter((s) => s.id !== prompt.id)).slice(0, 3);
    return shuffle([prompt, ...others]);
  }, [prompt, signs]);
  if (!prompt) return null;
  const label = (s: SignItem) => (lang === 'es' ? s.labelEs : s.label);
  const shape = (s: SignItem) => (lang === 'es' ? s.handshapeEs : s.handshape);
  const optionText = (s: SignItem, i: number) => `${t.option} ${i + 1}: ${mode === 'match' ? shape(s) : label(s)}`;
  const optionsSpeech = () => options.map((s, i) => optionText(s, i)).join(' ');
  const instructions = () => `${mode === 'match' ? `${t.signMatch}. ${t.matchHint} ${label(prompt)}.` : `${t.quiz}. ${t.quizHint} ${t.steps(prompt)}`} ${optionsSpeech()}`;
  useEffect(() => { if (round > 0) say(instructions(), lang, tier.speechRate, settings); }, [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const choose = (s: SignItem) => {
    const ok = s.id === prompt.id;
    setMessage(ok ? t.great : t.tryAgain);
    announce(ok ? t.great : t.tryAgain);
    if (settings.sound) tone(ok ? 783.99 : 220, { dur: 0.2, gain: 0.08 });
    buzz(ok ? [40, 60, 40] : 80, settings.vibration);
    say(ok ? `${t.great} ${label(prompt)}` : `${t.tryAgain} ${label(s)}`, lang, tier.speechRate, settings);
    if (ok) window.setTimeout(() => { setRound((r) => r + 1); setMessage(''); }, 1400);
  };
  return (
    <div>
      <p className="font-bold">{mode === 'match' ? t.matchHint : t.quizHint}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <span className="rounded-3xl bg-amber-300 px-5 py-3 text-3xl font-black text-slate-950" style={prompt.colorHex ? { backgroundColor: prompt.colorHex, color: '#fff' } : undefined}>{label(prompt)}</span>
        <button type="button" className="rounded-full bg-blue-600 px-4 py-2 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" onClick={() => say(instructions(), lang, tier.speechRate, settings)}>
          <Volume2 className="mr-1 inline h-4 w-4" aria-hidden="true" />{t.hearInstructions}
        </button>
        <button type="button" className="rounded-full bg-violet-600 px-4 py-2 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" onClick={() => say(optionsSpeech(), lang, tier.speechRate, settings)}>
          <Volume2 className="mr-1 inline h-4 w-4" aria-hidden="true" />{t.hearOptions}
        </button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2" role="group" aria-label={t.hearOptions}>
        {options.map((s, i) => (
          <div key={s.id} className="flex items-stretch gap-2">
            <button type="button" aria-label={optionText(s, i)} onFocus={() => say(optionText(s, i), lang, tier.speechRate, settings)} onClick={() => choose(s)} className="flex-1 rounded-3xl border-4 border-current bg-white/85 p-4 text-left font-semibold text-slate-900 shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" style={{ minHeight: tier.targetPx }}>
              <span aria-hidden="true"><strong>{t.option} {i + 1}:</strong> {mode === 'match' ? shape(s) : label(s)}</span>
            </button>
            <button type="button" aria-label={`${t.hearOptions}: ${optionText(s, i)}`} onClick={() => say(optionText(s, i), lang, tier.speechRate, settings)} className="rounded-3xl bg-blue-600 px-3 font-bold text-white shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
      <p aria-live="polite" className="mt-2 font-bold">{message}</p>
    </div>
  );
}

function AdditionPlay({ lang, tier, settings, tone, announce, t }: { lang: Lang; tier: Tier; settings: Settings; tone: (f: number, o?: { dur?: number; gain?: number }) => void; announce: (m: string) => void; t: Strings }) {
  const [round, setRound] = useState(0);
  const [message, setMessage] = useState('');
  const pair = useMemo(() => {
    const a = 1 + Math.floor(Math.random() * 9);
    const b = 1 + Math.floor(Math.random() * Math.min(9, 20 - a));
    return { a, b, sum: a + b };
  }, [round]);
  const options = useMemo(() => shuffle(Array.from(new Set([pair.sum, pair.sum + 1, Math.max(1, pair.sum - 1), pair.sum + 2])).slice(0, 4)), [pair]);
  const optionsSpeech = () => options.map((n, i) => `${t.option} ${i + 1}: ${n}`).join('. ');
  const instructions = () => `${t.addition}. ${t.additionHint} ${optionsSpeech()}.`;
  useEffect(() => { if (round > 0) say(instructions(), lang, tier.speechRate, settings); }, [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const apples = (n: number, group: string) => (
    <span className="flex max-w-[220px] flex-wrap gap-2" role="group" aria-label={group}>
      {Array.from({ length: n }, (_, i) => (
        <button key={i} type="button" aria-label={`${t.apple} ${i + 1}, ${group}`}
          onClick={() => { if (settings.sound) tone(392 + i * 40, { dur: 0.18, gain: 0.08 }); buzz(20, settings.vibration); say(String(i + 1), lang, tier.speechRate, settings); announce(`${t.apple} ${i + 1}, ${group}`); }}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-red-500 text-lg ring-2 ring-red-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">
          <span aria-hidden="true">🍎</span>
        </button>
      ))}
    </span>
  );
  const choose = (n: number) => {
    const ok = n === pair.sum;
    setMessage(ok ? t.great : t.tryAgain);
    announce(ok ? t.great : t.tryAgain);
    if (settings.sound) tone(ok ? 783.99 : 220, { dur: 0.2, gain: 0.08 });
    buzz(ok ? [40, 60, 40] : 80, settings.vibration);
    say(ok ? `${t.great} ${pair.a} + ${pair.b} = ${pair.sum}` : `${t.tryAgain} ${pair.a} + ${pair.b}`, lang, tier.speechRate, settings);
    if (ok) window.setTimeout(() => { setRound((r) => r + 1); setMessage(''); }, 1400);
  };
  return (
    <div>
      <p className="font-bold">{t.additionHint}</p>
      <button type="button" className="mt-2 rounded-full bg-blue-600 px-4 py-2 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" onClick={() => say(instructions(), lang, tier.speechRate, settings)}><Volume2 className="mr-1 inline h-4 w-4" aria-hidden="true" />{t.hearInstructions}</button>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-3xl font-black">
        {apples(pair.a, t.firstGroup)}<span aria-hidden="true">+</span>{apples(pair.b, t.secondGroup)}<span aria-hidden="true">= ?</span>
      </div>
      <button type="button" className="mt-3 rounded-full bg-violet-600 px-4 py-2 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" onClick={() => say(optionsSpeech(), lang, tier.speechRate, settings)}><Volume2 className="mr-1 inline h-4 w-4" aria-hidden="true" />{t.hearOptions}</button>
      <div className="mt-4 flex flex-wrap gap-3" role="group" aria-label={t.hearOptions}>
        {options.map((n, i) => (
          <button key={n} type="button" aria-label={`${t.option} ${i + 1}: ${n}`} onFocus={() => say(`${t.option} ${i + 1}: ${n}`, lang, tier.speechRate, settings)} onClick={() => choose(n)} className="rounded-3xl bg-violet-600 px-6 py-4 text-2xl font-black text-white shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" style={{ minWidth: tier.targetPx, minHeight: tier.targetPx }}><span aria-hidden="true">{n}</span></button>
        ))}
      </div>
      <p aria-live="polite" className="mt-2 font-bold">{message}</p>
    </div>
  );
}

function CountingBasket({ tier, lang, settings, tone, announce, t }: { tier: Tier; lang: Lang; settings: Settings; tone: (f: number, o?: { dur?: number; gain?: number; type?: OscillatorType }) => void; announce: (m: string) => void; t: Strings }) {
  const [target, setTarget] = useState(() => 1 + Math.floor(Math.random() * tier.numbers));
  const [count, setCount] = useState(0);
  const reset = () => { const next = 1 + Math.floor(Math.random() * tier.numbers); setTarget(next); setCount(0); say(`${t.countingBasket}. ${t.basketHint} ${next}.`, lang, tier.speechRate, settings); };
  const add = () => {
    const next = Math.min(target, count + 1);
    setCount(next);
    if (settings.sound) tone(392 + next * 40, { dur: 0.22, gain: 0.08, type: 'triangle' });
    buzz(25, settings.vibration);
    say(next === target ? `${next}. ${t.great}` : String(next), lang, tier.speechRate, settings);
    announce(`${next} / ${target}`);
  };
  return (
    <div>
      <p className="font-bold">{t.basketHint} <span className="text-2xl">{count} / {target}</span></p>
      <button type="button" className="mt-2 rounded-full bg-blue-600 px-4 py-2 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" onClick={() => say(`${t.countingBasket}. ${t.basketHint} ${target}.`, lang, tier.speechRate, settings)}><Volume2 className="mr-1 inline h-4 w-4" aria-hidden="true" />{t.hearInstructions}</button>
      <div className="mt-3 flex min-h-16 flex-wrap items-center gap-2 rounded-3xl bg-amber-100 p-3" aria-live="polite">
        {Array.from({ length: count }, (_, i) => <span key={i} className="text-3xl" aria-hidden="true">★</span>)}
      </div>
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="button" onClick={add} disabled={count >= target} className="rounded-full bg-amber-500 px-5 py-3 font-bold text-slate-950 shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 disabled:opacity-50" style={{ minHeight: tier.targetPx }}>{t.tapAddStar}</button>
        <button type="button" onClick={reset} className="rounded-full bg-slate-900 px-5 py-3 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">{t.resetBasket}</button>
      </div>
      {count >= target ? <p className="mt-2 font-bold">{t.great}</p> : null}
    </div>
  );
}

function HoldGate({ onOpen, label }: { onOpen: () => void; label: string }) {
  const timer = useRef<number>(0);
  const start = () => { timer.current = window.setTimeout(onOpen, 1500); };
  const stop = () => window.clearTimeout(timer.current);
  return (
    <button
      type="button"
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') start(); }}
      onKeyUp={stop}
      className="rounded-full bg-slate-900 px-6 py-3 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400"
    >
      <ShieldCheck className="mr-2 inline h-5 w-5" aria-hidden="true" />{label}
    </button>
  );
}

export default function App() {
  const [lang, setLang] = useState<Lang>('en');
  const t = STR[lang];
  const [tierId, setTierId] = useState<TierId>('creators');
  const tier = TIERS.find((x) => x.id === tierId) ?? TIERS[2];
  const [category, setCategory] = useState<Category>('letters');
  const [selectedId, setSelectedId] = useState('letter-A');
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [announcement, setAnnouncement] = useState('');
  const [settings, setSettings] = useState<Settings>({ contrast: false, largeText: false, sound: true, vibration: true, brailleSounds: true, reducedMotion: false, screenReader: true, voiceGuidance: true, focusGuide: false, bigTargets: false, textSteps: true });
  const [gateOpen, setGateOpen] = useState(false);
  const [profiles, setProfiles] = useState<string[]>(['Learner 1']);
  const [activeProfile, setActiveProfile] = useState('Learner 1');
  const [newProfile, setNewProfile] = useState('');
  const [slowSpeech, setSlowSpeech] = useState(false);
  type BookPage = 'cover'|'welcome'|'about'|'ch1'|'ch2'|'ch3'|'lessons'|'games'|'sunny'|'settings'|'dashboard';
  const [page, setPage] = useState<BookPage>('cover');
  const speechRate = tier.speechRate * (slowSpeech ? 0.75 : 1);
  const { tone, pop } = useAudio();

  const announce = useCallback((msg: string) => setAnnouncement(msg), []);
  const guide = useCallback((msg: string) => {
    setAnnouncement(msg);
    if (settings.sound && settings.voiceGuidance) speak(msg, lang, speechRate);
  }, [lang, settings.sound, settings.voiceGuidance, speechRate]);
  const PAGES: Array<{ id: BookPage; en: string; es: string; tabEn: string; tabEs: string; hintEn: string; hintEs: string }> = [
    { id: 'cover', en: 'Front Cover', es: 'Portada', tabEn: 'Cover', tabEs: 'Portada', hintEn: 'Tap Open the Book to start. Sunny is in the corner if you need help.', hintEs: 'Toca Abrir el libro para empezar. Sunny está en la esquina si necesitas ayuda.' },
    { id: 'welcome', en: 'Welcome to Luminous Hand', es: 'Bienvenidos a Luminous Hand', tabEn: 'Welcome', tabEs: 'Inicio', hintEn: 'Choose a chapter, or tap Sunny in the corner and ask.', hintEs: 'Elige un capítulo, o toca a Sunny en la esquina y pregunta.' },
    { id: 'about', en: 'About Us: Little Hands, Limitless Possibilities', es: 'Nosotros: Manitas, posibilidades sin límites', tabEn: 'About', tabEs: 'Nosotros', hintEn: 'Our story and purpose. Tap Read this page and Sunny reads it aloud.', hintEs: 'Nuestra historia y propósito. Toca Leer esta página y Sunny la lee.' },
    { id: 'ch1', en: 'Chapter 1: Hands That Shine', es: 'Capítulo 1: Manos que brillan', tabEn: 'Ch. 1 ASL', tabEs: 'Cap. 1 ASL', hintEn: 'Tap a sign to hear the hand steps. Tap I Signed It when you practice.', hintEs: 'Toca una seña para escuchar los pasos. Toca Ya la signé cuando practiques.' },
    { id: 'ch2', en: 'Chapter 2: Sound and Touch Forest', es: 'Capítulo 2: Bosque de sonido y tacto', tabEn: 'Ch. 2 Blind', tabEs: 'Cap. 2 Ciegos', hintEn: 'Tap Listen to Scene. Tap left, center, or right. Tap the Braille cell to hear and feel dots.', hintEs: 'Toca Escuchar la escena. Toca izquierda, centro o derecha. Toca la celda Braille.' },
    { id: 'ch3', en: 'Chapter 3: Picture Book Meadow', es: 'Capítulo 3: Prado del libro ilustrado', tabEn: 'Ch. 3 Kids', tabEs: 'Cap. 3 Niños', hintEn: 'Tap Read Aloud, turn the story page, then hear the quiz options.', hintEs: 'Toca Leer en voz alta, pasa la página y escucha las opciones.' },
    { id: 'lessons', en: 'Lessons: Letters, Numbers, Colors, Braille, Tracing, and Mirror', es: 'Lecciones: letras, números, colores, Braille, trazo y espejo', tabEn: 'Lessons', tabEs: 'Lecciones', hintEn: 'Pick letters, numbers, or colors. Tap any sign and Sunny says it with the hand steps. Braille, tracing, and the practice mirror are on this page.', hintEs: 'Elige letras, números o colores. Toca una seña y Sunny la dice con los pasos. Braille, trazo y espejo están en esta página.' },
    { id: 'games', en: 'Games', es: 'Juegos', tabEn: 'Games', tabEs: 'Juegos', hintEn: 'Every game talks. Hear the instructions, hear the options, then tap your answer.', hintEs: 'Todos los juegos hablan. Escucha las instrucciones y las opciones, luego toca tu respuesta.' },
    { id: 'sunny', en: 'Ask Sunny and Cartoon Studio', es: 'Pregúntale a Sunny y estudio de caricaturas', tabEn: 'Sunny', tabEs: 'Sunny', hintEn: 'Ask Sunny, make a cartoon, or learn with the Cartoon Teacher. Everything stays on this device.', hintEs: 'Pregúntale a Sunny, haz una caricatura o aprende con la maestra. Todo se queda en este dispositivo.' },
    { id: 'settings', en: 'Settings and Levels', es: 'Ajustes y niveles', tabEn: 'Settings', tabEs: 'Ajustes', hintEn: 'Turn voice, sound, vibration, contrast, and big targets on or off. Pick your level.', hintEs: 'Enciende o apaga voz, sonido, vibración, contraste y botones grandes. Elige tu nivel.' },
    { id: 'dashboard', en: 'Caregiver Dashboard', es: 'Panel para cuidadores', tabEn: 'Dashboard', tabEs: 'Panel', hintEn: 'Grown-ups: hold the button to open profiles, the sign index, and printable flashcards.', hintEs: 'Adultos: mantén el botón para abrir perfiles, el índice de señas y tarjetas para imprimir.' },
  ];
  const goPage = (id: BookPage) => {
    setPage(id);
    const idx = PAGES.findIndex(x => x.id === id);
    const pg = PAGES[idx];
    if (pg) guide(lang === 'es'
      ? `Página ${idx + 1} de ${PAGES.length}. ${pg.es}. ${pg.hintEs}`
      : `Page ${idx + 1} of ${PAGES.length}. ${pg.en}. ${pg.hintEn}`);
    if (settings.vibration && navigator.vibrate) navigator.vibrate(60);
    window.scrollTo({ top: 0, behavior: settings.reducedMotion ? 'auto' : 'smooth' });
  };
  const sunnyNavigate = (action: SunnyAction) => {
    if (action === 'letters' || action === 'numbers' || action === 'colors') { setCategory(action); goPage('lessons'); }
    else if (action === 'mirror') { goPage('lessons'); }
    else goPage(action);
  };
  const pageIndex = PAGES.findIndex(x=>x.id===page);
  const tierSigns = useMemo(() => SIGNS.filter((s) => {
    if (s.category === 'letters') return SIGNS.filter((x) => x.category === 'letters').indexOf(s) < tier.letters;
    if (s.category === 'numbers') return Number(s.label) <= tier.numbers;
    return SIGNS.filter((x) => x.category === 'colors').indexOf(s) < tier.colors;
  }), [tier]);
  const visibleSigns = useMemo(() => tierSigns.filter((s) => s.category === category), [tierSigns, category]);
  const selected = tierSigns.find((s) => s.id === selectedId) ?? visibleSigns[0] ?? tierSigns[0];
  const label = (s: SignItem) => (lang === 'es' ? s.labelEs : s.label);
  const shape = (s: SignItem) => (lang === 'es' ? s.handshapeEs : s.handshape);
  const markComplete = useCallback((id: string) => setCompleted((prev) => new Set(prev).add(id)), []);
  const progress = tierSigns.length ? Math.round((tierSigns.filter((s) => completed.has(s.id)).length / tierSigns.length) * 100) : 0;
  const selectRelative = useCallback((delta: number) => {
    if (!visibleSigns.length) return;
    const current = Math.max(0, visibleSigns.findIndex((s) => s.id === selected?.id));
    const next = visibleSigns[(current + delta + visibleSigns.length) % visibleSigns.length];
    setSelectedId(next.id);
    announce(label(next));
    if (settings.sound) speak(`${label(next)}. ${t.steps(next)}`, lang, speechRate);
  }, [announce, label, lang, selected?.id, settings.sound, speechRate, t, visibleSigns]);

  useEffect(() => {
    if (selected && !tierSigns.some((s) => s.id === selected.id)) setSelectedId(tierSigns[0]?.id ?? 'letter-A');
  }, [selected, tierSigns]);

  const rootClass = settings.contrast
    ? 'min-h-screen bg-black text-yellow-200'
    : 'min-h-screen bg-[#F3F6FD] text-[#0C1B21]';
  const cardClass = settings.contrast
    ? 'rounded-[2rem] border-4 border-yellow-300 bg-black p-5 shadow'
    : 'rounded-3xl border-2 border-[#0C1B21] bg-white p-5 shadow-[4px_4px_0_0_#0C1B21]';
  const textScale = settings.largeText ? 'text-lg' : 'text-base';

  const toggleSetting = (key: keyof Settings) => setSettings((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className={`${rootClass} ${textScale} ${settings.reducedMotion ? 'reduced-motion' : ''} ${settings.focusGuide ? 'focus-guide' : ''} ${settings.bigTargets ? 'big-targets' : ''}`}>
      <nav aria-label="Skip links" className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:left-4 focus-within:top-4 focus-within:z-50 focus-within:flex focus-within:flex-wrap focus-within:gap-2">
        <button type="button" onClick={() => goPage('settings')} className="rounded-full bg-amber-400 px-4 py-2 font-bold text-slate-950">{t.skipAccess}</button>
        <button type="button" onClick={() => goPage('lessons')} className="rounded-full bg-amber-400 px-4 py-2 font-bold text-slate-950">Skip to signs</button>
        <button type="button" onClick={() => goPage('games')} className="rounded-full bg-amber-400 px-4 py-2 font-bold text-slate-950">{t.skipGames}</button>
        <button type="button" onClick={() => goPage('dashboard')} className="rounded-full bg-amber-400 px-4 py-2 font-bold text-slate-950">{t.skipDashboard}</button>
      </nav>
      <div aria-live={settings.screenReader ? 'polite' : 'off'} className="sr-only">{announcement}</div>


      {page === 'cover' ? (
        <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center px-4 py-10 text-center">
          <div className={`w-full rounded-[3rem] border-8 p-8 shadow-2xl ${settings.contrast ? 'border-yellow-300 bg-black' : 'border-[#0C1B21] bg-white text-[#0C1B21] shadow-[6px_6px_0_0_#0C1B21]'}`}>
            <span aria-hidden="true" className="mx-auto flex h-40 w-40 items-center justify-center rounded-full bg-gradient-to-br from-[#FFB82E] via-[#FF7A66] to-[#1753D5] shadow-[4px_4px_0_0_#0C1B21] border-2 border-[#0C1B21]">
              <Hand className="h-24 w-24 text-white" aria-hidden="true" />
            </span>
            <p className="mt-6 text-xs font-black uppercase tracking-widest">Sunny · Luminous Hand</p><h1 className="mt-2 text-5xl font-black uppercase leading-tight sm:text-6xl">Every hand tells a story.</h1>
            <p className="mt-3 text-2xl font-black">{t.motto}</p>
            <p className="mx-auto mt-4 max-w-xl text-xl font-bold">{lang==='es' ? 'Un libro para aprender lengua de señas con sonido, tacto y juego.' : 'A book for learning sign language with sound, touch, and play.'}</p>
            <button type="button" onClick={() => goPage('welcome')} aria-label={lang==='es'?'Abrir el libro':'Open the book'} className="mt-8 min-h-24 w-full rounded-full border-2 border-[#0C1B21] bg-[#1753D5] px-8 py-6 text-3xl font-black text-white shadow-[4px_4px_0_0_#0C1B21] focus:outline-none focus-visible:ring-8 focus-visible:ring-[#FFB82E]">
              <BookOpen className="mr-3 inline h-10 w-10" aria-hidden="true" />{lang==='es'?'Abrir el libro':'Open the Book'}
            </button>
            <p className="mt-4 font-black" aria-live="polite">{lang==='es' ? `Página 1 de ${PAGES.length} · Portada` : `Page 1 of ${PAGES.length} · Front Cover`}</p>
          </div>
        </main>
      ) : (<>
      <header className="no-print mx-auto max-w-6xl px-4 pb-6 pt-8">
        <div className={`overflow-hidden rounded-[2.5rem] p-6 shadow-2xl ${settings.contrast ? 'border-4 border-yellow-300 bg-black' : 'border-2 border-[#0C1B21] bg-white text-[#0C1B21] shadow-[4px_4px_0_0_#0C1B21]'}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-4">
                <span aria-hidden="true" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FFB82E] via-[#FF7A66] to-[#1753D5] shadow-[3px_3px_0_0_#0C1B21] border-2 border-[#0C1B21]">
                  <Hand className="h-11 w-11 text-white" aria-hidden="true" />
                </span>
                <div>
                  <h1 className="text-4xl font-black leading-tight sm:text-5xl">Luminous Hand</h1>
                  <p className="mt-1 text-lg font-black">{t.tagline}</p>
                </div>
              </div>
              <p className="mt-4 text-2xl font-black tracking-wide" aria-label={t.motto}>
                {t.motto.split(' ').map((word, i) => (
                  <span key={i} aria-hidden="true" className={(settings.contrast ? ['text-yellow-200','text-yellow-200','text-yellow-200','text-yellow-200'] : ['text-[#1753D5]','text-[#B45309]','text-[#006B5A]','text-[#C2410C]'])[i % 4]}>{word} </span>
                ))}
              </p>
              <p className="mt-3 max-w-2xl font-semibold">{t.intro}</p>
              <p className="mt-2 flex items-center gap-2 font-bold"><ShieldCheck aria-hidden="true" />{t.privacy}</p>
            </div>
            <div className="flex items-center gap-1 rounded-full bg-white p-1.5 font-black text-slate-950 shadow" role="group" aria-label="English / Español">
              <Languages className="ml-2 h-5 w-5" aria-hidden="true" />
              <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')} className={`rounded-full px-4 py-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 ${lang === 'en' ? 'bg-sky-500 text-white' : ''}`}>English</button>
              <span aria-hidden="true">|</span>
              <button type="button" aria-pressed={lang === 'es'} onClick={() => setLang('es')} className={`rounded-full px-4 py-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 ${lang === 'es' ? 'bg-sky-500 text-white' : ''}`}>Español</button>
            </div>
          </div>
        </div>


        <nav aria-label={lang==='es'?'Capítulos del libro':'Book chapters'} className="mt-5 flex flex-wrap gap-2">
          {PAGES.filter(pg => pg.id !== 'cover').map((pg) => (
            <button key={pg.id} type="button" aria-current={page===pg.id ? 'page' : undefined} aria-pressed={page===pg.id} onClick={() => goPage(pg.id)} className={`min-h-14 rounded-full border-2 px-4 py-2 font-black shadow-[3px_3px_0_0_#0C1B21] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1753D5] ${page===pg.id ? 'border-[#0C1B21] bg-[#FFB82E] text-[#0C1B21]' : settings.contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-white text-[#0C1B21]'}`}>
              {lang==='es' ? pg.tabEs : pg.tabEn}
            </button>
          ))}
        </nav>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3" aria-live="polite">
          <p className="text-lg font-black">{lang==='es' ? `Página ${pageIndex+1} de ${PAGES.length}` : `Page ${pageIndex+1} of ${PAGES.length}`} · {lang==='es' ? PAGES[pageIndex].es : PAGES[pageIndex].en}</p>
          <button type="button" onClick={() => { const pg=PAGES[pageIndex]; const line=lang==='es' ? `Página ${pageIndex+1} de ${PAGES.length}. ${pg.es}. ${pg.hintEs}` : `Page ${pageIndex+1} of ${PAGES.length}. ${pg.en}. ${pg.hintEn}`; announce(line); if (settings.sound) speak(line, lang, speechRate); if (settings.vibration && navigator.vibrate) navigator.vibrate(50); }} className="min-h-14 rounded-full border-2 border-[#0C1B21] bg-[#FFB82E] px-5 py-3 font-black text-[#0C1B21] shadow-[3px_3px_0_0_#0C1B21] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1753D5]">
            <Volume2 aria-hidden="true" className="mr-2 inline h-5 w-5" />{lang==='es'?'Escuchar instrucciones':'Hear instructions'}
          </button>
        </div>
        <div className="mt-2 flex gap-1.5" aria-hidden="true">
          {PAGES.map((pg,i)=>(<span key={pg.id} className={`h-2.5 flex-1 rounded-full ${i<=pageIndex ? 'bg-[#1753D5]' : 'bg-slate-300'}`} />))}
        </div>

        {(page==='welcome'||page==='ch1'||page==='ch2'||page==='ch3') ? (<>
        <Storybook
          lang={lang}
          sound={settings.sound}
          vibration={settings.vibration}
          contrast={settings.contrast}
          speechRate={speechRate}
          page={page}
          announce={announce}
          onChapter={(id) => goPage(id)}
          onGo={(action) => sunnyNavigate(action)}
        />
        {page==='welcome' ? (
        <nav aria-label={t.signs} className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {([
            { key: 'letters', label: `${t.letters} A–Z`, icon: <span aria-hidden="true" className="text-4xl font-black text-sky-600">A</span>, action: () => { setCategory('letters'); goPage('lessons'); } },
            { key: 'numbers', label: `${t.numbers} 1–20`, icon: <span aria-hidden="true" className="text-4xl font-black text-violet-600">5</span>, action: () => { setCategory('numbers'); goPage('lessons'); } },
            { key: 'colors', label: t.colors, icon: <Palette aria-hidden="true" className="h-10 w-10 text-pink-500" />, action: () => { setCategory('colors'); goPage('lessons'); } },
            { key: 'mirror', label: t.mirror, icon: <Camera aria-hidden="true" className="h-10 w-10 text-sky-600" />, action: () => goPage('lessons') },
            { key: 'pop', label: t.popCount, icon: <PartyPopper aria-hidden="true" className="h-10 w-10 text-rose-500" />, action: () => goPage('games') },
            { key: 'match', label: t.signMatch, icon: <Puzzle aria-hidden="true" className="h-10 w-10 text-emerald-600" />, action: () => goPage('games') },
          ]).map((tile) => (
            <button key={tile.key} type="button" aria-pressed={tile.key === category} onClick={tile.action} className={`flex min-h-32 flex-col items-center justify-center gap-2 rounded-[2rem] border-4 p-4 text-center font-black shadow-lg transition hover:-translate-y-0.5 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 ${settings.contrast ? 'border-yellow-300 bg-black text-yellow-200' : tile.key === category ? 'border-sky-400 bg-white text-slate-950 ring-4 ring-sky-300' : 'border-white bg-white text-slate-950'}`}>
              {tile.icon}
              <span>{tile.label}</span>
            </button>
          ))}
        </nav>
        ) : null}
        </>) : null}


        {page==='about' ? (
        <section aria-label={lang==='es' ? 'Nosotros: Luminous Hand' : 'About Us: Luminous Hand'} className="mt-5 text-left">
          <div className={`overflow-hidden rounded-3xl border-2 shadow-[4px_4px_0_0_#0C1B21] ${settings.contrast ? 'border-yellow-300 bg-black text-yellow-200' : 'border-[#0C1B21] bg-gradient-to-br from-[#FFF3D6] via-white to-[#DBEFFF] text-[#0C1B21]'}`}>
            <div className="p-5 sm:p-8">
              <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#0C1B21] bg-white px-4 py-1 text-xs font-black uppercase tracking-widest text-[#0C1B21]">♥ {lang==='es' ? 'Nuestra historia, nuestro propósito' : 'Our story, our purpose'}</span>
              <div className="mt-4 grid gap-5 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-7">
                  <h2 className="text-4xl font-black leading-tight sm:text-5xl">{lang==='es' ? 'Manitas.' : 'Little hands.'}<br /><span className="text-[#C2410C]">{lang==='es' ? 'Posibilidades sin límites.' : 'Limitless possibilities.'}</span></h2>
                  <p className="mt-4 max-w-2xl text-lg font-semibold">
                    {lang==='es'
                      ? 'En Luminous Hand creemos que aprender empieza temprano, y que cada niño aprende mejor participando. Juntamos actividades con las manos, descubrimiento juguetón y lengua de señas americana (ASL) para niños, jóvenes y adultos — ciegos, con baja visión, sordociegos y videntes — de formas que pueden ver, oír, tocar y disfrutar.'
                      : 'At Luminous Hand, we believe learning begins early — and children learn best when they can take part. We bring together hands-on activities, playful discovery, and American Sign Language (ASL) for kids, teens, and adults — blind, low-vision, DeafBlind, and sighted — in ways they can see, hear, touch, try, and enjoy.'}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button type="button" onClick={() => { const line = lang==='es' ? 'Manitas. Posibilidades sin límites. Míralo. Inténtalo. Signa. Luminous Hand es lengua de señas con sonido, Braille que suena y vibración, para aprendices ciegos, con baja visión, sordociegos y videntes. El aprendizaje principal es gratis. Sin anuncios, sin rastreo, sin cuentas. Tu cámara y tus datos se quedan en tu dispositivo. Apréndelo. Dilo. Signa. Vívelo.' : 'Little hands. Limitless possibilities. See it. Try it. Sign it. Luminous Hand is sign language with sound, Braille you can hear, and touch, for blind, low-vision, DeafBlind, and sighted learners. Core learning is free. No ads, no tracking, no accounts. Your camera and your data stay on your device. Learn it. Say it. Sign it. Live it.'; announce(line); speakWarm(line, lang, speechRate); if (settings.vibration && navigator.vibrate) navigator.vibrate(60); }} className="min-h-14 rounded-full border-2 border-[#0C1B21] bg-[#1753D5] px-6 py-3 font-black text-white shadow-[4px_4px_0_0_#0C1B21] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#FFB82E]">
                      <Volume2 aria-hidden="true" className="mr-2 inline h-5 w-5" />{lang==='es' ? 'Leer esta página' : 'Read this page'}
                    </button>
                    <button type="button" onClick={() => goPage('ch2')} className="min-h-14 rounded-full border-2 border-[#0C1B21] bg-[#006B5A] px-6 py-3 font-black text-white shadow-[4px_4px_0_0_#0C1B21] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#FFB82E]">{lang==='es' ? 'Escuchar el Braille' : 'Hear the Braille'} ⠿</button>
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <div className={`rounded-3xl border-2 p-5 text-center shadow-[4px_4px_0_0_#0C1B21] ${settings.contrast ? 'border-yellow-300 bg-black' : 'border-[#B45309] bg-white text-[#0C1B21]'}`}>
                    <p aria-hidden="true" className="text-5xl">🤟 ✨ 📚</p>
                    <p className="mt-3 text-2xl font-black">{lang==='es' ? 'Míralo. Inténtalo. Signa.' : 'See it. Try it. Sign it.'}</p>
                    <p className="mt-2 font-semibold opacity-80">{lang==='es' ? 'Una forma más brillante de explorar letras, números, colores, Braille y comunicación.' : 'A brighter way to explore letters, numbers, colors, Braille, and communication.'}</p>
                    <p className="mt-3 text-3xl" aria-label={lang==='es' ? 'Braille: Luminous Hand' : 'Braille: Luminous Hand'}>⠇⠥⠍⠊⠝⠕⠥⠎ ⠓⠁⠝⠙</p>
                  </div>
                </div>
              </div>
            </div>
            <div className={`border-t-2 p-5 sm:p-8 ${settings.contrast ? 'border-yellow-300' : 'border-[#F59E0B] bg-white/80 text-[#0C1B21]'}`}>
              <h3 className="text-3xl font-black text-[#1753D5]">{lang==='es' ? 'Nuestra historia' : 'Our Story'}</h3>
              <p className="mt-3 max-w-3xl text-lg font-semibold">
                {lang==='es'
                  ? 'Luminous Hand nació de un deseo sencillo y personal: que ningún niño se quede fuera de la conversación. Cada seña se dice paso a paso, cada punto Braille hace su propia nota, y el teléfono vibra con patrones que se pueden sentir — para que aprender señas funcione con los ojos, los oídos o las manos. El aprendizaje principal siempre será gratis para aprendices y probadores, sin anuncios ni rastreo, y nada sale de tu dispositivo.'
                  : 'Luminous Hand began with a simple, personal wish: that no child be left out of the conversation. Every sign is spoken step by step, every Braille dot makes its own note, and the phone buzzes patterns you can feel — so learning signs works by eye, by ear, or by hand. Core learning stays free for learners and testers, with no ads and no tracking, and nothing leaves your device.'}
              </p>
              <p className="mt-3 text-xl font-black">{t.motto}</p>
            </div>
          </div>
        </section>
        ) : null}

        {page==='sunny' ? (<>
        <KidGuide
          lang={lang}
          sound={settings.sound}
          vibration={settings.vibration}
          contrast={settings.contrast}
          speechRate={speechRate}
          announce={announce}
          onGo={(action) => sunnyNavigate(action)}
        />

        <CartoonGenerator
          lang={lang}
          sound={settings.sound}
          vibration={settings.vibration}
          contrast={settings.contrast}
          speechRate={speechRate}
          announce={announce}
        />

        <CartoonTeacher
          lang={lang}
          sound={settings.sound}
          vibration={settings.vibration}
          contrast={settings.contrast}
          reducedMotion={settings.reducedMotion}
          speechRate={speechRate}
          announce={announce}
        />
        </>) : null}

        {page==='settings' ? (<>
        <section id="access" aria-label={t.access} className={`${cardClass} mt-5`}>
          <h2 className="flex items-center gap-2 text-xl font-black"><Eye aria-hidden="true" />{t.access}</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {([
              ['contrast', t.contrast],
              ['largeText', t.largeText],
              ['sound', t.sound],
              ['vibration', t.vibration],
              ['brailleSounds', t.brailleSounds],
              ['reducedMotion', t.reducedMotion],
            ] as Array<[keyof Settings, string]>).map(([key, text]) => (
              <button key={key} type="button" aria-pressed={settings[key]} onClick={() => { const next = !settings[key]; toggleSetting(key); guide(`${text}: ${next ? t.on : t.off}`); }} className={`rounded-full border-4 px-4 py-2 font-bold focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 ${settings[key] ? 'border-emerald-600 bg-emerald-500 text-white' : 'border-slate-400 bg-white text-slate-900'}`}>
                {settings[key] ? <Check className="mr-1 inline h-4 w-4" aria-hidden="true" /> : null}{text}
              </button>
            ))}
          </div>
          <h3 className="mt-5 text-lg font-black">{t.assistiveTech}</h3>
          <p className="mt-1 font-semibold">{t.assistiveHint}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            {([
              ['screenReader', t.screenReader],
              ['voiceGuidance', t.voiceGuidance],
              ['focusGuide', t.focusGuide],
              ['bigTargets', t.bigTargets],
              ['textSteps', t.textSteps],
            ] as Array<[keyof Settings, string]>).map(([key, text]) => (
              <button key={key} type="button" aria-pressed={settings[key]} onClick={() => { const next = !settings[key]; toggleSetting(key); if (key === 'voiceGuidance' && next && settings.sound) speak(t.assistiveReady, lang, speechRate); guide(`${text}: ${next ? t.on : t.off}`); }} className={`rounded-full border-4 px-4 py-2 font-bold focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 ${settings[key] ? 'border-emerald-600 bg-emerald-500 text-white' : 'border-slate-400 bg-white text-slate-900'}`}>
                {settings[key] ? <Check className="mr-1 inline h-4 w-4" aria-hidden="true" /> : null}{text}
              </button>
            ))}
          </div>
          <p aria-hidden="true" className="mt-3 font-bold">{announcement || t.assistiveReady}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" className="rounded-full bg-sky-600 px-4 py-2 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" onClick={() => { if (settings.sound) PENTATONIC.forEach((f, i) => window.setTimeout(() => tone(f, { pan: -1 + (i / (PENTATONIC.length - 1)) * 2, dur: 0.16, gain: 0.07 }), i * 110)); announce(t.testSweep); }}>{t.testSweep}</button>
            <button type="button" className="rounded-full bg-violet-600 px-4 py-2 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" onClick={() => { buzz([60, 80, 60, 80, 120], settings.vibration); announce(t.testHaptic); }}>{t.testHaptic}</button>
          </div>
        </section>

        <section aria-label={t.chooseTier} className={`${cardClass} mt-5`}>
          <h2 className="flex items-center gap-2 text-xl font-black"><Sparkles aria-hidden="true" />{t.chooseTier}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {TIERS.map((x) => (
              <button key={x.id} type="button" aria-pressed={tierId === x.id} onClick={() => { setTierId(x.id); guide(lang === 'es' ? x.nameEs : x.name); }} className={`rounded-3xl border-4 p-4 text-left font-bold shadow focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 ${tierId === x.id ? 'border-pink-600 bg-pink-500 text-white' : 'border-slate-300 bg-white text-slate-950'}`}>
                <span className="block text-2xl font-black">{lang === 'es' ? x.nameEs : x.name}</span>
                <span>{x.ages} · A–{String.fromCharCode(64 + x.letters)} · 1–{x.numbers} · {x.colors} {t.colors}</span>
              </button>
            ))}
          </div>
          <p className="mt-3 font-bold">{t.progress}: {progress}% · ★ {completed.size} {t.stars} · {activeProfile}</p>
          <div className="mt-2 h-4 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-gradient-to-r from-emerald-400 to-sky-500" style={{ width: `${progress}%` }} />
          </div>
        </section>
        </>) : null}
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28">
        {page==='lessons' ? (<>
        <section id="signs" className={`${cardClass} no-print`} aria-label={t.signs}>
          <h2 className="flex items-center gap-2 text-2xl font-black"><BookOpen aria-hidden="true" />{t.signs}</h2>
          <div className="mt-4 flex flex-wrap gap-3" role="tablist" aria-label={t.signs}>
            {(['letters', 'numbers', 'colors'] as Category[]).map((cat) => (
              <button key={cat} type="button" role="tab" aria-selected={category === cat} onClick={() => { setCategory(cat); guide(cat === 'letters' ? t.letters : cat === 'numbers' ? t.numbers : t.colors); }} className={`rounded-full px-5 py-3 font-black focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 ${category === cat ? 'bg-violet-600 text-white' : 'bg-white text-slate-950 ring-2 ring-slate-300'}`}>
                {cat === 'letters' ? t.letters : cat === 'numbers' ? t.numbers : t.colors}
              </button>
            ))}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {visibleSigns.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={selected?.id === s.id}
                onClick={() => { setSelectedId(s.id); announce(label(s)); if (settings.sound) speak(`${label(s)}. ${t.steps(s)}`, lang, speechRate); }}
                className={`rounded-[1.75rem] border-4 p-3 font-black shadow-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 ${selected?.id === s.id ? 'border-pink-500 ring-4 ring-pink-300' : 'border-sky-100'}`}
                style={{ minHeight: tier.targetPx + 28, background: s.colorHex ?? (settings.contrast ? '#000' : '#ffffff'), color: s.colorHex || settings.contrast ? '#fff' : '#0f172a' }}
              >
                <span className="block text-3xl">{label(s)}</span>
                <span className="block text-2xl" aria-hidden="true">{brailleText(s)}</span>
                {completed.has(s.id) ? <span className="mt-1 block text-sm"><Check className="inline h-4 w-4" aria-hidden="true" /> {t.completed}</span> : null}
              </button>
            ))}
          </div>
        </section>

        {selected ? (
          <section className={`${cardClass} no-print mt-6`} aria-label={label(selected)}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-4xl font-black" style={selected.colorHex ? { color: selected.colorHex } : undefined}><button type="button" aria-label={`${t.hearSign}: ${label(selected)}`} className="rounded-2xl focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" onClick={() => { if (settings.sound) speak(`${label(selected)}. ${t.steps(selected)}`, lang, speechRate); }}>{label(selected)} <Volume2 className="inline h-7 w-7" aria-hidden="true" /></button></h2>
                <p className="mt-1 text-xl font-bold">{lang === 'es' ? selected.phoneticEs : selected.phonetic}</p>
                <p className="mt-2 max-w-2xl font-semibold">{shape(selected)}</p>
                {selected.word ? <p className="mt-2 text-xl font-black">{selected.label} · {lang === 'es' ? selected.wordEs : selected.word}</p> : null}
                {selected.sentence ? <p className="mt-2 max-w-2xl font-semibold">{lang === 'es' ? selected.sentenceEs : selected.sentence}</p> : null}
                {settings.textSteps ? <p className="mt-3 max-w-2xl rounded-3xl border-2 border-current p-3 font-semibold">{t.steps(selected)}</p> : null}
              </div>
              <div className="flex flex-wrap gap-3">
                <button type="button" className="rounded-full bg-slate-900 px-5 py-3 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" onClick={() => selectRelative(-1)}>{t.previousSign}</button>
                <button type="button" className="rounded-full bg-slate-900 px-5 py-3 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" onClick={() => selectRelative(1)}>{t.nextSign}</button>
                <button type="button" className="rounded-full bg-pink-500 px-8 py-3 text-lg font-black text-white shadow-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" onClick={() => { announce(t.traceHint); if (settings.sound) speak(`${t.trace}. ${t.traceHint}`, lang, speechRate); }}>{t.trace}</button>
                <button type="button" className="rounded-full bg-blue-600 px-5 py-3 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" onClick={() => speak(label(selected), lang, speechRate)}>
                  <Volume2 className="mr-2 inline h-5 w-5" aria-hidden="true" />{t.hearSign}
                </button>
                <button type="button" className="rounded-full bg-pink-600 px-5 py-3 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" onClick={() => speak(t.steps(selected), lang, speechRate)}>
                  <Play className="mr-2 inline h-5 w-5" aria-hidden="true" />{t.hearSteps}
                </button>
                <button type="button" aria-pressed={slowSpeech} className="rounded-full bg-amber-500 px-5 py-3 font-bold text-slate-950 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" onClick={() => setSlowSpeech((v) => !v)}>
                  {t.speed}: {slowSpeech ? t.slow : t.normal}
                </button>
                <button type="button" className="rounded-full bg-emerald-600 px-5 py-3 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400" onClick={() => { markComplete(selected.id); announce(t.great); }}>
                  <Check className="mr-2 inline h-5 w-5" aria-hidden="true" />{t.completed}
                </button>
              </div>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-3">
              <div>
                <h3 className="flex items-center gap-2 text-xl font-black"><Type aria-hidden="true" />{t.braille}</h3>
                <p className="mt-1 font-semibold">{t.brailleHint}</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  {brailleCellsFor(selected).map((cell, i) => (
                    <BrailleCell key={`${selected.id}-${i}`} dots={cell.dots} label={cell.label} settings={settings} announce={announce} t={t} lang={lang} speechRate={speechRate} />
                  ))}
                </div>
                <p className="mt-2 text-3xl" aria-label={`${t.braille}: ${label(selected)}`}>{brailleText(selected)}</p>
              </div>
              <div id="trace">
                <h3 className="text-xl font-black">{t.trace}</h3>
                <p className="mt-1 font-semibold">{t.traceHint}</p>
                <div className="mt-3">
                  <TracingBoard sign={selected} tier={tier} settings={settings} tone={tone} announce={announce} onComplete={markComplete} t={t} />
                </div>
              </div>
              <div id="mirror">
                <h3 className="flex items-center gap-2 text-xl font-black"><Camera aria-hidden="true" />{t.mirror}</h3>
                <div className="mt-3">
                  <PracticeMirror settings={settings} announce={announce} t={t} />
                </div>
              </div>
            </div>
          </section>
        ) : null}

        </>) : null}
        {page==='games' ? (
        <section id="games" className={`${cardClass} no-print mt-6`} aria-label={t.games}>
          <h2 className="flex items-center gap-2 text-2xl font-black"><Gamepad2 aria-hidden="true" />{t.games}</h2>
          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="text-xl font-black">{t.countingBasket}</h3>
              <div className="mt-3"><CountingBasket tier={tier} lang={lang} settings={settings} tone={tone} announce={announce} t={t} /></div>
            </div>
            <div>
              <h3 className="text-xl font-black">{t.popCount}</h3>
              <div className="mt-3"><PopAndCount tier={tier} lang={lang} settings={settings} tone={tone} pop={pop} announce={announce} t={t} /></div>
            </div>
            <div>
              <h3 className="text-xl font-black">{t.signMatch}</h3>
              <div className="mt-3"><ChoiceGame signs={tierSigns} lang={lang} tier={tier} mode="match" settings={settings} tone={tone} announce={announce} t={t} /></div>
            </div>
            <div>
              <h3 className="text-xl font-black">{t.quiz}</h3>
              <div className="mt-3"><ChoiceGame signs={tierSigns} lang={lang} tier={tier} mode="quiz" settings={settings} tone={tone} announce={announce} t={t} /></div>
            </div>
            {tier.id === 'creators' ? (
              <div>
                <h3 className="text-xl font-black">{t.addition}</h3>
                <div className="mt-3"><AdditionPlay lang={lang} tier={tier} settings={settings} tone={tone} announce={announce} t={t} /></div>
              </div>
            ) : null}
          </div>
        </section>

        ) : null}
        {page==='dashboard' ? (
        <section id="dashboard" className={`${cardClass} mt-6`} aria-label={t.dashboard}>
          <h2 className="text-2xl font-black">{t.dashboard}</h2>
          {!gateOpen ? (
            <div className="no-print mt-4">
              <p className="font-semibold">{t.gateHint}</p>
              <div className="mt-3"><HoldGate onOpen={() => setGateOpen(true)} label={t.holdOpen} /></div>
            </div>
          ) : (
            <div className="mt-4 grid gap-6 lg:grid-cols-2">
              <div className="no-print">
                <h3 className="text-xl font-black">{t.profiles}</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {profiles.map((p) => (
                    <button key={p} type="button" aria-pressed={activeProfile === p} onClick={() => setActiveProfile(p)} className={`rounded-full px-4 py-2 font-bold focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 ${activeProfile === p ? 'bg-emerald-600 text-white' : 'bg-white text-slate-950 ring-2 ring-slate-300'}`}>{p}</button>
                  ))}
                </div>
                <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const name = newProfile.trim(); if (!name) return; setProfiles((prev) => [...prev, name]); setActiveProfile(name); setNewProfile(''); }}>
                  <label className="sr-only" htmlFor="profile-name">{t.addProfile}</label>
                  <input id="profile-name" value={newProfile} onChange={(e) => setNewProfile(e.target.value)} className="min-w-0 flex-1 rounded-full border-2 border-slate-300 bg-white px-4 py-2 font-semibold text-slate-950 focus:outline-none focus:ring-4 focus:ring-amber-300" />
                  <button type="submit" className="rounded-full bg-blue-600 px-4 py-2 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">{t.addProfile}</button>
                </form>
                <h3 className="mt-6 text-xl font-black">{t.plans}</h3>
                <ul className="mt-2 space-y-2 font-semibold">
                  <li>Free Explorer — $0</li>
                  <li>Family Pass — $7.99/mo or $29.99/yr</li>
                  <li>Classroom &amp; Therapy — $49/yr</li>
                </ul>
                <p className="mt-2 font-semibold">www.luminoushand.com · belinda.nanez@luminoushand.com</p>
              </div>
              <div>
                <h3 className="text-xl font-black">{t.signIndex}</h3>
                <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap rounded-3xl bg-slate-950 p-4 font-mono text-sm text-amber-100" tabIndex={0}>
                  {SIGNS.map((s) => `${label(s)} ${brailleText(s)} — ${shape(s)}`).join('\n')}
                </pre>
              </div>
              <div className="lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-xl font-black">{t.flashcards}</h3>
                  <button type="button" onClick={() => window.print()} className="no-print rounded-full bg-slate-900 px-4 py-2 font-bold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">{t.printFlashcards}</button>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {tierSigns.map((s) => (
                    <div key={s.id} className="rounded-3xl border-4 border-slate-900 bg-white p-4 text-center text-slate-950" style={s.colorHex ? { borderColor: s.colorHex } : undefined}>
                      <div className="text-4xl font-black" style={s.colorHex ? { color: s.colorHex } : undefined}>{label(s)}</div>
                      <div className="text-3xl" aria-hidden="true">{brailleText(s)}</div>
                      <div className="mt-1 text-sm font-semibold">{shape(s)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
        ) : null}

        <nav aria-label={lang==='es'?'Pasar página':'Turn the page'} className="no-print mt-8 flex flex-wrap items-center justify-between gap-3">
          <button type="button" disabled={pageIndex<=0} onClick={() => goPage(PAGES[pageIndex-1].id)} className="min-h-20 rounded-full bg-slate-900 px-8 py-4 text-xl font-black text-white shadow disabled:opacity-40 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400">← {lang==='es'?'Atrás':'Back'}</button>
          <span className="text-center font-black" aria-live="polite">{lang==='es' ? `Página ${pageIndex+1} de ${PAGES.length}` : `Page ${pageIndex+1} of ${PAGES.length}`}<span className="block text-sm opacity-75">{lang==='es'?PAGES[pageIndex].es:PAGES[pageIndex].en}</span></span>
          <button type="button" disabled={pageIndex>=PAGES.length-1} onClick={() => goPage(PAGES[pageIndex+1].id)} className="min-h-20 rounded-full bg-amber-400 px-8 py-4 text-xl font-black text-slate-950 shadow disabled:opacity-40 focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-500">{lang==='es'?'Página siguiente':'Next Page'} →</button>
        </nav>
        <footer className="no-print mt-8 text-center font-bold">
          Luminous Hand · www.luminoushand.com · belinda.nanez@luminoushand.com ·{' '}
          <a className="underline" href="/privacy.html">Privacy Policy</a> ·{' '}
          <a className="underline" href="/support.html">Support</a>
        </footer>
      </main>
      </>)}
      <SunnyAgent
        lang={lang}
        sound={settings.sound}
        vibration={settings.vibration}
        contrast={settings.contrast}
        reducedMotion={settings.reducedMotion}
        speechRate={speechRate}
        pageTitle={lang==='es' ? PAGES[pageIndex].es : PAGES[pageIndex].en}
        pageInstructions={lang==='es' ? PAGES[pageIndex].hintEs : PAGES[pageIndex].hintEn}
        announce={announce}
        onNavigate={sunnyNavigate}
      />
    </div>
  );
}
