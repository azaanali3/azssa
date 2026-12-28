import { Layers, Tag } from 'lucide-react';
import { STUDIO_IMAGES } from '../data/catalog';
import type { SaleSlot } from '../types/marketplace';
import { describeSaleScope } from '../utils/sales';

interface ActiveSalesStripProps {
  saleSlots: SaleSlot[];
  hasMembership?: boolean;
  onFilterBySale: (slot: SaleSlot) => void;
  onShopAllDeals: () => void;
}

export function ActiveSalesStrip({
  saleSlots,
  hasMembership = false,
  onFilterBySale,
  onShopAllDeals,
}: ActiveSalesStripProps) {
  const activeSales = saleSlots.filter((s) => s.active && s.percent > 0);
  if (activeSales.length === 0) return null;

  const gridColsClass =
    activeSales.length === 1
      ? 'grid-cols-1'
      : activeSales.length === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : activeSales.length === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : 'grid-cols-2 lg:grid-cols-4';

  return (
    <div className="space-y-3" data-testid="active-sales-strip">
      {/* Compact Hero Header showing stacked sale count — White & Red Theme */}
      <div className="relative rounded-2xl overflow-hidden bg-[#991B1B] border border-[#B91C1C] px-5 py-4 sm:px-7 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <img
          src={STUDIO_IMAGES.christmasAd}
          alt="Big Bazaar Active Stacked Sales"
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 w-full h-full object-cover object-right opacity-45"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#991B1B]/95 via-[#B91C1C]/90 to-[#DC2626]/65"
        />
        <div className="relative z-10 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/90 mb-1 flex-wrap">
            <Layers className="w-3.5 h-3.5" />
            <span>
              {activeSales.length} Simultaneous Sale{activeSales.length === 1 ? '' : 's'} Live
              {activeSales.length > 1 ? ' · Stackable Savings' : ''}
            </span>
            {hasMembership && (
              <span className="px-1.5 py-0.5 rounded bg-white text-[#DC2626] text-[10px] font-extrabold tracking-wide leading-none">
                89% OFF (Membership Active)
              </span>
            )}
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
            {hasMembership
              ? '89% OFF Everything — Membership Active'
              : `${activeSales.map((s) => `${s.percent}% ${s.reason}`).slice(0, 2).join(' + ')}${
                  activeSales.length > 2 ? ` + ${activeSales.length - 2} more` : ''
                }`}
          </h1>
          <p className="text-xs text-red-50 mt-0.5">
            {hasMembership
              ? `Even during low-percent sales (like 1% OFF), your Big Bazaar Membership locks in 89% OFF across all products.`
              : 'Matching sales stack automatically at Big Bazaar. Strikethrough original prices show total combined PKR savings.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onShopAllDeals}
          className="relative z-10 self-start sm:self-center shrink-0 px-4 py-2 rounded-lg bg-white hover:bg-red-50 text-[#DC2626] text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shadow-xs"
        >
          Shop Deals
        </button>
      </div>

      {/* Compact 1–4 Active Sale Cards */}
      <div className={`grid ${gridColsClass} gap-2.5`}>
        {activeSales.map((slot) => (
          <button
            key={slot.id}
            type="button"
            onClick={() => onFilterBySale(slot)}
            className="group bg-white rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-sm p-3 text-left flex items-center justify-between gap-2.5 transition-all cursor-pointer overflow-hidden relative"
          >
            <span
              aria-hidden="true"
              className="absolute left-0 top-0 bottom-0 w-1"
              style={{ backgroundColor: slot.color }}
            />
            <div className="min-w-0 pl-1.5">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  Sale {slot.slotNumber}
                </span>
                <span aria-hidden="true" className="text-gray-300">·</span>
                <span className="text-[10px] font-medium text-gray-600 truncate">
                  {describeSaleScope(slot)}
                </span>
              </div>
              <p className="text-xs sm:text-[13px] font-bold text-gray-900 truncate mt-0.5 group-hover:text-[#DC2626] transition-colors">
                {slot.reason}
              </p>
            </div>
            <span
              className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded text-white text-[11px] font-bold tabular-nums"
              style={{ backgroundColor: slot.color }}
            >
              <Tag className="w-3 h-3" />
              {slot.percent}% OFF
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
