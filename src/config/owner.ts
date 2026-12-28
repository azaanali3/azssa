/**
 * Big Bazaar Owner Configuration
 * Hardcoded owner email checked with lowercase/trimmed normalization.
 *
 * - Exact match (amiranaz1122@gmail.com): displays "OWNER" directly above
 *   "Big Bazaar" and unlocks both Owner Panel and Game Panel with zero payment.
 * - Any other email or guest: displays "PEOPLE PERSON" directly above
 *   "Big Bazaar" and keeps Owner Panel and Game Panel locked behind the
 *   Paid Panel Unlock gate (even after simulated unlock, header role stays
 *   "PEOPLE PERSON").
 */
export const OWNER_EMAIL = 'amiranaz1122@gmail.com';

export const PANEL_PASS_PRICES = {
  owner: 1999,
  game: 499,
} as const;

export type LockedPanelType = 'owner' | 'game';

export interface PaidUnlockState {
  ownerPanel: boolean;
  gamePanel: boolean;
}

export function isOwnerEmail(
  email: string | null | undefined,
  configuredOwner = OWNER_EMAIL
): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === configuredOwner.trim().toLowerCase();
}
