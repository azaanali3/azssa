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
 * Builds a copyable Direct Invite Link pointing straight into Big Bazaar's
 * `#team` zero-delay onboarding route.
 *
 * Security note: External platforms like Google AI Studio cannot be
 * force-redirected by third-party web apps due to browser security;
 * direct zero-delay routing works on the Big Bazaar live URL / invite link.
 */
export function buildDirectTeamInviteUrl(
  memberOrEmail?: { email: string; inviteToken?: string } | string
): string {
  const base =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';
  if (!memberOrEmail) return `${base}#team`;
  if (typeof memberOrEmail === 'string') {
    const clean = memberOrEmail.trim().toLowerCase();
    return clean ? `${base}?email=${encodeURIComponent(clean)}#team` : `${base}#team`;
  }
  const cleanEmail = memberOrEmail.email.trim().toLowerCase();
  const params = new URLSearchParams();
  if (memberOrEmail.inviteToken) params.set('invite', memberOrEmail.inviteToken);
  if (cleanEmail) params.set('email', cleanEmail);
  params.set('role', 'EMPLOYEE');
  const qs = params.toString();
  return qs ? `${base}?${qs}#team` : `${base}#team`;
}

export function buildTeamInviteActionUrl(
  member: { email: string; inviteToken?: string },
  action: 'accept' | 'decline'
): string {
  const base =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';
  const params = new URLSearchParams();
  if (member.inviteToken) params.set('invite', member.inviteToken);
  params.set('email', member.email.trim().toLowerCase());
  params.set('role', 'EMPLOYEE');
  params.set('action', action);
  return `${base}?${params.toString()}#team`;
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
    searchParams.has('invite');

  const isTeamRoute = isHashTeam || isSearchTeam;
  if (!isTeamRoute) {
    return { isTeamRoute: false, email: null, inviteToken: null, action: null };
  }

  const rawEmail = (hashParams.get('email') || searchParams.get('email') || '').trim().toLowerCase();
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
}

/**
 * Pure synchronous resolver executed BEFORE the first React render so matched
 * teammates land directly in the EMPLOYEE view (or instant OK / No thanks
 * confirmation modal) on frame 1 with zero splash screen or delay.
 *
 * Security invariant: URL query/hash parameters can NEVER grant OWNER access;
 * only a real stored Owner email matches `ownerEmail`.
 */
export function resolveSynchronousTeamEntry(params: {
  storedEmail: string | null;
  teamMembers: TeamMember[];
  teamInvites?: TeamInviteRecord[];
  kickedEmails: string[];
  ownerEmail: string;
  location?: Pick<Location, 'hash' | 'search'>;
}): SyncTeamEntryResolution {
  const {
    storedEmail,
    teamMembers,
    teamInvites = [],
    kickedEmails,
    ownerEmail,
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
        };
      }

      // Explicit "OK" link from Gmail OR already accepted -> activate EMPLOYEE instantly
      if (route.action === 'accept' || matchedByInvite.inviteStatus === 'joined') {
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
        };
      }

      // No explicit action yet -> show instant zero-delay OK / No thanks modal
      return {
        ...empty,
        effectiveEmail: storedEmail,
        matchedTeammate: null,
        pendingDecisionInvite: matchedByInvite,
        isTeamRoute: true,
        isKickedAttempt: false,
        shouldAutoOpenEmployeeAlerts: false,
        shouldAutoOpenOwnerTeam: false,
        resolvedFromInviteLink: true,
        matchedInviteToken: matchedToken,
      };
    }

    // Never silently fail on an invalid or unmatched invite link — return a clear error
    const emailExists = route.email
      ? teamMembers.some((m) => m.email.trim().toLowerCase() === route.email)
      : false;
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
        code: emailExists ? 'invalid_token' : 'not_found',
        message: emailExists
          ? 'The invite token in this link is invalid or outdated. Ask the Owner to resend your invite or unlock below using your invited email.'
          : 'No active team invite was found in this browser for this link. If the Owner invited you from another device, ask them to share the invite on a synced backend (VITE_TEAM_INVITE_API_BASE) or open the link in the same browser session.',
        attemptedEmail: route.email || undefined,
        attemptedToken: route.inviteToken || undefined,
      },
    };
  }

  // 2b. Bare #team route with no email/token — show unlock/retry card instead of blank state
  if (route.isTeamRoute && !route.email && !route.inviteToken) {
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

  // 3. Previously signed-in accepted roster teammate -> land straight in EMPLOYEE view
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

