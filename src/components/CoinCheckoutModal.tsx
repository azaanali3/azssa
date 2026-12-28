import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  CreditCard,
  Lock,
  ShieldAlert,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { formatPKR } from '../data/catalog';
import type { CoinPack } from './CoinShopSection';

export type CoinPayMethod = 'JazzCash' | 'Easypaisa' | 'Credit Card';

interface CoinCheckoutModalProps {
  pack: CoinPack | null;
  onClose: () => void;
  onConfirmPayment: (pack: CoinPack, method: CoinPayMethod) => void;
}

const METHODS: {
  id: CoinPayMethod;
  label: string;
  sublabel: string;
  icon: typeof Wallet;
}[] = [
  { id: 'JazzCash', label: 'JazzCash', sublabel: 'Instant Mobile Wallet', icon: Smartphone },
  { id: 'Easypaisa', label: 'Easypaisa', sublabel: 'Instant Mobile Wallet', icon: Wallet },
  { id: 'Credit Card', label: 'Credit Card', sublabel: 'PIN Only (Demo)', icon: CreditCard },
];

export function CoinCheckoutModal({
  pack,
  onClose,
  onConfirmPayment,
}: CoinCheckoutModalProps) {
  const [method, setMethod] = useState<CoinPayMethod>('JazzCash');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (pack) {
      setMethod('JazzCash');
      setPin('');
      setError('');
    }
  }, [pack]);

  if (!pack) return null;

  function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!pack) return;
    if (method === 'Credit Card') {
      const cleaned = pin.replace(/\D/g, '');
      if (cleaned.length < 4 || cleaned.length > 6) {
        setError('Enter a 4 to 6 digit numeric PIN to confirm.');
        return;
      }
    }
    setError('');
    onConfirmPayment(pack, method);
    setPin('');
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Coin Shop Payment Checkout"
      data-testid="coin-checkout-modal"
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl border border-gray-200 shadow-2xl my-auto">
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-gray-900 leading-tight truncate">
                Coin Shop Checkout
              </h2>
              <p className="text-[11px] text-gray-500 truncate">
                Simulated instant demo payment · No real charge
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close coin checkout"
            className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-5 space-y-4">
          {/* Selected Pack Summary */}
          <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-4 flex items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
                {pack.isBulkDemo ? 'Demo Bulk Reference Pack' : pack.label}
              </span>
              <p className="font-display text-xl font-bold text-gray-900 inline-flex items-center gap-1.5 tabular-nums">
                <Coins className="w-5 h-5 text-amber-500 shrink-0" />
                {pack.coins.toLocaleString('en-PK')} Coins
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 block">
                Total Due
              </span>
              <span className="font-display text-xl font-bold text-[#DC2626] tabular-nums">
                {formatPKR(pack.pricePkr)}
              </span>
            </div>
          </div>

          {/* Selectable Payment Methods */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-gray-800 block">
              Select Payment Method
            </span>
            <div className="grid grid-cols-3 gap-2">
              {METHODS.map(({ id, label, sublabel, icon: Icon }) => {
                const selected = method === id;
                return (
                  <button
                    key={id}
                    type="button"
                    data-testid={`coin-method-${id.toLowerCase().replace(/\s+/g, '-')}`}
                    onClick={() => {
                      setMethod(id);
                      setError('');
                      setPin('');
                    }}
                    className={`rounded-xl border-2 px-2 py-3 flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer ${
                      selected
                        ? 'border-[#DC2626] bg-red-50/60 text-[#DC2626]'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-xs font-bold leading-tight">{label}</span>
                    <span className="text-[9px] text-gray-500 leading-tight">{sublabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Conditional Method Details: Credit Card shows ONLY a masked numeric PIN input */}
          {method === 'Credit Card' ? (
            <div className="rounded-xl bg-[#FAFAFA] border border-gray-200 p-4 space-y-2">
              <label
                htmlFor="coin-card-pin"
                className="text-xs font-bold text-gray-800 inline-flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5 text-[#DC2626]" />
                Enter Card PIN (4–6 digits)
              </label>
              <input
                id="coin-card-pin"
                data-testid="coin-card-pin-input"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                autoFocus
                value={pin}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setPin(digitsOnly);
                  if (error) setError('');
                }}
                placeholder="••••"
                className="w-full h-11 px-4 rounded-lg bg-white border border-gray-300 text-center font-mono text-xl tracking-[0.4em] text-gray-900 placeholder:text-gray-400 focus:border-[#DC2626] focus:outline-none"
              />
              {error && (
                <p className="text-xs font-semibold text-red-600">{error}</p>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 px-3.5 py-2.5 flex items-center gap-2 text-xs text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Instant simulated <strong>{method}</strong> wallet confirmation — click Confirm / Pay below.
              </span>
            </div>
          )}

          {/* Simulated Demo Notice */}
          <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-start gap-2">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-700" />
            <span>
              Demo checkout only — no real bank or wallet charge occurs. Coins are credited instantly to LocalStorage.
            </span>
          </p>

          {/* Actions */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-4 rounded-xl border border-gray-300 bg-white text-xs sm:text-sm font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="coin-confirm-pay-button"
              className="flex-1 h-11 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer tabular-nums"
            >
              Confirm / Pay {formatPKR(pack.pricePkr)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
