/**
 * Big Bazaar — Shared Order & Alerts Store Adapter
 *
 * Bridges incoming customer orders directly into Owner & Employee Alerts:
 * 1. Writes new orders/alerts immediately to `localStorage` (bypasses the
 *    6-second background throttle so Alerts never lag behind checkout).
 * 2. Broadcasts live across same-origin tabs via `BroadcastChannel` (with
 *    `window.storage` fallback for older WebViews).
 * 3. Includes clean REST / Supabase / Firebase sync hooks via
 *    `VITE_ORDERS_ALERTS_API_BASE` for true cross-device real-time delivery:
 *      - POST  {API_BASE}/api/orders-alerts
 *      - PATCH {API_BASE}/api/orders-alerts/:id
 *      - GET   {API_BASE}/api/orders-alerts
 *
 * Drop-in cross-device notes:
 *   - Supabase: replace fetch calls with `supabase.from('order_alerts').insert(...)`
 *     and subscribe via `supabase.channel('order_alerts').on('postgres_changes', ...)`.
 *   - Firebase: replace fetch calls with Firestore `setDoc(doc(db, 'orderAlerts', id), ...)`
 *     and `onSnapshot(collection(db, 'orderAlerts'), ...)`.
 */

import type { Order } from '../types/marketplace';
import type { OrderAssignment } from '../types/team';

export const SHARED_ORDERS_KEY = 'big_bazaar_orders_v1';
export const SHARED_ASSIGNMENTS_KEY = 'big_bazaar_order_sla_v1';
const BROADCAST_CHANNEL_NAME = 'big_bazaar_orders_alerts_v1';

export type OrderAlertsEvent =
  | { type: 'new_order_alert'; order: Order; assignment: OrderAssignment; sentAt: number }
  | { type: 'assignment_updated'; assignment: OrderAssignment; sentAt: number };

function getApiBase(): string {
  try {
    return (
      (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.[
        'VITE_ORDERS_ALERTS_API_BASE'
      ]?.trim() || ''
    );
  } catch {
    return '';
  }
}

function getChannel(): BroadcastChannel | null {
  try {
    if (typeof BroadcastChannel === 'undefined') return null;
    return new BroadcastChannel(BROADCAST_CHANNEL_NAME);
  } catch {
    return null;
  }
}

function prependToLocalStorageArray<T extends { id: string }>(key: string, item: T): void {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as T[]) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    const next = [item, ...list.filter((entry) => entry.id !== item.id)];
    window.localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // Graceful fallback if storage quota is full or blocked
  }
}

function upsertAssignmentInLocalStorage(assignment: OrderAssignment): void {
  try {
    const raw = window.localStorage.getItem(SHARED_ASSIGNMENTS_KEY);
    const parsed = raw ? (JSON.parse(raw) as OrderAssignment[]) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    const exists = list.some((a) => a.id === assignment.id);
    const next = exists
      ? list.map((a) => (a.id === assignment.id ? assignment : a))
      : [assignment, ...list];
    window.localStorage.setItem(SHARED_ASSIGNMENTS_KEY, JSON.stringify(next));
  } catch {
    // Graceful fallback
  }
}

/**
 * Immediately publishes a placed customer order and its alert assignment to:
 *  - `localStorage` (zero debounce delay)
 *  - `BroadcastChannel` (live same-origin tab sync)
 *  - Optional remote backend (`VITE_ORDERS_ALERTS_API_BASE`)
 */
export function publishOrderAlert(payload: {
  order: Order;
  assignment: OrderAssignment;
}): void {
  prependToLocalStorageArray(SHARED_ORDERS_KEY, payload.order);
  prependToLocalStorageArray(SHARED_ASSIGNMENTS_KEY, payload.assignment);

  const channel = getChannel();
  if (channel) {
    try {
      const event: OrderAlertsEvent = {
        type: 'new_order_alert',
        order: payload.order,
        assignment: payload.assignment,
        sentAt: Date.now(),
      };
      channel.postMessage(event);
    } catch {
      // Ignore closed/blocked channel
    } finally {
      channel.close();
    }
  }

  const apiBase = getApiBase();
  if (apiBase) {
    void fetch(`${apiBase.replace(/\/$/, '')}/api/orders-alerts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => {
      // Local fallback already persisted safely
    });
  }
}

/**
 * Broadcasts assignment updates (e.g., Employee clicked `Done`, Owner reassigned)
 * across tabs and to the optional remote sync backend.
 */
export function publishAssignmentUpdate(assignment: OrderAssignment): void {
  upsertAssignmentInLocalStorage(assignment);

  const channel = getChannel();
  if (channel) {
    try {
      const event: OrderAlertsEvent = {
        type: 'assignment_updated',
        assignment,
        sentAt: Date.now(),
      };
      channel.postMessage(event);
    } catch {
      // Ignore
    } finally {
      channel.close();
    }
  }

  const apiBase = getApiBase();
  if (apiBase) {
    void fetch(
      `${apiBase.replace(/\/$/, '')}/api/orders-alerts/${encodeURIComponent(assignment.id)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignment }),
      }
    ).catch(() => {
      // Local fallback already updated
    });
  }
}

/**
 * Pulls latest shared orders/alerts from remote backend when configured.
 * Returns `null` when operating purely in local/BroadcastChannel fallback mode.
 */
export async function fetchSharedOrderAlerts(): Promise<{
  orders: Order[];
  assignments: OrderAssignment[];
} | null> {
  const apiBase = getApiBase();
  if (!apiBase) return null;
  try {
    const res = await fetch(`${apiBase.replace(/\/$/, '')}/api/orders-alerts`);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      orders?: Order[];
      assignments?: OrderAssignment[];
    };
    return {
      orders: Array.isArray(data.orders) ? data.orders : [],
      assignments: Array.isArray(data.assignments) ? data.assignments : [],
    };
  } catch {
    return null;
  }
}

/**
 * Live cross-tab subscription listener for incoming orders and alert updates.
 */
export function subscribeOrderAlerts(handlers: {
  onNewOrderAlert: (order: Order, assignment: OrderAssignment) => void;
  onAssignmentUpdated: (assignment: OrderAssignment) => void;
  onStorageSnapshot?: (assignments: OrderAssignment[]) => void;
}): () => void {
  const channel = getChannel();

  const handleMessage = (ev: MessageEvent<OrderAlertsEvent>) => {
    const data = ev.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'new_order_alert' && data.order && data.assignment) {
      handlers.onNewOrderAlert(data.order, data.assignment);
    } else if (data.type === 'assignment_updated' && data.assignment) {
      handlers.onAssignmentUpdated(data.assignment);
    }
  };

  if (channel) {
    channel.addEventListener('message', handleMessage);
  }

  const handleStorage = (ev: StorageEvent) => {
    if (ev.key !== SHARED_ASSIGNMENTS_KEY || !ev.newValue) return;
    try {
      const parsed = JSON.parse(ev.newValue) as OrderAssignment[];
      if (Array.isArray(parsed)) {
        handlers.onStorageSnapshot?.(parsed);
      }
    } catch {
      // Ignore malformed writes
    }
  };

  window.addEventListener('storage', handleStorage);

  return () => {
    if (channel) {
      channel.removeEventListener('message', handleMessage);
      channel.close();
    }
    window.removeEventListener('storage', handleStorage);
  };
}

/**
 * Clean pluggable cross-device StoreSyncAdapter contract.
 * Ready to back with Supabase Realtime, Firebase Firestore (`onSnapshot`),
 * or a custom REST endpoint via `VITE_ORDERS_ALERTS_API_BASE`.
 * Falls back transparently to instant `localStorage` + `BroadcastChannel`.
 */
export interface StoreSyncAdapter {
  readonly mode: 'remote_api' | 'local_broadcast_fallback';
  readonly remoteConfigured: boolean;
  publishOrder(payload: { order: Order; assignment: OrderAssignment }): void;
  updateAssignment(assignment: OrderAssignment): void;
  fetchLatest(): Promise<{ orders: Order[]; assignments: OrderAssignment[] } | null>;
  subscribe(handlers: {
    onNewOrderAlert: (order: Order, assignment: OrderAssignment) => void;
    onAssignmentUpdated: (assignment: OrderAssignment) => void;
    onStorageSnapshot?: (assignments: OrderAssignment[]) => void;
    onRemoteSync?: (snapshot: { orders: Order[]; assignments: OrderAssignment[] }) => void;
  }): () => void;
}

export function createStoreSyncAdapter(pollIntervalMs = 20000): StoreSyncAdapter {
  const remoteConfigured = Boolean(getApiBase());
  return {
    mode: remoteConfigured ? 'remote_api' : 'local_broadcast_fallback',
    remoteConfigured,
    publishOrder: publishOrderAlert,
    updateAssignment: publishAssignmentUpdate,
    fetchLatest: fetchSharedOrderAlerts,
    subscribe(handlers) {
      const unsubscribeLocal = subscribeOrderAlerts({
        onNewOrderAlert: handlers.onNewOrderAlert,
        onAssignmentUpdated: handlers.onAssignmentUpdated,
        onStorageSnapshot: handlers.onStorageSnapshot,
      });

      if (!remoteConfigured || !handlers.onRemoteSync) {
        return unsubscribeLocal;
      }

      const pollTimer = window.setInterval(() => {
        if (document.visibilityState !== 'visible') return;
        void fetchSharedOrderAlerts().then((snapshot) => {
          if (snapshot) handlers.onRemoteSync?.(snapshot);
        });
      }, pollIntervalMs);

      return () => {
        unsubscribeLocal();
        window.clearInterval(pollTimer);
      };
    },
  };
}

