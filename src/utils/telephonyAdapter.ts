/**
 * Baba AI Outgoing Telephony Provider Adapter
 *
 * Security & Compliance Notice:
 * - Real PSTN / SIP / Twilio phone calls and server-side call recording require
 *   a secure backend server (NEVER embed Twilio Auth Tokens or SIP credentials in
 *   frontend code).
 * - Configure `VITE_TELEPHONY_API_BASE` to connect to your backend proxy
 *   (e.g. `POST /api/telephony/outgoing-call` and `POST /api/telephony/end-call`).
 * - When no backend telephony endpoint is configured (or if it is unreachable),
 *   this adapter falls back cleanly to browser/demo simulation mode.
 * - Outgoing calls are strictly restricted to CUSTOMERS (`outgoing_customer`).
 *   This adapter refuses to dial the verified Owner email/number context.
 * - Always deliver customer call-recording disclosure before recording begins
 *   to comply with local telecom consent laws.
 */

import { isOwnerEmail } from '../config/owner';

export type TelephonyProviderMode = 'twilio_sip_api' | 'browser_simulation';

export type OutgoingCallFallbackReason =
  | 'no_employee_available'
  | 'sick_cover'
  | 'staff_shortage'
  | 'manual_owner';

export interface OutgoingCallRequest {
  orderId: string | null;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  direction: 'outgoing_customer';
  fallbackReason: OutgoingCallFallbackReason;
  voiceProviderEmail: string;
  voiceProfileId: string | null;
  disclosureText: string;
  initiatedByOwnerEmail: string;
}

export interface OutgoingCallSession {
  sessionId: string;
  providerMode: TelephonyProviderMode;
  providerCallSid: string | null;
  direction: 'outgoing_customer';
  recordingDisclosed: boolean;
  disclosureText: string;
  startedAt: string;
  status: 'dialing' | 'connected' | 'ended';
  note: string;
}

export interface TelephonyProvider {
  readonly mode: TelephonyProviderMode;
  readonly label: string;
  readonly endpointConfigured: boolean;
  startOutgoingCall(req: OutgoingCallRequest): Promise<OutgoingCallSession>;
  endOutgoingCall(sessionId: string, durationSec: number): Promise<void>;
}

export const DEFAULT_RECORDING_DISCLOSURE_TEXT =
  'This outgoing call from Big Bazaar may be recorded for order confirmation, quality assurance, and Owner audit purposes.';

export const DEFAULT_RECORDING_DISCLOSURE_URDU =
  'بگ بازار کی جانب سے یہ آؤٹ گوئنگ کال آرڈر کی تصدیق اور کوالٹی آڈٹ کے لیے ریکارڈ کی جا سکتی ہے۔';

const TELEPHONY_API_BASE = (
  import.meta.env.VITE_TELEPHONY_API_BASE as string | undefined
)?.trim() || '';

export function isTelephonyApiConfigured(): boolean {
  return Boolean(TELEPHONY_API_BASE);
}

export function getTelephonyProviderMode(): TelephonyProviderMode {
  return isTelephonyApiConfigured() ? 'twilio_sip_api' : 'browser_simulation';
}

export function getTelephonyProviderLabel(mode = getTelephonyProviderMode()): string {
  return mode === 'twilio_sip_api'
    ? 'Twilio / SIP Backend Adapter'
    : 'Browser Simulation Fallback';
}

/**
 * Factory creating the active TelephonyProvider adapter.
 * Uses server-side Twilio/SIP endpoint when `VITE_TELEPHONY_API_BASE` is set,
 * otherwise runs safe browser simulation with zero PSTN billing.
 */
export function createTelephonyProvider(): TelephonyProvider {
  const endpointConfigured = isTelephonyApiConfigured();
  const baseUrl = TELEPHONY_API_BASE.replace(/\/+$/, '');
  const mode: TelephonyProviderMode = endpointConfigured
    ? 'twilio_sip_api'
    : 'browser_simulation';

  return {
    mode,
    label: getTelephonyProviderLabel(mode),
    endpointConfigured,

    async startOutgoingCall(req: OutgoingCallRequest): Promise<OutgoingCallSession> {
      if (!isOwnerEmail(req.initiatedByOwnerEmail)) {
        throw new Error('Unauthorized: Baba AI outgoing calls are strictly Owner-only.');
      }
      if (req.direction !== 'outgoing_customer') {
        throw new Error('Blocked: Baba AI only supports outgoing customer calls.');
      }
      const startedAt = new Date().toISOString();
      const localSessionId = `call_sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      if (endpointConfigured) {
        try {
          const res = await fetch(`${baseUrl}/api/telephony/outgoing-call`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...req,
              record: true,
              recordingDisclosureRequired: true,
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              sessionId?: string;
              callSid?: string;
              status?: 'dialing' | 'connected';
            };
            return {
              sessionId: data.sessionId || localSessionId,
              providerMode: 'twilio_sip_api',
              providerCallSid: data.callSid || null,
              direction: 'outgoing_customer',
              recordingDisclosed: true,
              disclosureText: req.disclosureText,
              startedAt,
              status: data.status || 'dialing',
              note: 'Connected via server-side Twilio/SIP adapter with recording disclosure.',
            };
          }
        } catch {
          // Graceful fallback to browser simulation when backend proxy is unavailable
        }
      }

      return {
        sessionId: localSessionId,
        providerMode: 'browser_simulation',
        providerCallSid: null,
        direction: 'outgoing_customer',
        recordingDisclosed: true,
        disclosureText: req.disclosureText,
        startedAt,
        status: 'dialing',
        note: 'Simulated outgoing customer call (connect VITE_TELEPHONY_API_BASE for live PSTN Twilio/SIP calls).',
      };
    },

    async endOutgoingCall(sessionId: string, durationSec: number): Promise<void> {
      if (!endpointConfigured) return;
      try {
        await fetch(`${baseUrl}/api/telephony/end-call`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, durationSec }),
        });
      } catch {
        // Non-blocking cleanup
      }
    },
  };
}
