import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Crown,
  History,
  Layers,
  Percent,
  Power,
  RotateCcw,
  Search,
  Tag,
} from 'lucide-react';
import { formatPKR } from '../data/catalog';
import {
  PRODUCT_CATEGORIES,
  type DiscountLogEntry,
  type Product,
  type ProductCategory,
  type SaleScope,
  type SaleSlot,
} from '../types/marketplace';
import {
  computeProductSaleBreakdown,
  describeSaleScope,
  saleSlotAppliesToProduct,
} from '../utils/sales';

interface OwnerDiscountPanelProps {
  ownerEmail: string;
  isOwner: boolean;
  hasMembership?: boolean;
  products: Product[];
  saleSlots: SaleSlot[];
  discountHistory: DiscountLogEntry[];
  onSaveSlot: (updatedSlot: SaleSlot, affectedCount: number) => void;
  onToggleSlot: (slotId: string, nextActive: boolean) => void;
  onTurnOffAllSales: () => void;
}

const PRESET_PERCENTS = [1, 30, 40, 50, 60, 70, 90];
const QUICK_REASONS = [
  'Christmas Sale',
  'Flash Deal',
  'Tech & Gaming Sale',
  'Clearance Sale',
  'Eid Sale',
];

export function OwnerDiscountPanel({
  ownerEmail,
  isOwner,
  hasMembership = false,
  products,
  saleSlots,
  discountHistory,
  onSaveSlot,
  onToggleSlot,
  onTurnOffAllSales,
}: OwnerDiscountPanelProps) {
  const [selectedSlotId, setSelectedSlotId] = useState<string>(saleSlots[0]?.id || 'sale-slot-1');
  const selectedSlot = saleSlots.find((s) => s.id === selectedSlotId) || saleSlots[0];

  const [draftActive, setDraftActive] = useState<boolean>(selectedSlot?.active ?? true);
  const [draftPercent, setDraftPercent] = useState<string>(String(selectedSlot?.percent ?? 50));
  const [draftReason, setDraftReason] = useState<string>(selectedSlot?.reason ?? '');
  const [draftScope, setDraftScope] = useState<SaleScope>(selectedSlot?.scope ?? 'all');
  const [draftCategory, setDraftCategory] = useState<ProductCategory>(
    selectedSlot?.category || 'Sports & Cricket'
  );
  const [draftProductIds, setDraftProductIds] = useState<string[]>(
    selectedSlot?.productIds || []
  );
  const [productFilter, setProductFilter] = useState('');
  const [error, setError] = useState('');
  const [showLog, setShowLog] = useState(false);

  // Sync draft editor when switching between Sale Slots 1–4
  useEffect(() => {
    if (!selectedSlot) return;
    setDraftActive(selectedSlot.active);
    setDraftPercent(String(selectedSlot.percent));
    setDraftReason(selectedSlot.reason);
    setDraftScope(selectedSlot.scope);
    setDraftCategory(selectedSlot.category || 'Sports & Cricket');
    setDraftProductIds(selectedSlot.productIds || []);
    setError('');
  }, [
    selectedSlotId,
    selectedSlot?.active,
    selectedSlot?.percent,
    selectedSlot?.reason,
    selectedSlot?.scope,
    selectedSlot?.category,
    selectedSlot?.productIds,
  ]);

  const activeCount = saleSlots.filter((s) => s.active && s.percent > 0).length;
  const numericDraftPct = Math.max(0, Math.min(99, Math.round(Number(draftPercent) || 0)));

  const draftSlot: SaleSlot = {
    ...selectedSlot,
    active: draftActive,
    percent: numericDraftPct,
    reason: draftReason.trim(),
    scope: draftScope,
    category: draftScope === 'category' ? draftCategory : undefined,
    productIds: draftScope === 'products' ? draftProductIds : undefined,
  };

  const simulatedSlots = useMemo(
    () => saleSlots.map((s) => (s.id === selectedSlot.id ? draftSlot : s)),
    [saleSlots, selectedSlot.id, draftSlot]
  );

  const previewProduct = useMemo(() => {
    const matched = products.find((p) => saleSlotAppliesToProduct({ ...draftSlot, active: true }, p));
    return matched || products[0] || null;
  }, [products, draftSlot]);

  const previewBreakdown = useMemo(
    () =>
      previewProduct
        ? computeProductSaleBreakdown(previewProduct, simulatedSlots, hasMembership)
        : null,
    [previewProduct, simulatedSlots, hasMembership]
  );

  const affectedCount = useMemo(() => {
    if (!draftActive || numericDraftPct <= 0) return 0;
    return products.filter((p) => saleSlotAppliesToProduct(draftSlot, p)).length;
  }, [products, draftActive, numericDraftPct, draftSlot]);

  const filteredProducts = useMemo(() => {
    const q = productFilter.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, productFilter]);

  function toggleProductSelection(productId: string) {
    setDraftProductIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    if (error) setError('');
  }

  function handleSaveSlot(e: React.FormEvent) {
    e.preventDefault();
    const raw = draftPercent.trim();
    const num = Number(raw);
    if (raw === '' || Number.isNaN(num) || num < 1 || num > 99) {
      setError('Enter any discount percentage between 1 and 99.');
      return;
    }
    const cleanReason = draftReason.trim();
    if (cleanReason.length < 2) {
      setError('A mandatory sale name or reason is required (e.g., Christmas Sale).');
      return;
    }
    if (draftScope === 'products' && draftProductIds.length === 0) {
      setError('Select at least one product for the Selected Products scope.');
      return;
    }

    const updated: SaleSlot = {
      ...selectedSlot,
      active: draftActive,
      percent: Math.round(num),
      reason: cleanReason,
      scope: draftScope,
      category: draftScope === 'category' ? draftCategory : undefined,
      productIds: draftScope === 'products' ? draftProductIds : undefined,
    };

    const count = updated.active
      ? products.filter((p) => saleSlotAppliesToProduct(updated, p)).length
      : 0;

    setError('');
    onSaveSlot(updated, count);
  }

  return (
    <section
      aria-label="Owner Multi-Sale Control Panel"
      data-testid="owner-discount-panel"
      className="bg-white rounded-2xl border-2 border-[#DC2626]/25 shadow-xs p-4 sm:p-5 space-y-4"
    >
      {/* Header + Side Example Badge */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-gray-100">
        <div className="space-y-0.5 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#DC2626] flex-wrap">
            {isOwner && <Crown className="w-3.5 h-3.5" />}
            <span>Owner Multi-Sale Manager</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[9px] font-bold leading-none ${
                isOwner ? 'bg-[#DC2626] text-white' : 'bg-emerald-600 text-white'
              }`}
            >
              {isOwner ? 'OWNER FREE ACCESS' : 'PAID PASS UNLOCKED'}
            </span>
            {isOwner && (
              <>
                <span aria-hidden="true" className="text-gray-300">·</span>
                <span className="font-medium normal-case tracking-normal text-gray-500 truncate">
                  {ownerEmail}
                </span>
              </>
            )}
          </div>
          <p className="text-xs text-gray-600">
            Run up to <strong>4 simultaneous stacked sales</strong>. Toggle each slot on/off, set any 1–99% discount, mandatory reason, and target scope.{' '}
            <strong className="text-[#DC2626] tabular-nums">{activeCount}/4 active.</strong>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Reference Example Badge */}
          <div className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5">
            <span className="text-[11px] font-medium text-red-800">Example:</span>
            <span className="px-2 py-0.5 rounded bg-[#DC2626] text-white text-xs font-bold tracking-tight tabular-nums">
              50% OFF
            </span>
          </div>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onTurnOffAllSales}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-gray-200 text-[11px] font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              All Off
            </button>
          )}
        </div>
      </div>

      {/* 4 Simultaneous Sale Slot Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {saleSlots.map((slot) => {
          const isSelected = slot.id === selectedSlot.id;
          return (
            <div
              key={slot.id}
              onClick={() => setSelectedSlotId(slot.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedSlotId(slot.id);
                }
              }}
              className={`rounded-xl border-2 p-3 transition-all cursor-pointer relative overflow-hidden ${
                isSelected
                  ? 'border-[#111827] bg-gray-50/70 shadow-xs'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <span
                aria-hidden="true"
                className="absolute left-0 top-0 bottom-0 w-1"
                style={{ backgroundColor: slot.active ? slot.color : '#D1D5DB' }}
              />
              <div className="flex items-start justify-between gap-2 pl-1.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                      Sale {slot.slotNumber}
                    </span>
                    <span
                      className={`text-[10px] font-bold tabular-nums px-1.5 py-[1px] rounded ${
                        slot.active
                          ? 'text-white'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                      style={slot.active ? { backgroundColor: slot.color } : undefined}
                    >
                      {slot.percent}% OFF
                    </span>
                  </div>
                  <p className="text-xs font-bold text-gray-900 truncate mt-1">
                    {slot.reason || 'Untitled Sale'}
                  </p>
                  <p className="text-[11px] text-gray-500 truncate mt-0.5">
                    {describeSaleScope(slot)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSlot(slot.id, !slot.active);
                  }}
                  aria-label={`${slot.active ? 'Disable' : 'Enable'} Sale Slot ${slot.slotNumber}`}
                  className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide transition-colors cursor-pointer ${
                    slot.active
                      ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <Power className="w-2.5 h-2.5" />
                  {slot.active ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Editor for Selected Slot + Stacked Price Preview */}
      <form onSubmit={handleSaveSlot} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start pt-2 border-t border-gray-100">
        <div className="lg:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-gray-900">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: selectedSlot.color }}
              />
              <span>Editing Sale Slot {selectedSlot.slotNumber}</span>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={draftActive}
                onChange={(e) => setDraftActive(e.target.checked)}
                className="w-4 h-4 accent-[#991B1B]"
              />
              <span>{draftActive ? 'Slot Active (live)' : 'Slot Inactive (paused)'}</span>
            </label>
          </div>

          {/* Discount % + Quick Presets */}
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <label htmlFor="slot-pct" className="text-xs font-semibold text-gray-800 block">
                Discount % (1–99)
              </label>
              <div className="relative w-28">
                <input
                  id="slot-pct"
                  type="number"
                  min={1}
                  max={99}
                  step={1}
                  value={draftPercent}
                  onChange={(e) => {
                    setDraftPercent(e.target.value);
                    if (error) setError('');
                  }}
                  className="w-full h-10 pl-3 pr-7 rounded-lg border border-gray-300 text-sm font-bold tabular-nums focus:border-[#DC2626] focus:outline-none"
                />
                <Percent className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-medium text-gray-500 block">Quick presets</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {PRESET_PERCENTS.map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => {
                      setDraftPercent(String(pct));
                      if (error) setError('');
                    }}
                    className={`h-10 px-2.5 rounded-lg border text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                      numericDraftPct === pct
                        ? 'bg-[#DC2626] border-[#DC2626] text-white'
                        : 'bg-[#FAFAFA] border-gray-200 text-gray-800 hover:border-[#DC2626]/50'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mandatory Reason / Sale Name */}
          <div className="space-y-1.5">
            <label htmlFor="slot-reason" className="text-xs font-semibold text-gray-800 block">
              Mandatory Sale Name / Reason <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="slot-reason"
              type="text"
              maxLength={80}
              value={draftReason}
              onChange={(e) => {
                setDraftReason(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Christmas Sale, Flash Deal, Tech & Gaming Sale..."
              className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
            />
            <div className="flex items-center gap-2 flex-wrap text-[11px]">
              <span className="text-gray-500">Quick fill:</span>
              {QUICK_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setDraftReason(r);
                    if (error) setError('');
                  }}
                  className="font-semibold text-[#DC2626] hover:underline cursor-pointer"
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Scope Selector: All / Category / Selected Products */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-gray-800 block">Target Scope</span>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex p-0.5 bg-gray-100 rounded-lg">
                {(
                  [
                    { id: 'all', label: 'All Items' },
                    { id: 'category', label: 'Category' },
                    { id: 'products', label: `Selected (${draftProductIds.length})` },
                  ] as { id: SaleScope; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setDraftScope(opt.id);
                      if (error) setError('');
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      draftScope === opt.id
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {draftScope === 'category' && (
                <select
                  aria-label="Select category for sale"
                  value={draftCategory}
                  onChange={(e) => setDraftCategory(e.target.value as ProductCategory)}
                  className="h-9 px-3 rounded-lg border border-gray-300 text-xs font-medium bg-white focus:border-[#DC2626] focus:outline-none"
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {draftScope === 'products' && (
              <div className="rounded-xl border border-gray-200 bg-[#FAFAFA] p-2.5 space-y-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productFilter}
                    onChange={(e) => setProductFilter(e.target.value)}
                    placeholder="Filter products to select..."
                    className="w-full h-8 pl-8 pr-3 rounded-lg border border-gray-200 bg-white text-xs focus:border-[#DC2626] focus:outline-none"
                  />
                </div>
                <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {filteredProducts.map((prod) => {
                    const checked = draftProductIds.includes(prod.id);
                    return (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => toggleProductSelection(prod.id)}
                        className={`px-2.5 py-1.5 rounded-lg border text-left text-[11px] flex items-center gap-2 transition-colors cursor-pointer ${
                          checked
                            ? 'bg-red-50 border-[#DC2626] text-gray-900 font-semibold'
                            : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'
                        }`}
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 border ${
                            checked
                              ? 'bg-[#DC2626] border-[#DC2626] text-white'
                              : 'border-gray-300'
                          }`}
                        >
                          {checked && <Check className="w-2.5 h-2.5" />}
                        </span>
                        <span className="truncate">{prod.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 h-10 px-5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Tag className="w-4 h-4" />
              <span>Save & Apply Sale {selectedSlot.slotNumber}</span>
            </button>
            <span className="text-xs text-gray-500 tabular-nums">
              {draftActive
                ? `Matches ${affectedCount} item${affectedCount === 1 ? '' : 's'}`
                : 'Currently paused'}
            </span>
            {discountHistory.length > 0 && (
              <button
                type="button"
                onClick={() => setShowLog((v) => !v)}
                className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-gray-600 hover:text-gray-900 cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                <span>{showLog ? 'Hide' : 'Show'} log ({discountHistory.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Stacked Price Live Preview */}
        <div className="lg:col-span-4 rounded-xl bg-[#FAFAFA] border border-gray-200 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-600 uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5 text-[#DC2626]" />
              Stacked Price Preview
            </span>
            {previewBreakdown && previewBreakdown.totalDiscountPercent > 0 && (
              <span
                className={`px-2 py-0.5 rounded text-white text-[10px] font-bold tabular-nums ${
                  previewBreakdown.membershipApplied ? 'bg-[#991B1B]' : 'bg-[#DC2626]'
                }`}
              >
                {previewBreakdown.membershipApplied
                  ? '89% OFF (Member)'
                  : `${previewBreakdown.totalDiscountPercent}% OFF TOTAL`}
              </span>
            )}
          </div>

          {previewProduct && previewBreakdown && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-gray-900 line-clamp-2">
                {previewProduct.title}
              </p>
              <div className="flex items-baseline gap-2 flex-wrap tabular-nums">
                <span className="font-display text-2xl font-bold text-[#DC2626]">
                  {formatPKR(previewBreakdown.finalPrice)}
                </span>
                {previewBreakdown.totalSavings > 0 && (
                  <span className="text-xs text-gray-400 line-through">
                    {formatPKR(previewBreakdown.originalPrice)}
                  </span>
                )}
              </div>

              <div className="pt-2 border-t border-gray-200 space-y-1 text-[11px]">
                {previewBreakdown.appliedSales.length === 0 ? (
                  <p className="text-gray-500">No active sales matching this item.</p>
                ) : (
                  previewBreakdown.appliedSales.map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-2">
                      <span className="text-gray-700 truncate">
                        <span
                          className="inline-block w-2 h-2 rounded-full mr-1.5"
                          style={{ backgroundColor: s.color }}
                        />
                        {s.slotNumber > 0 ? `Sale ${s.slotNumber}: ` : ''}
                        {s.reason}
                      </span>
                      <span className="font-bold text-gray-900 tabular-nums shrink-0">
                        -{s.percent}%
                      </span>
                    </div>
                  ))
                )}
                {previewBreakdown.totalSavings > 0 && (
                  <div className="flex items-center justify-between pt-1.5 border-t border-gray-200 font-semibold text-[#991B1B] tabular-nums">
                    <span>Total Saved</span>
                    <span>{formatPKR(previewBreakdown.totalSavings)}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </form>

      {showLog && discountHistory.length > 0 && (
        <div className="pt-3 border-t border-gray-100 divide-y divide-gray-100 max-h-40 overflow-y-auto">
          {discountHistory.map((entry) => (
            <div
              key={entry.id}
              className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <span className="font-bold text-[#DC2626] tabular-nums mr-2">
                  {entry.percent === 0 ? 'OFF' : `${entry.percent}% OFF`}
                </span>
                <span className="font-semibold text-gray-900">{entry.targetLabel}</span>
                <span aria-hidden="true" className="mx-1.5 text-gray-300">·</span>
                <span className="text-gray-700">{entry.reason}</span>
              </div>
              <span className="text-[11px] text-gray-500 tabular-nums shrink-0">
                {entry.affectedCount} item{entry.affectedCount === 1 ? '' : 's'} ·{' '}
                {new Date(entry.appliedAt).toLocaleTimeString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
