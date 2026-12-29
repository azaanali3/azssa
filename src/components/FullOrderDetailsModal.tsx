import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { applyImageFallback, formatPKR } from '../data/catalog';
import { OWNER_EMAIL } from '../config/owner';
import type { Order } from '../types/marketplace';
import {
  formatDutyWindow,
  formatSlaCountdown,
  isMemberOnDuty,
  type OrderAssignment,
  type TeamMember,
} from '../types/team';

interface FullOrderDetailsModalProps {
  assignment: OrderAssignment | null;
  order: Order | null;
  teamMembers: TeamMember[];
  isOwner: boolean;
  isEmployee: boolean;
  initialStep?: 'details' | 'next';
  ownerEmail?: string;
  onClose: () => void;
  onAssignToEmployee: (assignmentId: string, memberId: string) => void;
  onAssignToCobraAi: (assignment: OrderAssignment) => void;
  onMarkDone: (assignmentId: string) => void;
}

export function FullOrderDetailsModal({
  assignment,
  order,
  teamMembers,
  isOwner,
  isEmployee,
  initialStep = 'details',
  ownerEmail = OWNER_EMAIL,
  onClose,
  onAssignToEmployee,
  onAssignToCobraAi,
  onMarkDone,
}: FullOrderDetailsModalProps) {
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [step, setStep] = useState<'details' | 'next'>(isOwner ? initialStep : 'details');
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!assignment) return;
    setStep(isOwner ? initialStep : 'details');
    const defaultMember =
      assignment.assignedMemberId ||
      teamMembers.find((m) => isMemberOnDuty(m))?.id ||
      teamMembers[0]?.id ||
      '';
    setSelectedMemberId(defaultMember);
  }, [assignment, teamMembers, isOwner, initialStep]);

  useEffect(() => {
    if (!assignment) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [assignment]);

  if (!assignment) return null;

  const remainingMs = Math.max(0, assignment.deadlineAt - now);
  const isMissed = assignment.status === 'missed' || (assignment.status === 'active' && remainingMs === 0);
  const customerName = order?.buyerName || assignment.buyerName;
  const phone = order?.shippingPhone || assignment.buyerPhone || 'Not provided';
  const address = (order?.shippingAddress || assignment.buyerAddress || '').trim();
  const city = (order?.shippingCity || assignment.buyerCity || '').trim();
  const addressMissing = !address || address.length < 5;
  const whatsappConfirmed = Boolean(
    order?.whatsappConfirmed ?? assignment.whatsappConfirmed
  );
  const whatsappNumber =
    (order?.whatsappNumber || assignment.buyerWhatsapp || '').trim() ||
    (whatsappConfirmed ? phone : '');
  const activeRoster = teamMembers.filter((m) => m.active);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Full Order Details"
      data-testid="full-order-details-modal"
      className="fixed inset-0 z-[68] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-2xl rounded-2xl border border-red-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-[#DC2626] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Package className="w-5 h-5 shrink-0" />
              <h2 className="font-display text-lg font-extrabold tracking-tight tabular-nums">
                Full Order Details · {assignment.orderNumber}
              </h2>
            </div>
            <p className="text-xs text-red-100 mt-0.5">
              {isOwner
                ? step === 'next'
                  ? 'Step 2 of 2: Choose whether to route to an Employee or Baba AI (outgoing customer call).'
                  : 'Step 1 of 2: Review the submitted order details, then click Next to dispatch.'
                : 'Review everything submitted by the customer and click Done once complete.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close full order details"
            className="w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#FAFAFA]">
          {/* Status + SLA Strip */}
          <div className="bg-white rounded-xl border border-gray-200 p-3.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="space-y-0.5">
              <span className="text-gray-500 font-medium block">Current Handler</span>
              <span className="font-bold text-gray-900">
                {assignment.assignedName}{' '}
                <span className="text-gray-500 font-normal">({assignment.assignedRole})</span>
              </span>
            </div>
            <div className="flex items-center gap-2">
              {assignment.status === 'completed' ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold uppercase text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Completed
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono font-bold tabular-nums text-xs ${
                    isMissed
                      ? 'bg-[#7F1D1D] text-white'
                      : 'bg-red-50 border border-red-200 text-[#DC2626]'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  SLA {isMissed ? '00:00 (Missed)' : formatSlaCountdown(remainingMs)}
                </span>
              )}
            </div>
          </div>

          {/* Customer Contact & Address Info */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Customer Submission
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
              <div className="space-y-0.5">
                <span className="text-[11px] font-semibold text-gray-500 block">Customer Name</span>
                <p className="font-bold text-gray-900">{customerName}</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-[11px] font-semibold text-gray-500 block">Phone Number</span>
                <p
                  data-testid="order-details-phone"
                  className="inline-flex items-center gap-1.5 font-bold text-[#DC2626] tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5" />
                  {phone}
                </p>
              </div>
              <div className="space-y-0.5">
                <span className="text-[11px] font-semibold text-gray-500 block">WhatsApp Confirmation</span>
                <p className="inline-flex items-center gap-1.5 font-semibold text-gray-900">
                  <MessageCircle
                    className={`w-3.5 h-3.5 ${
                      whatsappConfirmed ? 'text-emerald-600' : 'text-gray-400'
                    }`}
                  />
                  {whatsappConfirmed ? (
                    <span className="text-emerald-700">
                      Confirmed ({whatsappNumber})
                    </span>
                  ) : (
                    <span className="text-gray-500">Not confirmed yet — verify on call</span>
                  )}
                </p>
              </div>
              <div className="space-y-0.5">
                <span className="text-[11px] font-semibold text-gray-500 block">Payment</span>
                <p className="font-semibold text-gray-900">
                  {order ? `${order.paymentMethod} · ${order.paymentStatus}` : 'COD / Pending'}
                </p>
              </div>
            </div>

            <div
              className={`rounded-xl border p-3 text-xs sm:text-sm flex items-start gap-2.5 ${
                addressMissing
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-[#FAFAFA] border-gray-200 text-gray-800'
              }`}
            >
              {addressMissing ? (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <MapPin className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
              )}
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider block">
                  Delivery Address
                </span>
                {addressMissing ? (
                  <p className="font-bold">
                    Address missing — ask customer on call
                    {city ? ` (City hint: ${city})` : ''}
                  </p>
                ) : (
                  <p className="font-medium">
                    {address}
                    {city ? `, ${city}` : ''}
                    {order?.shippingPostal ? ` · ${order.shippingPostal}` : ''}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Items Ordered */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-gray-200 flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-gray-500">
                Items ({order ? order.items.reduce((s, it) => s + it.quantity, 0) : assignment.itemCount})
              </span>
              <span className="font-display font-extrabold text-sm text-[#DC2626] tabular-nums">
                {formatPKR(order?.total ?? assignment.total)}
              </span>
            </div>
            {order && order.items.length > 0 ? (
              <div className="divide-y divide-gray-100">
                {order.items.map((item) => (
                  <div key={item.productId} className="px-4 py-2.5 flex items-center gap-3 text-xs">
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        onError={applyImageFallback}
                        className="w-11 h-11 rounded-lg object-cover border border-gray-200 shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900 truncate">{item.title}</p>
                      <p className="text-gray-500">
                        Qty {item.quantity} × {formatPKR(item.price)}
                      </p>
                    </div>
                    <span className="font-bold text-gray-900 tabular-nums shrink-0">
                      {formatPKR(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
                <div className="px-4 py-2.5 bg-[#FAFAFA] flex items-center justify-between text-xs">
                  <span className="text-gray-600">
                    Subtotal {formatPKR(order.subtotal)} · Delivery{' '}
                    {order.deliveryFee === 0 ? 'Free' : formatPKR(order.deliveryFee)}
                  </span>
                  <span className="font-extrabold text-[#DC2626] tabular-nums">
                    Total {formatPKR(order.total)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="p-4 text-xs text-gray-500">
                {assignment.itemCount} item(s) · Total {formatPKR(assignment.total)}
              </p>
            )}
          </div>

          {/* Dispatch / Handoff Actions — Strictly Owner Next Step (hidden from Employees & Customers) */}
          {isOwner && step === 'next' && (
            <div
              data-testid="owner-next-dispatch-panel"
              className="bg-white rounded-xl border-2 border-[#DC2626] p-4 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#DC2626]">
                  Next — Choose Dispatch Destination
                </h3>
                <span className="px-2 py-0.5 rounded bg-red-50 text-[#991B1B] text-[10px] font-bold uppercase">
                  Owner Only
                </span>
              </div>

              {/* Choice 1: Assign to Employee */}
              <div className="rounded-xl bg-[#FAFAFA] border border-gray-200 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-gray-900 inline-flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-[#111827]" />
                    Assign to Employee (Sends to Employee Alerts)
                  </span>
                  <span className="text-[11px] text-gray-500">
                    {activeRoster.length} active
                  </span>
                </div>
                {activeRoster.length > 0 ? (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      aria-label="Select employee from Team Building roster"
                      data-testid="assign-employee-select"
                      value={selectedMemberId}
                      onChange={(e) => setSelectedMemberId(e.target.value)}
                      className="flex-1 h-10 px-3 rounded-lg border border-gray-300 bg-white text-xs sm:text-sm font-medium focus:border-[#DC2626] focus:outline-none"
                    >
                      {activeRoster.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} — {m.roleLabel} ({isMemberOnDuty(m) ? 'On Duty' : formatDutyWindow(m)})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      data-testid="assign-to-employee-button"
                      onClick={() => {
                        if (!selectedMemberId) return;
                        onAssignToEmployee(assignment.id, selectedMemberId);
                        onClose();
                      }}
                      className="h-10 px-4 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>Assign to Employee</span>
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-gray-500">
                    No active employees in Team Building yet. Add teammates in Settings → Team Building or choose Baba AI below.
                  </p>
                )}
              </div>

              {/* Choice 2: Assign to Baba AI (بابا) — OWNER ONLY Outgoing Call */}
              <div className="rounded-xl bg-red-50/60 border border-red-200 p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="space-y-0.5">
                    <span className="text-xs font-extrabold text-[#991B1B] inline-flex items-center gap-1.5">
                      <Bot className="w-4 h-4" />
                      Assign to Baba AI (بابا) — Outgoing Customer Call
                    </span>
                    <p className="text-[11px] text-gray-700">
                      Starts an outgoing call to <strong>{phone}</strong> with 10-minute paced replies, auto-recording &amp; full-screen audit log.
                    </p>
                  </div>
                </div>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#991B1B] bg-white border border-red-200 rounded-lg px-2.5 py-1">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Voice Provided By: Owner Only ({ownerEmail})</span>
                </p>
                <button
                  type="button"
                  data-testid="assign-to-cobra-ai-button"
                  onClick={() => {
                    onAssignToCobraAi(assignment);
                    onClose();
                  }}
                  className="w-full h-11 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors bg-[#DC2626] hover:bg-[#B91C1C] text-white cursor-pointer shadow-sm"
                >
                  <Phone className="w-4 h-4" />
                  <span>Assign to Baba AI &amp; Start Outgoing Call</span>
                </button>
                <p className="text-[10px] text-gray-500">
                  Demo simulation fallback active; real PSTN calls require server-side telephony APIs and recording disclosure.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-white border-t border-gray-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            {isOwner && step === 'next' ? (
              <button
                type="button"
                data-testid="order-details-back-button"
                onClick={() => setStep('details')}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Details</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Close
              </button>
            )}
          </div>

          {isOwner && assignment.status !== 'completed' && step === 'details' && (
            <button
              type="button"
              data-testid="order-details-next-button"
              onClick={() => setStep('next')}
              className="inline-flex items-center gap-1.5 h-9 px-5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-extrabold cursor-pointer shadow-xs"
            >
              <span>Next</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          {isEmployee && assignment.status !== 'completed' ? (
            <button
              type="button"
              data-testid="order-details-mark-done-button"
              onClick={() => {
                onMarkDone(assignment.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-extrabold cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Done (Employee Only)</span>
            </button>
          ) : !isEmployee && !isOwner && assignment.status !== 'completed' ? null : null}
        </div>
      </div>
    </div>
  );
}
