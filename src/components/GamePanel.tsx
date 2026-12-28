import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Coins,
  Crown,
  Flame,
  Gamepad2,
  Gift,
  Lock,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { PANEL_PASS_PRICES } from '../config/owner';
import { applyImageFallback, formatPKR } from '../data/catalog';
import type { Product } from '../types/marketplace';

export interface GameState {
  coins: number;
  bestStreak: number;
  spinsCount: number;
  vouchers: string[];
  lastSpinAt: number | null;
  bonusSpins: number;
}

interface GamePanelProps {
  products: Product[];
  unlocked: boolean;
  isOwner: boolean;
  soundEnabled: boolean;
  gameState: GameState;
  onUpdateGameState: (updater: (prev: GameState) => GameState) => void;
  onRequestUnlock: () => void;
  onJumpToCoinShop: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

/** 2-hour cooldown between regular Wheel Spins */
export const COOLDOWN_MS = 2 * 60 * 60 * 1000;

/**
 * Exact Big Bazaar Weighted Wheel Odds (weights sum to 1.000):
 * - 600 Coins is ultra-rare with probability 0.001 (~1 in 1,000 spins).
 * - Try Again +2 Wheel Spins grants 2 extra bonus spins usable even during cooldown.
 */
export const JACKPOT_600_WEIGHT = 0.001; // ~1 in 1,000 spins

export const WHEEL_SEGMENTS = [
  { label: '100 Coins', shortLabel: '100', coins: 100, bonusSpins: 0, weight: 0.25, color: '#111827', rare: false },
  { label: 'Try Again', shortLabel: 'Retry', coins: 0, bonusSpins: 0, weight: 0.21, color: '#4B5563', rare: false },
  { label: 'Try Again +2 Wheel Spins', shortLabel: '+2 Spins', coins: 0, bonusSpins: 2, weight: 0.1, color: '#7C3AED', rare: false },
  { label: '200 Coins', shortLabel: '200', coins: 200, bonusSpins: 0, weight: 0.149, color: '#E11D48', rare: false },
  { label: '500 Coins', shortLabel: '500', coins: 500, bonusSpins: 0, weight: 0.04, color: '#D97706', rare: false },
  { label: '1 Coin', shortLabel: '1 Coin', coins: 1, bonusSpins: 0, weight: 0.25, color: '#374151', rare: false },
  { label: '600 Coins', shortLabel: '600!', coins: 600, bonusSpins: 0, weight: JACKPOT_600_WEIGHT, color: '#DC2626', rare: true },
] as const;

function pickWeightedSegmentIndex(): number {
  const totalWeight = WHEEL_SEGMENTS.reduce((sum, seg) => sum + seg.weight, 0);
  let r = Math.random() * totalWeight;
  for (let i = 0; i < WHEEL_SEGMENTS.length; i++) {
    r -= WHEEL_SEGMENTS[i].weight;
    if (r <= 0) return i;
  }
  return 0;
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

function playBeep(freq: number, durationMs: number, enabled: boolean) {
  if (!enabled) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    window.setTimeout(() => {
      osc.stop();
      ctx.close().catch(() => {});
    }, durationMs);
  } catch {
    // Ignore audio context errors on restricted browsers
  }
}

export function GamePanel({
  products,
  unlocked,
  isOwner,
  soundEnabled,
  gameState,
  onUpdateGameState,
  onRequestUnlock,
  onJumpToCoinShop,
  onNotify,
}: GamePanelProps) {
  const [arcadeTab, setArcadeTab] = useState<'spin' | 'blitz'>('spin');
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [lastWin, setLastWin] = useState<string>('');
  const [now, setNow] = useState<number>(() => Date.now());

  // Price Guess Blitz state
  const [roundIdx, setRoundIdx] = useState(0);
  const [streak, setStreak] = useState(0);
  const [blitzFeedback, setBlitzFeedback] = useState<string>('');

  // Live 1-second timer for 2-hour Wheel Spin cooldown
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const cooldownRemainingMs = gameState.lastSpinAt
    ? Math.max(0, gameState.lastSpinAt + COOLDOWN_MS - now)
    : 0;
  const isOnCooldown = cooldownRemainingMs > 0;
  const bonusSpins = gameState.bonusSpins || 0;
  const canSpin = !isOnCooldown || bonusSpins > 0;

  const blitzPair = useMemo(() => {
    const valid = products.filter((p) => p.price > 0);
    if (valid.length === 0) return { product: null, target: 1000 };
    const product = valid[roundIdx % valid.length];
    const offsetFactor = roundIdx % 2 === 0 ? 1.25 : 0.75;
    const rawTarget = Math.round((product.price * offsetFactor) / 50) * 50;
    const target = rawTarget === product.price ? product.price + 200 : Math.max(100, rawTarget);
    return { product, target };
  }, [products, roundIdx]);

  // STRICT LOCK: Non-owners without paid pass unlock see only the locked gate card
  if (!unlocked) {
    return (
      <section
        id="game-section"
        data-testid="game-panel-locked"
        className="bg-white rounded-2xl border border-gray-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-gray-100 text-gray-500 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-lg font-bold text-gray-900">
                Big Bazaar Game Panel
              </h2>
              <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-[10px] font-bold uppercase tracking-wider">
                Locked · Paid Access
              </span>
            </div>
            <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
              Weighted Wheel Spin (2h cooldown, +2 bonus spins slice, 600-coin jackpot) and Price Guess Blitz are free for the owner and require a paid pass for PEOPLE PERSON users.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRequestUnlock}
          className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-xs sm:text-sm font-semibold transition-colors shrink-0 cursor-pointer"
        >
          <Gamepad2 className="w-4 h-4" />
          <span>Unlock Game Panel ({formatPKR(PANEL_PASS_PRICES.game)})</span>
        </button>
      </section>
    );
  }

  function handleSpin() {
    if (spinning || !canSpin) return;

    const usingBonusSpin = isOnCooldown && bonusSpins > 0;
    const spinTimestamp = Date.now();
    setSpinning(true);
    setLastWin('');
    playBeep(440, 80, soundEnabled);

    // Deduct spin immediately (regular cooldown OR 1 bonus spin)
    onUpdateGameState((prev) => ({
      ...prev,
      lastSpinAt: usingBonusSpin ? prev.lastSpinAt : spinTimestamp,
      bonusSpins: usingBonusSpin ? Math.max(0, (prev.bonusSpins || 0) - 1) : prev.bonusSpins || 0,
    }));
    if (!usingBonusSpin) {
      setNow(spinTimestamp);
    }

    const winningIdx = pickWeightedSegmentIndex();
    const sliceDeg = 360 / WHEEL_SEGMENTS.length;
    const centerOfSlice = winningIdx * sliceDeg + sliceDeg / 2;
    const targetMod = (360 - centerOfSlice) % 360;
    const nextRotation = rotation + 1440 + ((targetMod - (rotation % 360) + 360) % 360);
    setRotation(nextRotation);

    window.setTimeout(() => {
      const seg = WHEEL_SEGMENTS[winningIdx];
      setSpinning(false);

      if (seg.bonusSpins > 0) {
        setLastWin(`Try Again +${seg.bonusSpins} Wheel Spins! Added to your bonus spins.`);
        playBeep(760, 180, soundEnabled);
        onUpdateGameState((prev) => ({
          ...prev,
          bonusSpins: (prev.bonusSpins || 0) + seg.bonusSpins,
          spinsCount: prev.spinsCount + 1,
        }));
        onNotify(`Try Again +${seg.bonusSpins} Wheel Spins awarded!`, 'success');
      } else if (seg.coins === 0) {
        setLastWin('Try Again — Better luck on your next spin!');
        playBeep(220, 140, soundEnabled);
        onUpdateGameState((prev) => ({
          ...prev,
          spinsCount: prev.spinsCount + 1,
        }));
        onNotify('Try Again! Come back after cooldown or use a bonus spin.', 'info');
      } else {
        setLastWin(
          seg.rare
            ? `JACKPOT! Won ${seg.coins} Coins (1-in-1,000 hit!)`
            : `Won ${seg.label}! Added to your live Coins balance.`
        );
        playBeep(seg.rare ? 880 : 660, seg.rare ? 260 : 120, soundEnabled);
        onUpdateGameState((prev) => ({
          ...prev,
          coins: prev.coins + seg.coins,
          spinsCount: prev.spinsCount + 1,
        }));
        onNotify(
          seg.rare
            ? 'JACKPOT! You hit the ultra-rare 600 Coins!'
            : `Won +${seg.coins} Coin${seg.coins === 1 ? '' : 's'}!`,
          'success'
        );
      }
    }, 2400);
  }

  function handleBlitzGuess(guess: 'higher' | 'lower') {
    if (!blitzPair.product) return;
    const isActuallyHigher = blitzPair.product.price > blitzPair.target;
    const correct =
      (guess === 'higher' && isActuallyHigher) ||
      (guess === 'lower' && !isActuallyHigher);

    if (correct) {
      const nextStreak = streak + 1;
      const bonus = 25 + nextStreak * 10;
      setStreak(nextStreak);
      setBlitzFeedback(
        `Correct! Actual price is ${formatPKR(blitzPair.product.price)} (+${bonus} Coins)`
      );
      playBeep(700, 110, soundEnabled);
      onUpdateGameState((prev) => ({
        ...prev,
        coins: prev.coins + bonus,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
      }));
    } else {
      setStreak(0);
      playBeep(240, 120, soundEnabled);
      setBlitzFeedback(
        `Missed! Actual price is ${formatPKR(blitzPair.product.price)}. Streak reset.`
      );
    }
    setRoundIdx((i) => i + 1);
  }

  const sliceAngle = 360 / WHEEL_SEGMENTS.length;
  const conicGradient = WHEEL_SEGMENTS.map((p, i) => {
    const start = (i * 100) / WHEEL_SEGMENTS.length;
    const end = ((i + 1) * 100) / WHEEL_SEGMENTS.length;
    return `${p.color} ${start.toFixed(2)}% ${end.toFixed(2)}%`;
  }).join(', ');

  return (
    <section
      id="game-section"
      data-testid="game-panel-unlocked"
      className="bg-white rounded-2xl border border-gray-200 overflow-hidden"
    >
      {/* Top Bar */}
      <div className="px-5 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#DC2626] text-white flex items-center justify-center shrink-0">
            <Gamepad2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-lg font-bold text-gray-900">
                Big Bazaar Game Panel
              </h2>
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider leading-none ${
                  isOwner ? 'bg-[#DC2626] text-white' : 'bg-emerald-600 text-white'
                }`}
              >
                {isOwner && <Crown className="w-2.5 h-2.5" />}
                {isOwner ? 'OWNER FREE ACCESS' : 'PAID PASS UNLOCKED'}
              </span>
            </div>
            <p className="text-xs text-gray-500">
              1 regular Wheel Spin every 2 hours · Bonus spins can be used anytime.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={onJumpToCoinShop}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2.5 py-1.5 rounded-lg tabular-nums cursor-pointer"
          >
            <Coins className="w-3.5 h-3.5" />
            {gameState.coins.toLocaleString('en-PK')} Coins
          </button>
          <div
            data-testid="bonus-spins-count"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-800 bg-purple-50 border border-purple-200 px-2.5 py-1.5 rounded-lg tabular-nums"
          >
            <Zap className="w-3.5 h-3.5" />
            Bonus: {bonusSpins}
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 bg-gray-100 px-2.5 py-1.5 rounded-lg tabular-nums">
            <Trophy className="w-3.5 h-3.5 text-[#DC2626]" />
            Best: {gameState.bestStreak}
          </div>
          <div className="inline-flex p-0.5 bg-gray-100 rounded-lg">
            <button
              type="button"
              onClick={() => setArcadeTab('spin')}
              className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                arcadeTab === 'spin' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600'
              }`}
            >
              Wheel Spin
            </button>
            <button
              type="button"
              onClick={() => setArcadeTab('blitz')}
              className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                arcadeTab === 'blitz' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600'
              }`}
            >
              Price Guess
            </button>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6">
        {arcadeTab === 'spin' ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {/* Weighted Wheel */}
            <div className="md:col-span-5 flex flex-col items-center justify-center">
              <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="absolute -top-2 z-20 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[16px] border-t-[#111827] drop-shadow"
                />
                <div
                  className="w-full h-full rounded-full border-4 border-white shadow-lg transition-transform duration-[2300ms] ease-out relative"
                  style={{
                    background: `conic-gradient(${conicGradient})`,
                    transform: `rotate(${rotation}deg)`,
                  }}
                >
                  {WHEEL_SEGMENTS.map((seg, idx) => {
                    const angle = idx * sliceAngle + sliceAngle / 2;
                    return (
                      <div
                        key={seg.label}
                        className="absolute inset-0 flex justify-center pt-5"
                        style={{ transform: `rotate(${angle}deg)` }}
                      >
                        <span className="text-[11px] font-bold text-white tracking-tight drop-shadow whitespace-nowrap">
                          {seg.shortLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  disabled={spinning || !canSpin}
                  onClick={handleSpin}
                  className="absolute z-10 w-16 h-16 rounded-full bg-white border-4 border-[#111827] text-xs font-extrabold uppercase tracking-wide text-[#DC2626] shadow-md hover:scale-105 disabled:opacity-55 disabled:cursor-not-allowed transition-transform cursor-pointer"
                >
                  {spinning ? '...' : canSpin ? 'SPIN' : 'WAIT'}
                </button>
              </div>
            </div>

            {/* Prize Table, Cooldown Countdown & Bonus Spins */}
            <div className="md:col-span-7 space-y-4">
              <div>
                <h3 className="font-display text-xl font-bold text-gray-900">
                  Weighted Wheel Spin (2-Hour Cooldown)
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  Land on <strong>Try Again +2 Wheel Spins</strong> to earn extra spins you can use right away during cooldown, or chase the ultra-rare <strong>600 Coins</strong> jackpot (~1 in 1,000).
                </p>
              </div>

              {isOnCooldown && (
                <div
                  data-testid="wheel-cooldown-timer"
                  className="rounded-xl bg-[#FAFAFA] border border-gray-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700">
                    <Clock className="w-4 h-4 text-[#DC2626]" />
                    Next regular spin available in
                  </span>
                  <span className="font-mono text-base font-bold text-[#111827] tabular-nums">
                    {formatCountdown(cooldownRemainingMs)}
                  </span>
                </div>
              )}

              {lastWin && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2.5 text-sm font-semibold text-emerald-900">
                  <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{lastWin}</span>
                </div>
              )}

              <div className="flex items-center gap-3 flex-wrap">
                <button
                  type="button"
                  disabled={spinning || !canSpin}
                  onClick={handleSpin}
                  className={`inline-flex items-center gap-2 h-11 px-6 rounded-xl text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
                    isOnCooldown && bonusSpins > 0
                      ? 'bg-[#7C3AED] hover:bg-[#6D28D9]'
                      : 'bg-[#DC2626] hover:bg-[#B91C1C]'
                  }`}
                >
                  {isOnCooldown && bonusSpins > 0 ? (
                    <Zap className="w-4 h-4" />
                  ) : (
                    <Gift className="w-4 h-4" />
                  )}
                  <span>
                    {spinning
                      ? 'Spinning...'
                      : !isOnCooldown
                      ? 'Spin Wheel (Ready)'
                      : bonusSpins > 0
                      ? `Use Bonus Spin (${bonusSpins} left)`
                      : `Cooldown ${formatCountdown(cooldownRemainingMs)}`}
                  </span>
                </button>
                <span className="text-xs text-gray-500 tabular-nums">
                  {gameState.spinsCount} spin{gameState.spinsCount === 1 ? '' : 's'} completed
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-gray-100">
                {WHEEL_SEGMENTS.map((seg) => (
                  <div
                    key={seg.label}
                    className="rounded-lg bg-[#FAFAFA] border border-gray-200 px-2.5 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold text-gray-900 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="truncate">{seg.label}</span>
                    </span>
                    <span className="text-[10px] font-medium text-gray-500 tabular-nums shrink-0">
                      {seg.rare
                        ? '1/1000'
                        : `${(seg.weight * 100).toFixed(seg.weight % 0.01 ? 1 : 0)}%`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {blitzPair.product && (
              <>
                <div className="md:col-span-4">
                  <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#FAFAFA] border border-gray-200">
                    <img
                      src={blitzPair.product.images[0]}
                      alt={blitzPair.product.title}
                      referrerPolicy="no-referrer"
                      onError={applyImageFallback}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="md:col-span-8 space-y-4">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#DC2626]">
                    <Flame className="w-4 h-4" />
                    <span className="tabular-nums">Current Streak: {streak}</span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg sm:text-xl font-bold text-gray-900">
                      {blitzPair.product.title}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      Is its current Big Bazaar sale price{' '}
                      <strong className="text-gray-900">higher</strong> or{' '}
                      <strong className="text-gray-900">lower</strong> than{' '}
                      <span className="font-display font-bold text-[#DC2626] tabular-nums">
                        {formatPKR(blitzPair.target)}
                      </span>
                      ?
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => handleBlitzGuess('higher')}
                      className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#111827] hover:bg-gray-800 text-white text-sm font-semibold cursor-pointer"
                    >
                      <ArrowUp className="w-4 h-4" />
                      <span>Higher than {formatPKR(blitzPair.target)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBlitzGuess('lower')}
                      className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold cursor-pointer"
                    >
                      <ArrowDown className="w-4 h-4" />
                      <span>Lower than {formatPKR(blitzPair.target)}</span>
                    </button>
                  </div>

                  {blitzFeedback && (
                    <p className="text-xs sm:text-sm font-medium text-gray-700 bg-[#FAFAFA] border border-gray-200 rounded-lg px-3.5 py-2">
                      {blitzFeedback}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
