/**
 * Big Bazaar — Pending Employee Invite Persistence & Strict Role Resolver
 *
 * Implements the 3-step zero-404 invite flow:
 *  Step 1: Read `invite_email` (or `email`) & `role` from URL query params on load,
 *          normalize email (`.trim().toLowerCase()`), and save
 *          `{ email, role: 'employee', status: 'pending_install' }` to localStorage.
 *  Step 2: Keep pending invite persisted before, during, and after PWA installation.
 *  Step 3: On `appinstalled` and every launch/auth check, resolve role strictly:
 *            - normalized email === OWNER_EMAIL -> 'OWNER'
 *            - else matches saved/accepted employee invite -> 'EMPLOYEE'
 *            - else -> 'PEOPLE PERSON'
 */

import type { TeamMember } from '../types/team';

export const PENDING_EMPLOYEE_INVITE_KEY = 'big_bazaar_pending_employee_invite_v1';

export type PendingInviteStatus = 'pending_install' | 'accepted' | 'declined';

export interface PendingEmployeeInvite {
  email: string;
  role: 'employee';
  status: PendingInviteStatus;
  inviteToken?: string;
  savedAt: string;
  installedAt?: string;
  acceptedAt?: string;
}

export type ResolvedAppRole = 'OWNER' | 'EMPLOYEE' | 'PEOPLE PERSON';

export function normalizeInviteEmail(email: string | null | undefined): string {
  return (email || '').trim().toLowerCase();
}

export function isValidInviteEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeInviteEmail(email));
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return (
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  } catch {
    return false;
  }
}

export function readPendingEmployeeInvite(): PendingEmployeeInvite | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PENDING_EMPLOYEE_INVITE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingEmployeeInvite>;
    const cleanEmail = normalizeInviteEmail(parsed?.email);
    if (!cleanEmail || !isValidInviteEmail(cleanEmail)) return null;
    const status: PendingInviteStatus =
      parsed.status === 'accepted' || parsed.status === 'declined'
        ? parsed.status
        : 'pending_install';
    return {
      email: cleanEmail,
      role: 'employee',
      status,
      inviteToken: typeof parsed.inviteToken === 'string' ? parsed.inviteToken : undefined,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
      installedAt: typeof parsed.installedAt === 'string' ? parsed.installedAt : undefined,
      acceptedAt: typeof parsed.acceptedAt === 'string' ? parsed.acceptedAt : undefined,
    };
  } catch {
    return null;
  }
}

export function savePendingEmployeeInvite(invite: PendingEmployeeInvite | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!invite) {
      window.localStorage.removeItem(PENDING_EMPLOYEE_INVITE_KEY);
      return;
    }
    const cleanEmail = normalizeInviteEmail(invite.email);
    if (!cleanEmail || !isValidInviteEmail(cleanEmail)) return;
    const normalized: PendingEmployeeInvite = {
      ...invite,
      email: cleanEmail,
      role: 'employee',
    };
    window.localStorage.setItem(PENDING_EMPLOYEE_INVITE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearPendingEmployeeInvite(): void {
  savePendingEmployeeInvite(null);
}

export function deriveDisplayNameFromEmail(email: string): string {
  const localPart = normalizeInviteEmail(email).split('@')[0] || 'Employee';
  const cleaned = localPart.replace(/[._-]+/g, ' ').trim();
  if (!cleaned) return 'Employee';
  return cleaned
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}

export function createTeamMemberFromInvite(
  invite: PendingEmployeeInvite,
  existing?: TeamMember | null
): TeamMember {
  const cleanEmail = normalizeInviteEmail(invite.email);
  const nowIso = new Date().toISOString();
  if (existing) {
    return {
      ...existing,
      email: cleanEmail,
      active: true,
      inviteToken: invite.inviteToken || existing.inviteToken,
      inviteStatus:
        invite.status === 'accepted'
          ? 'joined'
          : invite.status === 'declined'
          ? 'declined'
          : existing.inviteStatus || 'pending',
      joinedAt:
        invite.status === 'accepted'
          ? existing.joinedAt || invite.acceptedAt || nowIso
          : existing.joinedAt,
      declinedAt: invite.status === 'declined' ? nowIso : undefined,
    };
  }
  return {
    id: `tm_inv_${cleanEmail.replace(/[^a-z0-9]/g, '').slice(0, 12)}_${Date.now().toString(36)}`,
    name: deriveDisplayNameFromEmail(cleanEmail),
    email: cleanEmail,
    roleLabel: 'Order Handler',
    dutyStart: '09:00',
    dutyEnd: '17:00',
    allDay: true,
    active: true,
    aiCoverActive: false,
    inviteToken: invite.inviteToken,
    inviteStatus:
      invite.status === 'accepted'
        ? 'joined'
        : invite.status === 'declined'
        ? 'declined'
        : 'pending',
    joinedAt: invite.status === 'accepted' ? invite.acceptedAt || nowIso : undefined,
    addedAt: invite.savedAt || nowIso,
  };
}

/**
 * Strict role resolver applied on every launch, auth check, and `appinstalled` event:
 *  - normalized email === OWNER_EMAIL -> 'OWNER'
 *  - else if normalized email matches saved/accepted employee invite (and not kicked) -> 'EMPLOYEE'
 *  - else -> 'PEOPLE PERSON'
 */
export function resolveStrictAppRole(params: {
  email: string | null | undefined;
  ownerEmail: string;
  pendingInvite: PendingEmployeeInvite | null;
  teamMembers: TeamMember[];
  kickedEmails: string[];
}): ResolvedAppRole {
  const clean = normalizeInviteEmail(params.email);
  const ownerNorm = normalizeInviteEmail(params.ownerEmail);
  if (clean && clean === ownerNorm) return 'OWNER';

  const kickedSet = new Set(params.kickedEmails.map((e) => normalizeInviteEmail(e)));
  if (clean && kickedSet.has(clean)) return 'PEOPLE PERSON';

  if (
    params.pendingInvite &&
    params.pendingInvite.status === 'accepted' &&
    !kickedSet.has(normalizeInviteEmail(params.pendingInvite.email))
  ) {
    if (!clean || clean === normalizeInviteEmail(params.pendingInvite.email)) {
      return 'EMPLOYEE';
    }
  }

  if (clean) {
    const matched = params.teamMembers.find(
      (m) => normalizeInviteEmail(m.email) === clean && m.inviteStatus !== 'declined'
    );
    if (matched) return 'EMPLOYEE';
  }

  return 'PEOPLE PERSON';
}
