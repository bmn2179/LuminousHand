/**
 * Main communication screen (Belinda's spec, Dec 19 2026).
 * Pitch black / bright yellow, giant targets, semantic landmarks,
 * aria labels, thick focus outlines, haptics on every tap.
 * Honest scope: a same-device communication board — messages show,
 * speak, flash, and vibrate on THIS device. No accounts, no tracking,
 * nothing leaves the device; speech recognition is the browser's own.
 */
import React, { useEffect, useRef, useState } from 'react';
import { speakWarm } from '../utils/voice';

const buzz = (pattern: number | number[] = 60) => {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* vibration unsupported */
  }
};

const PHRASES = [
  { label: 'Hi! Want to play?', aria: 'Say: Hi! Want to play?' },
  { label: 'Yes', aria: 'Say: Yes' },
  { label: 'No', aria: 'Say: No' },
  { label: 'Help / Wait', aria: 'Say: Help. Please wait.' },
] as const;

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

function getRecognition(): SpeechRecognitionLike | null {
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

export default function CommunicationBoard({ onOpenApp }: { onOpenApp: () => void }) {
  const [message, setMessage] = useState('Tap a phrase, hold to speak, or type below.');
  const [flashing, setFlashing] = useState(false);
  const [listening, setListening] = useState(false);
  const [typed, setTyped] = useState('');
  const [micNote, setMicNote] = useState('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const flashTimers = useRef<number[]>([]);

  useEffect(() => () => flashTimers.current.forEach((t) => window.clearTimeout(t)), []);

  const showMessage = (text: string) => {
    setMessage(text);
    speakWarm(text, 'en', 1);
    buzz([200, 100, 200]);
    // Flash the display border twice (respecting reduced-motion).
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      flashTimers.current.forEach((t) => window.clearTimeout(t));
      flashTimers.current = [
        window.setTimeout(() => setFlashing(true), 0),
        window.setTimeout(() => setFlashing(false), 250),
        window.setTimeout(() => setFlashing(true), 450),
        window.setTimeout(() => setFlashing(false), 700),
      ];
    }
  };

  const startListening = () => {
    buzz();
    const recognition = getRecognition();
    if (!recognition) {
      setMicNote('Voice typing is not available in this browser. Type your message below instead.');
      speakWarm('Voice typing is not available in this browser. Type your message below instead.', 'en', 1);
      return;
    }
    setMicNote('');
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim();
      if (transcript) showMessage(transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => {
      setListening(false);
      setMicNote('The microphone did not hear that. Hold and try again, or type below.');
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
      setMessage('Listening… speak now.');
    } catch {
      setListening(false);
    }
  };

  const stopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      /* already stopped */
    }
    setListening(false);
  };

  const sendTyped = () => {
    const text = typed.trim();
    if (!text) return;
    setTyped('');
    showMessage(text);
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="mx-auto w-full max-w-3xl px-5 pb-16 pt-6">
        <header>
          <h1 className="text-center text-[44px] font-black leading-tight text-[#FFD700]">
            Talk Together
          </h1>
          <p className="mt-3 text-center text-[29px] font-bold leading-snug text-white">
            Messages show, speak, and vibrate on this device.
          </p>
        </header>

        <main>
          <section
            aria-label="Message display"
            aria-live="polite"
            className={`mt-8 rounded-3xl border-8 bg-black p-7 text-center transition-colors duration-150 ${
              flashing ? 'border-white' : 'border-[#FFD700]'
            }`}
          >
            <p className="text-[48px] font-black leading-tight text-white">{message}</p>
          </section>

          <section aria-label="Quick phrases" className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {PHRASES.map((phrase) => (
              <button
                key={phrase.label}
                type="button"
                aria-label={phrase.aria}
                onClick={() => showMessage(phrase.label === 'Help / Wait' ? 'Help. Please wait.' : phrase.label)}
                className="landing-focus min-h-[90px] w-full rounded-3xl border-4 border-[#FFD700] bg-black px-6 py-5 text-[32px] font-black leading-tight text-white"
              >
                {phrase.label}
              </button>
            ))}
          </section>

          <section aria-label="Speak or type your own message" className="mt-10">
            <button
              type="button"
              aria-label={listening ? 'Listening. Release to stop.' : 'Hold to speak your message'}
              aria-pressed={listening}
              onPointerDown={startListening}
              onPointerUp={stopListening}
              onPointerLeave={stopListening}
              onKeyDown={(e) => {
                if ((e.key === ' ' || e.key === 'Enter') && !listening) startListening();
              }}
              onKeyUp={(e) => {
                if (e.key === ' ' || e.key === 'Enter') stopListening();
              }}
              className={`landing-focus min-h-[90px] w-full rounded-3xl border-4 px-6 py-5 text-[32px] font-black leading-tight ${
                listening ? 'border-white bg-[#FFD700] text-black' : 'border-[#FFD700] bg-black text-[#FFD700]'
              }`}
            >
              {listening ? 'Listening… release to stop' : 'Hold to Speak'}
            </button>

            {micNote ? (
              <p role="status" className="mt-4 text-center text-[29px] font-bold leading-snug text-white">
                {micNote}
              </p>
            ) : null}

            <label htmlFor="type-message" className="mt-8 block text-[29px] font-black leading-snug text-[#FFD700]">
              Or type your message
            </label>
            <input
              id="type-message"
              type="text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') sendTyped();
              }}
              aria-label="Type your message"
              autoComplete="off"
              className="landing-focus mt-3 min-h-[90px] w-full rounded-3xl border-4 border-[#FFD700] bg-black px-6 py-4 text-[32px] font-bold text-white placeholder:text-white/70"
              placeholder="Type here"
            />
            <button
              type="button"
              aria-label="Show and speak my typed message"
              onClick={sendTyped}
              className="landing-focus mt-5 min-h-[90px] w-full rounded-3xl border-4 border-[#FFD700] bg-black px-6 py-5 text-[32px] font-black leading-tight text-white"
            >
              Show My Message
            </button>
          </section>
        </main>

        <footer className="mt-12">
          <button
            type="button"
            aria-label="Open the LuminousHand learning app with letters, numbers, colors, and games"
            onClick={() => {
              buzz();
              onOpenApp();
            }}
            className="landing-focus min-h-[80px] w-full rounded-3xl border-4 border-[#FFD700] bg-black px-6 py-5 text-[32px] font-black leading-tight text-white"
          >
            Open LuminousHand Lessons
          </button>
          <p className="mt-8 text-center text-[29px] font-bold leading-snug text-white">
            No accounts. No tracking. Nothing leaves this device.
          </p>
        </footer>
      </div>
    </div>
  );
}
