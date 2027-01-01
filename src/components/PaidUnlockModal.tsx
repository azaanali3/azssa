import { useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Gamepad2,
  Lock,
  ShieldAlert,
  Smartphone,
  SlidersHorizontal,
  Wallet,
  X,
} from 'lucide-react';
import { PANEL_PASS_PRICES, type LockedPanelType } from '../config/owner';
import { formatPKR } from '../data/catalog';

type PassPaymentMethod = 'JazzCash' | 'Easypaisa' | 'Card';

interface PaidUnlockModalProps {
  panel: LockedPanelType | null;
  verifiedEmail: string | null;
  onClose: () => void;
  onConfirmUnlock: (panel: LockedPanelType, method: PassPaymentMethod) => void;
}

const PASS_METHODS: { id: PassPaymentMethod; label: string; icon: typeof Wallet }[] = [
  { id: 'JazzCash', label: 'JazzCash', icon: Smartphone },
  { id: 'Easypaisa', label: 'Easypaisa', icon: Wallet },
  { id: 'Card', label: 'Card', icon: CreditCard },
];

export function PaidUnlockModal({
  panel,
  verifiedEmail,
  onClose,
  onConfirmUnlock,
}: PaidUnlockModalProps) {
  const [method, setMethod] = useState<PassPaymentMethod>('JazzCash');
  const [confirmedCheck, setConfirmedCheck] = useState(false);

  if (!panel) return null;

  const isOwnerPanel = panel === 'owner';
  const price = isOwnerPanel ? PANEL_PASS_PRICES.owner : PANEL_PASS_PRICES.game;
  const title = isOwnerPanel ? 'Unlock Owner Panel' : 'Unlock Game Panel';
  const Icon = isOwnerPanel ? SlidersHorizontal : Gamepad2;
  const features = isOwnerPanel
    ? [
        'Manage 4 simultaneous stackable sales (1–99%)',
        'Mandatory sale reason & live banner updates',
        'All items, category, or selected-product scopes',
      ]
    : [
        'Big Bazaar Spin & Win reward wheel',
        'Price Guess Blitz mini-arcade streak game',
        'Collect bonus coins & saved promo vouchers',
      ];

  function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!panel) return;
    onConfirmUnlock(panel, method);
    setConfirmedCheck(false);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-testid="paid-unlock-modal"
      className="fixed inset-0 z-[60] bg-white/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-md rounded-2xl border border-gray-200 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-gray-900 leading-tight">
                Paid Access Required
              </h2>
              <p className="text-xs text-gray-500 truncate">{title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close unlock dialog"
            className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-5 space-y-4">
          <div className="rounded-xl bg-[#FAFAFA] border border-gray-200 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-gray-900">
                <Icon className="w-4 h-4 text-[#DC2626]" />
                {isOwnerPanel ? 'Owner Panel Pass' : 'Game Panel Pass'}
              </span>
              <span className="font-display text-lg font-bold text-[#DC2626] tabular-nums">
                {formatPKR(price)}
              </span>
            </div>
            <ul className="space-y-1.5 text-xs text-gray-700">
              {features.map((feat) => (
                <li key={feat} className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-gray-700">Simulated Payment Method</p>
            <div className="grid grid-cols-3 gap-2">
              {PASS_METHODS.map(({ id, label, icon: PayIcon }) => {
                const active = method === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMethod(id)}
                    className={`h-10 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'border-[#DC2626] bg-red-50 text-[#DC2626]'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <PayIcon className="w-3.5 h-3.5" />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 flex items-start gap-2 text-[11px] text-amber-900 leading-snug">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>Simulated Demo Payment:</strong> No real money is charged.
              {verifiedEmail ? ` Signed in as ${verifiedEmail}.` : ' Browsing as guest.'}{' '}
              Your header badge stays <strong>PEOPLE PERSON</strong> (only the owner email receives the <strong>OWNER</strong> badge and free access).
            </span>
          </div>

          <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmedCheck}
              onChange={(e) => setConfirmedCheck(e.target.checked)}
              className="w-4 h-4 accent-[#DC2626]"
            />
            <span>Confirm simulated {formatPKR(price)} pass unlock via {method}</span>
          </label>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!confirmedCheck}
              className="flex-1 h-10 px-4 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Unlock {isOwnerPanel ? 'Owner Panel' : 'Game Panel'} ({formatPKR(price)})
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
