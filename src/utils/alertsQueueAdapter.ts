/**
 * Big Bazaar — Shared Owner-First Alerts Queue Adapter
 *
 * Wraps the cross-tab/cross-device StoreSyncAdapter so every placed customer order
 * ALWAYS notifies the verified Owner (`OWNER_EMAIL`) first in Alerts, ready for
 * the Owner's `Next` dispatch decision (Assign to Employee OR Assign to Baba AI).
 *
 * Layers:
 *  1. Instant `localStorage` persistence (zero debounce lag)
 *  2. Same-origin live `BroadcastChannel` + `window.storage` fallback
 *  3. Optional Owner-only browser `Notification` API alert (only after explicit
 *     Owner opt-in via the Enable Browser Alerts button — never shown to customers)
 *  4. Clean remote realtime hook via `VITE_ORDERS_ALERTS_API_BASE`
 *     - Supabase drop-in: `supabase.from('order_alerts').insert(...)` + `postgres_changes`
 *     - Firebase drop-in: Firestore `setDoc(doc(db, 'orderAlerts', id), ...)` + `onSnapshot`
 *     - REST drop-in: `POST/PATCH/GET {API_BASE}/api/orders-alerts`
 */

import { formatPKR } from '../data/catalog';
import type { Order } from '../types/marketplace';
import type { OrderAssignment } from '../types/team';
import { createStoreSyncAdapter, type StoreSyncAdapter } from './orderAlertsSync';

export type BrowserNotificationPermissionState =
  | NotificationPermission
  | 'unsupported';

export function getBrowserNotificationPermission(): BrowserNotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return window.Notification.permission;
}

/**
 * Requests browser Notification permission explicitly from an Owner click gesture.
 * Never invoked automatically on mount or for non-Owner roles.
 */
export async function requestOwnerBrowserNotificationPermission(): Promise<BrowserNotificationPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await window.Notification.requestPermission();
  } catch {
    return window.Notification.permission;
  }
}

/**
 * Fires a native browser notification for an incoming order alert.
 * Caller MUST verify `isOwner === true` before invoking.
 */
export function showOwnerOrderBrowserNotification(
  assignment: Pick<OrderAssignment, 'orderNumber' | 'buyerName' | 'total'>
): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (window.Notification.permission !== 'granted') return;
  try {
    new window.Notification(`New Order Alert · ${assignment.orderNumber}`, {
      body: `${assignment.buyerName} · ${formatPKR(assignment.total)} — Open Owner Alerts to click Next.`,
      icon: '/pwa-192x192.png',
      tag: `bb-order-${assignment.orderNumber}`,
    });
  } catch {
    // Ignore blocked/unsupported notification contexts (e.g. restricted iframes)
  }
}

export interface AlertsQueueAdapter {
  readonly syncMode: StoreSyncAdapter['mode'];
  readonly remoteConfigured: boolean;
  pushOrderAlert(payload: { order: Order; assignment: OrderAssignment }): void;
  updateAlert(assignment: OrderAssignment): void;
  fetchLatest(): Promise<{ orders: Order[]; assignments: OrderAssignment[] } | null>;
  subscribe(handlers: {
    onNewOrderAlert: (order: Order, assignment: OrderAssignment) => void;
    onAssignmentUpdated: (assignment: OrderAssignment) => void;
    onStorageSnapshot?: (assignments: OrderAssignment[]) => void;
    onRemoteSync?: (snapshot: { orders: Order[]; assignments: OrderAssignment[] }) => void;
  }): () => void;
}

export function createAlertsQueueAdapter(pollIntervalMs = 20000): AlertsQueueAdapter {
  const storeSync = createStoreSyncAdapter(pollIntervalMs);
  return {
    syncMode: storeSync.mode,
    remoteConfigured: storeSync.remoteConfigured,
    pushOrderAlert(payload) {
      storeSync.publishOrder(payload);
    },
    updateAlert(assignment) {
      storeSync.updateAssignment(assignment);
    },
    fetchLatest() {
      return storeSync.fetchLatest();
    },
    subscribe(handlers) {
      return storeSync.subscribe(handlers);
    },
  };
}
