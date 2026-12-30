import { useEffect, useState } from 'react';

interface SplashScreenProps {
  /** Extra minimum display time in ms (longer on installed PWA launch for a polished reveal). */
  durationMs?: number;
  onDone?: () => void;
}

/**
 * Full-screen hardware-accelerated Big Bazaar launch / splash screen.
 * Shows the Big Bazaar Luxury Shopping Logo on open, then smoothly fades
 * out into the full app without blocking subsequent interaction or 60fps.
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
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#9B0A16] bg-gradient-to-br from-[#CB1625] via-[#9B0A16] to-[#580201] text-white transition-opacity duration-300 ease-out will-change-[opacity] ${
        phase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-4 px-6 text-center">
        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-[28px] overflow-hidden shadow-2xl ring-2 ring-white/25 bg-[#9B0A16] shrink-0">
          <img
            src="/pwa-512x512.png"
            alt="Big Bazaar Luxury Shopping Logo"
            className="w-full h-full object-cover"
            decoding="sync"
          />
        </div>
        <div className="space-y-1">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Big Bazaar
          </h1>
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-red-100/90">
            Buy &amp; Sell Marketplace
          </p>
        </div>
        <div className="w-24 h-1 rounded-full bg-white/20 overflow-hidden mt-1">
          <div className="h-full w-1/2 rounded-full bg-white animate-pulse" />
        </div>
      </div>
    </div>
  );
}
