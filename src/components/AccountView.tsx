import { useState } from 'react';
import {
  Award,
  Bot,
  Box,
  CheckCircle2,
  Clock,
  Crown,
  Lock,
  LogOut,
  MapPin,
  PackageCheck,
  Phone,
  Send,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { formatPKR } from '../data/catalog';
import { ORDER_STATUSES, type Order, type OrderStatus } from '../types/marketplace';
import type { OrderAssignment, VoiceCallLog } from '../types/team';
import type { SavedShippingInfo } from './CartCheckoutDrawer';
import type { VoiceCallTarget } from './VoiceCallModal';

interface AccountViewProps {
  verifiedEmail: string | null;
  isOwner: boolean;
  isMember: boolean;
  onGoToSellGate: () => void;
  onSignOutSeller: () => void;
  orders: Order[];
  orderAssignments?: OrderAssignment[];
  callLogs?: VoiceCallLog[];
  onSendOrderQuestion?: (assignmentId: string, question: string) => void;
  onStartVoiceCall?: (target: VoiceCallTarget) => void;
  savedShipping: SavedShippingInfo;
  onSaveShipping: (info: SavedShippingInfo) => void;
  onAdvanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
}

const STATUS_META: Record<OrderStatus, { icon: typeof Clock; label: string }> = {
  Pending: { icon: Clock, label: 'Pending' },
  Packed: { icon: Box, label: 'Packed' },
  Shipped: { icon: Truck, label: 'Shipped' },
  Delivered: { icon: PackageCheck, label: 'Delivered' },
};

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  Pending: 'Packed',
  Packed: 'Shipped',
  Shipped: 'Delivered',
  Delivered: null,
};

export function AccountView({
  verifiedEmail,
  isOwner,
  isMember,
  onGoToSellGate,
  onSignOutSeller,
  orders,
  orderAssignments = [],
  callLogs = [],
  onSendOrderQuestion,
  onStartVoiceCall,
  savedShipping,
  onSaveShipping,
  onAdvanceOrderStatus,
}: AccountViewProps) {
  const [fullName, setFullName] = useState(savedShipping.fullName);
  const [phone, setPhone] = useState(savedShipping.phone);
  const [city, setCity] = useState(savedShipping.city);
  const [address, setAddress] = useState(savedShipping.address);
  const [postalCode, setPostalCode] = useState(savedShipping.postalCode);
  const [buyerDraftById, setBuyerDraftById] = useState<Record<string, string>>({});

  function handleSaveShipping(e: React.FormEvent) {
    e.preventDefault();
    onSaveShipping({
      fullName: fullName.trim(),
      phone: phone.trim(),
      city: city.trim(),
      postalCode: postalCode.trim(),
      address: address.trim(),
    });
  }

  return (
    <div className="space-y-6">
      {/* Seller Email Status Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              verifiedEmail ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-[#DC2626]'
            }`}
          >
            {verifiedEmail ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm font-bold text-gray-900">
                {verifiedEmail ? 'Seller Access Verified' : 'Seller Access Locked'}
              </p>
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase leading-none ${
                  isOwner ? 'bg-[#DC2626] text-white' : 'bg-[#111827] text-white'
                }`}
              >
                {isOwner && <Crown className="w-2.5 h-2.5" />}
                {isOwner ? 'OWNER' : 'PEOPLE PERSON'}
              </span>
              {isMember && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-400 text-[#111827] text-[10px] font-bold tracking-wider uppercase leading-none">
                  <Award className="w-2.5 h-2.5" />
                  MEMBER
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 truncate mt-0.5">
              {verifiedEmail
                ? verifiedEmail
                : 'Verify your email address to unlock product listing and Seller Dashboard.'}
            </p>
          </div>
        </div>

        {verifiedEmail ? (
          <button
            type="button"
            onClick={onSignOutSeller}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Lock Seller
          </button>
        ) : (
          <button
            type="button"
            onClick={onGoToSellGate}
            className="px-4 py-2 rounded-lg bg-[#DC2626] text-white text-xs font-semibold hover:bg-[#B91C1C] shrink-0 cursor-pointer"
          >
            Verify Email
          </button>
        )}
      </div>

      {/* Order Tracking */}
      <section className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200">
          <h1 className="font-display text-lg font-bold text-gray-900">
            Order Tracking ({orders.length})
          </h1>
        </div>

        {orders.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            No orders yet. Completed checkouts appear here immediately.
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {orders.map((order) => {
              const currentStep = ORDER_STATUSES.indexOf(order.status);
              const next = NEXT_STATUS[order.status];
              return (
                <div key={order.id} className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm">
                      <span className="font-display font-bold text-gray-900 tabular-nums">
                        {order.orderNumber}
                      </span>
                      <span aria-hidden="true" className="mx-2 text-gray-300">·</span>
                      <span className="text-gray-600">{order.paymentMethod}</span>
                      <span aria-hidden="true" className="mx-2 text-gray-300">·</span>
                      <span className="text-gray-600">{order.paymentStatus}</span>
                    </div>
                    <span className="font-display font-bold text-[#DC2626] tabular-nums">
                      {formatPKR(order.total)}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {ORDER_STATUSES.map((status, idx) => {
                      const reached = idx <= currentStep;
                      const Icon = STATUS_META[status].icon;
                      return (
                        <div key={status} className="flex flex-col items-center text-center gap-1.5">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center border transition-colors ${
                              reached
                                ? 'bg-[#DC2626] border-[#DC2626] text-white'
                                : 'bg-gray-50 border-gray-200 text-gray-400'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <span
                            className={`text-[11px] sm:text-xs font-medium ${
                              reached ? 'text-gray-900' : 'text-gray-400'
                            }`}
                          >
                            {STATUS_META[status].label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100 text-xs text-gray-600">
                    <span>
                      {order.items.map((it) => `${it.quantity}× ${it.title}`).join(', ')}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {onStartVoiceCall && (
                        <button
                          type="button"
                          data-testid={`buyer-call-${order.orderNumber}`}
                          onClick={() =>
                            onStartVoiceCall({
                              orderId: order.id,
                              orderNumber: order.orderNumber,
                              customerName: order.buyerName,
                              customerPhone: order.shippingPhone,
                              shippingCity: order.shippingCity,
                              shippingAddress: order.shippingAddress,
                              totalPkr: order.total,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-[#DC2626] font-semibold cursor-pointer"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          AI Voice Call
                        </button>
                      )}
                      {next ? (
                        <button
                          type="button"
                          onClick={() => onAdvanceOrderStatus(order.id, next)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#DC2626] text-white font-semibold hover:bg-[#B91C1C] cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Update to {next}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          Delivered
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Live AI Assistant Reply Log + Buyer Question Chat + Call Log Badge */}
                  {(() => {
                    const sla = orderAssignments.find((a) => a.orderId === order.id);
                    const orderCalls = callLogs.filter((c) => c.orderId === order.id);
                    const hasReplies = Boolean(sla?.aiReplies && sla.aiReplies.length > 0);
                    if (!hasReplies && orderCalls.length === 0 && !onSendOrderQuestion) return null;
                    return (
                      <div
                        data-testid={`buyer-ai-log-${order.orderNumber}`}
                        className="rounded-xl bg-red-50/60 border border-red-200 p-3 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#DC2626]">
                            <Bot className="w-3.5 h-3.5" />
                            {isOwner ? 'Baba AI (بابا) — Live Order Updates' : 'Big Bazaar Order Support — Live Updates'}
                          </span>
                          {hasReplies && (
                            <div className="flex items-center gap-1.5 text-[10px] font-bold flex-wrap">
                              {(
                                [
                                  { key: 'received', label: 'Order Received' },
                                  { key: 'verifying', label: 'AI Verifying' },
                                  { key: 'dispatched', label: 'Dispatched On Time' },
                                ] as const
                              ).map((step, idx) => {
                                const orderStages = ['received', 'verifying', 'dispatched'];
                                const curIdx = sla?.aiStage ? orderStages.indexOf(sla.aiStage) : 0;
                                const done = idx <= curIdx;
                                return (
                                  <span
                                    key={step.key}
                                    className={`px-2 py-0.5 rounded leading-tight ${
                                      done
                                        ? 'bg-[#DC2626] text-white'
                                        : 'bg-white border border-gray-200 text-gray-400'
                                    }`}
                                  >
                                    {step.label}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {hasReplies && (
                          <div className="space-y-1.5">
                            {sla!.aiReplies!.map((msg) => (
                              <div
                                key={msg.id}
                                className={`rounded-lg px-3 py-2 text-xs space-y-0.5 ${
                                  msg.sender === 'buyer'
                                    ? 'bg-[#111827] text-white ml-6'
                                    : 'bg-white border border-red-100 text-gray-800 mr-4'
                                }`}
                              >
                                <span
                                  className={`text-[9px] font-bold uppercase tracking-wider block ${
                                    msg.sender === 'buyer' ? 'text-gray-300' : 'text-[#DC2626]'
                                  }`}
                                >
                                  {msg.sender === 'buyer'
                                    ? 'You'
                                    : isOwner
                                    ? 'Baba AI (بابا)'
                                    : 'Order Support'}
                                </span>
                                {msg.urduText && (
                                  <p dir="rtl" className="font-bold text-gray-900">
                                    {msg.urduText}
                                  </p>
                                )}
                                <p className={msg.sender === 'buyer' ? 'text-white' : 'text-gray-600'}>
                                  {msg.englishText}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        {orderCalls.length > 0 && (
                          <div className="text-[11px] font-medium text-red-900 bg-white border border-red-200 rounded-lg px-3 py-1.5 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5">
                              <Phone className="w-3 h-3 text-[#DC2626]" />
                              {orderCalls[0].summary}
                            </span>
                          </div>
                        )}

                        {sla && onSendOrderQuestion && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const q = (buyerDraftById[order.id] || '').trim();
                              if (!q) return;
                              onSendOrderQuestion(sla.id, q);
                              setBuyerDraftById((prev) => ({ ...prev, [order.id]: '' }));
                            }}
                            className="flex items-center gap-2 pt-0.5"
                          >
                            <input
                              type="text"
                              value={buyerDraftById[order.id] || ''}
                              onChange={(e) =>
                                setBuyerDraftById((prev) => ({ ...prev, [order.id]: e.target.value }))
                              }
                              placeholder={
                                isOwner
                                  ? 'Ask Baba AI (بابا) (e.g., Where is my order? / COD?)'
                                  : 'Ask Order Support (e.g., Where is my order? / COD?)'
                              }
                              className="flex-1 h-8 px-3 rounded-lg bg-white border border-red-200 text-xs focus:border-[#DC2626] focus:outline-none"
                            />
                            <button
                              type="submit"
                              className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-xs font-semibold cursor-pointer shrink-0"
                            >
                              <Send className="w-3 h-3" />
                              Ask
                            </button>
                          </form>
                        )}
                      </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Default Shipping Info */}
      <form
        onSubmit={handleSaveShipping}
        className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#DC2626]" />
          <h2 className="font-display text-lg font-bold text-gray-900">Saved Delivery Address</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-700">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your name"
              className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-700">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0300-1234567"
              className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-700">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Lahore / Karachi / Islamabad"
              className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-700">Postal Code</label>
            <input
              type="text"
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder="54000"
              className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2 space-y-1">
            <label className="text-xs font-semibold text-gray-700">Street Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House / Street / Area"
              className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 rounded-lg bg-[#111827] text-white text-sm font-semibold hover:bg-gray-800 cursor-pointer"
        >
          Save Address
        </button>
      </form>
    </div>
  );
}
