import { Coins } from 'lucide-react';
import { formatPKR } from '../data/catalog';

export interface CoinPack {
  id: string;
  coins: number;
  pricePkr: number;
  label: string;
  isBulkDemo?: boolean;
}

/** 1 PKR = 1 Coin base rate across all tiers */
export const STANDARD_COIN_PACKS: CoinPack[] = [
  { id: 'pack-500', coins: 500, pricePkr: 500, label: 'Starter Pack' },
  { id: 'pack-1000', coins: 1000, pricePkr: 1000, label: 'Popular Pack' },
  { id: 'pack-1500', coins: 1500, pricePkr: 1500, label: 'Value Pack' },
  { id: 'pack-2000', coins: 2000, pricePkr: 2000, label: 'Plus Pack' },
  { id: 'pack-3000', coins: 3000, pricePkr: 3000, label: 'Pro Pack' },
  { id: 'pack-8000', coins: 8000, pricePkr: 8000, label: 'Membership Ready' },
];

export const BULK_DEMO_PACKS: CoinPack[] = [
  { id: 'pack-12000', coins: 12000, pricePkr: 12000, label: 'Demo Bulk Pack', isBulkDemo: true },
  { id: 'pack-13000', coins: 13000, pricePkr: 13000, label: 'Demo Bulk Pack', isBulkDemo: true },
];

interface CoinShopSectionProps {
  coins: number;
  compact?: boolean;
  onSelectPack: (pack: CoinPack) => void;
}

export function CoinShopSection({ coins, compact = false, onSelectPack }: CoinShopSectionProps) {
  return (
    <section
      id="coin-shop-section"
      aria-label="Big Bazaar Coin Shop"
      data-testid="coin-shop-section"
      className="bg-white rounded-2xl border border-gray-200 overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-gray-900 leading-tight">
              Big Bazaar Coin Shop
            </h2>
            <p className="text-xs text-gray-500">
              Base rate: <strong className="text-gray-900">1 PKR = 1 Coin</strong> · Click Buy Pack for instant simulated checkout
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-bold text-amber-900 tabular-nums">
          <Coins className="w-4 h-4 text-amber-600" />
          Balance: {coins.toLocaleString('en-PK')} Coins
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Standard Tiers (500 – 8,000 coins) */}
        <div
          className={`grid gap-3 ${
            compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
          }`}
        >
          {STANDARD_COIN_PACKS.map((pack) => {
            const isMembershipTier = pack.coins === 8000;
            return (
              <div
                key={pack.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                  isMembershipTier
                    ? 'border-[#DC2626] bg-red-50/35'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block">
                    {pack.label}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-amber-500 shrink-0" />
                    <span className="font-display text-lg font-bold text-gray-900 tabular-nums">
                      {pack.coins.toLocaleString('en-PK')}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#DC2626] tabular-nums">
                    {formatPKR(pack.pricePkr)}
                  </p>
                </div>

                <button
                  type="button"
                  data-testid={`buy-coin-${pack.coins}`}
                  onClick={() => onSelectPack(pack)}
                  className={`w-full h-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    isMembershipTier
                      ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                      : 'bg-[#111827] hover:bg-gray-800 text-white'
                  }`}
                >
                  Buy Pack
                </button>
              </div>
            );
          })}
        </div>

        {/* High-Tier Demo / Bulk Reference Packs (12,000 & 13,000 Coins) */}
        <div className="rounded-xl bg-[#FAFAFA] border border-gray-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-700">
              High-Tier Demo / Bulk Reference Packs
            </p>
            <p className="text-xs text-gray-500">
              Instant simulated checkout (JazzCash, Easypaisa, or Credit Card PIN only). No real charge.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {BULK_DEMO_PACKS.map((pack) => (
              <button
                key={pack.id}
                type="button"
                data-testid={`buy-coin-${pack.coins}`}
                onClick={() => onSelectPack(pack)}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-white border border-gray-300 hover:border-[#DC2626] text-xs font-semibold text-gray-900 transition-colors cursor-pointer tabular-nums"
              >
                <Coins className="w-3.5 h-3.5 text-amber-500" />
                <span>{pack.coins.toLocaleString('en-PK')} Coins</span>
                <span aria-hidden="true" className="text-gray-300">·</span>
                <span className="text-[#DC2626] font-bold">{formatPKR(pack.pricePkr)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
