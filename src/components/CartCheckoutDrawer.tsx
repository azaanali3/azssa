import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
  Trash2,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { applyImageFallback, calcDiscountPercent, formatPKR } from '../data/catalog';
import {
  FIELD_LIMITS,
  type CartItem,
  type Order,
  type PaymentMethod,
} from '../types/marketplace';

export interface SavedShippingInfo {
  fullName: string;
  phone: string;
  city: string;
  postalCode: string;
  address: string;
  whatsappConfirmed?: boolean;
  whatsappNumber?: string;
}

interface CartCheckoutDrawerProps {
  open: boolean;
  initialStep?: 'cart' | 'checkout';
  onClose: () => void;
  items: CartItem[];
  savedShipping: SavedShippingInfo;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onPlaceOrder: (payload: {
    shipping: SavedShippingInfo;
    paymentMethod: PaymentMethod;
    subtotal: number;
    deliveryFee: number;
    total: number;
  }) => Order;
  onViewOrders: () => void;
}

const FREE_SHIPPING_THRESHOLD = 5000;

const PAYMENT_OPTIONS: { id: PaymentMethod; label: string; desc: string; icon: typeof Truck }[] = [
  { id: 'COD', label: 'Cash on Delivery', desc: 'Pay when parcel arrives', icon: Truck },
  { id: 'Card', label: 'Credit / Debit Card', desc: 'Visa or Mastercard', icon: CreditCard },
  { id: 'JazzCash', label: 'JazzCash Wallet', desc: 'Instant mobile wallet', icon: Smartphone },
  { id: 'Easypaisa', label: 'Easypaisa Wallet', desc: 'Quick account transfer', icon: Wallet },
];

export function CartCheckoutDrawer({
  open,
  initialStep = 'cart',
  onClose,
  items,
  savedShipping,
  onUpdateQuantity,
  onRemoveItem,
  onPlaceOrder,
  onViewOrders,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>(initialStep);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [fullName, setFullName] = useState(savedShipping.fullName);
  const [phone, setPhone] = useState(savedShipping.phone);
  const [city, setCity] = useState(savedShipping.city);
  const [address, setAddress] = useState(savedShipping.address);
  const [postalCode, setPostalCode] = useState(savedShipping.postalCode);
  const [whatsappConfirmed, setWhatsappConfirmed] = useState(
    Boolean(savedShipping.whatsappConfirmed)
  );
  const [whatsappNumber, setWhatsappNumber] = useState(savedShipping.whatsappNumber || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (open) {
      setStep(initialStep);
      setPlacedOrder(null);
      setFormError('');
      setFullName(savedShipping.fullName);
      setPhone(savedShipping.phone);
      setCity(savedShipping.city);
      setAddress(savedShipping.address);
      setPostalCode(savedShipping.postalCode);
      setWhatsappConfirmed(Boolean(savedShipping.whatsappConfirmed));
      setWhatsappNumber(savedShipping.whatsappNumber || '');
    }
  }, [open, initialStep, savedShipping]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const originalSubtotal = items.reduce(
    (sum, item) => sum + Math.max(item.originalPrice || item.price, item.price) * item.quantity,
    0
  );
  const totalSavings = Math.max(0, originalSubtotal - subtotal);
  const rawShipping = items.reduce(
    (sum, item) => sum + (item.freeShipping ? 0 : item.shippingFee),
    0
  );
  const deliveryFee = subtotal >= FREE_SHIPPING_THRESHOLD || items.length === 0 ? 0 : rawShipping;
  const total = subtotal + deliveryFee;
  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0) return;
    if (fullName.trim().length < 2 || phone.trim().length < 6) {
      setFormError('Please enter your full name and phone number.');
      return;
    }
    setFormError('');
    const order = onPlaceOrder({
      shipping: {
        fullName: fullName.trim(),
        phone: phone.trim(),
        city: city.trim(),
        postalCode: postalCode.trim(),
        address: address.trim(),
        whatsappConfirmed,
        whatsappNumber: whatsappConfirmed ? (whatsappNumber.trim() || phone.trim()) : '',
      },
      paymentMethod,
      subtotal,
      deliveryFee,
      total,
    });
    setPlacedOrder(order);
    setStep('success');
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart and checkout"
      className="fixed inset-0 z-50 bg-white/80 backdrop-blur-sm flex justify-end"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl">
        <div className="px-5 h-16 border-b border-gray-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                aria-label="Back to cart"
                onClick={() => setStep('cart')}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-700 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-display text-lg font-bold text-gray-900">
              {step === 'cart'
                ? `Shopping Cart (${items.reduce((a, b) => a + b.quantity, 0)})`
                : step === 'checkout'
                ? 'Checkout'
                : 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="w-9 h-9 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'success' && placedOrder ? (
          <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="font-display text-2xl font-bold text-gray-900 mb-1">
              Order {placedOrder.orderNumber} Confirmed
            </h3>
            <p className="text-sm text-gray-600 mb-6">
              Preparing shipment to {placedOrder.shippingCity}. Track delivery anytime under Orders.
            </p>
            <div className="w-full bg-[#FAFAFA] rounded-xl p-4 text-left text-sm space-y-2 mb-6">
              <div className="flex justify-between">
                <span className="text-gray-600">Payment</span>
                <span className="font-semibold text-gray-900">{placedOrder.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Status</span>
                <span className="font-semibold text-[#DC2626]">{placedOrder.status}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-gray-200">
                <span className="font-semibold text-gray-900">Total Amount</span>
                <span className="font-display font-bold text-gray-900 tabular-nums">
                  {formatPKR(placedOrder.total)}
                </span>
              </div>
            </div>
            <div className="w-full grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="h-11 rounded-xl border border-gray-300 text-gray-800 text-sm font-semibold hover:bg-gray-50 cursor-pointer"
              >
                Keep Shopping
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewOrders();
                }}
                className="h-11 rounded-xl bg-[#DC2626] text-white text-sm font-semibold hover:bg-[#B91C1C] cursor-pointer"
              >
                Track Order
              </button>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="flex-1 p-8 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#FAFAFA] text-gray-400 flex items-center justify-center mb-4">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h3 className="font-display text-lg font-semibold text-gray-900 mb-1">
              Your cart is empty
            </h3>
            <p className="text-sm text-gray-500 mb-6">
              Add items from the marketplace grid to start checkout.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl bg-[#111827] text-white text-sm font-semibold hover:bg-gray-800 cursor-pointer"
            >
              Browse Products
            </button>
          </div>
        ) : step === 'cart' ? (
          <>
            {remainingForFreeShip > 0 ? (
              <div className="px-5 py-2.5 bg-red-50 border-b border-red-100 text-xs text-red-900">
                Add <strong className="tabular-nums">{formatPKR(remainingForFreeShip)}</strong> more for free delivery.
              </div>
            ) : (
              <div className="px-5 py-2.5 bg-emerald-50 border-b border-emerald-100 text-xs text-emerald-900 font-medium">
                Free nationwide delivery unlocked.
              </div>
            )}

            <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
              {items.map((item) => (
                <div key={item.productId} className="p-4 flex gap-3.5">
                  <img
                    src={item.image}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    onError={applyImageFallback}
                    className="w-20 h-20 rounded-lg object-cover bg-[#FAFAFA] border border-gray-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 line-clamp-2 leading-snug">
                      {item.title}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5 truncate">{item.storeName}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-display font-bold text-[#DC2626] text-sm tabular-nums">
                            {formatPKR(item.price)}
                          </span>
                          {item.originalPrice > item.price && (
                            <span className="px-1 py-[1px] rounded bg-[#DC2626] text-white text-[9px] font-bold tabular-nums">
                              {calcDiscountPercent(item.price, item.originalPrice)}% OFF
                            </span>
                          )}
                        </div>
                        {item.originalPrice > item.price && (
                          <span className="text-[11px] text-gray-400 line-through tabular-nums block">
                            {formatPKR(item.originalPrice)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center border border-gray-200 rounded-md overflow-hidden">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => onUpdateQuantity(item.productId, item.quantity - 1)}
                            className="w-7 h-7 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => onUpdateQuantity(item.productId, item.quantity + 1)}
                            className="w-7 h-7 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${item.title}`}
                          onClick={() => onRemoveItem(item.productId)}
                          className="p-1.5 text-gray-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-5 border-t border-gray-200 bg-white space-y-3 shrink-0">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-medium text-gray-900">{formatPKR(subtotal)}</span>
                </div>
                {totalSavings > 0 && (
                  <div className="flex justify-between text-[#991B1B] font-semibold">
                    <span>Total Savings</span>
                    <span className="tabular-nums">−{formatPKR(totalSavings)}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-600">
                  <span>Delivery Fee</span>
                  <span className="tabular-nums font-medium text-gray-900">
                    {deliveryFee === 0 ? 'Free' : formatPKR(deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-gray-200 text-base">
                  <span className="font-bold text-gray-900">Total</span>
                  <span className="font-display font-bold text-[#DC2626] tabular-nums">
                    {formatPKR(total)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full h-12 rounded-xl bg-[#DC2626] text-white text-sm font-semibold hover:bg-[#B91C1C] transition-colors cursor-pointer"
              >
                Proceed to Checkout
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleCheckoutSubmit} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-gray-900">Shipping Address</h3>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  maxLength={FIELD_LIMITS.displayNameMax}
                  placeholder="Full Name"
                  className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
                />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={FIELD_LIMITS.phoneMax}
                  placeholder="Phone Number (e.g., 0300-1234567)"
                  className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
                />
                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3 space-y-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-emerald-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={whatsappConfirmed}
                      onChange={(e) => setWhatsappConfirmed(e.target.checked)}
                      className="w-4 h-4 accent-[#DC2626]"
                    />
                    <span>Confirm my WhatsApp number for order updates</span>
                  </label>
                  {whatsappConfirmed && (
                    <input
                      type="tel"
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      maxLength={FIELD_LIMITS.phoneMax}
                      placeholder={`WhatsApp number (defaults to ${phone || 'your phone'})`}
                      className="w-full h-9 px-3 rounded-lg border border-emerald-300 bg-white text-xs focus:border-[#DC2626] focus:outline-none"
                    />
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    maxLength={FIELD_LIMITS.cityMax}
                    placeholder="City (optional)"
                    className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    maxLength={FIELD_LIMITS.postalMax}
                    placeholder="Postal Code"
                    className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
                  />
                </div>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  maxLength={FIELD_LIMITS.addressMax}
                  placeholder="House / Street / Area (optional — AI can confirm by call)"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none resize-none"
                />
              </div>

              <div className="space-y-2.5">
                <h3 className="text-sm font-bold text-gray-900">Payment Method</h3>
                <div className="grid grid-cols-1 gap-2">
                  {PAYMENT_OPTIONS.map(({ id, label, desc, icon: Icon }) => {
                    const active = paymentMethod === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setPaymentMethod(id)}
                        className={`w-full p-3 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                          active
                            ? 'border-[#DC2626] bg-red-50'
                            : 'border-gray-200 hover:border-gray-300 bg-white'
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                            active ? 'bg-[#DC2626] text-white' : 'bg-[#FAFAFA] text-gray-600'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-900">{label}</p>
                          <p className="text-xs text-gray-500">{desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {formError && <p className="text-xs font-medium text-red-600">{formError}</p>}
            </div>

            <div className="p-5 border-t border-gray-200 bg-white space-y-3 shrink-0">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">
                  {items.length} item{items.length === 1 ? '' : 's'} · {paymentMethod}
                </span>
                <span className="font-display font-bold text-base text-[#DC2626] tabular-nums">
                  {formatPKR(total)}
                </span>
              </div>
              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-[#DC2626] text-white text-sm font-semibold hover:bg-[#B91C1C] transition-colors cursor-pointer"
              >
                Place Order ({formatPKR(total)})
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
