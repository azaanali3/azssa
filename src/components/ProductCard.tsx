import { memo, useState } from 'react';
import { Heart, Package, ShoppingCart } from 'lucide-react';
import { calcDiscountPercent, formatPKR } from '../data/catalog';
import type { Product } from '../types/marketplace';
import type { ProductSaleBreakdown } from '../utils/sales';

interface ProductCardProps {
  product: Product;
  saleBreakdown?: ProductSaleBreakdown;
  liked?: boolean;
  onToggleLike?: (productId: string) => void;
  onSelect: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export const ProductCard = memo(function ProductCard({
  product,
  saleBreakdown,
  liked = false,
  onToggleLike,
  onSelect,
  onAddToCart,
}: ProductCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const originalPrice = saleBreakdown ? saleBreakdown.originalPrice : product.originalPrice;
  const finalPrice = saleBreakdown ? saleBreakdown.finalPrice : product.price;
  const discount = saleBreakdown
    ? saleBreakdown.totalDiscountPercent
    : typeof product.discountPercent === 'number'
    ? product.discountPercent
    : calcDiscountPercent(finalPrice, originalPrice);
  const savings = saleBreakdown
    ? saleBreakdown.totalSavings
    : Math.max(0, originalPrice - finalPrice);
  const appliedSales = saleBreakdown?.appliedSales || [];
  const reasonLabel =
    appliedSales.length > 0
      ? appliedSales.map((s) => s.reason).join(' + ')
      : product.discountReason?.trim() || '';
  const mainImage = product.images[0];
  const outOfStock = product.stock <= 0;

  return (
    <article className="relative group bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col hover:border-[#DC2626]/50 hover:shadow-md transition-all duration-200">
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="relative aspect-[4/3] w-full bg-[#FAFAFA] overflow-hidden cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DC2626]"
      >
        {!imgFailed && mainImage ? (
          <img
            src={mainImage}
            alt={product.title}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gray-100 text-gray-500 p-3 text-center">
            <Package className="w-7 h-7 mb-1 text-[#DC2626]" />
            <span className="text-[11px] font-medium line-clamp-2">{product.title}</span>
          </div>
        )}

        {discount > 0 && (
          <div className="absolute top-2 left-2 flex flex-col items-start gap-1 max-w-[90%]">
            <span
              className={`px-1.5 py-0.5 rounded text-white text-[10px] font-bold tracking-tight tabular-nums shadow-xs ${
                saleBreakdown?.membershipApplied
                  ? 'bg-[#991B1B]'
                  : discount >= 50
                  ? 'bg-[#DC2626]'
                  : 'bg-[#E11D48]'
              }`}
            >
              {saleBreakdown?.membershipApplied
                ? '89% OFF (Membership Active)'
                : `${discount}% OFF`}
            </span>
            {!saleBreakdown?.membershipApplied && appliedSales.length > 1 && (
              <span className="px-1.5 py-[1px] rounded bg-[#111827]/90 text-white text-[9px] font-semibold leading-tight shadow-xs">
                {appliedSales.length} Sales Stacked
              </span>
            )}
          </div>
        )}

        {outOfStock && (
          <div className="absolute inset-0 bg-white/75 flex items-center justify-center">
            <span className="px-2.5 py-1 rounded bg-gray-900 text-white text-[11px] font-semibold">
              Sold Out
            </span>
          </div>
        )}
      </button>

      {onToggleLike && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleLike(product.id);
          }}
          aria-pressed={liked}
          aria-label={liked ? `Unlike ${product.title}` : `Like ${product.title}`}
          data-testid={`like-product-${product.id}`}
          className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center shadow-xs border transition-colors cursor-pointer z-[2] ${
            liked
              ? 'bg-[#DC2626] border-[#DC2626] text-white'
              : 'bg-white/90 border-gray-200 text-gray-500 hover:text-[#DC2626]'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
        </button>
      )}

      <div className="flex-1 flex flex-col p-3">
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="text-left text-[13px] font-semibold text-gray-900 leading-snug line-clamp-2 min-h-[2.25rem] hover:text-[#DC2626] transition-colors cursor-pointer"
        >
          {product.title}
        </button>

        <div className="mt-2 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="font-display text-sm sm:text-[15px] font-bold text-[#DC2626] tabular-nums leading-tight">
              {formatPKR(finalPrice)}
            </p>
            {savings > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                <span className="text-[11px] text-gray-400 line-through tabular-nums leading-tight">
                  {formatPKR(originalPrice)}
                </span>
                <span className="text-[10px] font-semibold text-[#991B1B] tabular-nums leading-tight">
                  Save {formatPKR(savings)}
                </span>
              </div>
            )}
            {discount > 0 && reasonLabel && (
              <p
                title={reasonLabel}
                className="text-[10px] font-medium text-gray-500 truncate mt-0.5"
              >
                {reasonLabel}
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onAddToCart(product)}
            aria-label={`Add ${product.title} to cart`}
            className="w-8 h-8 rounded-lg bg-[#FAFAFA] border border-gray-200 text-gray-800 hover:bg-[#DC2626] hover:border-[#DC2626] hover:text-white flex items-center justify-center disabled:opacity-40 disabled:pointer-events-none transition-colors shrink-0 cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
});
