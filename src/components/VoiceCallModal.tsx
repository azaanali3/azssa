import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Send,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { CallTranscriptLine, VoiceCallLog } from '../types/team';
import { isSpeechSupported } from '../utils/speech';
import {
  DEFAULT_RECORDING_DISCLOSURE_TEXT,
  DEFAULT_RECORDING_DISCLOSURE_URDU,
  createTelephonyProvider,
  type OutgoingCallFallbackReason,
  type OutgoingCallSession,
} from '../utils/telephonyAdapter';
import {
  createVoiceSynthesisAdapter,
  getVoiceProviderDisplayLabel,
  type OwnerVoiceProfile,
} from '../utils/voiceSynthesisAdapter';

export interface VoiceCallTarget {
  orderId: string | null;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  shippingCity?: string;
  shippingAddress?: string;
  totalPkr?: number;
  ownerInstruction?: string;
  lookupRegion?: string;
  addressMissing?: boolean;
  whatsappConfirmed?: boolean;
  whatsappNumber?: string;
  fallbackReason?: OutgoingCallFallbackReason;
  orderMessagesSnapshot?: import('../types/team').AiReplyMessage[];
}

interface VoiceCallModalProps {
  target: VoiceCallTarget | null;
  ownerEmail: string;
  ownerVoiceProfile: OwnerVoiceProfile | null;
  onClose: () => void;
  onSaveCallLog: (log: VoiceCallLog) => void;
}

type CallPhase = 'ringing' | 'connected' | 'ended';

const QUICK_PROMPTS = [
  { label: 'When will it arrive?', text: 'When will my order arrive?' },
  { label: 'Confirm address', text: 'Please confirm my delivery address.' },
  { label: 'Cash on delivery?', text: 'Can I pay Cash on Delivery?' },
  { label: 'Return policy?', text: 'What is the return policy?' },
];

function formatCallDuration(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function VoiceCallModal({
  target,
  ownerEmail,
  ownerVoiceProfile,
  onClose,
  onSaveCallLog,
}: VoiceCallModalProps) {
  const [phase, setPhase] = useState<CallPhase>('ringing');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [transcript, setTranscript] = useState<CallTranscriptLine[]>([]);
  const [inputText, setInputText] = useState('');
  const [session, setSession] = useState<OutgoingCallSession | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const sessionRef = useRef<OutgoingCallSession | null>(null);
  const speechSupported = isSpeechSupported();

  const telephony = useMemo(() => createTelephonyProvider(), []);
  const voiceAdapter = useMemo(() => createVoiceSynthesisAdapter(), []);
  const voiceLabel = getVoiceProviderDisplayLabel(ownerEmail);

  // Reset & start outgoing customer call via TelephonyProvider adapter
  useEffect(() => {
    if (!target) return;
    let cancelled = false;
    setPhase('ringing');
    setElapsedSec(0);
    setMuted(false);
    setTranscript([]);
    setInputText('');
    setSession(null);
    sessionRef.current = null;

    const fallbackReason: OutgoingCallFallbackReason =
      target.fallbackReason || 'manual_owner';

    void telephony
      .startOutgoingCall({
        orderId: target.orderId,
        orderNumber: target.orderNumber,
        customerName: target.customerName,
        customerPhone: target.customerPhone,
        direction: 'outgoing_customer',
        fallbackReason,
        voiceProviderEmail: ownerEmail,
        voiceProfileId: ownerVoiceProfile?.profileId ?? null,
        disclosureText: DEFAULT_RECORDING_DISCLOSURE_TEXT,
        initiatedByOwnerEmail: ownerEmail,
      })
      .then((started) => {
        if (cancelled) return;
        sessionRef.current = started;
        setSession(started);
      });

    const speakWithProfile = (text: string) => {
      if (!speakerOn) return;
      void voiceAdapter.speak({
        text,
        ownerEmail,
        profile: ownerVoiceProfile,
        enabled: true,
        lang: 'en-US',
      });
    };

    const connectTimer = window.setTimeout(() => {
      if (cancelled) return;
      setPhase('connected');
      const firstName = target.customerName?.trim().split(/\s+/)[0] || 'there';
      const cityNote = target.shippingCity
        ? ` to ${target.shippingCity}`
        : target.lookupRegion
        ? ` (area estimate: ${target.lookupRegion})`
        : '';
      const totalNote =
        typeof target.totalPkr === 'number' && target.totalPkr > 0
          ? ` for Rs. ${target.totalPkr.toLocaleString('en-PK')}`
          : '';
      const addrCheckEn = target.addressMissing
        ? ` I noticed your street address is missing on file — could you please share your proper delivery address and confirm your phone and WhatsApp number (${target.whatsappNumber || target.customerPhone})?`
        : ` Could you please confirm your delivery address (${target.shippingAddress}), your phone number (${target.customerPhone}), and whether ${target.whatsappNumber || target.customerPhone} is also your WhatsApp number?`;
      const addrCheckUr = target.addressMissing
        ? `ہمارے پاس آپ کا مکمل ایڈریس موجود نہیں ہے، براہِ کرم اپنا صحیح ڈیلیوری ایڈریس، فون نمبر اور واٹس ایپ نمبر (${target.whatsappNumber || target.customerPhone}) کنفرم کر دیں۔`
        : `براہِ کرم اپنا ڈیلیوری ایڈریس (${target.shippingAddress})، فون نمبر اور واٹس ایپ نمبر (${target.whatsappNumber || target.customerPhone}) کنفرم کر دیں۔`;
      const openingEn = `Assalam-o-Alaikum ${firstName}, this is Baba AI calling from Big Bazaar using the Owner's verified voice regarding your order ${target.orderNumber}${totalNote}${cityNote}. ${DEFAULT_RECORDING_DISCLOSURE_TEXT}${addrCheckEn}`;
      const openingUr = `السلام علیکم ${firstName}، میں بابا اے آئی (بگ بازار) سے اونر کی آواز میں آپ کے آرڈر (${target.orderNumber}) کی کنفرمیشن کے لیے کال کر رہا ہوں۔ ${DEFAULT_RECORDING_DISCLOSURE_URDU} ${addrCheckUr}`;

      const firstLine: CallTranscriptLine = {
        id: `cl_${Date.now()}_open`,
        speaker: 'ai',
        urduText: openingUr,
        englishText: openingEn,
        timeLabel: '00:00',
      };
      setTranscript([firstLine]);
      speakWithProfile(openingEn);
    }, 1500);

    const followUpTimer = window.setTimeout(() => {
      if (cancelled) return;
      setTranscript((prev) => {
        if (prev.length !== 1) return prev;
        const followEn = target.ownerInstruction?.trim()
          ? `Quick note from the Owner: "${target.ownerInstruction.trim()}" Automated follow-up replies are paced every 10 minutes. Feel free to ask a question below.`
          : `Our team is currently unavailable, so this outgoing fallback call is using the Owner's voice profile. Further status replies follow a calm 10-minute pacing queue.`;
        const followUr = `فی الحال کوئی ملازم دستیاب نہیں ہے، اس لیے اونر کی آواز میں یہ فالو اپ کال کی جا رہی ہے۔ آئندہ اپ ڈیٹس 10 منٹ کے وقفے سے بھیجے جائیں گے۔`;
        speakWithProfile(followEn);
        return [
          ...prev,
          {
            id: `cl_${Date.now()}_follow`,
            speaker: 'ai',
            urduText: followUr,
            englishText: followEn,
            timeLabel: '00:05',
          },
        ];
      });
    }, 6200);

    return () => {
      cancelled = true;
      window.clearTimeout(connectTimer);
      window.clearTimeout(followUpTimer);
      voiceAdapter.stop();
    };
    // Intentionally reset only when target changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  // Live call duration timer
  useEffect(() => {
    if (phase !== 'connected') return;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  // Stop speech when speaker toggled off
  useEffect(() => {
    if (!speakerOn) voiceAdapter.stop();
  }, [speakerOn, voiceAdapter]);

  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  if (!target) return null;

  const isNoEmployeeFallback = target.fallbackReason === 'no_employee_available';

  function sendCustomerLine(text: string) {
    const clean = text.trim();
    if (!clean || phase !== 'connected') return;
    const timeLabel = formatCallDuration(elapsedSec);
    const custLine: CallTranscriptLine = {
      id: `cl_${Date.now()}_cust`,
      speaker: 'customer',
      urduText: '',
      englishText: clean,
      timeLabel,
    };

    const q = clean.toLowerCase();
    let replyEn = `Got it! I've logged that right beside order ${target?.orderNumber}. Any follow-up message from Big Bazaar will arrive on our 10-minute paced reply queue.`;
    let replyUr = `جی بالکل، میں نے آپ کی بات آرڈر (${target?.orderNumber}) میں نوٹ کر لی ہے۔ آئندہ میسج 10 منٹ کے وقفے سے ملے گا۔`;

    if (q.includes('arrive') || q.includes('when') || q.includes('kab') || q.includes('time')) {
      replyEn = `Your order ${target?.orderNumber} is queued for dispatch and should reach ${target?.shippingCity || 'you'} within 2 to 4 working days.`;
      replyUr = `جی، آپ کا آرڈر ڈسپچ کے مرحلے میں ہے اور 2 سے 4 دن میں پہنچ جائے گا۔`;
    } else if (q.includes('address') || q.includes('confirm')) {
      replyEn = target?.addressMissing
        ? `Thank you! I've noted that we need your full street address on file. Please tell me your house/street/landmark and confirm if ${target.whatsappNumber || target.customerPhone} is active on WhatsApp.`
        : `We have ${target?.shippingAddress ? `${target.shippingAddress}, ` : ''}${target?.shippingCity || 'your saved city'} and WhatsApp ${target?.whatsappNumber || target?.customerPhone || 'on file'}. I'll hand that straight to the courier rider so there are no delays!`;
      replyUr = target?.addressMissing
        ? `جی ضرور! براہِ کرم اپنا پورا گھر، گلی اور علاقہ بتا دیں اور اپنا واٹس ایپ نمبر بھی کنفرم کر دیں۔`
        : `جی، آپ کا محفوظ کردہ ایڈریس اور واٹس ایپ نمبر کنفرم ہے۔ رائیڈر پہنچنے سے پہلے کال کر دے گا۔`;
    } else if (q.includes('whatsapp') || q.includes('phone') || q.includes('number')) {
      replyEn = `Great — I've noted your phone number (${target?.customerPhone}) and WhatsApp confirmation (${target?.whatsappNumber || target?.customerPhone}) for dispatch updates.`;
      replyUr = `بہت خوب! میں نے آپ کا فون نمبر اور واٹس ایپ نمبر آرڈر کے ساتھ کنفرم کر لیا ہے۔`;
    } else if (q.includes('cod') || q.includes('cash') || q.includes('pay')) {
      replyEn = `Absolutely — Cash on Delivery is completely fine, along with JazzCash, Easypaisa, and Card. You only pay comfortably when your parcel arrives.`;
      replyUr = `جی ہاں، کیش آن ڈیلیوری بالکل دستیاب ہے۔ پارسل ملنے پر اطمینان سے ادائیگی کریں۔`;
    } else if (q.includes('return') || q.includes('refund')) {
      replyEn = `You're backed by Big Bazaar's 7-day easy return policy. If anything isn't perfect, just drop a quick note in your order tracker and we'll sort it out.`;
      replyUr = `بگ بازار پر آپ کو 7 دن کی آسان ریٹرن سہولت حاصل ہے، آپ بے فکر رہیں۔`;
    }

    const aiLine: CallTranscriptLine = {
      id: `cl_${Date.now() + 1}_ai`,
      speaker: 'ai',
      urduText: replyUr,
      englishText: replyEn,
      timeLabel: formatCallDuration(elapsedSec + 1),
    };

    setTranscript((prev) => [...prev, custLine, aiLine]);
    setInputText('');
    if (speakerOn && !muted) {
      void voiceAdapter.speak({
        text: replyEn,
        ownerEmail,
        profile: ownerVoiceProfile,
        enabled: true,
        lang: 'en-US',
      });
    }
  }

  function handleEndCall() {
    voiceAdapter.stop();
    const activeSession = sessionRef.current;
    if (activeSession) {
      void telephony.endOutgoingCall(activeSession.sessionId, elapsedSec);
    }
    if (phase !== 'ended') {
      setPhase('ended');
      const fallbackReason: OutgoingCallFallbackReason =
        target?.fallbackReason || 'manual_owner';
      const log: VoiceCallLog = {
        id: `call_${Date.now()}`,
        orderId: target?.orderId ?? null,
        orderNumber: target?.orderNumber || 'SUPPORT',
        customerName: target?.customerName || 'Customer',
        customerPhone: target?.customerPhone || 'Not provided',
        direction: 'outgoing_customer',
        durationSec: elapsedSec,
        endedAt: new Date().toISOString(),
        summary: `${
          fallbackReason === 'no_employee_available' ? '[No-Employee Fallback] ' : ''
        }Outgoing Baba AI (بابا) call to ${target?.customerPhone || 'customer'} for ${target?.orderNumber} (${transcript.length} turns, ${formatCallDuration(elapsedSec)})`,
        transcript,
        orderMessagesSnapshot: target?.orderMessagesSnapshot,
        reviewStatus: 'pending',
        voiceSource: 'owner_only',
        voiceProviderEmail: ownerEmail,
        voiceProfileLabel: ownerVoiceProfile?.label || voiceLabel,
        providerMode: activeSession?.providerMode || telephony.mode,
        providerCallSid: activeSession?.providerCallSid ?? null,
        recordingDisclosed: true,
        fallbackReason,
      };
      onSaveCallLog(log);
    }
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Baba AI Outgoing Customer Voice Call"
      data-testid="voice-call-modal"
      className="fixed inset-0 z-[75] bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div className="bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl border border-red-200 flex flex-col max-h-[90vh]">
        {/* Header — Outgoing Customer Call Status */}
        <div className="relative bg-gradient-to-br from-[#991B1B] via-[#DC2626] to-[#B91C1C] text-white px-5 pt-5 pb-4">
          <button
            type="button"
            onClick={handleEndCall}
            aria-label="Close voice call"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3.5 pr-8">
            <div className="relative shrink-0">
              {phase === 'ringing' && (
                <span className="absolute inset-0 rounded-full bg-white/40 animate-ping" />
              )}
              <div className="relative w-14 h-14 rounded-full bg-white text-[#DC2626] flex items-center justify-center shadow-lg">
                <Bot className="w-7 h-7" />
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                <span className="inline-flex items-center px-2 py-0.5 rounded bg-black/30 text-[10px] font-bold uppercase tracking-wider">
                  Outgoing to Customer ONLY
                </span>
                {isNoEmployeeFallback && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-400 text-[#111827] text-[10px] font-extrabold uppercase tracking-wider">
                    No-Employee Fallback
                  </span>
                )}
              </div>
              <h2
                data-testid="outgoing-call-header"
                className="font-display text-base sm:text-lg font-extrabold leading-tight truncate"
              >
                Outgoing Call via Baba AI (بابا) → {target.customerPhone || 'Customer'}
              </h2>
              <p className="text-xs text-red-100 tabular-nums">
                {target.customerName || 'Big Bazaar Customer'} · {target.orderNumber}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 bg-white/15 px-2.5 py-1 rounded-full">
              <Phone className={`w-3.5 h-3.5 ${phase === 'ringing' ? 'animate-pulse' : ''}`} />
              {phase === 'ringing'
                ? `Dialing customer ${target.customerPhone || ''}…`
                : phase === 'connected'
                ? `Outgoing connected · ${formatCallDuration(elapsedSec)}`
                : 'Call ended & archived'}
            </span>
            <span className="text-[11px] font-medium text-red-100">
              {session?.providerMode === 'twilio_sip_api' || telephony.mode === 'twilio_sip_api'
                ? 'Twilio/SIP API'
                : speechSupported
                ? speakerOn
                  ? 'Browser Sim · Owner Voice'
                  : 'Browser Sim · Muted'
                : 'Text transcript mode'}
            </span>
          </div>
        </div>

        {/* Owner Voice Provenance & Call Recording Disclosure Strip */}
        <div className="px-4 py-2 bg-red-50 border-b border-red-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span
            data-testid="voice-call-owner-label"
            className="inline-flex items-center gap-1.5 font-extrabold text-[#991B1B]"
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            {voiceLabel}
          </span>
          <span className="text-[10px] font-semibold text-gray-600">
            Recording disclosure active ·{' '}
            {ownerVoiceProfile ? `Profile: ${ownerVoiceProfile.label}` : 'Enrolled sample optional'}
          </span>
        </div>

        {/* Live Call Transcript */}
        <div className="flex-1 overflow-y-auto p-4 bg-[#FAFAFA] space-y-2.5 min-h-[220px]">
          {phase === 'ringing' ? (
            <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center gap-2 text-gray-500">
              <div className="w-12 h-12 rounded-full bg-red-50 text-[#DC2626] flex items-center justify-center animate-pulse">
                <Phone className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-gray-900">
                Dialing Customer via Baba AI (بابا)…
              </p>
              <p className="text-xs font-bold text-[#DC2626] tabular-nums">
                → {target.customerPhone || 'Customer number'}
              </p>
              <p className="text-xs text-gray-500 max-w-xs">
                {session?.note ||
                  'Simulated outgoing customer confirmation call (auto-archived in Baba AI Recordings on end). Real PSTN & voice cloning require server-side telephony/voice APIs.'}
              </p>
            </div>
          ) : (
            <>
              {transcript.map((line) => (
                <div
                  key={line.id}
                  className={`flex flex-col ${
                    line.speaker === 'customer' ? 'items-end' : 'items-start'
                  }`}
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-0.5 px-1 tabular-nums">
                    {line.speaker === 'ai'
                      ? 'Baba AI (Owner Voice)'
                      : target.customerName}{' '}
                    · {line.timeLabel}
                  </span>
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs space-y-1 shadow-xs ${
                      line.speaker === 'customer'
                        ? 'bg-[#111827] text-white rounded-br-sm'
                        : 'bg-white border border-red-200 text-gray-800 rounded-bl-sm'
                    }`}
                  >
                    {line.urduText && (
                      <p dir="rtl" className="font-bold text-gray-900 leading-relaxed">
                        {line.urduText}
                      </p>
                    )}
                    <p className="leading-relaxed">{line.englishText}</p>
                  </div>
                </div>
              ))}
              <div ref={transcriptEndRef} />
            </>
          )}
        </div>

        {/* Interactive Customer Questions During Call */}
        {phase === 'connected' && (
          <div className="px-4 pt-2.5 pb-2 bg-white border-t border-gray-200 space-y-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {QUICK_PROMPTS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => sendCustomerLine(p.text)}
                  className="px-2.5 py-1 rounded-full bg-red-50 hover:bg-red-100 border border-red-200 text-[#DC2626] text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendCustomerLine(inputText);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Simulate customer speaking during the call…"
                className="flex-1 h-9 px-3 rounded-lg bg-[#FAFAFA] border border-gray-300 text-xs focus:bg-white focus:border-[#DC2626] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send call message"
                className="w-9 h-9 rounded-lg bg-[#111827] hover:bg-gray-800 text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}

        {/* Call Controls */}
        <div className="px-5 py-4 bg-white border-t border-gray-100 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
            className={`w-12 h-12 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
              muted
                ? 'bg-[#111827] border-[#111827] text-white'
                : 'bg-[#FAFAFA] border-gray-300 text-gray-800 hover:bg-gray-100'
            }`}
          >
            {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <button
            type="button"
            data-testid="voice-call-end-button"
            onClick={handleEndCall}
            aria-label="End AI Voice Call"
            className="h-12 px-6 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-md cursor-pointer"
          >
            <PhoneOff className="w-5 h-5" />
            <span>End Call</span>
          </button>

          <button
            type="button"
            onClick={() => setSpeakerOn((s) => !s)}
            aria-label={speakerOn ? 'Mute speaker voice' : 'Enable speaker voice'}
            className={`w-12 h-12 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
              speakerOn
                ? 'bg-red-50 border-red-300 text-[#DC2626]'
                : 'bg-[#FAFAFA] border-gray-300 text-gray-500 hover:bg-gray-100'
            }`}
          >
            {speakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
