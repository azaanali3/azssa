/**
 * Big Bazaar — Gmail Team Invite & Pluggable Email Delivery Adapter
 *
 * Uses safe Gmail Web Compose (`https://mail.google.com/mail/?view=cm...`)
 * and `mailto:` links for instant client-side invite sending (no `window.open`
 * popups required).
 *
 * To enable fully automated background email delivery, set
 * `VITE_INVITE_EMAIL_ENDPOINT` to your backend endpoint or plug in one of:
 *   - EmailJS: emailjs.send(SERVICE_ID, TEMPLATE_ID, payload)
 *   - Supabase Edge Function: fetch(`${SUPABASE_URL}/functions/v1/send-invite`, ...)
 *   - Firebase Cloud Function: httpsCallable(functions, 'sendTeamInvite')(payload)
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

export function buildInviteEmailBody(payload: TeamInviteEmailPayload): string {
  return [
    `Assalam-o-Alaikum ${payload.toName},`,
    '',
    `You have been invited by ${payload.ownerEmail} to join the Big Bazaar Team as:`,
    `- Role: ${payload.roleLabel}`,
    `- Duty Time: ${payload.dutyWindow}`,
    '',
    'Click your personal one-click invite link below to activate your EMPLOYEE account and open your Alerts & duty shift right away:',
    payload.inviteUrl,
    '',
    `Invite Token: ${payload.inviteToken}`,
    '',
    'Note: Please keep this link private to your email account.',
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
 * Clean pluggable adapter for sending team invite emails.
 *
 * - When `VITE_INVITE_EMAIL_ENDPOINT` is configured, POSTs the invite JSON
 *   payload to that endpoint (EmailJS / Supabase Edge Function / Firebase Function).
 * - Otherwise returns pre-filled `gmailUrl` and `mailtoUrl` so the Owner can
 *   send the invite immediately via Gmail Compose with zero backend setup.
 */
export async function sendInviteEmail(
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

  const endpoint = (
    import.meta as unknown as { env?: Record<string, string | undefined> }
  ).env?.VITE_INVITE_EMAIL_ENDPOINT?.trim();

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
          error: `Email provider returned HTTP ${response.status}. Opening Gmail Compose instead.`,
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
        error: 'Could not reach automated email provider. Use Gmail Compose to send now.',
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
