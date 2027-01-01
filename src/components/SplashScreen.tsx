import { useEffect, useState } from 'react';

interface SplashScreenProps {
  /** Minimum display time in ms before smoothly fading out into the app. */
  durationMs?: number;
  onDone?: () => void;
}

/**
 * Full-screen hardware-accelerated Big Bazaar launch / splash screen.
 * Pure white (#FFFFFF) daylight backdrop matching the manifest background_color.
 */
export function SplashScreen({ durationMs = 750, onDone }: SplashScreenProps) {
  const [phase, setPhase] = useState<'visible' | 'fading' | 'done'>('visible');

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setPhase('fading');
    }, Math.max(250, durationMs));

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
      onDone?.();
    }, Math.max(250, durationMs) + 360);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [durationMs, onDone]);

  if (phase === 'done') return null;

  return (
    <div
      data-testid="pwa-splash-screen"
      aria-label="Loading Big Bazaar"
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#FFFFFF] text-[#111827] transition-opacity duration-300 ease-out will-change-[opacity] ${
        phase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-5 px-6 text-center">
        <div className="w-44 h-44 sm:w-52 sm:h-52 rounded-3xl overflow-hidden bg-white ring-1 ring-gray-200 shadow-sm shrink-0">
          <img
            src="/assets/aistudio/Big_Bazaar_Luxury_Shopping_Logo_14c29abe.png"
            alt="Big Bazaar Luxury Shopping Logo"
            className="w-full h-full object-contain"
            decoding="sync"
          />
        </div>
        <div className="w-28 h-1 rounded-full bg-gray-200 overflow-hidden">
          <div className="h-full w-1/2 rounded-full bg-[#d90429] animate-pulse" />
        </div>
      </div>
    </div>
  );
}
