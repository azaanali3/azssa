import { useEffect, useState } from 'react';
import { AlertTriangle, RotateCcw, ShieldAlert, SlidersHorizontal } from 'lucide-react';
import { formatSlaCountdown, type CobraSafetyStatus } from '../types/team';

interface CobraWarningBannerProps {
  visible: boolean;
  status: CobraSafetyStatus;
  deadlineAt: number | null;
  onReset: () => void;
  onOpenCobraPanel: () => void;
}

/**
 * Global Owner-only Warning Alert Banner shown 10 minutes before Cobra Million Dollar
 * reaches a simulated Out-of-Control state (or while Out of Control).
 */
export function CobraWarningBanner({
  visible,
  status,
  deadlineAt,
  onReset,
  onOpenCobraPanel,
}: CobraWarningBannerProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!visible) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [visible]);

  if (!visible || (status !== 'warning' && status !== 'out_of_control')) {
    return null;
  }

  const remainingMs = deadlineAt ? Math.max(0, deadlineAt - now) : 0;
  const isOut = status === 'out_of_control';

  return (
    <div
      role="alert"
      data-testid="cobra-warning-banner"
      className={`sticky top-[64px] md:top-[70px] z-[35] border-b text-white px-3 sm:px-6 py-2.5 shadow-md ${
        isOut
          ? 'bg-[#7F1D1D] border-red-950'
          : 'bg-[#D97706] border-amber-700'
      }`}
    >
      <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {isOut ? (
            <ShieldAlert className="w-5 h-5 shrink-0 animate-pulse" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0 animate-pulse" />
          )}
          <div className="text-xs sm:text-sm leading-snug min-w-0">
            <strong className="font-extrabold mr-1.5 uppercase">
              {isOut
                ? 'BABA AI (بابا) OUT OF CONTROL:'
                : 'BABA AI (بابا) — 10-MINUTE WARNING:'}
            </strong>
            <span>
              {isOut
                ? 'Immediate Owner Reset required to restore safe control.'
                : 'Autonomous drift warning active. Reset now to return to safe Owner control.'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            data-testid="cobra-banner-countdown"
            className="inline-flex items-center px-2.5 py-1 rounded bg-black/30 font-mono text-xs font-extrabold tabular-nums"
          >
            {isOut ? '00:00' : formatSlaCountdown(remainingMs)}
          </span>
          <button
            type="button"
            onClick={onOpenCobraPanel}
            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Open</span>
          </button>
          <button
            type="button"
            data-testid="cobra-banner-reset-button"
            onClick={onReset}
            className="inline-flex items-center gap-1 h-7 px-3 rounded-lg bg-white hover:bg-red-50 text-[#DC2626] text-xs font-extrabold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
}
