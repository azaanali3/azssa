import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Store,
  Truck,
  X,
} from 'lucide-react';
import { applyImageFallback, calcDiscountPercent, formatPKR } from '../data/catalog';
import { FIELD_LIMITS, type Product, type Review } from '../types/marketplace';
import type { ProductSaleBreakdown } from '../utils/sales';

interface ProductDetailModalProps {
  product: Product | null;
  saleBreakdown?: ProductSaleBreakdown | null;
  reviews: Review[];
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
  onAddReview: (productId: string, rating: number, comment: string, authorName: string) => void;
  defaultAuthorName: string;
}

export function ProductDetailModal({
  product,
  saleBreakdown,
  reviews,
  onClose,
  onAddToCart,
  onBuyNow,
  onAddReview,
  defaultAuthorName,
}: ProductDetailModalProps) {
  const [imageIndex, setImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [authorInput, setAuthorInput] = useState(defaultAuthorName);

  useEffect(() => {
    setImageIndex(0);
    setQuantity(1);
    setCommentInput('');
    setRatingInput(5);
    setAuthorInput(defaultAuthorName);
  }, [product?.id, defaultAuthorName]);

  if (!product) return null;

  const images = product.images.length > 0 ? product.images : [''];
  const currentImg = images[imageIndex] || images[0];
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
  const discountReason = product.discountReason?.trim() || '';
  const outOfStock = product.stock <= 0;

  function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!product || commentInput.trim().length < 3) return;
    onAddReview(
      product.id,
      ratingInput,
      commentInput.trim(),
      authorInput.trim() || 'Verified Buyer'
    );
    setCommentInput('');
    setRatingInput(5);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={product.title}
      className="fixed inset-0 z-50 bg-white/80 backdrop-blur-sm flex items-end md:items-center justify-center md:p-6 overflow-hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-5xl h-[94vh] md:h-auto md:max-h-[90vh] rounded-t-2xl md:rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Top bar */}
        <div className="px-4 md:px-6 h-14 border-b border-gray-200 flex items-center justify-between gap-4 shrink-0">
          <div className="text-xs sm:text-sm text-gray-500 truncate">
            <span>{product.category}</span>
            <span aria-hidden="true" className="mx-1.5">/</span>
            <span className="text-gray-900 font-medium">{product.storeName}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="w-9 h-9 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
            {/* Gallery */}
            <div className="lg:col-span-6 space-y-3">
              <div className="relative aspect-[4/3] rounded-xl bg-[#FAFAFA] border border-gray-200 overflow-hidden">
                {currentImg ? (
                  <img
                    src={currentImg}
                    alt={`${product.title} view ${imageIndex + 1}`}
                    referrerPolicy="no-referrer"
                    onError={applyImageFallback}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">
                    <Package className="w-12 h-12" />
                  </div>
                )}

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous image"
                      onClick={() => setImageIndex((i) => (i - 1 + images.length) % images.length)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-gray-200 flex items-center justify-center text-gray-800 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next image"
                      onClick={() => setImageIndex((i) => (i + 1) % images.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-gray-200 flex items-center justify-center text-gray-800 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              {images.length > 1 && (
                <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                  {images.map((img, i) => (
                    <button
                      key={`${product.id}-thumb-${i}`}
                      type="button"
                      onClick={() => setImageIndex(i)}
                      className={`w-16 h-16 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                        i === imageIndex ? 'border-[#DC2626]' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <img
                        src={img}
                        alt={`Thumbnail ${i + 1}`}
                        referrerPolicy="no-referrer"
                        onError={applyImageFallback}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Purchase module */}
            <div className="lg:col-span-6 space-y-5">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-gray-900 leading-tight mb-2">
                  {product.title}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-gray-600">
                  <span className="inline-flex items-center gap-1 font-semibold text-gray-900">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span className="tabular-nums">
                      {product.reviewCount > 0 ? product.rating.toFixed(1) : 'New'}
                    </span>
                  </span>
                  <span className="tabular-nums">{product.reviewCount} Reviews</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{product.soldCount.toLocaleString()} Sold</span>
                </div>
              </div>

              <div className="py-4 border-y border-gray-200 space-y-2">
                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="font-display text-3xl font-bold text-[#DC2626] tabular-nums">
                    {formatPKR(finalPrice)}
                  </span>
                  {originalPrice > finalPrice && (
                    <span className="text-base text-gray-400 line-through tabular-nums">
                      {formatPKR(originalPrice)}
                    </span>
                  )}
                  {discount > 0 && (
                    <span
                      className={`text-xs font-bold px-2 py-1 rounded tabular-nums ${
                        saleBreakdown?.membershipApplied
                          ? 'bg-[#991B1B] text-white'
                          : discount >= 50
                          ? 'bg-[#DC2626] text-white'
                          : 'text-[#DC2626] bg-red-50'
                      }`}
                    >
                      {saleBreakdown?.membershipApplied
                        ? '89% OFF (Membership Active)'
                        : `${discount}% OFF`}
                    </span>
                  )}
                </div>
                {savings > 0 && (
                  <p className="text-xs font-semibold text-[#991B1B] tabular-nums">
                    {saleBreakdown?.membershipApplied
                      ? `Membership savings: ${formatPKR(savings)} (automatic 89% OFF during active sale)`
                      : `Total savings: ${formatPKR(savings)} (${discount}% combined discount)`}
                  </p>
                )}
                {appliedSales.length > 0 ? (
                  <div className="pt-1 space-y-1">
                    {appliedSales.map((s) => (
                      <div key={s.id} className="flex items-center gap-2 text-xs text-gray-700">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: s.color }}
                        />
                        <span className="font-semibold text-gray-900">
                          {s.slotNumber > 0 ? `Sale ${s.slotNumber}: ` : ''}
                          {s.reason}
                        </span>
                        <span className="text-gray-500 tabular-nums">({s.percent}% OFF)</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  discount > 0 &&
                  discountReason && (
                    <p className="text-xs text-gray-700">
                      <span className="font-semibold text-gray-900">Sale / Reason:</span>{' '}
                      {discountReason}
                    </p>
                  )
                )}
                <p className="pt-1 text-xs text-gray-600 tabular-nums">
                  {outOfStock ? 'Currently out of stock' : `${product.stock} units available`}
                </p>
              </div>

              <div className="space-y-2.5 text-sm text-gray-700">
                <div className="flex items-center gap-2.5">
                  <Truck className="w-4 h-4 text-[#DC2626] shrink-0" />
                  <span>
                    {product.freeShipping
                      ? 'Free Standard Delivery'
                      : `Standard Delivery: ${formatPKR(product.shippingFee)}`}
                    <span className="text-gray-500"> · Est. {product.estimatedDelivery}</span>
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>7-day return protection & Cash on Delivery available</span>
                </div>
              </div>

              {!outOfStock && (
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium text-gray-700">Quantity</span>
                  <div className="inline-flex items-center border border-gray-300 rounded-lg overflow-hidden">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-9 h-9 flex items-center justify-center hover:bg-gray-100 text-gray-700 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-10 text-center text-sm font-semibold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                      className="w-9 h-9 flex items-center justify-center hover:bg-gray-100 text-gray-700 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => {
                    onAddToCart(product, quantity);
                    onClose();
                  }}
                  className="h-12 rounded-xl border-2 border-[#DC2626] text-[#DC2626] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-red-50 disabled:opacity-50 disabled:pointer-events-none transition-colors cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>Add to Cart</span>
                </button>
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => {
                    onBuyNow(product, quantity);
                    onClose();
                  }}
                  className="h-12 rounded-xl bg-[#DC2626] text-white font-semibold text-sm hover:bg-[#B91C1C] disabled:opacity-50 disabled:pointer-events-none transition-colors cursor-pointer"
                >
                  Buy Now
                </button>
              </div>

              <div className="pt-4 border-t border-gray-200 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#FAFAFA] border border-gray-200 flex items-center justify-center text-[#111827] shrink-0">
                  <Store className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{product.storeName}</p>
                  <p className="text-xs text-gray-500 truncate">
                    Sold by {product.sellerName} · {product.sellerRating.toFixed(1)}★ Store Rating
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-gray-200">
            <h3 className="font-display text-lg font-semibold text-gray-900 mb-2">
              Product Description
            </h3>
            <p className="text-sm sm:text-[15px] leading-relaxed text-gray-700 whitespace-pre-line max-w-3xl">
              {product.description}
            </p>
          </div>

          <div className="pt-6 border-t border-gray-200 space-y-5">
            <h3 className="font-display text-lg font-semibold text-gray-900">
              Customer Reviews ({reviews.length})
            </h3>

            <form onSubmit={handleSubmitReview} className="bg-[#FAFAFA] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <input
                  type="text"
                  value={authorInput}
                  onChange={(e) => setAuthorInput(e.target.value)}
                  maxLength={50}
                  placeholder="Your name"
                  className="h-9 px-3 rounded-lg border border-gray-200 bg-white text-sm focus:border-[#DC2626] focus:outline-none"
                />
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      aria-label={`Rate ${star} stars`}
                      onClick={() => setRatingInput(star)}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= ratingInput ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                maxLength={FIELD_LIMITS.reviewMax}
                rows={2}
                placeholder="Share quality, fit, delivery speed, or seller experience..."
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-[#DC2626] focus:outline-none resize-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={commentInput.trim().length < 3}
                  className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-gray-800 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Post Review
                </button>
              </div>
            </form>

            {reviews.length === 0 ? (
              <p className="text-sm text-gray-500">No reviews yet. Be the first to review this product.</p>
            ) : (
              <div className="divide-y divide-gray-200">
                {reviews.map((rev) => (
                  <div key={rev.id} className="py-4 space-y-1.5">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-semibold text-gray-900">{rev.authorName}</span>
                      <span aria-hidden="true" className="text-gray-300">·</span>
                      <span className="inline-flex items-center gap-0.5">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        ))}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
