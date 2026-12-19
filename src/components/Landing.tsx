/**
 * Accessible landing page (Belinda's spec, Dec 19 2026).
 * Pitch black, extra-large white text, bright yellow headings/borders,
 * single column, semantic landmarks, thick focus outlines, haptic
 * vibration on every tap. Wording is honest: LuminousHand teaches ASL
 * so kids can learn, play, and connect — it is not a live chat app.
 */
import React from 'react';
import { speakWarm } from '../utils/voice';

const buzz = () => {
  try {
    navigator.vibrate?.(60);
  } catch {
    /* vibration unsupported */
  }
};

const bigButtonClass =
  'landing-focus block min-h-[80px] w-full rounded-3xl border-4 border-[#FFD700] bg-black px-6 py-5 text-center text-[32px] font-black leading-tight text-white';

export default function Landing({ onEnter }: { onEnter: (target: 'talk' | 'app') => void }) {
  const enter = (label: string, target: 'talk' | 'app') => {
    buzz();
    speakWarm(`${label}. Welcome to Luminous Hand. Learn it. Say it. Sign it. Live it.`, 'en', 1);
    onEnter(target);
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="mx-auto w-full max-w-3xl px-5 pb-16 pt-6">
        <a
          href="#start-communicating"
          aria-label="Skip to Start Talking button"
          onClick={buzz}
          className="landing-focus block min-h-[80px] w-full rounded-3xl border-4 border-[#FFD700] bg-black px-6 py-5 text-center text-[29px] font-black leading-tight text-[#FFD700]"
        >
          Skip to Start Talking
        </a>

        <header className="pt-12 text-center">
          <h1 className="text-[64px] font-black leading-none text-[#FFD700] sm:text-[88px]">LuminousHand</h1>
          <p className="mx-auto mt-8 max-w-2xl text-[29px] font-bold leading-snug text-white">
            An easy way for blind, deaf, and sighted and hearing kids to learn sign language, play, and connect together.
          </p>
          <p className="mt-6 text-[29px] font-black leading-snug text-[#FFD700]">
            Learn it. Say it. Sign it. Live it.
          </p>
          <button
            id="start-communicating"
            type="button"
            aria-label="Start Communicating — open the talk-together communication board"
            onClick={() => enter('Start Communicating', 'talk')}
            className={`${bigButtonClass} mt-10`}
          >
            Start Communicating
          </button>
        </header>

        <main>
          <section aria-labelledby="how-it-works" className="pt-16">
            <h2 id="how-it-works" className="text-center text-[44px] font-black leading-tight text-[#FFD700]">
              How It Works
            </h2>

            <section aria-labelledby="how-blind" className="mt-10 rounded-3xl border-4 border-[#FFD700] bg-black p-7">
              <h3 id="how-blind" className="text-[36px] font-black leading-tight text-[#FFD700]">
                1. For Blind &amp; Low-Vision Kids
              </h3>
              <p className="mt-4 text-[29px] font-bold leading-snug text-white">
                Giant touch buttons, spoken sign steps read out loud, Braille sounds you can hear, and vibration alerts you can feel.
              </p>
            </section>

            <section aria-labelledby="how-deaf" className="mt-8 rounded-3xl border-4 border-[#FFD700] bg-black p-7">
              <h3 id="how-deaf" className="text-[36px] font-black leading-tight text-[#FFD700]">
                2. For Deaf &amp; Hard-of-Hearing Kids
              </h3>
              <p className="mt-4 text-[29px] font-bold leading-snug text-white">
                Big high-contrast text, clear visual sign prompts, and written steps for every sign.
              </p>
            </section>

            <section aria-labelledby="how-sighted" className="mt-8 rounded-3xl border-4 border-[#FFD700] bg-black p-7">
              <h3 id="how-sighted" className="text-[36px] font-black leading-tight text-[#FFD700]">
                3. For Sighted &amp; Hearing Kids
              </h3>
              <p className="mt-4 text-[29px] font-bold leading-snug text-white">
                Learn the same signs with pictures, words, and games, so you can sign and play with all your friends.
              </p>
            </section>
          </section>
        </main>

        <footer className="pt-16">
          <button
            type="button"
            aria-label="Open LuminousHand — open the LuminousHand learning app"
            onClick={() => enter('Open LuminousHand', 'app')}
            className={bigButtonClass}
          >
            Open LuminousHand
          </button>
          <p className="mt-8 text-center text-[29px] font-bold leading-snug text-white">
            Free to learn. No ads. No tracking. No accounts.
          </p>
        </footer>
      </div>
    </div>
  );
}
