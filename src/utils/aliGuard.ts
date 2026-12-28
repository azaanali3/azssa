/**
 * Ali AI (علی) — Client-Safe App Health, Lag-Recovery & Security Guard Utilities.
 *
 * SECURITY BOUNDARY NOTE:
 * Browser-based web applications cannot (and must not attempt to) "hack back"
 * external attackers. Ali AI defends Big Bazaar strictly through client-safe
 * containment:
 *  - Role & badge re-verification against OWNER_EMAIL
 *  - Malformed / tampered localStorage detection and safe recovery
 *  - Rapid action / request-burst rate-limit monitoring
 *  - Session lock + active session token rotation & transient state reset
 *  - Owner-only Security & Lag Audit Log
 */

export type AliEventCategory = 'lag' | 'restart' | 'security' | 'integrity' | 'system';
export type AliEventSeverity = 'info' | 'warning' | 'critical';
export type AliSecurityStatus = 'secure' | 'monitoring' | 'locked';

export interface AliLogEntry {
  id: string;
  category: AliEventCategory;
  severity: AliEventSeverity;
  title: string;
  detail: string;
  frameDeltaMs?: number;
  timestamp: string;
}

export interface AliHealthMetrics {
  avgFrameMs: number;
  maxFrameMs: number;
  stallCount: number;
  requestBurstCount: number;
  integrityIssues: number;
  softRestarts: number;
  lastScanAt: number | null;
}

export interface AliIntegrityAuditResult {
  issuesFound: number;
  repairedKeys: string[];
  tamperDetected: boolean;
  entries: AliLogEntry[];
}

export const ALI_MAX_LOGS = 80;
export const ALI_STALL_THRESHOLD_MS = 2500; // Visible main-thread stall trigger
export const ALI_SOFT_RESTART_COOLDOWN_MS = 45 * 1000; // Prevent restart loops
export const ALI_BURST_WINDOW_MS = 3000;
export const ALI_BURST_MAX_ACTIONS = 12;

export function createAliSessionToken(): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `ali_${Date.now().toString(36)}_${randomPart}`;
}

export function createAliLogEntry(
  category: AliEventCategory,
  severity: AliEventSeverity,
  title: string,
  detail: string,
  frameDeltaMs?: number
): AliLogEntry {
  return {
    id: `ali_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    category,
    severity,
    title,
    detail,
    frameDeltaMs: typeof frameDeltaMs === 'number' ? Math.round(frameDeltaMs) : undefined,
    timestamp: new Date().toISOString(),
  };
}

export function maskAliToken(token: string): string {
  if (!token || token.length < 10) return 'ali_••••';
  return `${token.slice(0, 8)}••••${token.slice(-4)}`;
}

export function appendAliLogs(prev: AliLogEntry[], added: AliLogEntry | AliLogEntry[]): AliLogEntry[] {
  const list = Array.isArray(added) ? added : [added];
  return [...list, ...prev].slice(0, ALI_MAX_LOGS);
}

/**
 * Inspects critical Big Bazaar localStorage keys for corrupted JSON,
 * unexpected types, negative economy values, or unauthorized role/unlock tampering.
 * Safely repairs malformed entries without wiping healthy user data.
 */
export function auditLocalStorageIntegrity(
  ownerEmail: string,
  keys: {
    verifiedEmail: string;
    ownerUnlocked: string;
    gameUnlocked: string;
    membership: string;
    gameState: string;
    teamMembers: string;
  },
  isOwnerFlagInMemory: boolean
): AliIntegrityAuditResult {
  const entries: AliLogEntry[] = [];
  const repairedKeys: string[] = [];
  let tamperDetected = false;

  if (typeof window === 'undefined') {
    return { issuesFound: 0, repairedKeys, tamperDetected, entries };
  }

  const safeParse = (key: string): { ok: boolean; value: unknown; raw: string | null } => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return { ok: true, value: null, raw: null };
      return { ok: true, value: JSON.parse(raw), raw };
    } catch {
      return { ok: false, value: null, raw: null };
    }
  };

  // 1. Verify email JSON & role consistency
  const emailRes = safeParse(keys.verifiedEmail);
  let storedEmail: string | null = null;
  if (!emailRes.ok) {
    window.localStorage.removeItem(keys.verifiedEmail);
    repairedKeys.push(keys.verifiedEmail);
    tamperDetected = true;
    entries.push(
      createAliLogEntry(
        'integrity',
        'critical',
        'Malformed Email Entry Cleared',
        `Ali AI detected invalid JSON in "${keys.verifiedEmail}" and safely reset it for re-verification.`
      )
    );
  } else if (emailRes.value !== null && typeof emailRes.value !== 'string') {
    window.localStorage.removeItem(keys.verifiedEmail);
    repairedKeys.push(keys.verifiedEmail);
    tamperDetected = true;
    entries.push(
      createAliLogEntry(
        'security',
        'critical',
        'Unauthorized Email Type Blocked',
        'Stored email value had an invalid type and was reset by Ali AI containment.'
      )
    );
  } else if (typeof emailRes.value === 'string') {
    storedEmail = emailRes.value.trim().toLowerCase();
  }

  const normalizedOwner = ownerEmail.trim().toLowerCase();
  if (isOwnerFlagInMemory && storedEmail !== normalizedOwner) {
    tamperDetected = true;
    entries.push(
      createAliLogEntry(
        'security',
        'critical',
        'Role / Badge Tampering Detected',
        `Stored email (${storedEmail || 'empty'}) does not match OWNER_EMAIL. Session lock recommended.`
      )
    );
  }

  // 2. Check unlock flags (supports { ownerPanel, gamePanel } object or legacy boolean)
  const uniqueFlagKeys = Array.from(new Set([keys.ownerUnlocked, keys.gameUnlocked]));
  for (const flagKey of uniqueFlagKeys) {
    const res = safeParse(flagKey);
    if (!res.ok) {
      window.localStorage.setItem(
        flagKey,
        JSON.stringify({ ownerPanel: false, gamePanel: false })
      );
      repairedKeys.push(flagKey);
      tamperDetected = true;
      entries.push(
        createAliLogEntry(
          'security',
          'warning',
          'Panel Unlock Flag Sanitized',
          `Detected malformed JSON in "${flagKey}". Reset to locked state.`
        )
      );
    } else if (res.value !== null && typeof res.value === 'object' && !Array.isArray(res.value)) {
      const obj = res.value as Record<string, unknown>;
      const validOwner = obj.ownerPanel === undefined || typeof obj.ownerPanel === 'boolean';
      const validGame = obj.gamePanel === undefined || typeof obj.gamePanel === 'boolean';
      if (!validOwner || !validGame) {
        window.localStorage.setItem(
          flagKey,
          JSON.stringify({
            ownerPanel: typeof obj.ownerPanel === 'boolean' ? obj.ownerPanel : false,
            gamePanel: typeof obj.gamePanel === 'boolean' ? obj.gamePanel : false,
          })
        );
        repairedKeys.push(flagKey);
        tamperDetected = true;
        entries.push(
          createAliLogEntry(
            'security',
            'warning',
            'Panel Unlock Flag Sanitized',
            `Invalid unlock flag type detected in "${flagKey}". Reset tampered field(s) to false.`
          )
        );
      }
    } else if (res.value !== null && typeof res.value !== 'boolean') {
      window.localStorage.setItem(
        flagKey,
        JSON.stringify({ ownerPanel: false, gamePanel: false })
      );
      repairedKeys.push(flagKey);
      tamperDetected = true;
      entries.push(
        createAliLogEntry(
          'security',
          'warning',
          'Panel Unlock Flag Sanitized',
          `Detected unexpected type in "${flagKey}". Reset to locked state.`
        )
      );
    }
  }

  // 3. Check gameState economy sanity (no NaN / negative coins / corrupted bonus spins)
  const gameRes = safeParse(keys.gameState);
  if (!gameRes.ok) {
    window.localStorage.removeItem(keys.gameState);
    repairedKeys.push(keys.gameState);
    entries.push(
      createAliLogEntry(
        'integrity',
        'warning',
        'Corrupted Game State Reset',
        `Invalid JSON found in "${keys.gameState}". Ali AI removed the broken snapshot safely.`
      )
    );
  } else if (gameRes.value && typeof gameRes.value === 'object') {
    const gs = gameRes.value as Record<string, unknown>;
    const coins = Number(gs.coins);
    const bonusSpins = Number(gs.bonusSpins ?? 0);
    if (!Number.isFinite(coins) || coins < 0 || !Number.isFinite(bonusSpins) || bonusSpins < 0) {
      const sanitized = {
        ...gs,
        coins: Number.isFinite(coins) && coins >= 0 ? Math.floor(coins) : 0,
        bonusSpins: Number.isFinite(bonusSpins) && bonusSpins >= 0 ? Math.floor(bonusSpins) : 0,
      };
      window.localStorage.setItem(keys.gameState, JSON.stringify(sanitized));
      repairedKeys.push(keys.gameState);
      tamperDetected = true;
      entries.push(
        createAliLogEntry(
          'security',
          'warning',
          'Abnormal Coin/Spin Value Sanitized',
          'Ali AI normalized invalid negative or NaN Coins/Bonus Spins fields.'
        )
      );
    }
  }

  // 4. Check membership shape
  const memRes = safeParse(keys.membership);
  if (!memRes.ok || (memRes.value !== null && typeof memRes.value !== 'object')) {
    window.localStorage.setItem(keys.membership, JSON.stringify({ active: false }));
    repairedKeys.push(keys.membership);
    entries.push(
      createAliLogEntry(
        'integrity',
        'warning',
        'Membership Record Repaired',
        `Malformed data found in "${keys.membership}" and restored to a safe inactive object.`
      )
    );
  }

  // 5. Check team roster shape
  const teamRes = safeParse(keys.teamMembers);
  if (!teamRes.ok || (teamRes.value !== null && !Array.isArray(teamRes.value))) {
    window.localStorage.setItem(keys.teamMembers, JSON.stringify([]));
    repairedKeys.push(keys.teamMembers);
    entries.push(
      createAliLogEntry(
        'integrity',
        'warning',
        'Team Roster JSON Repaired',
        `Invalid structure detected in "${keys.teamMembers}". Reset safely to an empty roster array.`
      )
    );
  }

  return {
    issuesFound: entries.length,
    repairedKeys,
    tamperDetected,
    entries,
  };
}
