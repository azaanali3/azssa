/**
 * Lightweight, throttled localStorage writer for Big Bazaar.
 * Prevents synchronous JSON.stringify / disk stalls on hot state updates
 * while guaranteeing pending changes flush cleanly on tab hide or unload.
 */

const pendingValues = new Map<string, unknown>();
const pendingTimers = new Map<string, number>();
let listenersAttached = false;

function writeNow(key: string, value: unknown): void {
  try {
    if (value === undefined) {
      window.localStorage.removeItem(key);
      return;
    }
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Gracefully ignore QuotaExceededError or private-mode restrictions
  }
}

export function flushStorageWrites(): void {
  pendingTimers.forEach((timerId) => {
    window.clearTimeout(timerId);
  });
  pendingTimers.clear();

  pendingValues.forEach((value, key) => {
    writeNow(key, value);
  });
  pendingValues.clear();
}

function ensureFlushListeners(): void {
  if (listenersAttached || typeof window === 'undefined') return;
  listenersAttached = true;

  const handleFlush = () => {
    flushStorageWrites();
  };

  window.addEventListener('pagehide', handleFlush);
  window.addEventListener('beforeunload', handleFlush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushStorageWrites();
    }
  });
}

/**
 * Schedules a localStorage write throttled by `delayMs`.
 * Use shorter delays (~250ms) for discrete user actions (cart, auth, sales)
 * and longer delays (5000–8000ms) for larger/frequent lists (SLA, logs, products).
 */
export function scheduleStorageWrite(
  key: string,
  value: unknown,
  delayMs = 5000
): void {
  if (typeof window === 'undefined') return;
  ensureFlushListeners();

  pendingValues.set(key, value);

  if (delayMs <= 0) {
    const existing = pendingTimers.get(key);
    if (existing !== undefined) {
      window.clearTimeout(existing);
      pendingTimers.delete(key);
    }
    pendingValues.delete(key);
    writeNow(key, value);
    return;
  }

  // True throttle: if a write is already scheduled, keep the timer and just update the latest value
  if (pendingTimers.has(key)) return;

  const timerId = window.setTimeout(() => {
    pendingTimers.delete(key);
    if (!pendingValues.has(key)) return;
    const latest = pendingValues.get(key);
    pendingValues.delete(key);
    writeNow(key, latest);
  }, delayMs);

  pendingTimers.set(key, timerId);
}

export function clearScheduledStorageWrite(key: string): void {
  const existing = pendingTimers.get(key);
  if (existing !== undefined) {
    window.clearTimeout(existing);
    pendingTimers.delete(key);
  }
  pendingValues.delete(key);
}
