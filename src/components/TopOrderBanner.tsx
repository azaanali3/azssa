import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellRing,
  Bot,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  X,
} from 'lucide-react';
import { formatPKR } from '../data/catalog';
import type { BrowserNotificationPermissionState } from '../utils/alertsQueueAdapter';
import {
  MAX_STRIKES,
  formatDutyWindow,
  formatSlaCountdown,
  isMemberOnDuty,
  type OrderAssignment,
  type SickReport,
  type TeamMember,
} from '../types/team';
import { SickReportForm } from './SickReportForm';

interface TopOrderBannerProps {
  assignment: OrderAssignment | null;
  isOwner?: boolean;
  onOpenOrder: (assignment: OrderAssignment) => void;
  onDismiss: (id: string) => void;
}

/**
 * Prominent White & Red Top Order Notification Banner displayed ONLY to the Owner
 * or the specifically assigned on-duty teammate.
 */
export function TopOrderBanner({
  assignment,
  isOwner = false,
  onOpenOrder,
  onDismiss,
}: TopOrderBannerProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!assignment) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [assignment?.id]);

  if (!assignment || assignment.dismissedBanner || assignment.status === 'completed') {
    return null;
  }

  const remainingMs = Math.max(0, assignment.deadlineAt - now);
  const isMissed = assignment.status === 'missed' || remainingMs === 0;
  const latestAi = assignment.aiReplies?.[assignment.aiReplies.length - 1];

  return (
    <div
      role="alert"
      data-testid="top-order-banner"
      className={`sticky top-[64px] md:top-[70px] z-30 border-b text-white px-3 sm:px-6 py-2.5 shadow-sm ${
        isMissed
          ? 'bg-[#7F1D1D] border-red-950'
          : 'bg-[#DC2626] border-[#B91C1C]'
      }`}
    >
      <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {assignment.handledByAI ? (
            <Bot className="w-4 h-4 text-white shrink-0" />
          ) : isMissed ? (
            <AlertTriangle className="w-4 h-4 text-white shrink-0" />
          ) : (
            <Bell className="w-4 h-4 text-white shrink-0" />
          )}
          <div className="text-xs sm:text-sm leading-snug min-w-0">
            <strong className="font-bold mr-1.5">
              {assignment.handledByAI && isOwner
                ? 'BABA AI (بابا) COVERING:'
                : isOwner && assignment.ownerTriageStatus === 'awaiting_owner'
                ? 'AWAITING OWNER DISPATCH:'
                : isMissed
                ? 'SLA MISSED / ESCALATED:'
                : 'NEW ORDER ALERT:'}
            </strong>
            <span className="font-semibold tabular-nums mr-1.5">
              {assignment.orderNumber}
            </span>
            <span className="text-red-50 mr-1.5">
              ({formatPKR(assignment.total)} · {assignment.buyerName})
            </span>
            <span className="text-white/90 font-medium">
              Assigned: {assignment.assignedName}
            </span>
            {latestAi && (
              <span dir="rtl" className="block text-[11px] text-red-100 mt-0.5 truncate">
                {latestAi.urduText}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            data-testid="top-order-timer"
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-black/25 text-white font-mono text-xs font-bold tabular-nums"
          >
            <Clock className="w-3.5 h-3.5" />
            {isMissed ? '00:00' : formatSlaCountdown(remainingMs)}
          </span>
          <button
            type="button"
            data-testid="banner-open-order-button"
            onClick={() => onOpenOrder(assignment)}
            className="inline-flex items-center gap-1 h-7 px-3.5 rounded-lg bg-white hover:bg-red-50 text-[#DC2626] text-xs font-extrabold cursor-pointer shadow-xs"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open</span>
          </button>
          <button
            type="button"
            aria-label="Dismiss order alert"
            onClick={() => onDismiss(assignment.id)}
            className="p-1 text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface NotificationsDrawerProps {
  open: boolean;
  onClose: () => void;
  isOwner: boolean;
  isEmployee?: boolean;
  currentTeamMate?: TeamMember | null;
  teamMembers?: TeamMember[];
  assignments: OrderAssignment[];
  pendingReportsCount?: number;
  browserNotifPermission?: BrowserNotificationPermissionState;
  syncMode?: 'remote_api' | 'local_broadcast_fallback';
  onEnableBrowserNotifications?: () => void;
  onOpenOrder: (assignment: OrderAssignment) => void;
  onOpenOrderNext?: (assignment: OrderAssignment) => void;
  onMarkOwnerRead?: (id: string) => void;
  onMarkDone: (id: string) => void;
  onOpenTeamPanel: () => void;
  onTriggerEmployeeAway?: (memberId: string, reason: string) => void;
  onReturnEmployeeToDuty?: (memberId: string) => void;
  onSubmitSickReport?: (report: Omit<SickReport, 'id' | 'status' | 'submittedAt'>) => void;
}

export function NotificationsDrawer({
  open,
  onClose,
  isOwner,
  isEmployee = false,
  currentTeamMate = null,
  teamMembers = [],
  assignments,
  pendingReportsCount = 0,
  browserNotifPermission = 'default',
  syncMode = 'local_broadcast_fallback',
  onEnableBrowserNotifications,
  onOpenOrder,
  onOpenOrderNext,
  onMarkOwnerRead,
  onMarkDone,
  onOpenTeamPanel,
  onTriggerEmployeeAway,
  onReturnEmployeeToDuty,
  onSubmitSickReport,
}: NotificationsDrawerProps) {
  const [now, setNow] = useState(() => Date.now());
  const [showReportForm, setShowReportForm] = useState(false);

  useEffect(() => {
    if (!open) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [open]);

  if (!open) return null;

  const ownerUnreadCount = isOwner
    ? assignments.filter((a) => a.ownerUnread && a.status !== 'completed').length
    : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Order Duty Notifications"
      data-testid="notifications-drawer"
      className="fixed inset-0 z-[65] bg-white/80 backdrop-blur-sm flex justify-end"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl">
        <div className="px-5 h-16 border-b border-gray-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Bell className="w-5 h-5 text-[#DC2626] shrink-0" />
            <h2 className="font-display text-lg font-bold text-gray-900 truncate">
              {isOwner ? 'Owner Order Alerts' : 'My Duty Orders'}
            </h2>
            {isOwner && ownerUnreadCount > 0 && (
              <span
                data-testid="owner-alerts-unread-badge"
                className="px-2 py-0.5 rounded bg-[#DC2626] text-white text-[10px] font-extrabold uppercase tabular-nums shrink-0"
              >
                {ownerUnreadCount} New
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAFAFA]">
          {isOwner && (
            <div className="rounded-xl bg-white border border-gray-200 p-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="min-w-0">
                <span className="font-bold text-gray-900 block">
                  Browser Order Notifications
                </span>
                <span className="text-gray-500">
                  Sync: {syncMode === 'remote_api' ? 'Realtime API' : 'Local + Cross-Tab'} ·{' '}
                  {browserNotifPermission === 'granted'
                    ? 'Alerts ON'
                    : browserNotifPermission === 'denied'
                    ? 'Blocked in browser'
                    : browserNotifPermission === 'unsupported'
                    ? 'Not supported'
                    : 'Not enabled'}
                </span>
              </div>
              {browserNotifPermission === 'default' && onEnableBrowserNotifications && (
                <button
                  type="button"
                  data-testid="owner-enable-browser-alerts"
                  onClick={onEnableBrowserNotifications}
                  className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-[11px] font-bold cursor-pointer shrink-0"
                >
                  <BellRing className="w-3 h-3" />
                  <span>Enable Alerts</span>
                </button>
              )}
              {browserNotifPermission === 'granted' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px] uppercase shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  ON
                </span>
              )}
            </div>
          )}
          {isOwner && pendingReportsCount > 0 && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTeamPanel();
              }}
              className="w-full text-left rounded-xl bg-red-50 border-2 border-[#DC2626]/40 p-3.5 hover:bg-red-100/70 transition-colors cursor-pointer"
            >
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#DC2626]">
                {pendingReportsCount} Pending Sick Report File{pendingReportsCount === 1 ? '' : 's'} (رپورٹ فائل)
              </p>
              <p className="text-xs text-gray-700 mt-0.5">
                Tap here to review photo proof & click OK to activate Baba AI (بابا).
              </p>
            </button>
          )}

          {isEmployee && !isOwner && currentTeamMate && (
            <div
              data-testid="employee-alerts-duty-card"
              className="rounded-xl bg-white border-2 border-[#DC2626]/30 p-3.5 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#991B1B] text-white text-[9px] font-extrabold uppercase tracking-wider">
                    EMPLOYEE · {currentTeamMate.roleLabel}
                  </span>
                  <p className="text-sm font-bold text-gray-900 mt-1">
                    {currentTeamMate.name}
                  </p>
                  <p className="text-[11px] text-gray-600 tabular-nums">
                    Shift: {formatDutyWindow(currentTeamMate)} ·{' '}
                    {currentTeamMate.steppedAway
                      ? 'Stepped Away'
                      : isMemberOnDuty(currentTeamMate, new Date(now))
                      ? 'On Duty'
                      : 'Off Duty'}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-800 text-[10px] font-extrabold tabular-nums shrink-0">
                  Strikes {currentTeamMate.strikes || 0}/{MAX_STRIKES}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onTriggerEmployeeAway && onReturnEmployeeToDuty && (
                  currentTeamMate.steppedAway ? (
                    <button
                      type="button"
                      onClick={() => onReturnEmployeeToDuty(currentTeamMate.id)}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Back On Duty</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onTriggerEmployeeAway(
                          currentTeamMate.id,
                          'Employee pressed Step Away from Alerts drawer'
                        )
                      }
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-[11px] font-bold cursor-pointer"
                    >
                      <BellRing className="w-3.5 h-3.5 text-amber-400" />
                      <span>Step Away</span>
                    </button>
                  )
                )}
                {onSubmitSickReport && (
                  <button
                    type="button"
                    data-testid="employee-toggle-report-form"
                    onClick={() => setShowReportForm((v) => !v)}
                    className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-[#DC2626] text-[11px] font-bold cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{showReportForm ? 'Hide Report File' : 'Report File (رپورٹ فائل)'}</span>
                  </button>
                )}
              </div>

              {showReportForm && onSubmitSickReport && (
                <div className="pt-2 border-t border-gray-100">
                  <SickReportForm
                    teamMembers={teamMembers}
                    defaultMember={currentTeamMate}
                    defaultEmail={currentTeamMate.email}
                    onSubmitReport={(r) => {
                      onSubmitSickReport(r);
                      setShowReportForm(false);
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {assignments.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-6 text-center text-xs sm:text-sm text-gray-500">
              {isOwner
                ? 'No orders routed yet. Orders placed at checkout will appear here with 5-minute timers.'
                : 'No active orders assigned to your duty shift right now.'}
            </div>
          ) : (
            assignments.map((a) => {
              const remainingMs = Math.max(0, a.deadlineAt - now);
              const status =
                a.status === 'active' && remainingMs === 0 ? 'missed' : a.status;
              const isUnreadOwner = Boolean(isOwner && a.ownerUnread && status !== 'completed');
              const isAwaitingOwner = Boolean(
                isOwner && a.ownerTriageStatus === 'awaiting_owner' && status !== 'completed'
              );
              return (
                <div
                  key={a.id}
                  className={`bg-white rounded-xl p-4 space-y-2.5 ${
                    isUnreadOwner
                      ? 'border-2 border-[#DC2626] shadow-xs'
                      : 'border border-gray-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {isUnreadOwner && (
                          <span className="px-1.5 py-0.5 rounded bg-[#DC2626] text-white text-[9px] font-extrabold uppercase tracking-wider">
                            NEW
                          </span>
                        )}
                        {isAwaitingOwner && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[9px] font-extrabold uppercase tracking-wider">
                            Awaiting Next
                          </span>
                        )}
                        <p className="font-display text-sm font-bold text-gray-900 tabular-nums">
                          {a.orderNumber} · {formatPKR(a.total)}
                        </p>
                      </div>
                      <p className="text-xs text-gray-500 truncate mt-0.5">
                        Buyer: {a.buyerName} · {a.assignedName}
                      </p>
                    </div>
                    {status === 'active' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-mono text-[11px] font-bold tabular-nums shrink-0">
                        <Clock className="w-3 h-3" />
                        {formatSlaCountdown(remainingMs)}
                      </span>
                    )}
                    {status === 'completed' && (
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase shrink-0">
                        {a.handledByAI ? 'AI Done' : 'Done'}
                      </span>
                    )}
                    {status === 'missed' && (
                      <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 text-[10px] font-bold uppercase shrink-0">
                        Missed
                      </span>
                    )}
                  </div>

                  {a.aiReplies && a.aiReplies.length > 0 && (
                    <div className="rounded-lg bg-red-50/50 border border-red-100 p-2.5 space-y-1.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#DC2626]">
                        <Bot className="w-3 h-3" />
                        {isOwner ? 'Baba AI (بابا) Replies' : 'Support Replies'}
                      </span>
                      {a.aiReplies.map((msg) => (
                        <div key={msg.id} className="text-[11px] space-y-0.5">
                          <p dir="rtl" className="font-bold text-gray-900">
                            {msg.urduText}
                          </p>
                          <p className="text-gray-600">{msg.englishText}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid={`notif-open-order-${a.orderNumber}`}
                      onClick={() => {
                        if (isOwner) onMarkOwnerRead?.(a.id);
                        onClose();
                        onOpenOrder(a);
                      }}
                      className="flex-1 h-9 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open</span>
                    </button>
                    {isOwner && status !== 'completed' && onOpenOrderNext && (
                      <button
                        type="button"
                        data-testid={`notif-next-order-${a.orderNumber}`}
                        onClick={() => {
                          onMarkOwnerRead?.(a.id);
                          onClose();
                          onOpenOrderNext(a);
                        }}
                        className="h-9 px-3.5 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
                      >
                        <span>Next</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {isEmployee && status !== 'completed' && (
                      <button
                        type="button"
                        data-testid={`notif-done-order-${a.orderNumber}`}
                        onClick={() => onMarkDone(a.id)}
                        className="h-9 px-3 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-[#DC2626] text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Done</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {isOwner && (
          <div className="p-4 border-t border-gray-200 bg-white shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTeamPanel();
              }}
              className="w-full h-10 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
            >
              Open Team Building & Report Inbox
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
