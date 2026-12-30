import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  ImageDown,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Share,
  X,
} from 'lucide-react';
import { formatPKR } from '../data/catalog';
import { downloadBigBazaarLogo } from '../utils/logoDownload';
import type { Order } from '../types/marketplace';
import {
  formatDutyWindow,
  formatSlaCountdown,
  isMemberOnDuty,
  type OrderAssignment,
  type TeamMember,
} from '../types/team';

export type EmployeeWorkspaceTab = 'alerts' | 'orders' | 'address';

interface EmployeeWorkspaceProps {
  employee: TeamMember;
  assignments: OrderAssignment[];
  orders: Order[];
  showInstallBanner?: boolean;
  isIOS?: boolean;
  isInstalled?: boolean;
  isInstallable?: boolean;
  onInstallApp?: () => void;
  onDismissInstallBanner?: () => void;
  onOpenOrder: (assignment: OrderAssignment) => void;
  onMarkDone: (assignmentId: string) => void;
  onSignOut: () => void;
  onNotify?: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

/**
 * Strict EMPLOYEE-only workspace (White & Red theme).
 *
 * Renders ONLY:
 *  - Alerts  (`Open` -> details -> `Done`)
 *  - Orders  (assigned/active order queue with delivery details)
 *  - Address (customer shipping addresses, phones, WhatsApp status & copy)
 *
 * Strictly hides: Settings, left Owner dock, Trace, Assign to Baba AI,
 * Baba AI, Ali AI, and customer store/cart/coins/membership controls.
 */
export function EmployeeWorkspace({
  employee,
  assignments,
  orders,
  showInstallBanner = false,
  isIOS = false,
  isInstalled = false,
  isInstallable = false,
  onInstallApp,
  onDismissInstallBanner,
  onOpenOrder,
  onMarkDone,
  onSignOut,
  onNotify,
}: EmployeeWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<EmployeeWorkspaceTab>('alerts');
  const [orderFilter, setOrderFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const ordersById = useMemo(() => {
    const map = new Map<string, Order>();
    for (const o of orders) {
      map.set(o.id, o);
    }
    return map;
  }, [orders]);

  const activeAlerts = useMemo(
    () => assignments.filter((a) => a.status !== 'completed'),
    [assignments]
  );

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'active') return assignments.filter((a) => a.status !== 'completed');
    if (orderFilter === 'completed') return assignments.filter((a) => a.status === 'completed');
    return assignments;
  }, [assignments, orderFilter]);

  const onDuty = isMemberOnDuty(employee, new Date(now));

  function handleCopyAddress(key: string, text: string) {
    try {
      navigator.clipboard?.writeText(text);
    } catch {
      // Fallback silently
    }
    setCopiedId(key);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === key ? null : prev));
    }, 1800);
    onNotify?.('Delivery address copied!', 'success');
  }

  return (
    <div
      data-testid="employee-workspace"
      className="min-h-screen bg-[#FAFAFA] text-[#111827] flex flex-col"
    >
      {/* Minimal Employee Header — EMPLOYEE badge directly above Big Bazaar */}
      <header className="sticky top-0 z-40 bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 min-h-[68px] md:min-h-[76px] py-1.5 flex items-center justify-between gap-2.5 sm:gap-4">
          <div className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 px-0.5 py-0.5">
            <img
              src="/assets/aistudio/Big_Bazaar_Luxury_Shopping_Logo_14c29abe.png"
              alt="Big Bazaar Logo"
              data-testid="employee-header-brand-logo"
              className="w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-lg object-contain bg-black ring-1 ring-amber-300/60 shadow-xs shrink-0 p-[1px]"
            />
            <div className="flex flex-col items-center justify-center">
              <span
                data-testid="header-role-badge"
                className="inline-flex items-center justify-center px-2.5 py-[3px] rounded text-[10px] sm:text-[11px] font-extrabold tracking-[0.14em] uppercase leading-none mb-1 bg-[#991B1B] text-white ring-1 ring-red-200 shadow-xs whitespace-nowrap"
              >
                EMPLOYEE
              </span>
              <span className="font-display text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-[#111827] leading-none">
                Big Bazaar
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="hidden sm:flex flex-col items-end min-w-0">
              <span className="text-xs font-bold text-gray-900 truncate max-w-[200px]">
                {employee.email}
              </span>
              <span className="text-[10px] font-semibold text-gray-500 tabular-nums">
                {employee.roleLabel} · {formatDutyWindow(employee)}
              </span>
            </div>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider shrink-0 ${
                onDuty
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  : 'bg-gray-100 text-gray-600 border border-gray-200'
              }`}
            >
              {onDuty ? 'On Duty' : 'Off Duty'}
            </span>
            <button
              type="button"
              data-testid="employee-sign-out-button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-gray-200 bg-white hover:bg-red-50 hover:border-red-200 hover:text-[#DC2626] text-xs font-bold text-gray-700 cursor-pointer shrink-0 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Post-Join PWA Install Prompt Strip */}
      {showInstallBanner && !isInstalled && (
        <div
          role="region"
          aria-label="Install Big Bazaar App"
          data-testid="post-join-pwa-banner"
          className="bg-[#111827] text-white px-4 py-2.5 border-b border-gray-800"
        >
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              {isIOS ? (
                <Share className="w-4 h-4 text-[#DC2626] shrink-0" />
              ) : (
                <Download className="w-4 h-4 text-[#DC2626] shrink-0" />
              )}
              <span>
                {isIOS ? (
                  <>
                    Install <strong>Big Bazaar</strong>: tap <strong>Share</strong> then{' '}
                    <strong>Add to Home Screen</strong>.
                  </>
                ) : (
                  <>
                    Welcome <strong>EMPLOYEE</strong>! Install <strong>Big Bazaar</strong> for faster order alerts.
                  </>
                )}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {isInstallable && onInstallApp && (
                <button
                  type="button"
                  onClick={onInstallApp}
                  className="inline-flex items-center gap-1.5 h-7 px-3 rounded-md bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Install</span>
                </button>
              )}
              <button
                type="button"
                data-testid="employee-save-logo-button"
                onClick={async () => {
                  const ok = await downloadBigBazaarLogo();
                  if (ok) onNotify?.('Big Bazaar logo PNG downloaded!', 'success');
                }}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-white/25 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
              >
                <ImageDown className="w-3.5 h-3.5" />
                <span>Save Logo</span>
              </button>
              {onDismissInstallBanner && (
                <button
                  type="button"
                  aria-label="Dismiss install banner"
                  onClick={onDismissInstallBanner}
                  className="p-1 text-gray-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Strict 3-Tab Navigation: ONLY Alerts, Orders & Address */}
      <nav
        aria-label="Employee Workspace Navigation"
        data-testid="employee-workspace-tabs"
        className="bg-white border-b border-gray-200"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex items-center gap-1 sm:gap-2 pt-2">
          <button
            type="button"
            data-testid="employee-tab-alerts"
            onClick={() => setActiveTab('alerts')}
            className={`inline-flex items-center gap-1.5 h-11 px-4 border-b-2 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'alerts'
                ? 'border-[#DC2626] text-[#DC2626]'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <Bell className="w-4 h-4 shrink-0" />
            <span>Alerts</span>
            {activeAlerts.length > 0 && (
              <span
                data-testid="employee-alerts-count"
                className="min-w-[20px] h-5 px-1.5 rounded bg-[#DC2626] text-white text-[10px] font-extrabold inline-flex items-center justify-center tabular-nums"
              >
                {activeAlerts.length}
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="employee-tab-orders"
            onClick={() => setActiveTab('orders')}
            className={`inline-flex items-center gap-1.5 h-11 px-4 border-b-2 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'orders'
                ? 'border-[#DC2626] text-[#DC2626]'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <Package className="w-4 h-4 shrink-0" />
            <span>Orders</span>
            <span className="min-w-[20px] h-5 px-1.5 rounded bg-gray-100 text-gray-700 text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
              {assignments.length}
            </span>
          </button>

          <button
            type="button"
            data-testid="employee-tab-address"
            onClick={() => setActiveTab('address')}
            className={`inline-flex items-center gap-1.5 h-11 px-4 border-b-2 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'address'
                ? 'border-[#DC2626] text-[#DC2626]'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <MapPin className="w-4 h-4 shrink-0" />
            <span>Address</span>
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-5 space-y-4">
        {/* TAB 1: ALERTS (Open -> details -> Done) */}
        {activeTab === 'alerts' && (
          <section data-testid="employee-panel-alerts" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#111827]">
                  Alerts ({activeAlerts.length})
                </h1>
                <p className="text-xs text-gray-500">
                  Open an assigned order alert to inspect full details, then tap <strong>Done</strong> when fulfilled.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded bg-red-50 border border-red-200 text-[#991B1B] text-[10px] font-extrabold uppercase tracking-wider">
                Active Queue
              </span>
            </div>

            {activeAlerts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center space-y-2">
                <Bell className="w-8 h-8 text-gray-300 mx-auto" />
                <p className="font-display text-base font-bold text-gray-900">
                  No active alerts right now
                </p>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  When the Owner assigns an order to your shift, it will appear immediately here with a 5-minute SLA countdown.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeAlerts.map((a) => {
                  const rem = Math.max(0, a.deadlineAt - now);
                  const isMissed = a.status === 'missed' || rem === 0;
                  return (
                    <article
                      key={a.id}
                      data-testid={`employee-alert-card-${a.orderNumber}`}
                      className={`bg-white rounded-2xl border-2 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs ${
                        isMissed ? 'border-[#991B1B]' : 'border-[#DC2626]'
                      }`}
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-1.5 py-0.5 rounded bg-[#DC2626] text-white text-[10px] font-extrabold uppercase">
                            {isMissed ? 'Urgent' : 'Alert'}
                          </span>
                          <span className="font-display text-base font-extrabold text-gray-900 tabular-nums">
                            {a.orderNumber}
                          </span>
                          <span className="text-sm font-bold text-[#DC2626] tabular-nums">
                            {formatPKR(a.total)}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-bold tabular-nums ${
                              isMissed
                                ? 'bg-red-100 text-[#991B1B]'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            {isMissed ? '00:00 Missed' : formatSlaCountdown(rem)}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-gray-700">
                          <strong>{a.buyerName}</strong> · {a.itemCount} item{a.itemCount === 1 ? '' : 's'}
                          {a.buyerCity ? ` · ${a.buyerCity}` : ''}
                        </p>
                        {a.buyerAddress && (
                          <p className="text-xs text-gray-500 truncate">
                            {a.buyerAddress}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          data-testid={`employee-alert-open-${a.orderNumber}`}
                          onClick={() => onOpenOrder(a)}
                          className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-900 text-xs font-bold cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open</span>
                        </button>
                        <button
                          type="button"
                          data-testid={`employee-alert-done-${a.orderNumber}`}
                          onClick={() => onMarkDone(a.id)}
                          className="inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-extrabold cursor-pointer shadow-xs"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Done</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: ORDERS (assigned/active order queue) */}
        {activeTab === 'orders' && (
          <section data-testid="employee-panel-orders" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#111827]">
                  Orders ({filteredOrders.length})
                </h1>
                <p className="text-xs text-gray-500">
                  Your assigned Big Bazaar order queue and completion status.
                </p>
              </div>
              <div className="inline-flex items-center gap-1 bg-white border border-gray-200 rounded-lg p-1 text-xs">
                {(['all', 'active', 'completed'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setOrderFilter(key)}
                    className={`h-7 px-3 rounded-md font-bold capitalize cursor-pointer transition-colors ${
                      orderFilter === key
                        ? 'bg-[#DC2626] text-white'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center space-y-2">
                <Package className="w-8 h-8 text-gray-300 mx-auto" />
                <p className="font-display text-base font-bold text-gray-900">
                  No orders in this view
                </p>
                <p className="text-xs text-gray-500">
                  Assigned orders will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100 overflow-hidden">
                {filteredOrders.map((a) => {
                  const fullOrder = ordersById.get(a.orderId);
                  const rem = Math.max(0, a.deadlineAt - now);
                  const effectiveStatus =
                    a.status === 'active' && rem === 0 ? 'missed' : a.status;
                  return (
                    <div
                      key={a.id}
                      data-testid={`employee-order-row-${a.orderNumber}`}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display text-sm sm:text-base font-extrabold text-gray-900 tabular-nums">
                            {a.orderNumber}
                          </span>
                          <span className="text-sm font-bold text-[#DC2626] tabular-nums">
                            {formatPKR(a.total)}
                          </span>
                          {fullOrder?.paymentMethod && (
                            <span className="px-1.5 py-0.5 rounded bg-gray-100 border border-gray-200 text-gray-700 text-[10px] font-bold">
                              {fullOrder.paymentMethod} · {fullOrder.paymentStatus}
                            </span>
                          )}
                          {effectiveStatus === 'active' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-mono font-bold tabular-nums">
                              <Clock className="w-3 h-3" />
                              {formatSlaCountdown(rem)}
                            </span>
                          )}
                          {effectiveStatus === 'missed' && (
                            <span className="px-2 py-0.5 rounded bg-red-100 text-[#991B1B] text-[10px] font-extrabold uppercase">
                              Missed SLA
                            </span>
                          )}
                          {effectiveStatus === 'completed' && (
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase">
                              Done
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-600">
                          {a.buyerName} · {a.itemCount} item{a.itemCount === 1 ? '' : 's'}
                          {a.buyerCity ? ` · ${a.buyerCity}` : ''}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500 pt-0.5">
                          <span className="inline-flex items-center gap-1 min-w-0">
                            <MapPin className="w-3 h-3 text-[#DC2626] shrink-0" />
                            <span className="truncate">
                              {fullOrder?.shippingAddress || a.buyerAddress || 'Address on file'}
                              {fullOrder?.shippingCity || a.buyerCity
                                ? `, ${fullOrder?.shippingCity || a.buyerCity}`
                                : ''}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Phone className="w-3 h-3 shrink-0" />
                            <span>{fullOrder?.shippingPhone || a.buyerPhone || 'Not provided'}</span>
                          </span>
                          {Boolean(fullOrder?.whatsappConfirmed ?? a.whatsappConfirmed) && (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                              <MessageCircle className="w-3 h-3 shrink-0" />
                              <span>WhatsApp Verified</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            const street =
                              fullOrder?.shippingAddress || a.buyerAddress || 'Address not provided';
                            const city = fullOrder?.shippingCity || a.buyerCity || 'Pakistan';
                            const phone = fullOrder?.shippingPhone || a.buyerPhone || 'Not provided';
                            handleCopyAddress(
                              a.id,
                              `Order: ${a.orderNumber}\nCustomer: ${a.buyerName}\nPhone: ${phone}\nAddress: ${street}, ${city}`
                            );
                          }}
                          className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-gray-200 bg-[#FAFAFA] hover:bg-gray-100 text-xs font-bold text-gray-800 cursor-pointer"
                        >
                          {copiedId === a.id ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenOrder(a)}
                          className="inline-flex items-center gap-1 h-9 px-3.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-bold text-gray-900 cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open</span>
                        </button>
                        {a.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => onMarkDone(a.id)}
                            className="inline-flex items-center gap-1 h-9 px-4 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-extrabold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Done</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: ADDRESS (customer delivery addresses, phones & WhatsApp verification) */}
        {activeTab === 'address' && (
          <section data-testid="employee-panel-address" className="space-y-3">
            <div>
              <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#111827]">
                Address ({assignments.length})
              </h1>
              <p className="text-xs text-gray-500">
                Verified delivery addresses and contact numbers for your assigned orders.
              </p>
            </div>

            {assignments.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center space-y-2">
                <MapPin className="w-8 h-8 text-gray-300 mx-auto" />
                <p className="font-display text-base font-bold text-gray-900">
                  No delivery addresses yet
                </p>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  Shipping addresses for assigned orders will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {assignments.map((a) => {
                  const fullOrder = ordersById.get(a.orderId);
                  const street =
                    fullOrder?.shippingAddress || a.buyerAddress || 'Address on file';
                  const city = fullOrder?.shippingCity || a.buyerCity || 'Pakistan';
                  const postal = fullOrder?.shippingPostal || '';
                  const phone = fullOrder?.shippingPhone || a.buyerPhone || 'Not provided';
                  const whatsappOk = Boolean(
                    fullOrder?.whatsappConfirmed ?? a.whatsappConfirmed
                  );
                  const formatted = [
                    `Order: ${a.orderNumber}`,
                    `Customer: ${a.buyerName}`,
                    `Phone: ${phone}`,
                    `Address: ${street}, ${city}${postal ? ` (${postal})` : ''}`,
                  ].join('\n');

                  return (
                    <article
                      key={`addr_${a.id}`}
                      data-testid={`employee-address-card-${a.orderNumber}`}
                      className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-display text-sm font-extrabold text-gray-900 tabular-nums">
                              {a.orderNumber}
                            </span>
                            {a.status === 'completed' ? (
                              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase">
                                Done
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-red-50 border border-red-200 text-[#991B1B] text-[10px] font-extrabold uppercase">
                                Active
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-bold text-gray-900 mt-1 truncate">
                            {a.buyerName}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyAddress(`addr_${a.id}`, formatted)}
                          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-gray-200 bg-[#FAFAFA] hover:bg-gray-100 text-[11px] font-bold text-gray-800 cursor-pointer shrink-0"
                        >
                          {copiedId === `addr_${a.id}` ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="rounded-xl bg-[#FAFAFA] border border-gray-100 p-3 space-y-1.5 text-xs text-gray-700">
                        <p className="flex items-start gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#DC2626] shrink-0 mt-0.5" />
                          <span>
                            {street}, <strong>{city}</strong>
                            {postal ? ` (${postal})` : ''}
                          </span>
                        </p>
                        <p className="flex items-center gap-2 tabular-nums">
                          <Phone className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                          <span>{phone}</span>
                        </p>
                        {whatsappOk && (
                          <p className="flex items-center gap-2 text-emerald-700 font-semibold">
                            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>WhatsApp Verified</span>
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenOrder(a)}
                          className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-bold text-gray-900 cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open Order</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
