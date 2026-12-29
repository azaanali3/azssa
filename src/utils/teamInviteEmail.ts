/**
 * Big Bazaar — Email-Only Gmail Team Invite & Backend/Serverless Adapters
 *
 * Includes:
 * 1. `sendTeamInviteEmail(payload)` — pluggable automated email delivery hook
 *    (EmailJS / Supabase Edge Function / Firebase Cloud Function) + safe
 *    Gmail Web Compose & `mailto:` fallbacks asking recipient for `OK` / `No thanks`.
 * 2. `acceptTeamInviteViaApi(params)` & `declineTeamInviteViaApi(params)` —
 *    clean hooks targeting `POST /api/team-invite/accept` & `/decline` (or
 *    configurable `VITE_TEAM_INVITE_API_BASE` for Supabase/Firebase Functions)
 *    with instant local fallback for same-browser testing.
 */

export const INVITE_EMAIL_SUBJECT = 'You are invited to join Big Bazaar Team';

export interface TeamInviteEmailPayload {
  toEmail: string;
  toName: string;
  ownerEmail: string;
  roleLabel: string;
  dutyWindow: string;
  inviteToken: string;
  inviteUrl: string;
  acceptUrl?: string;
  declineUrl?: string;
  subject?: string;
  bodyText?: string;
}

export interface SendInviteEmailResult {
  ok: boolean;
  mode: 'provider' | 'gmail_compose';
  gmailUrl: string;
  mailtoUrl: string;
  error?: string;
}

export interface InviteDecisionApiResult {
  ok: boolean;
  mode: 'api' | 'local_fallback';
  status: 'joined' | 'declined';
  error?: string;
}

function getEnv(name: string): string {
  try {
    return (
      (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.[
        name
      ]?.trim() || ''
    );
  } catch {
    return '';
  }
}

export function buildInviteEmailBody(payload: TeamInviteEmailPayload): string {
  const acceptLine = payload.acceptUrl
    ? `Yes — Join as Employee: ${payload.acceptUrl}`
    : `Open Invite (Yes / No): ${payload.inviteUrl}`;
  const declineLine = payload.declineUrl
    ? `No — Decline Invite: ${payload.declineUrl}`
    : '';

  return [
    `Assalam-o-Alaikum ${payload.toName},`,
    '',
    `${payload.ownerEmail} has invited you to join the Big Bazaar Team as an EMPLOYEE.`,
    `Role: ${payload.roleLabel} | Shift: ${payload.dutyWindow}`,
    '',
    'Would you like to join Big Bazaar as an Employee? (No verification code needed)',
    '',
    acceptLine,
    ...(declineLine ? [declineLine] : []),
    '',
    `Direct Join Link: ${payload.inviteUrl}`,
    '',
    'Choosing "Yes" activates your EMPLOYEE badge, opens Alerts, and lets you install the Big Bazaar app.',
    'Choosing "No" keeps you as a regular Big Bazaar shopper (PEOPLE PERSON).',
    '— Big Bazaar Marketplace',
  ].join('\n');
}

export function buildGmailComposeUrl(payload: TeamInviteEmailPayload): string {
  const subject = payload.subject || INVITE_EMAIL_SUBJECT;
  const body = payload.bodyText || buildInviteEmailBody(payload);
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: payload.toEmail,
    su: subject,
    body,
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export function buildMailtoUrl(payload: TeamInviteEmailPayload): string {
  const subject = payload.subject || INVITE_EMAIL_SUBJECT;
  const body = payload.bodyText || buildInviteEmailBody(payload);
  const params = new URLSearchParams({
    subject,
    body,
  });
  return `mailto:${encodeURIComponent(payload.toEmail)}?${params.toString()}`;
}

/**
 * Primary team invite email adapter.
 *
 * Plug in EmailJS, Supabase Edge Function, or Firebase Cloud Function via
 * `VITE_INVITE_EMAIL_ENDPOINT`. Falls back gracefully to pre-filled Gmail
 * Compose and `mailto:` links so zero backend setup is required to test.
 */
export async function sendTeamInviteEmail(
  payload: TeamInviteEmailPayload
): Promise<SendInviteEmailResult> {
  const subject = payload.subject || INVITE_EMAIL_SUBJECT;
  const bodyText = payload.bodyText || buildInviteEmailBody(payload);
  const enriched: TeamInviteEmailPayload = {
    ...payload,
    subject,
    bodyText,
  };
  const gmailUrl = buildGmailComposeUrl(enriched);
  const mailtoUrl = buildMailtoUrl(enriched);
  const endpoint = getEnv('VITE_INVITE_EMAIL_ENDPOINT');

  if (endpoint) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enriched),
      });
      if (!response.ok) {
        return {
          ok: false,
          mode: 'gmail_compose',
          gmailUrl,
          mailtoUrl,
          error: `Email provider returned HTTP ${response.status}. Use Gmail Compose to send.`,
        };
      }
      return {
        ok: true,
        mode: 'provider',
        gmailUrl,
        mailtoUrl,
      };
    } catch {
      return {
        ok: false,
        mode: 'gmail_compose',
        gmailUrl,
        mailtoUrl,
        error: 'Automated email provider unreachable. Use Gmail Compose to send now.',
      };
    }
  }

  return {
    ok: true,
    mode: 'gmail_compose',
    gmailUrl,
    mailtoUrl,
  };
}

// Keep backward-compatible alias
export const sendInviteEmail = sendTeamInviteEmail;

/**
 * Serverless / backend hook for cross-device EMPLOYEE activation:
 *   POST {VITE_TEAM_INVITE_API_BASE || ''}/api/team-invite/accept
 *
 * Swap in Supabase Edge Function / Firebase Cloud Function easily here.
 * Falls back cleanly to local state + `localStorage` when no API server is attached.
 */
export async function acceptTeamInviteViaApi(params: {
  inviteToken: string;
  email: string;
}): Promise<InviteDecisionApiResult> {
  const apiBase = getEnv('VITE_TEAM_INVITE_API_BASE');
  if (!apiBase) {
    return { ok: true, mode: 'local_fallback', status: 'joined' };
  }
  try {
    const res = await fetch(`${apiBase.replace(/\/$/, '')}/api/team-invite/accept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        inviteToken: params.inviteToken,
        email: params.email.trim().toLowerCase(),
        acceptedAt: new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      return { ok: true, mode: 'local_fallback', status: 'joined' };
    }
    return { ok: true, mode: 'api', status: 'joined' };
  } catch {
    return { ok: true, mode: 'local_fallback', status: 'joined' };
  }
}

/**
 * Serverless / backend hook for declining an invite ("No thanks"):
 *   POST {VITE_TEAM_INVITE_API_BASE || ''}/api/team-invite/decline
 */
export async function declineTeamInviteViaApi(params: {
  inviteToken: string;
  email: string;
}): Promise<InviteDecisionApiResult> {
  const apiBase = getEnv('VITE_TEAM_INVITE_API_BASE');
  if (!apiBase) {
    return { ok: true, mode: 'local_fallback', status: 'declined' };
  }
  try {
    const res = await fetch(`${apiBase.replace(/\/$/, '')}/api/team-invite/decline`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        inviteToken: params.inviteToken,
        email: params.email.trim().toLowerCase(),
        declinedAt: new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      return { ok: true, mode: 'local_fallback', status: 'declined' };
    }
    return { ok: true, mode: 'api', status: 'declined' };
  } catch {
    return { ok: true, mode: 'local_fallback', status: 'declined' };
  }
}
