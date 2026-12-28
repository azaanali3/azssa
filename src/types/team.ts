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
  addedAt: string;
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
}

export interface AiReplyContext {
  buyerName?: string;
  shippingCity?: string;
  shippingAddress?: string;
  totalPkr?: number;
  itemCount?: number;
  ownerInstruction?: string;
}

export const COBRA_REPLY_MIN_DELAY_MS = 60 * 1000; // 1 minute human-paced delay
export const COBRA_REPLY_MAX_DELAY_MS = 120 * 1000; // 2 minutes human-paced delay

export function pickHumanPacedDelayMs(): number {
  return (
    COBRA_REPLY_MIN_DELAY_MS +
    Math.floor(Math.random() * (COBRA_REPLY_MAX_DELAY_MS - COBRA_REPLY_MIN_DELAY_MS))
  );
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
  aiReason?: 'sick-cover' | 'staff-shortage' | 'manual';
  pendingAiReplyAt?: number | null;
  pendingAiNextStage?: AiStage | null;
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
    englishText: `Thanks for reaching out, ${nameEn}Baba AI (بابا) has your note right beside order ${orderNumber}. Everything is on track within our 5-minute response window — feel free to ask anything else or start a Voice Call anytime!`,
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
