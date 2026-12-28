import {
  Bell,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Settings,
} from 'lucide-react';
import type { OrderAssignment } from '../types/team';

interface LeftActionDockProps {
  isOwner: boolean;
  isEmployee: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  notificationCount: number;
  activeBannerAssignment: OrderAssignment | null;
  onOpenNotifications: () => void;
  onOpenBannerOrder: (assignment: OrderAssignment) => void;
  onOpenSettings: () => void;
  activeSection: 'notifications' | 'settings' | null;
}

/**
 * Role-based Fixed White & Red Left-Side Lower-Middle Vertical Dock:
 * - OWNER (`amiranaz1122@gmail.com`): ONLY `Alerts` and `Settings`.
 * - EMPLOYEE (Team Building roster): ONLY `Alerts` (`Settings` completely hidden).
 * - PEOPLE PERSON (Customers): Dock completely hidden (returns null).
 */
export function LeftActionDock({
  isOwner,
  isEmployee,
  collapsed,
  onToggleCollapse,
  notificationCount,
  activeBannerAssignment,
  onOpenNotifications,
  onOpenBannerOrder,
  onOpenSettings,
  activeSection,
}: LeftActionDockProps) {
  // Completely hide both Settings and Alerts dock from customers / PEOPLE PERSON
  if (!isOwner && !isEmployee) {
    return null;
  }

  const showOpenTrigger = Boolean(
    activeBannerAssignment &&
      !activeBannerAssignment.dismissedBanner &&
      activeBannerAssignment.status !== 'completed'
  );

  if (collapsed) {
    return (
      <aside
        aria-label={isOwner ? 'Owner dock (collapsed)' : 'Employee alerts dock (collapsed)'}
        data-testid="left-action-dock-collapsed"
        className="fixed left-0 bottom-[78px] md:bottom-[22%] z-[38] flex flex-col items-start gap-2"
      >
        <button
          type="button"
          data-testid="dock-expand-button"
          onClick={onToggleCollapse}
          aria-label={isOwner ? 'Expand Settings and Alerts dock' : 'Expand Alerts dock'}
          title={isOwner ? 'Expand Alerts & Settings' : 'Expand Alerts'}
          className="relative flex flex-col items-center justify-center gap-1.5 w-9 py-3 rounded-r-xl bg-white border border-l-0 border-gray-200 shadow-lg text-[#DC2626] hover:bg-red-50 transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
          {notificationCount > 0 && (
            <span className="min-w-[18px] h-[18px] px-1 rounded bg-[#DC2626] text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums">
              {notificationCount > 99 ? '99+' : notificationCount}
            </span>
          )}
        </button>
      </aside>
    );
  }

  return (
    <aside
      aria-label={isOwner ? 'Owner Alerts and Settings dock' : 'Employee Alerts dock'}
      data-testid="left-action-dock"
      className="fixed left-2 sm:left-3 md:left-4 bottom-[76px] md:bottom-[22%] z-[38] flex items-center gap-2 max-w-[calc(100vw-16px)]"
    >
      <div className="bg-white border border-gray-200 rounded-2xl shadow-lg p-1.5 flex flex-col items-center gap-1 w-[68px]">
        {/* Alerts — shown to BOTH Owner and Employees */}
        <div className="relative w-full">
          <button
            type="button"
            data-testid="dock-notifications-button"
            onClick={onOpenNotifications}
            aria-label="Alerts"
            title="Order & Duty Alerts"
            className={`relative w-full min-h-[50px] px-1 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              activeSection === 'notifications'
                ? 'bg-[#DC2626] text-white'
                : 'text-gray-800 hover:bg-red-50 hover:text-[#DC2626]'
            }`}
          >
            <Bell className="w-4.5 h-4.5 shrink-0" />
            <span className="text-[9px] font-bold leading-none whitespace-nowrap">
              Alerts
            </span>
            {notificationCount > 0 && (
              <span
                data-testid="dock-notifications-badge"
                className={`absolute top-1 right-1.5 min-w-[16px] h-4 px-1 rounded text-[9px] font-extrabold flex items-center justify-center tabular-nums ${
                  activeSection === 'notifications'
                    ? 'bg-white text-[#DC2626]'
                    : 'bg-[#DC2626] text-white'
                }`}
              >
                {notificationCount > 99 ? '99+' : notificationCount}
              </span>
            )}
          </button>

          {showOpenTrigger && activeBannerAssignment && (
            <button
              type="button"
              data-testid="dock-open-order-trigger"
              onClick={() => onOpenBannerOrder(activeBannerAssignment)}
              title={`Open order ${activeBannerAssignment.orderNumber}`}
              className="hidden sm:inline-flex items-center gap-1 absolute left-full top-1/2 -translate-y-1/2 ml-2 h-8 px-2.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[11px] font-extrabold shadow-md whitespace-nowrap cursor-pointer transition-colors"
            >
              <ExternalLink className="w-3 h-3 shrink-0" />
              <span>Open</span>
              <span className="font-mono text-[10px] text-red-100 tabular-nums">
                {activeBannerAssignment.orderNumber}
              </span>
            </button>
          )}
        </div>

        {/* Settings — STRICTLY OWNER ONLY (completely hidden from Employees & People Person) */}
        {isOwner && (
          <button
            type="button"
            data-testid="dock-settings-button"
            onClick={onOpenSettings}
            aria-label="Open Settings"
            title="Owner Settings"
            className={`relative w-full min-h-[50px] px-1 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              activeSection === 'settings'
                ? 'bg-[#DC2626] text-white'
                : 'text-gray-800 hover:bg-red-50 hover:text-[#DC2626]'
            }`}
          >
            <Settings className="w-4.5 h-4.5 shrink-0" />
            <span className="text-[9px] font-bold leading-none whitespace-nowrap">
              Settings
            </span>
          </button>
        )}

        {/* Collapse Handle */}
        <button
          type="button"
          data-testid="dock-collapse-button"
          onClick={onToggleCollapse}
          aria-label="Collapse action dock"
          title="Hide dock"
          className="w-full h-6 mt-0.5 rounded-lg border-t border-gray-100 text-gray-400 hover:text-[#DC2626] hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
}
