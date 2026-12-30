import { resolvePublicAppUrl } from '../config/appUrl';
import type { PendingEmployeeInvite } from '../utils/pendingEmployeeInvite';

export const ORDER_SLA_MS = 5 * 60 * 1000; // 5-minute order completion timer

export type OrderSLAStatus = 'active' | 'completed' | 'missed';
export type AiStage = 'received' | 'verifying' | 'dispatched';
export type SickReportStatus = 'pending' | 'approved' | 'dismissed';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  roleLabel: string;
  dutyStart: string; // "HH:MM" 24-hour format
  dutyEnd: string;   // "HH:MM" 24-hour format
  allDay: boolean;
  active: boolean;
  aiCoverActive?: boolean;
  strikes?: number;
  steppedAway?: boolean;
  inviteToken?: string;
  inviteStatus?: 'pending' | 'joined' | 'declined';
  inviteSentAt?: string;
  joinedAt?: string;
  declinedAt?: string;
  addedAt: string;
}

export interface TeamInviteRecord {
  id: string;
  token: string;
  memberId: string;
  name: string;
  email: string;
  roleLabel: string;
  dutyWindow: string;
  inviteUrl: string;
  status: 'pending' | 'joined' | 'declined';
  createdAt: string;
  expiresAt?: string;
  sentAt?: string;
  joinedAt?: string;
  declinedAt?: string;
}

export const INVITE_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface TeamInviteError {
  code:
    | 'invalid_token'
    | 'expired'
    | 'not_found'
    | 'kicked'
    | 'email_mismatch'
    | 'missing_token';
  message: string;
  attemptedEmail?: string;
  attemptedToken?: string;
}

export const MAX_STRIKES = 3;

export interface DutyAlarmLogEntry {
  id: string;
  memberId: string;
  memberName: string;
  memberEmail: string;
  reason: string;
  timestamp: string;
  acknowledged?: boolean;
}

/**
 * Plays a short attention beep via Web Audio API when an on-duty employee
 * steps away / hides the tab. Fails silently if browser autoplay blocks audio.
 */
export function playDutyAlarmBeep(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(660, ctx.currentTime + 0.14);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.28);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch {
    // Graceful fallback if audio is blocked
  }
}

export interface SickReport {
  id: string;
  memberId: string | null;
  name: string;
  address: string;
  email: string;
  phone: string;
  dutyTime: string;
  issueText: string; // "کیا مسئلہ ہے؟"
  photoDataUrl: string | null;
  status: SickReportStatus;
  submittedAt: string;
  approvedAt?: string;
}

export interface AiReplyMessage {
  id: string;
  sender: 'ai' | 'buyer' | 'system';
  stage: AiStage | 'reply';
  urduText: string;
  englishText: string;
  timestamp: number;
}

export interface CallTranscriptLine {
  id: string;
  speaker: 'ai' | 'customer';
  urduText: string;
  englishText: string;
  timeLabel: string;
}

export type CobraSafetyStatus = 'safe' | 'warning' | 'out_of_control';

export interface CobraResetLogEntry {
  id: string;
  action: string;
  note: string;
  timestamp: string;
}

export type CallReviewStatus = 'pending' | 'reviewed' | 'flagged';

export interface VoiceCallLog {
  id: string;
  orderId: string | null;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  direction?: 'outgoing_customer';
  durationSec: number;
  endedAt: string;
  summary: string;
  transcript: CallTranscriptLine[];
  orderMessagesSnapshot?: AiReplyMessage[];
  reviewStatus?: CallReviewStatus;
  reviewNote?: string;
  /** Voice provenance metadata — Baba AI uses Owner's voice profile ONLY */
  voiceSource?: 'owner_only';
  voiceProviderEmail?: string;
  voiceProfileLabel?: string;
  /** Telephony adapter metadata */
  providerMode?: 'twilio_sip_api' | 'browser_simulation';
  providerCallSid?: string | null;
  recordingDisclosed?: boolean;
  fallbackReason?: 'no_employee_available' | 'sick_cover' | 'staff_shortage' | 'manual_owner';
}

export interface AiReplyContext {
  buyerName?: string;
  shippingCity?: string;
  shippingAddress?: string;
  totalPkr?: number;
  itemCount?: number;
  ownerInstruction?: string;
}

/** 10-minute human-paced reply cadence per turn inside Baba AI (600,000 ms). */
export const BABA_REPLY_PACE_MS = 10 * 60 * 1000;
export const COBRA_REPLY_MIN_DELAY_MS = BABA_REPLY_PACE_MS;
export const COBRA_REPLY_MAX_DELAY_MS = BABA_REPLY_PACE_MS;

export function pickHumanPacedDelayMs(): number {
  return BABA_REPLY_PACE_MS;
}

export interface OrderAssignment {
  id: string;
  orderId: string;
  orderNumber: string;
  buyerName: string;
  buyerPhone?: string;
  buyerWhatsapp?: string;
  whatsappConfirmed?: boolean;
  buyerCity?: string;
  buyerAddress?: string;
  total: number;
  itemCount: number;
  assignedMemberId: string | null;
  assignedEmail: string | null;
  assignedName: string;
  assignedRole: string;
  assignedAt: number;
  deadlineAt: number;
  completedAt?: number;
  status: OrderSLAStatus;
  dismissedBanner?: boolean;
  handledByAI?: boolean;
  aiStage?: AiStage;
  aiReplies?: AiReplyMessage[];
  aiReason?: 'sick-cover' | 'staff-shortage' | 'no-employee-fallback' | 'manual';
  pendingAiReplyAt?: number | null;
  pendingAiNextStage?: AiStage | null;
  /** Owner-first triage state: every new order hits Owner Alerts first before Next dispatch */
  ownerTriageStatus?: 'awaiting_owner' | 'dispatched_employee' | 'dispatched_baba_ai';
  ownerUnread?: boolean;
}

export function buildAiReply(
  stage: AiStage,
  orderNumber: string,
  ctx: AiReplyContext = {}
): AiReplyMessage {
  const now = Date.now();
  const firstName = ctx.buyerName?.trim().split(/\s+/)[0] || '';
  const salutationEn = firstName ? `Assalam-o-Alaikum ${firstName}` : 'Assalam-o-Alaikum';
  const salutationUr = firstName ? `السلام علیکم ${firstName} بھائی` : 'السلام علیکم';
  const locationSuffixEn = ctx.shippingCity
    ? ` for delivery to ${ctx.shippingAddress ? `${ctx.shippingAddress}, ` : ''}${ctx.shippingCity}`
    : '';
  const locationSuffixUr = ctx.shippingCity ? ` (${ctx.shippingCity} ڈیلیوری)` : '';
  const totalEn =
    typeof ctx.totalPkr === 'number' && ctx.totalPkr > 0
      ? ` totaling Rs. ${ctx.totalPkr.toLocaleString('en-PK')}`
      : '';
  const instructionNote = ctx.ownerInstruction?.trim()
    ? ` Our team asked me to make sure: "${ctx.ownerInstruction.trim()}"`
    : '';

  if (stage === 'received') {
    return {
      id: `ai_${now}_received`,
      sender: 'ai',
      stage: 'received',
      urduText: `${salutationUr}، میں نے آپ کا آرڈر (${orderNumber})${locationSuffixUr} خوشی سے لے لیا ہے اور ہم ابھی اس پر کام شروع کر رہے ہیں۔ آپ بالکل بے فکر رہیں!`,
      englishText: `${salutationEn}, I have personally picked up your order (${orderNumber})${totalEn}${locationSuffixEn}. Right now our staff is a bit short, so I'm taking full care of it myself — thank you for your patience!${instructionNote}`,
      timestamp: now,
    };
  }
  if (stage === 'verifying') {
    return {
      id: `ai_${now}_verifying`,
      sender: 'ai',
      stage: 'verifying',
      urduText: `جی، بس ایک منٹ — میں نے آپ کا آرڈر (${orderNumber}) چیک کر لیا ہے، تمام آئٹمز محفوظ طریقے سے پیک ہو رہے ہیں اور ایڈریس کنفرم ہے۔`,
      englishText: `Quick update on ${orderNumber}: I've double-checked your item${ctx.itemCount && ctx.itemCount > 1 ? 's' : ''}, confirmed your delivery details${locationSuffixEn}, and our packing desk is sealing the parcel right now inside the 5-minute window.`,
      timestamp: now,
    };
  }
  return {
    id: `ai_${now}_dispatched`,
    sender: 'ai',
    stage: 'dispatched',
    urduText: `زبردست خبر! آپ کا آرڈر (${orderNumber}) وقت پر ڈسپچ کر دیا گیا ہے۔ رائیڈر نکلتے ہی آپ سے رابطہ کرے گا۔ بگ بازار پر اعتماد کا بہت شکریہ!`,
    englishText: `All set! Your order (${orderNumber}) has been dispatched on time and is queued with our courier partner. If you'd like a quick confirmation call or have any questions, just tap Call or send a message below — thanks for shopping with Big Bazaar!`,
    timestamp: now,
  };
}

export function buildConversationalSupportReply(
  question: string,
  orderNumber: string,
  ctx: AiReplyContext = {}
): AiReplyMessage {
  const now = Date.now();
  const q = question.toLowerCase();
  const firstName = ctx.buyerName?.trim().split(/\s+/)[0] || '';
  const nameUr = firstName ? `${firstName}، ` : '';
  const nameEn = firstName ? `${firstName}, ` : '';
  const city = ctx.shippingCity || 'your city';

  if (q.includes('where') || q.includes('track') || q.includes('status') || q.includes('kab') || q.includes('کب')) {
    return {
      id: `ai_${now}_q_track`,
      sender: 'ai',
      stage: 'reply',
      urduText: `جی ${nameUr}میں ابھی آپ کے آرڈر (${orderNumber}) کا اسٹیٹس دیکھ رہی ہوں — یہ تیاری اور ڈسپچ کے مرحلے میں ہے اور جلد ${city} پہنچ جائے گا۔`,
      englishText: `Of course ${nameEn}I just checked ${orderNumber} for you — it's moving smoothly through dispatch right now and headed to ${city}. Standard delivery is 2–4 working days, and I'm keeping an eye on it personally.`,
      timestamp: now,
    };
  }
  if (q.includes('cod') || q.includes('cash') || q.includes('pay') || q.includes('پیسے') || q.includes('کیش')) {
    return {
      id: `ai_${now}_q_cod`,
      sender: 'ai',
      stage: 'reply',
      urduText: `جی ہاں ${nameUr}بگ بازار پر کیش آن ڈیلیوری (COD)، JazzCash، Easypaisa اور کارڈ سب دستیاب ہیں۔ آپ پارسل ملنے پر اطمینان سے ادائیگی کر سکتے ہیں۔`,
      englishText: `Yes ${nameEn}you're completely covered — we support Cash on Delivery (COD) as well as JazzCash, Easypaisa, and Card. No hidden fees, and our courier will confirm before arriving.`,
      timestamp: now,
    };
  }
  if (q.includes('address') || q.includes('phone') || q.includes('change') || q.includes('پتہ') || q.includes('ایڈریس')) {
    return {
      id: `ai_${now}_q_addr`,
      sender: 'ai',
      stage: 'reply',
      urduText: `جی ضرور ${nameUr}میں نے آپ کی درخواست نوٹ کر لی ہے۔ آپ یہاں نیا ایڈریس لکھ دیں یا ہمیں کال پر بتا دیں، میں فوراً ${orderNumber} میں اپ ڈیٹ کر دیتی ہوں۔`,
      englishText: `No problem at all ${nameEn}I've noted that down. Share the updated address or tap "Voice Call" to confirm verbally with Baba AI, and I'll make sure the rider gets the right details for ${orderNumber}.`,
      timestamp: now,
    };
  }
  if (q.includes('return') || q.includes('refund') || q.includes('warranty') || q.includes('واپس')) {
    return {
      id: `ai_${now}_q_ret`,
      sender: 'ai',
      stage: 'reply',
      urduText: `بے فکر رہیں ${nameUr}آپ کو 7 دن کی آسان ریٹرن سہولت حاصل ہے۔ اگر کوئی بھی مسئلہ ہو تو بس تصویر بھیج کر بتا دیں، ہم فوراً مدد کریں گے۔`,
      englishText: `You have a full 7-day easy return window with Big Bazaar, ${nameEn}so buy with peace of mind. If anything arrives damaged or isn't right, message us here and Baba AI (بابا) will take care of it right away.`,
      timestamp: now,
    };
  }
  return {
    id: `ai_${now}_q_gen`,
    sender: 'ai',
    stage: 'reply',
    urduText: `بہت شکریہ ${nameUr}آپ کے پیغام کا! بابا اے آئی (Baba AI) نے اسے آرڈر (${orderNumber}) کے ساتھ نوٹ کر لیا ہے اور ہم فوراً آپ کی ہر ممکن مدد کر رہے ہیں۔`,
    englishText: `Thanks for reaching out, ${nameEn}Baba AI (بابا) has your note right beside order ${orderNumber}. Automated updates follow our 10-minute paced reply queue — feel free to ask anything else anytime!`,
    timestamp: now,
  };
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => Number(n));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return Math.max(0, Math.min(1439, h * 60 + m));
}

/**
 * Checks whether a teammate is currently inside their assigned duty time window.
 * Supports 24-hour shifts, standard day shifts (09:00-17:00), and overnight shifts (22:00-06:00).
 */
export function isMemberOnDuty(member: TeamMember, now: Date = new Date()): boolean {
  if (!member.active) return false;
  if (member.allDay) return true;
  const start = parseMinutes(member.dutyStart);
  const end = parseMinutes(member.dutyEnd);
  if (start === end) return true;
  const current = now.getHours() * 60 + now.getMinutes();
  if (start < end) {
    return current >= start && current < end;
  }
  return current >= start || current < end;
}

export function formatDutyWindow(member: TeamMember): string {
  if (member.allDay) return '24 Hours (All Day)';
  return `${member.dutyStart} – ${member.dutyEnd}`;
}

/**
 * Fairly routes a new order to an active, currently on-duty teammate with the
 * fewest active 5-minute SLA assignments. Returns null if no teammate is on duty
 * (order falls back to the Owner queue).
 */
export function pickOnDutyTeammate(
  members: TeamMember[],
  assignments: OrderAssignment[],
  now: Date = new Date()
): TeamMember | null {
  const onDuty = members.filter((m) => isMemberOnDuty(m, now));
  if (onDuty.length === 0) return null;

  const activeCountById = new Map<string, number>();
  for (const a of assignments) {
    if (a.status === 'active' && a.assignedMemberId) {
      activeCountById.set(
        a.assignedMemberId,
        (activeCountById.get(a.assignedMemberId) || 0) + 1
      );
    }
  }

  return [...onDuty].sort(
    (a, b) => (activeCountById.get(a.id) || 0) - (activeCountById.get(b.id) || 0)
  )[0];
}

export function formatSlaCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Generates a short URL-safe invite token for a Big Bazaar teammate.
 */
export function createInviteToken(seed?: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const timePart = Date.now().toString(36).slice(-4);
  const seedPart = seed
    ? seed
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 3)
    : '';
  return `bb_${seedPart}${timePart}${rand}`.slice(0, 16);
}

/**
 * Builds the live root invite URL pointing straight to Big Bazaar:
 *   https://<APP_DOMAIN>/?invite_email=<ENCODED_EMAIL>&role=employee
 *
 * Set `VITE_PUBLIC_APP_URL` to your deployed Vercel / Netlify / custom domain
 * (never links to `aistudio.google.com`).
 */
export function buildDirectTeamInviteUrl(
  memberOrEmail?: { email: string; inviteToken?: string } | string
): string {
  const base = resolvePublicAppUrl();
  if (!memberOrEmail) return `${base}/?role=employee`;
  const rawEmail =
    typeof memberOrEmail === 'string' ? memberOrEmail : memberOrEmail.email;
  const cleanEmail = rawEmail.trim().toLowerCase();
  if (!cleanEmail) return `${base}/?role=employee`;
  return `${base}/?invite_email=${encodeURIComponent(cleanEmail)}&role=employee`;
}

export function buildTeamInviteActionUrl(
  member: { email: string; inviteToken?: string },
  action: 'accept' | 'decline'
): string {
  const base = resolvePublicAppUrl();
  const cleanEmail = member.email.trim().toLowerCase();
  if (action === 'accept') {
    // Clean root URL — clicking "Yes" in Gmail opens Big Bazaar's
    // "Accept Invite & Install Big Bazaar" screen and never 404s.
    return `${base}/?invite_email=${encodeURIComponent(cleanEmail)}&role=employee`;
  }
  return `${base}/?invite_email=${encodeURIComponent(cleanEmail)}&role=employee&action=decline`;
}

export interface ParsedTeamRoute {
  isTeamRoute: boolean;
  email: string | null;
  inviteToken: string | null;
  action: 'accept' | 'decline' | null;
}

/**
 * Synchronously parses `?invite=TOKEN&email=...&action=accept|decline#team`
 * (and legacy `#team?email=...&invite=...`) from the current URL.
 */
export function parseTeamRouteFromLocation(
  loc: Pick<Location, 'hash' | 'search'> | undefined = typeof window !== 'undefined'
    ? window.location
    : undefined
): ParsedTeamRoute {
  if (!loc) {
    return { isTeamRoute: false, email: null, inviteToken: null, action: null };
  }
  const rawHash = loc.hash || '';
  const hashLower = rawHash.toLowerCase();
  const isHashTeam = hashLower === '#team' || hashLower.startsWith('#team?') || hashLower.startsWith('#team/');
  const hashQueryIdx = rawHash.indexOf('?');
  const hashParams = new URLSearchParams(hashQueryIdx >= 0 ? rawHash.slice(hashQueryIdx + 1) : '');
  const searchParams = new URLSearchParams(loc.search || '');
  const isSearchTeam =
    searchParams.get('team') === '1' ||
    searchParams.get('team') === 'true' ||
    searchParams.has('invite') ||
    searchParams.has('invite_email') ||
    (searchParams.get('role') || '').trim().toLowerCase() === 'employee';

  const isTeamRoute = isHashTeam || isSearchTeam;
  if (!isTeamRoute) {
    return { isTeamRoute: false, email: null, inviteToken: null, action: null };
  }

  const rawEmail = (
    searchParams.get('invite_email') ||
    hashParams.get('invite_email') ||
    hashParams.get('email') ||
    searchParams.get('email') ||
    ''
  )
    .trim()
    .toLowerCase();
  const rawInvite = (hashParams.get('invite') || searchParams.get('invite') || '').trim();
  const rawAction = (hashParams.get('action') || searchParams.get('action') || '').trim().toLowerCase();
  const action: 'accept' | 'decline' | null =
    rawAction === 'accept' || rawAction === 'ok'
      ? 'accept'
      : rawAction === 'decline' || rawAction === 'no'
      ? 'decline'
      : null;

  // Support legacy links where `invite` carried the teammate's email directly
  if (!rawEmail && rawInvite.includes('@')) {
    return {
      isTeamRoute: true,
      email: rawInvite.toLowerCase(),
      inviteToken: null,
      action,
    };
  }

  return {
    isTeamRoute: true,
    email: rawEmail || null,
    inviteToken: rawInvite || null,
    action,
  };
}

export interface SyncTeamEntryResolution {
  effectiveEmail: string | null;
  matchedTeammate: TeamMember | null;
  pendingDecisionInvite: TeamMember | null;
  isTeamRoute: boolean;
  isKickedAttempt: boolean;
  shouldAutoOpenEmployeeAlerts: boolean;
  shouldAutoOpenOwnerTeam: boolean;
  resolvedFromInviteLink: boolean;
  shouldMarkJoined: boolean;
  shouldMarkDeclined: boolean;
  declinedMemberId: string | null;
  matchedInviteToken: string | null;
  inviteError: TeamInviteError | null;
  /** Captured/active pending employee invite (survives across PWA install) */
  pendingInstallInvite: PendingEmployeeInvite | null;
  /** True when the pending invite should be persisted to localStorage immediately */
  shouldSavePendingInvite: boolean;
}

/**
 * Pure synchronous resolver executed BEFORE the first React render so:
 *  - `OWNER_EMAIL` -> OWNER
 *  - `?invite_email=<ENCODED>&role=employee` -> captures `pending_install` invite
 *    and shows "Accept Invite & Install Big Bazaar" (NEVER 404 / Not Found!)
 *  - accepted invite or standalone launch with saved invite -> EMPLOYEE workspace
 */
export function resolveSynchronousTeamEntry(params: {
  storedEmail: string | null;
  teamMembers: TeamMember[];
  teamInvites?: TeamInviteRecord[];
  kickedEmails: string[];
  ownerEmail: string;
  pendingInvite?: PendingEmployeeInvite | null;
  isStandalone?: boolean;
  location?: Pick<Location, 'hash' | 'search'>;
}): SyncTeamEntryResolution {
  const {
    storedEmail,
    teamMembers,
    teamInvites = [],
    kickedEmails,
    ownerEmail,
    pendingInvite = null,
    isStandalone = false,
    location,
  } = params;
  const ownerNorm = ownerEmail.trim().toLowerCase();
  const storedNorm = storedEmail ? storedEmail.trim().toLowerCase() : null;
  const kickedSet = new Set(kickedEmails.map((e) => e.trim().toLowerCase()));
  const route = parseTeamRouteFromLocation(location);

  const empty = {
    pendingDecisionInvite: null as TeamMember | null,
    shouldMarkJoined: false,
    shouldMarkDeclined: false,
    declinedMemberId: null as string | null,
    matchedInviteToken: null as string | null,
    inviteError: null as TeamInviteError | null,
    pendingInstallInvite: null as PendingEmployeeInvite | null,
    shouldSavePendingInvite: false,
  };

  // 1. Preserve verified Owner session — never downgrade or escalate via URL
  if (storedNorm === ownerNorm) {
    return {
      ...empty,
      effectiveEmail: storedEmail,
      matchedTeammate: null,
      isTeamRoute: route.isTeamRoute,
      isKickedAttempt: false,
      shouldAutoOpenEmployeeAlerts: false,
      shouldAutoOpenOwnerTeam: route.isTeamRoute,
      resolvedFromInviteLink: false,
    };
  }

  // 2. Direct Gmail invite link matching (?invite=TOKEN&email=EMAIL&action=accept|decline#team)
  if (route.isTeamRoute && (route.email || route.inviteToken)) {
    if (route.email && route.email === ownerNorm) {
      return {
        ...empty,
        effectiveEmail: storedEmail,
        matchedTeammate: null,
        isTeamRoute: true,
        isKickedAttempt: false,
        shouldAutoOpenEmployeeAlerts: false,
        shouldAutoOpenOwnerTeam: false,
        resolvedFromInviteLink: false,
      };
    }

    if (route.email && kickedSet.has(route.email)) {
      return {
        ...empty,
        effectiveEmail: null,
        matchedTeammate: null,
        isTeamRoute: true,
        isKickedAttempt: true,
        shouldAutoOpenEmployeeAlerts: false,
        shouldAutoOpenOwnerTeam: false,
        resolvedFromInviteLink: false,
        inviteError: {
          code: 'kicked',
          message: `Access for ${route.email} has been revoked by the Big Bazaar Owner.`,
          attemptedEmail: route.email,
          attemptedToken: route.inviteToken || undefined,
        },
      };
    }

    const inviteByToken = route.inviteToken
      ? teamInvites.find((inv) => inv.token === route.inviteToken)
      : undefined;

    // Check explicit expiry on matched invite token record
    if (
      inviteByToken?.expiresAt &&
      !Number.isNaN(Date.parse(inviteByToken.expiresAt)) &&
      Date.now() > Date.parse(inviteByToken.expiresAt)
    ) {
      return {
        ...empty,
        effectiveEmail: storedEmail,
        matchedTeammate: null,
        isTeamRoute: true,
        isKickedAttempt: false,
        shouldAutoOpenEmployeeAlerts: false,
        shouldAutoOpenOwnerTeam: false,
        resolvedFromInviteLink: false,
        inviteError: {
          code: 'expired',
          message:
            'This team invitation link has expired. Ask the Owner to generate a fresh invite in Settings → Team Building.',
          attemptedEmail: route.email || inviteByToken.email,
          attemptedToken: route.inviteToken || undefined,
        },
      };
    }

    // Detect email mismatch when token belongs to a different teammate email
    if (
      inviteByToken &&
      route.email &&
      inviteByToken.email.trim().toLowerCase() !== route.email
    ) {
      return {
        ...empty,
        effectiveEmail: storedEmail,
        matchedTeammate: null,
        isTeamRoute: true,
        isKickedAttempt: false,
        shouldAutoOpenEmployeeAlerts: false,
        shouldAutoOpenOwnerTeam: false,
        resolvedFromInviteLink: false,
        inviteError: {
          code: 'email_mismatch',
          message:
            'This invite token does not match the email address in the link. Open the exact Gmail link sent to your email or ask the Owner to re-invite you.',
          attemptedEmail: route.email,
          attemptedToken: route.inviteToken || undefined,
        },
      };
    }

    const matchedByInvite = teamMembers.find((m) => {
      const mEmail = m.email.trim().toLowerCase();
      if (kickedSet.has(mEmail)) return false;

      if (route.email && mEmail === route.email) {
        const expectedToken = m.inviteToken || inviteByToken?.token;
        if (expectedToken && route.inviteToken) {
          return expectedToken === route.inviteToken;
        }
        return true;
      }

      if (!route.email && route.inviteToken) {
        if (m.inviteToken && m.inviteToken === route.inviteToken) return true;
        if (inviteByToken && m.id === inviteByToken.memberId) return true;
      }

      return false;
    });

    if (matchedByInvite) {
      const matchedToken = route.inviteToken || matchedByInvite.inviteToken || null;

      // Explicit "No thanks" link from Gmail -> decline & keep PEOPLE PERSON
      if (route.action === 'decline') {
        const isCurrentEmployee =
          storedNorm === matchedByInvite.email.trim().toLowerCase();
        return {
          ...empty,
          effectiveEmail: isCurrentEmployee ? null : storedEmail,
          matchedTeammate: null,
          isTeamRoute: true,
          isKickedAttempt: false,
          shouldAutoOpenEmployeeAlerts: false,
          shouldAutoOpenOwnerTeam: false,
          resolvedFromInviteLink: true,
          shouldMarkDeclined: true,
          declinedMemberId: matchedByInvite.id,
          matchedInviteToken: matchedToken,
          pendingInstallInvite: {
            email: matchedByInvite.email.trim().toLowerCase(),
            role: 'employee',
            status: 'declined',
            inviteToken: matchedToken || undefined,
            savedAt: new Date().toISOString(),
          },
          shouldSavePendingInvite: true,
        };
      }

      // Already joined OR already installed standalone PWA -> activate EMPLOYEE immediately
      if (
        matchedByInvite.inviteStatus === 'joined' ||
        (pendingInvite &&
          pendingInvite.email.trim().toLowerCase() === matchedByInvite.email.trim().toLowerCase() &&
          pendingInvite.status === 'accepted') ||
        isStandalone
      ) {
        return {
          ...empty,
          effectiveEmail: matchedByInvite.email,
          matchedTeammate: matchedByInvite,
          isTeamRoute: true,
          isKickedAttempt: false,
          shouldAutoOpenEmployeeAlerts: true,
          shouldAutoOpenOwnerTeam: false,
          resolvedFromInviteLink: true,
          shouldMarkJoined: matchedByInvite.inviteStatus !== 'joined',
          matchedInviteToken: matchedToken,
          pendingInstallInvite: {
            email: matchedByInvite.email.trim().toLowerCase(),
            role: 'employee',
            status: 'accepted',
            inviteToken: matchedToken || undefined,
            savedAt: pendingInvite?.savedAt || new Date().toISOString(),
            acceptedAt: pendingInvite?.acceptedAt || new Date().toISOString(),
            installedAt: isStandalone ? new Date().toISOString() : pendingInvite?.installedAt,
          },
          shouldSavePendingInvite: true,
        };
      }

      // Show "Accept Invite & Install Big Bazaar" screen first (Step 1 & 2)
      return {
        ...empty,
        effectiveEmail: storedEmail,
        matchedTeammate: null,
        pendingDecisionInvite: null,
        isTeamRoute: true,
        isKickedAttempt: false,
        shouldAutoOpenEmployeeAlerts: false,
        shouldAutoOpenOwnerTeam: false,
        resolvedFromInviteLink: true,
        matchedInviteToken: matchedToken,
        pendingInstallInvite: {
          email: matchedByInvite.email.trim().toLowerCase(),
          role: 'employee',
          status: 'pending_install',
          inviteToken: matchedToken || undefined,
          savedAt: new Date().toISOString(),
        },
        shouldSavePendingInvite: true,
      };
    }

    // Cross-device Gmail invite click (`?invite_email=<EMAIL>&role=employee`):
    // NEVER show 404 / "Not Found"! Capture `{ email, role: 'employee', status: 'pending_install' }`
    // right in localStorage and show "Accept Invite & Install Big Bazaar".
    if (route.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(route.email)) {
      if (route.action === 'decline') {
        return {
          ...empty,
          effectiveEmail: storedEmail,
          matchedTeammate: null,
          isTeamRoute: true,
          isKickedAttempt: false,
          shouldAutoOpenEmployeeAlerts: false,
          shouldAutoOpenOwnerTeam: false,
          resolvedFromInviteLink: true,
          pendingInstallInvite: {
            email: route.email,
            role: 'employee',
            status: 'declined',
            inviteToken: route.inviteToken || undefined,
            savedAt: new Date().toISOString(),
          },
          shouldSavePendingInvite: true,
        };
      }

      const matchesAcceptedPending = Boolean(
        pendingInvite &&
          pendingInvite.email.trim().toLowerCase() === route.email &&
          pendingInvite.status === 'accepted'
      );

      if (matchesAcceptedPending || isStandalone) {
        const acceptedInvite: PendingEmployeeInvite = {
          email: route.email,
          role: 'employee',
          status: 'accepted',
          inviteToken: route.inviteToken || pendingInvite?.inviteToken || undefined,
          savedAt: pendingInvite?.savedAt || new Date().toISOString(),
          acceptedAt: pendingInvite?.acceptedAt || new Date().toISOString(),
          installedAt: isStandalone ? new Date().toISOString() : pendingInvite?.installedAt,
        };
        return {
          ...empty,
          effectiveEmail: route.email,
          matchedTeammate: null,
          isTeamRoute: true,
          isKickedAttempt: false,
          shouldAutoOpenEmployeeAlerts: true,
          shouldAutoOpenOwnerTeam: false,
          resolvedFromInviteLink: true,
          pendingInstallInvite: acceptedInvite,
          shouldSavePendingInvite: true,
        };
      }

      const capturedInvite: PendingEmployeeInvite = {
        email: route.email,
        role: 'employee',
        status: 'pending_install',
        inviteToken: route.inviteToken || undefined,
        savedAt: new Date().toISOString(),
      };
      return {
        ...empty,
        effectiveEmail: storedEmail,
        matchedTeammate: null,
        isTeamRoute: true,
        isKickedAttempt: false,
        shouldAutoOpenEmployeeAlerts: false,
        shouldAutoOpenOwnerTeam: false,
        resolvedFromInviteLink: true,
        pendingInstallInvite: capturedInvite,
        shouldSavePendingInvite: true,
      };
    }

    return {
      ...empty,
      effectiveEmail: storedEmail,
      matchedTeammate: null,
      isTeamRoute: true,
      isKickedAttempt: false,
      shouldAutoOpenEmployeeAlerts: false,
      shouldAutoOpenOwnerTeam: false,
      resolvedFromInviteLink: false,
      inviteError: {
        code: 'missing_token',
        message:
          'Enter your invited email address below to accept your Big Bazaar Employee invite.',
        attemptedToken: route.inviteToken || undefined,
      },
    };
  }

  // 2b. Bare #team / ?role=employee route with no email — check saved pending invite first
  if (route.isTeamRoute && !route.email && !route.inviteToken) {
    if (pendingInvite && !kickedSet.has(pendingInvite.email.trim().toLowerCase())) {
      if (pendingInvite.status === 'accepted' || isStandalone) {
        return {
          ...empty,
          effectiveEmail: pendingInvite.email,
          matchedTeammate: null,
          isTeamRoute: true,
          isKickedAttempt: false,
          shouldAutoOpenEmployeeAlerts: true,
          shouldAutoOpenOwnerTeam: false,
          resolvedFromInviteLink: false,
          pendingInstallInvite: {
            ...pendingInvite,
            status: 'accepted',
            acceptedAt: pendingInvite.acceptedAt || new Date().toISOString(),
            installedAt: isStandalone ? new Date().toISOString() : pendingInvite.installedAt,
          },
          shouldSavePendingInvite: pendingInvite.status !== 'accepted',
        };
      }
      if (pendingInvite.status === 'pending_install') {
        return {
          ...empty,
          effectiveEmail: storedEmail,
          matchedTeammate: null,
          isTeamRoute: true,
          isKickedAttempt: false,
          shouldAutoOpenEmployeeAlerts: false,
          shouldAutoOpenOwnerTeam: false,
          resolvedFromInviteLink: false,
          pendingInstallInvite: pendingInvite,
          shouldSavePendingInvite: false,
        };
      }
    }

    const matchedStored = storedNorm && !kickedSet.has(storedNorm)
      ? teamMembers.find(
          (m) => m.email.trim().toLowerCase() === storedNorm && m.inviteStatus !== 'declined'
        )
      : undefined;
    if (!matchedStored) {
      return {
        ...empty,
        effectiveEmail: storedEmail,
        matchedTeammate: null,
        isTeamRoute: true,
        isKickedAttempt: false,
        shouldAutoOpenEmployeeAlerts: false,
        shouldAutoOpenOwnerTeam: false,
        resolvedFromInviteLink: false,
        inviteError: {
          code: 'missing_token',
          message:
            'Enter the exact email address invited by the Owner to unlock your EMPLOYEE workspace (Alerts, Orders & Address).',
        },
      };
    }
  }

  // 3. Previously accepted / saved employee invite (survives PWA install & relaunch at "/")
  if (pendingInvite && !kickedSet.has(pendingInvite.email.trim().toLowerCase())) {
    const pEmail = pendingInvite.email.trim().toLowerCase();
    if (pendingInvite.status === 'accepted') {
      const matched = teamMembers.find(
        (m) => m.email.trim().toLowerCase() === pEmail && m.inviteStatus !== 'declined'
      );
      return {
        ...empty,
        effectiveEmail: pEmail,
        matchedTeammate: matched || null,
        isTeamRoute: route.isTeamRoute,
        isKickedAttempt: false,
        shouldAutoOpenEmployeeAlerts: true,
        shouldAutoOpenOwnerTeam: false,
        resolvedFromInviteLink: false,
        matchedInviteToken: matched?.inviteToken || pendingInvite.inviteToken || null,
        pendingInstallInvite: pendingInvite,
        shouldSavePendingInvite: false,
      };
    }
    if (pendingInvite.status === 'pending_install') {
      if (isStandalone) {
        const accepted: PendingEmployeeInvite = {
          ...pendingInvite,
          status: 'accepted',
          acceptedAt: new Date().toISOString(),
          installedAt: new Date().toISOString(),
        };
        const matched = teamMembers.find(
          (m) => m.email.trim().toLowerCase() === pEmail && m.inviteStatus !== 'declined'
        );
        return {
          ...empty,
          effectiveEmail: pEmail,
          matchedTeammate: matched || null,
          isTeamRoute: route.isTeamRoute,
          isKickedAttempt: false,
          shouldAutoOpenEmployeeAlerts: true,
          shouldAutoOpenOwnerTeam: false,
          resolvedFromInviteLink: false,
          pendingInstallInvite: accepted,
          shouldSavePendingInvite: true,
        };
      }
      // Re-display the Accept & Install screen if they refreshed before installing
      if (!storedNorm) {
        return {
          ...empty,
          effectiveEmail: storedEmail,
          matchedTeammate: null,
          isTeamRoute: route.isTeamRoute,
          isKickedAttempt: false,
          shouldAutoOpenEmployeeAlerts: false,
          shouldAutoOpenOwnerTeam: false,
          resolvedFromInviteLink: false,
          pendingInstallInvite: pendingInvite,
          shouldSavePendingInvite: false,
        };
      }
    }
  }

  // 3b. Previously signed-in accepted roster teammate -> land straight in EMPLOYEE view
  if (storedNorm && !kickedSet.has(storedNorm)) {
    const matchedStored = teamMembers.find(
      (m) => m.email.trim().toLowerCase() === storedNorm && m.inviteStatus !== 'declined'
    );
    if (matchedStored) {
      return {
        ...empty,
        effectiveEmail: matchedStored.email,
        matchedTeammate: matchedStored,
        isTeamRoute: route.isTeamRoute,
        isKickedAttempt: false,
        shouldAutoOpenEmployeeAlerts: true,
        shouldAutoOpenOwnerTeam: false,
        resolvedFromInviteLink: false,
        matchedInviteToken: matchedStored.inviteToken || null,
      };
    }
  }

  // 4. Kicked stored email loses access immediately
  if (storedNorm && kickedSet.has(storedNorm)) {
    return {
      ...empty,
      effectiveEmail: null,
      matchedTeammate: null,
      isTeamRoute: route.isTeamRoute,
      isKickedAttempt: true,
      shouldAutoOpenEmployeeAlerts: false,
      shouldAutoOpenOwnerTeam: false,
      resolvedFromInviteLink: false,
    };
  }

  // 5. Regular shopper / guest (PEOPLE PERSON)
  return {
    ...empty,
    effectiveEmail: storedEmail,
    matchedTeammate: null,
    isTeamRoute: route.isTeamRoute,
    isKickedAttempt: false,
    shouldAutoOpenEmployeeAlerts: false,
    shouldAutoOpenOwnerTeam: false,
    resolvedFromInviteLink: false,
  };
}

