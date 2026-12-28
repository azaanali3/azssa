import { calcDiscountPercent } from '../data/catalog';
import type { Product, SaleSlot } from '../types/marketplace';

export const DEFAULT_SALE_SLOTS: SaleSlot[] = [
  {
    id: 'sale-slot-1',
    slotNumber: 1,
    active: true,
    percent: 50,
    reason: 'Christmas Sale',
    scope: 'all',
    color: '#DC2626',
  },
  {
    id: 'sale-slot-2',
    slotNumber: 2,
    active: true,
    percent: 30,
    reason: 'Flash Deal',
    scope: 'category',
    category: 'Sports & Cricket',
    color: '#E11D48',
  },
  {
    id: 'sale-slot-3',
    slotNumber: 3,
    active: true,
    percent: 20,
    reason: 'Tech & Gaming Sale',
    scope: 'category',
    category: 'Gaming',
    color: '#991B1B',
  },
  {
    id: 'sale-slot-4',
    slotNumber: 4,
    active: true,
    percent: 40,
    reason: 'Clearance Sale',
    scope: 'category',
    category: 'Electronics',
    color: '#111827',
  },
];

export const MEMBERSHIP_OVERRIDE_DISCOUNT_PERCENT = 89;

export interface AppliedSaleTag {
  id: string;
  slotNumber: number;
  percent: number;
  reason: string;
  color: string;
}

export interface ProductSaleBreakdown {
  originalPrice: number;
  finalPrice: number;
  totalDiscountPercent: number;
  totalSavings: number;
  appliedSales: AppliedSaleTag[];
  membershipApplied?: boolean;
}

export function saleSlotAppliesToProduct(slot: SaleSlot, product: Product): boolean {
  if (!slot.active || slot.percent <= 0) return false;
  if (slot.scope === 'all') return true;
  if (slot.scope === 'category') return product.category === slot.category;
  if (slot.scope === 'products') {
    return Array.isArray(slot.productIds) && slot.productIds.includes(product.id);
  }
  return false;
}

/**
 * Calculates final PKR price when 1–4 sales stack simultaneously on a product.
 *
 * CRITICAL MEMBERSHIP RULE:
 * Whenever ANY seasonal/active sale is running on Big Bazaar — even a 1% OFF sale —
 * users with active Big Bazaar Membership (including Owner, who gets it FREE)
 * automatically receive 89% OFF on Main Page products.
 */
export function computeProductSaleBreakdown(
  product: Product,
  saleSlots: SaleSlot[],
  hasMembership = false
): ProductSaleBreakdown {
  const originalPrice = Math.max(0, product.originalPrice || product.price);
  const anyStoreSaleActive = saleSlots.some((s) => s.active && s.percent > 0);
  const matching = saleSlots
    .filter((slot) => saleSlotAppliesToProduct(slot, product))
    .sort((a, b) => a.slotNumber - b.slotNumber);

  // Active Big Bazaar Membership guarantees 89% OFF whenever ANY store sale is running
  if (hasMembership && anyStoreSaleActive) {
    const memberMultiplier = 1 - MEMBERSHIP_OVERRIDE_DISCOUNT_PERCENT / 100;
    const finalPrice =
      originalPrice > 0 ? Math.max(1, Math.round(originalPrice * memberMultiplier)) : 0;
    const totalSavings = Math.max(0, originalPrice - finalPrice);
    const activeLabels: AppliedSaleTag[] = [
      {
        id: 'membership-override',
        slotNumber: 0,
        percent: MEMBERSHIP_OVERRIDE_DISCOUNT_PERCENT,
        reason: 'Membership Active',
        color: '#111827',
      },
      ...matching.map((s) => ({
        id: s.id,
        slotNumber: s.slotNumber,
        percent: s.percent,
        reason: s.reason,
        color: s.color,
      })),
    ];

    return {
      originalPrice,
      finalPrice,
      totalDiscountPercent: MEMBERSHIP_OVERRIDE_DISCOUNT_PERCENT,
      totalSavings,
      appliedSales: activeLabels,
      membershipApplied: true,
    };
  }

  if (matching.length === 0) {
    const fallbackDiscount = calcDiscountPercent(product.price, originalPrice);
    const fallbackReason = product.discountReason?.trim() || '';
    const hasCustomSellerDiscount =
      product.sellerId &&
      !product.id.startsWith('bz-prod-') &&
      fallbackDiscount > 0;
    const finalPrice = hasCustomSellerDiscount ? product.price : originalPrice;
    const totalDiscountPercent = hasCustomSellerDiscount ? fallbackDiscount : 0;
    return {
      originalPrice,
      finalPrice,
      totalDiscountPercent,
      totalSavings: Math.max(0, originalPrice - finalPrice),
      appliedSales:
        hasCustomSellerDiscount && fallbackReason
          ? [
              {
                id: 'seller-offer',
                slotNumber: 0,
                percent: fallbackDiscount,
                reason: fallbackReason,
                color: '#111827',
              },
            ]
          : [],
      membershipApplied: false,
    };
  }

  let priceMultiplier = 1;
  for (const slot of matching) {
    const clampedPct = Math.max(0, Math.min(99, slot.percent));
    priceMultiplier *= 1 - clampedPct / 100;
  }

  // Keep final price >= Rs. 1 and total effective discount <= 99%
  const clampedMultiplier = Math.max(0.01, priceMultiplier);
  const finalPrice =
    originalPrice > 0 ? Math.max(1, Math.round(originalPrice * clampedMultiplier)) : 0;
  const totalSavings = Math.max(0, originalPrice - finalPrice);
  const totalDiscountPercent =
    originalPrice > 0 ? Math.min(99, Math.round(((originalPrice - finalPrice) / originalPrice) * 100)) : 0;

  return {
    originalPrice,
    finalPrice,
    totalDiscountPercent,
    totalSavings,
    appliedSales: matching.map((s) => ({
      id: s.id,
      slotNumber: s.slotNumber,
      percent: s.percent,
      reason: s.reason,
      color: s.color,
    })),
    membershipApplied: false,
  };
}

export function describeSaleScope(slot: SaleSlot): string {
  if (slot.scope === 'all') return 'All Items';
  if (slot.scope === 'category') return slot.category || 'Category';
  const count = slot.productIds?.length || 0;
  return `${count} Selected Item${count === 1 ? '' : 's'}`;
}
