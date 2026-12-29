import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  Bot,
  Clock,
  History,
  Lock,
  MapPin,
  MessageSquareText,
  Mic,
  MicOff,
  Phone,
  Play,
  Power,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import {
  BABA_REPLY_PACE_MS,
  formatSlaCountdown,
  type CobraResetLogEntry,
  type CobraSafetyStatus,
  type OrderAssignment,
  type VoiceCallLog,
} from '../types/team';
import type { PhoneLookupResult } from '../utils/phoneLookup';
import {
  DEFAULT_RECORDING_DISCLOSURE_TEXT,
  getTelephonyProviderLabel,
  getTelephonyProviderMode,
} from '../utils/telephonyAdapter';
import {
  MAX_LOCAL_VOICE_SAMPLE_BYTES,
  createVoiceSynthesisAdapter,
  getVoiceProviderDisplayLabel,
  validateOwnerVoiceFile,
  type OwnerVoiceProfile,
} from '../utils/voiceSynthesisAdapter';
import type { VoiceCallTarget } from './VoiceCallModal';

export const COBRA_CYCLE_TOTAL_MS = 20 * 60 * 1000; // 20:00 autonomous window
export const COBRA_WARNING_WINDOW_MS = 10 * 60 * 1000; // Final 10:00 (600s) triggers pre-out-of-control alert

interface CobraMillionDollarPanelProps {
  isOwner: boolean;
  ownerEmail: string;
  ownerVoiceProfile: OwnerVoiceProfile | null;
  onlineEmployeesCount: number;
  enabled: boolean;
  safetyStatus: CobraSafetyStatus;
  deadlineAt: number | null;
  ownerInstruction: string;
  assignments: OrderAssignment[];
  callLogs: VoiceCallLog[];
  resetLogs: CobraResetLogEntry[];
  activePhone: string;
  activeOrderId: string | null;
  phoneLookups: PhoneLookupResult[];
  onSaveOwnerVoiceProfile: (profile: OwnerVoiceProfile) => void;
  onClearOwnerVoiceProfile: () => void;
  onChangeActivePhone: (phone: string) => void;
  onTracePhone: (phone: string, preferredOrderId?: string | null) => PhoneLookupResult;
  onTriggerPendingAiReplyNow: (assignmentId: string) => void;
  onToggleOn: () => void;
  onUpdateInstruction: (text: string) => void;
  onDeployToPending: () => void;
  onStartVoiceCall: (target: VoiceCallTarget) => void;
  onTriggerWarningTest: () => void;
  onSimulateOutOfControl: () => void;
  onResetSafety: () => void;
  onOpenRecordings?: () => void;
}

const QUICK_COBRA_COMMANDS = [
  'Team is short right now — Baba AI (بابا), handle incoming orders, warm customer replies, and outgoing customer confirmation calls.',
  'Cover all sick teammate shifts in natural Urdu & English inside the 5-minute dispatch SLA.',
  'Confirm COD amounts and delivery addresses politely, and notify the Owner about any urgent changes.',
];

export function CobraMillionDollarPanel({
  isOwner,
  ownerEmail,
  ownerVoiceProfile,
  onlineEmployeesCount,
  enabled,
  safetyStatus,
  deadlineAt,
  ownerInstruction,
  assignments,
  callLogs,
  resetLogs,
  activePhone,
  activeOrderId,
  phoneLookups,
  onSaveOwnerVoiceProfile,
  onClearOwnerVoiceProfile,
  onChangeActivePhone,
  onTracePhone,
  onTriggerPendingAiReplyNow,
  onToggleOn,
  onUpdateInstruction,
  onDeployToPending,
  onStartVoiceCall,
  onTriggerWarningTest,
  onSimulateOutOfControl,
  onResetSafety,
  onOpenRecordings,
}: CobraMillionDollarPanelProps) {
  const [now, setNow] = useState(() => Date.now());
  const [localPhone, setLocalPhone] = useState(activePhone);
  const [voiceConsentChecked, setVoiceConsentChecked] = useState(
    Boolean(ownerVoiceProfile?.consentConfirmed)
  );
  const [voiceLabelDraft, setVoiceLabelDraft] = useState(
    ownerVoiceProfile?.label || 'Owner Primary Voice'
  );
  const [voiceStatusMsg, setVoiceStatusMsg] = useState<string | null>(null);
  const [voiceErrorMsg, setVoiceErrorMsg] = useState<string | null>(null);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [sessionPreviewUrl, setSessionPreviewUrl] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordingStartedAtRef = useRef<number>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const voiceAdapter = useMemo(() => createVoiceSynthesisAdapter(), []);
  const telephonyMode = getTelephonyProviderMode();
  const telephonyLabel = getTelephonyProviderLabel(telephonyMode);
  const voiceProviderLabel = getVoiceProviderDisplayLabel(ownerEmail);

  useEffect(() => {
    setLocalPhone(activePhone);
  }, [activePhone]);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current !== null) window.clearInterval(recordTimerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore teardown errors
        }
      }
      if (sessionPreviewUrl) URL.revokeObjectURL(sessionPreviewUrl);
    };
  }, [sessionPreviewUrl]);

  if (!isOwner) {
    return (
      <div
        data-testid="cobra-panel-restricted"
        className="bg-white rounded-2xl border border-gray-200 p-6 flex items-start gap-3.5"
      >
        <div className="w-11 h-11 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-display text-lg font-bold text-gray-900">
            Baba AI (بابا) — Owner Only
          </h3>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Restricted strictly to the verified Owner (<strong className="text-gray-900">{ownerEmail}</strong>). Regular users and teammates cannot access or toggle Baba AI (بابا).
          </p>
        </div>
      </div>
    );
  }

  const remainingMs = enabled && deadlineAt ? Math.max(0, deadlineAt - now) : 0;
  const pctRemaining =
    enabled && deadlineAt
      ? Math.max(0, Math.min(100, (remainingMs / COBRA_CYCLE_TOTAL_MS) * 100))
      : 100;
  const activeOrdersCovered = assignments.filter(
    (a) => a.handledByAI && a.status === 'active'
  ).length;
  const totalOrdersPending = assignments.filter((a) => a.status !== 'completed').length;

  const isWarning = safetyStatus === 'warning';
  const isOutOfControl = safetyStatus === 'out_of_control';

  const latestLookup = phoneLookups[0] || null;
  const activeAssignment =
    (activeOrderId ? assignments.find((a) => a.orderId === activeOrderId) : undefined) ||
    assignments[0] ||
    null;
  const pendingDelayedAssignments = assignments.filter(
    (a) => a.status === 'active' && typeof a.pendingAiReplyAt === 'number' && a.pendingAiReplyAt > 0
  );

  async function enrollVoiceBlob(
    blob: Blob,
    source: 'recorded' | 'uploaded',
    fileName: string,
    durationSec?: number
  ) {
    if (!isOwner) return;
    if (!voiceConsentChecked) {
      setVoiceErrorMsg(
        'Please tick the Owner voice consent checkbox before saving your sample.'
      );
      return;
    }
    setVoiceErrorMsg(null);
    setVoiceStatusMsg('Enrolling Owner voice profile…');

    let sampleDataUrl: string | null = null;
    if (blob.size <= MAX_LOCAL_VOICE_SAMPLE_BYTES) {
      sampleDataUrl = await new Promise<string | null>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
    }

    if (sessionPreviewUrl) URL.revokeObjectURL(sessionPreviewUrl);
    const previewUrl = URL.createObjectURL(blob);
    setSessionPreviewUrl(previewUrl);

    const nowIso = new Date().toISOString();
    const draftProfile: OwnerVoiceProfile = {
      profileId: `owner_voice_${Date.now()}`,
      ownerEmail,
      label: voiceLabelDraft.trim() || 'Owner Primary Voice',
      source,
      mimeType: blob.type || 'audio/webm',
      fileName,
      sizeBytes: blob.size,
      durationSec,
      sampleDataUrl,
      storedRemotely: false,
      consentConfirmed: true,
      consentConfirmedAt: nowIso,
      enrolledAt: nowIso,
      pitch: 0.94,
      rate: 0.96,
    };

    const enrolled = await voiceAdapter.enrollOwnerVoice(draftProfile, blob);
    const finalProfile: OwnerVoiceProfile = {
      ...draftProfile,
      profileId: enrolled.profileId,
      storedRemotely: enrolled.storedRemotely,
    };
    onSaveOwnerVoiceProfile(finalProfile);
    setVoiceStatusMsg(
      sampleDataUrl || enrolled.storedRemotely
        ? `Owner voice profile saved (${finalProfile.label}).`
        : `Owner voice metadata saved for session preview (${Math.round(blob.size / 1024)} KB exceeds 250 KB local cache limit; connect server API for permanent storage).`
    );
  }

  async function handleStartRecordingVoice() {
    if (!isOwner) return;
    if (!voiceConsentChecked) {
      setVoiceErrorMsg(
        'Please tick the Owner voice consent checkbox before recording.'
      );
      return;
    }
    setVoiceErrorMsg(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setVoiceErrorMsg(
        'Microphone recording is not available in this browser. Upload an audio file instead.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recordChunksRef.current = [];
      setRecordingSec(0);
      recordingStartedAtRef.current = Date.now();
      setIsRecordingVoice(true);
      setVoiceStatusMsg('Recording Owner voice sample… Tap Stop when finished.');

      recordTimerRef.current = window.setInterval(() => {
        setRecordingSec((s) => s + 1);
      }, 1000);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordChunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        if (recordTimerRef.current !== null) {
          window.clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        stream.getTracks().forEach((track) => track.stop());
        setIsRecordingVoice(false);
        const blob = new Blob(recordChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size > 0) {
          const duration = Math.max(
            1,
            Math.round((Date.now() - recordingStartedAtRef.current) / 1000)
          );
          void enrollVoiceBlob(
            blob,
            'recorded',
            `owner-voice-${Date.now()}.webm`,
            duration
          );
        }
      };

      recorder.start();
    } catch {
      setIsRecordingVoice(false);
      setVoiceErrorMsg(
        'Microphone permission denied or unavailable. You can upload an audio file instead.'
      );
    }
  }

  function handleStopRecordingVoice() {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  }

  function handleVoiceFileSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const err = validateOwnerVoiceFile(file);
    if (err) {
      setVoiceErrorMsg(err);
      return;
    }
    void enrollVoiceBlob(file, 'uploaded', file.name);
  }

  function handlePreviewOwnerVoice() {
    const src = sessionPreviewUrl || ownerVoiceProfile?.sampleDataUrl;
    if (src) {
      const audio = new Audio(src);
      void audio.play().catch(() => {
        void voiceAdapter.speak({
          text: `Assalam-o-Alaikum, this is Baba AI using the Owner voice profile for ${ownerEmail}.`,
          ownerEmail,
          profile: ownerVoiceProfile,
          enabled: true,
        });
      });
      return;
    }
    void voiceAdapter.speak({
      text: `Assalam-o-Alaikum, this is Baba AI using the Owner voice profile for ${ownerEmail}.`,
      ownerEmail,
      profile: ownerVoiceProfile,
      enabled: true,
    });
  }

  function handleDoneAndStartCall() {
    const phoneToUse = localPhone.trim() || latestLookup?.phoneRaw || activeAssignment?.buyerPhone || '';
    const lookup =
      latestLookup && latestLookup.phoneRaw === phoneToUse
        ? latestLookup
        : onTracePhone(phoneToUse, activeOrderId);
    const matchedAssign =
      (lookup.matchedOrderId
        ? assignments.find((a) => a.orderId === lookup.matchedOrderId)
        : undefined) || activeAssignment;
    onStartVoiceCall({
      orderId: matchedAssign?.orderId ?? lookup.matchedOrderId,
      orderNumber: matchedAssign?.orderNumber || lookup.matchedOrderNumber || 'BB-COBRA-CALL',
      customerName: matchedAssign?.buyerName || lookup.matchedName || 'Valued Customer',
      customerPhone: phoneToUse || matchedAssign?.buyerPhone || 'Not provided',
      shippingCity: matchedAssign?.buyerCity || lookup.matchedCity || undefined,
      shippingAddress: matchedAssign?.buyerAddress || lookup.matchedAddress || undefined,
      totalPkr: matchedAssign?.total,
      ownerInstruction,
      lookupRegion: `${lookup.cityEstimate} · ${lookup.region}`,
      addressMissing: lookup.addressMissing,
      whatsappConfirmed: matchedAssign?.whatsappConfirmed,
      whatsappNumber: matchedAssign?.buyerWhatsapp || phoneToUse,
      fallbackReason: onlineEmployeesCount === 0 ? 'no_employee_available' : 'manual_owner',
      orderMessagesSnapshot: matchedAssign?.aiReplies,
    });
  }

  return (
    <div className="space-y-5" data-testid="cobra-panel">
      {/* Hero Identity Banner */}
      <div
        className={`rounded-2xl border-2 overflow-hidden shadow-xs ${
          isOutOfControl
            ? 'bg-[#7F1D1D] border-red-950 text-white'
            : isWarning
            ? 'bg-gradient-to-br from-[#B45309] via-[#D97706] to-[#92400E] border-amber-500 text-white'
            : enabled
            ? 'bg-gradient-to-br from-[#991B1B] via-[#DC2626] to-[#B91C1C] border-[#DC2626] text-white'
            : 'bg-white border-red-200 text-gray-900'
        }`}
      >
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                  enabled || isWarning || isOutOfControl
                    ? 'bg-white text-[#DC2626]'
                    : 'bg-[#DC2626] text-white'
                }`}
              >
                <Bot className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-tight">
                    Baba AI (بابا)
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider leading-none ${
                      enabled || isWarning || isOutOfControl
                        ? 'bg-black/25 text-white'
                        : 'bg-[#DC2626] text-white'
                    }`}
                  >
                    OWNER ONLY
                  </span>
                </div>
                <p
                  className={`text-xs mt-1 leading-relaxed ${
                    enabled || isWarning || isOutOfControl ? 'text-white/90' : 'text-gray-600'
                  }`}
                >
                  Owner-voiced outgoing fallback call handler when no Employee is online, with a 10-minute human-paced reply queue, auto-saved recordings, and a 10-minute safety warning guard.
                </p>
                <div
                  data-testid="baba-voice-source-label"
                  className={`inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 rounded-lg text-[11px] font-extrabold border ${
                    enabled || isWarning || isOutOfControl
                      ? 'bg-black/25 border-white/25 text-white'
                      : 'bg-red-50 border-red-200 text-[#991B1B]'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{voiceProviderLabel}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <span
                data-testid="cobra-status-badge"
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wide ${
                  isOutOfControl
                    ? 'bg-white text-[#7F1D1D]'
                    : isWarning
                    ? 'bg-white text-amber-800'
                    : enabled
                    ? 'bg-white text-[#DC2626]'
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                {isOutOfControl ? (
                  <ShieldAlert className="w-3.5 h-3.5" />
                ) : isWarning ? (
                  <AlertTriangle className="w-3.5 h-3.5" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5" />
                )}
                {isOutOfControl
                  ? 'Out of Control'
                  : isWarning
                  ? '10-Min Warning'
                  : enabled
                  ? 'Active · Safe'
                  : 'Standby (OFF)'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div
              className={`rounded-xl px-3 py-2.5 border ${
                enabled || isWarning || isOutOfControl
                  ? 'bg-black/20 border-white/20'
                  : 'bg-[#FAFAFA] border-gray-200'
              }`}
            >
              <p className="text-base sm:text-lg font-extrabold tabular-nums">
                {activeOrdersCovered}
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-wider opacity-85">
                Baba AI Covering
              </p>
            </div>
            <div
              className={`rounded-xl px-3 py-2.5 border ${
                enabled || isWarning || isOutOfControl
                  ? 'bg-black/20 border-white/20'
                  : 'bg-[#FAFAFA] border-gray-200'
              }`}
            >
              <p className="text-base sm:text-lg font-extrabold tabular-nums">
                {totalOrdersPending}
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-wider opacity-85">
                Pending Queue
              </p>
            </div>
            <div
              className={`rounded-xl px-3 py-2.5 border ${
                enabled || isWarning || isOutOfControl
                  ? 'bg-black/20 border-white/20'
                  : 'bg-[#FAFAFA] border-gray-200'
              }`}
            >
              <p className="text-base sm:text-lg font-extrabold tabular-nums">
                {callLogs.length}
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-wider opacity-85">
                Voice Calls
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* No-Employee Auto-Fallback Telephony Status */}
      <div
        data-testid="baba-no-employee-fallback-card"
        className={`bg-white rounded-2xl border-2 p-4 sm:p-5 space-y-2.5 ${
          onlineEmployeesCount === 0 ? 'border-amber-400 bg-amber-50/30' : 'border-gray-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-[#DC2626] shrink-0" />
            <h3 className="font-display text-sm sm:text-base font-extrabold text-gray-900">
              No-Employee Auto-Fallback Outgoing Call
            </h3>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wide ${
              onlineEmployeesCount === 0
                ? 'bg-amber-400 text-[#111827]'
                : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {onlineEmployeesCount === 0
              ? 'Fallback Armed · 0 Staff Online'
              : `${onlineEmployeesCount} Staff Online`}
          </span>
        </div>
        <p className="text-xs text-gray-600 leading-relaxed">
          {onlineEmployeesCount === 0
            ? 'No Employee is currently on duty. Open customer orders automatically trigger an outgoing Baba AI fallback call using the Owner voice profile with recording disclosure.'
            : 'When all employees go offline or miss shift coverage, Baba AI automatically switches to outgoing customer fallback calls with Owner voice provenance.'}
        </p>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="px-2 py-0.5 rounded bg-gray-100 border border-gray-200 font-bold text-gray-800">
            Provider: {telephonyLabel}
          </span>
          <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 font-semibold text-emerald-800">
            Disclosure: Active before recording
          </span>
        </div>
        <p className="text-[11px] text-gray-500">
          Real PSTN calls and neural voice synthesis require server-side telephony/voice APIs (<code className="font-mono text-[10px]">VITE_TELEPHONY_API_BASE</code> / <code className="font-mono text-[10px]">VITE_VOICE_SYNTHESIS_API_BASE</code>) plus customer call-recording disclosure: &ldquo;{DEFAULT_RECORDING_DISCLOSURE_TEXT}&rdquo;
        </p>
        {(() => {
          const fallbackOrders = assignments.filter(
            (a) => a.status !== 'completed' && a.aiReason === 'no-employee-fallback'
          );
          if (fallbackOrders.length === 0) return null;
          return (
            <div className="pt-2 border-t border-amber-200 space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
                Open Fallback Orders ({fallbackOrders.length})
              </p>
              <div className="space-y-1.5">
                {fallbackOrders.slice(0, 4).map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-gray-900 tabular-nums">
                        {a.orderNumber}
                      </span>
                      <span className="text-gray-600 ml-1.5">
                        · {a.buyerName} ({a.buyerPhone || 'No phone'})
                      </span>
                    </div>
                    <button
                      type="button"
                      data-testid={`fallback-call-${a.orderNumber}`}
                      onClick={() =>
                        onStartVoiceCall({
                          orderId: a.orderId,
                          orderNumber: a.orderNumber,
                          customerName: a.buyerName,
                          customerPhone: a.buyerPhone || 'Not provided',
                          shippingCity: a.buyerCity,
                          shippingAddress: a.buyerAddress,
                          totalPkr: a.total,
                          ownerInstruction,
                          addressMissing: !a.buyerAddress?.trim(),
                          whatsappConfirmed: a.whatsappConfirmed,
                          whatsappNumber: a.buyerWhatsapp || a.buyerPhone,
                          fallbackReason: 'no_employee_available',
                          orderMessagesSnapshot: a.aiReplies,
                        })
                      }
                      className="inline-flex items-center gap-1 h-7 px-3 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[11px] font-extrabold cursor-pointer shrink-0"
                    >
                      <Phone className="w-3 h-3" />
                      <span>Call Fallback</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Owner-Only Voice Sample Enrollment & Consent Guard */}
      <div
        data-testid="baba-owner-voice-config"
        className="bg-white rounded-2xl border-2 border-[#DC2626]/30 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-sm sm:text-base font-extrabold text-gray-900">
              {voiceProviderLabel}
            </h3>
            <p className="text-xs text-gray-600 mt-0.5">
              Only the verified Owner can record or upload a voice sample for Baba AI replies &amp; outgoing fallback calls. Generic staff voices are disabled.
            </p>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
              ownerVoiceProfile
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-red-50 text-[#991B1B] border border-red-200'
            }`}
          >
            {ownerVoiceProfile ? 'Owner Voice Enrolled' : 'Awaiting Sample'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="owner-voice-label"
              className="text-[11px] font-bold uppercase tracking-wider text-gray-600 block mb-1"
            >
              Voice Profile Label
            </label>
            <input
              id="owner-voice-label"
              type="text"
              value={voiceLabelDraft}
              onChange={(e) => setVoiceLabelDraft(e.target.value)}
              placeholder="Owner Primary Voice"
              className="w-full h-9 px-3 rounded-xl bg-[#FAFAFA] border border-gray-300 text-xs font-semibold focus:bg-white focus:border-[#DC2626] focus:outline-none"
            />
          </div>
          <div className="flex items-end">
            <label className="flex items-start gap-2 text-xs text-gray-700 cursor-pointer select-none">
              <input
                type="checkbox"
                data-testid="owner-voice-consent-checkbox"
                checked={voiceConsentChecked}
                onChange={(e) => setVoiceConsentChecked(e.target.checked)}
                className="mt-0.5 accent-[#DC2626] w-4 h-4 shrink-0"
              />
              <span>
                I confirm this is my own voice (Owner) and consent to using it solely for Baba AI fallback calls with recording disclosure.
              </span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isRecordingVoice ? (
            <button
              type="button"
              data-testid="owner-voice-record-button"
              onClick={() => void handleStartRecordingVoice()}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Record Owner Voice</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="owner-voice-stop-button"
              onClick={handleStopRecordingVoice}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#111827] hover:bg-gray-800 text-white text-xs font-bold cursor-pointer animate-pulse"
            >
              <MicOff className="w-3.5 h-3.5" />
              <span>Stop Recording ({recordingSec}s)</span>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleVoiceFileSelected}
            className="hidden"
          />
          <button
            type="button"
            data-testid="owner-voice-upload-button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white hover:bg-gray-50 border border-gray-300 text-gray-800 text-xs font-bold cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#DC2626]" />
            <span>Upload Voice Sample</span>
          </button>

          {ownerVoiceProfile && (
            <>
              <button
                type="button"
                data-testid="owner-voice-preview-button"
                onClick={handlePreviewOwnerVoice}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-[#DC2626] text-xs font-bold cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Preview Voice</span>
              </button>
              <button
                type="button"
                data-testid="owner-voice-clear-button"
                onClick={() => {
                  if (sessionPreviewUrl) {
                    URL.revokeObjectURL(sessionPreviewUrl);
                    setSessionPreviewUrl(null);
                  }
                  onClearOwnerVoiceProfile();
                  setVoiceStatusMsg('Owner voice sample removed.');
                }}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-gray-200 hover:bg-red-50 text-gray-600 hover:text-[#DC2626] text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </>
          )}
        </div>

        {ownerVoiceProfile && (
          <p className="text-[11px] text-gray-600 bg-[#FAFAFA] border border-gray-200 rounded-xl px-3 py-2">
            Enrolled: <strong>{ownerVoiceProfile.label}</strong> · {ownerVoiceProfile.source} ({ownerVoiceProfile.fileName}, {Math.max(1, Math.round(ownerVoiceProfile.sizeBytes / 1024))} KB) · Consent logged {new Date(ownerVoiceProfile.consentConfirmedAt).toLocaleString()}
          </p>
        )}
        {voiceErrorMsg && (
          <p className="text-xs font-semibold text-[#DC2626]">{voiceErrorMsg}</p>
        )}
        {voiceStatusMsg && !voiceErrorMsg && (
          <p className="text-xs font-semibold text-emerald-700">{voiceStatusMsg}</p>
        )}
      </div>

      {/* Dedicated AI Phone Check Bar — Trace + Done -> Start Call */}
      <div
        data-testid="cobra-phone-check-bar"
        className="bg-white rounded-2xl border-2 border-[#DC2626] p-5 space-y-4 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-sm sm:text-base font-extrabold text-gray-900">
                AI Phone Check & Region Lookup
              </h3>
              <p className="text-[11px] text-gray-500">
                Demo / prefix-based reference lookup (NOT real-time private GPS tracking).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isOwner && (
              <button
                type="button"
                data-testid="cobra-phone-trace-button"
                onClick={() => {
                  const targetPhone = localPhone.trim() || activeAssignment?.buyerPhone || '0300-1234567';
                  setLocalPhone(targetPhone);
                  onChangeActivePhone(targetPhone);
                  onTracePhone(targetPhone, activeOrderId);
                }}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#111827] hover:bg-gray-800 text-white text-xs font-extrabold cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Trace</span>
                <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-white/15 uppercase leading-none">
                  Owner
                </span>
              </button>
            )}
            <button
              type="button"
              data-testid="cobra-phone-call-button"
              aria-label="Start Baba AI outgoing customer voice call"
              onClick={handleDoneAndStartCall}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-extrabold cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Start Outgoing Call</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="tel"
            data-testid="cobra-phone-input"
            value={localPhone}
            onChange={(e) => {
              setLocalPhone(e.target.value);
              onChangeActivePhone(e.target.value);
            }}
            placeholder="Customer phone (e.g., 0302-1234567, 048-3712345, 042-35761234, +971501234567)"
            className="flex-1 h-10 px-3.5 rounded-xl bg-[#FAFAFA] border border-gray-300 text-xs sm:text-sm font-semibold tabular-nums focus:bg-white focus:border-[#DC2626] focus:outline-none"
          />
          <span className="inline-flex items-center px-3 py-1.5 rounded-xl bg-red-50 border border-red-200 text-[11px] font-semibold text-red-900 shrink-0">
            Trace (Owner ONLY) · Start Call
          </span>
        </div>

        {latestLookup && (
          <div
            data-testid="cobra-phone-lookup-result"
            className="rounded-xl bg-[#FAFAFA] border border-gray-200 p-4 space-y-2.5 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-gray-900">
                <MapPin className="w-4 h-4 text-[#DC2626]" />
                {latestLookup.phoneRaw} · {latestLookup.country}
              </span>
              <span className="px-2 py-0.5 rounded bg-gray-200 text-gray-800 text-[10px] font-bold uppercase">
                {latestLookup.lineType}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="bg-white rounded-lg border border-gray-200 p-2.5">
                <span className="text-[10px] uppercase font-bold text-gray-500 block">
                  City / Region Estimate
                </span>
                <span className="font-bold text-gray-900">{latestLookup.cityEstimate}</span>
                <span className="text-[11px] text-gray-500 block">{latestLookup.region}</span>
              </div>
              <div className="bg-white rounded-lg border border-gray-200 p-2.5">
                <span className="text-[10px] uppercase font-bold text-gray-500 block">
                  Carrier / Prefix Info
                </span>
                <span className="font-bold text-gray-900">{latestLookup.carrier}</span>
              </div>
              <div
                className={`rounded-lg border p-2.5 ${
                  latestLookup.addressMissing
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                <span className="text-[10px] uppercase font-bold block">
                  Order Address Match
                </span>
                {latestLookup.addressMissing ? (
                  <span className="font-bold inline-flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    Address missing — ask customer on call
                  </span>
                ) : (
                  <span className="font-bold">
                    {latestLookup.matchedAddress}
                    {latestLookup.matchedCity ? `, ${latestLookup.matchedCity}` : ''}
                  </span>
                )}
              </div>
            </div>

            <p className="text-[11px] text-gray-500 italic">{latestLookup.disclaimer}</p>
          </div>
        )}
      </div>

      {/* Pending 10-Minute Human-Paced AI Replies */}
      {pendingDelayedAssignments.length > 0 && (
        <div
          data-testid="cobra-pending-replies"
          className="bg-white rounded-2xl border border-amber-300 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>
                10-Minute Pacing Queue (10:00 per turn · {pendingDelayedAssignments.length} queued)
              </span>
            </div>
            <span className="text-[11px] text-gray-500">
              Send Turn Now bypasses the 10-min wait for demos
            </span>
          </div>
          <div className="space-y-2.5">
            {pendingDelayedAssignments.map((a) => {
              const rem = Math.max(0, (a.pendingAiReplyAt || 0) - now);
              const elapsedPct = Math.max(
                0,
                Math.min(100, ((BABA_REPLY_PACE_MS - rem) / BABA_REPLY_PACE_MS) * 100)
              );
              return (
                <div
                  key={a.id}
                  className="rounded-xl bg-amber-50/70 border border-amber-200 px-3.5 py-2.5 space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-gray-900">{a.orderNumber}</span>
                      <span className="text-gray-600 ml-1.5">
                        Next paced turn ({a.pendingAiNextStage || 'update'}) in{' '}
                        <strong className="font-mono text-amber-900 tabular-nums">
                          {formatSlaCountdown(rem)}
                        </strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      data-testid={`cobra-test-now-${a.orderNumber}`}
                      onClick={() => onTriggerPendingAiReplyNow(a.id)}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Send Turn Now</span>
                    </button>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-amber-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all duration-500"
                      style={{ width: `${elapsedPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 10-Minute Pre-Out-of-Control Safety Monitor & Reset */}
      <div
        data-testid="cobra-safety-monitor"
        className={`bg-white rounded-2xl border-2 p-5 space-y-4 ${
          isOutOfControl
            ? 'border-[#DC2626]'
            : isWarning
            ? 'border-amber-400'
            : 'border-gray-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {isOutOfControl ? (
              <ShieldAlert className="w-5 h-5 text-[#DC2626]" />
            ) : isWarning ? (
              <AlertTriangle className="w-5 h-5 text-amber-600" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
            )}
            <div>
              <h3 className="font-display text-base font-bold text-gray-900">
                10-Minute Safety Watch & Drift Guard
              </h3>
              <p className="text-xs text-gray-500">
                Triggers a global Owner warning alert 10 minutes (600s) before simulated Out-of-Control status.
              </p>
            </div>
          </div>

          <span
            data-testid="cobra-safety-timer"
            className={`font-mono text-lg font-extrabold tabular-nums px-3 py-1 rounded-lg border ${
              isOutOfControl
                ? 'bg-red-50 border-red-300 text-[#DC2626]'
                : isWarning
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-[#FAFAFA] border-gray-200 text-gray-900'
            }`}
          >
            {isOutOfControl
              ? '00:00'
              : enabled && deadlineAt
              ? formatSlaCountdown(remainingMs)
              : '20:00'}
          </span>
        </div>

        <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isOutOfControl
                ? 'bg-[#DC2626]'
                : isWarning
                ? 'bg-amber-500'
                : 'bg-emerald-600'
            }`}
            style={{ width: `${isOutOfControl ? 100 : pctRemaining}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="cobra-reset-button"
            onClick={onResetSafety}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-extrabold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Baba AI (بابا)</span>
          </button>

          <button
            type="button"
            data-testid="cobra-test-warning-button"
            onClick={onTriggerWarningTest}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Test 10-Min Warning</span>
          </button>

          <button
            type="button"
            data-testid="cobra-simulate-ooc-button"
            onClick={onSimulateOutOfControl}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 text-xs font-semibold cursor-pointer"
          >
            <ShieldAlert className="w-3.5 h-3.5 text-[#DC2626]" />
            <span>Simulate Out of Control</span>
          </button>
        </div>
      </div>

      {/* Owner Command & Human-Like Voice Call */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="cobra-instruction"
            className="text-xs font-bold uppercase tracking-wider text-gray-700 block"
          >
            Owner Instruction for Baba AI (بابا)
          </label>
          <textarea
            id="cobra-instruction"
            data-testid="cobra-instruction-input"
            rows={3}
            value={ownerInstruction}
            onChange={(e) => onUpdateInstruction(e.target.value)}
            placeholder='e.g., "Team is short right now, handle incoming orders, customer replies, and confirmation calls."'
            className="w-full rounded-xl bg-[#FAFAFA] border border-gray-300 px-3.5 py-2.5 text-xs sm:text-sm text-gray-900 focus:bg-white focus:border-[#DC2626] focus:outline-none resize-none"
          />
          <div className="flex flex-wrap gap-1.5">
            {QUICK_COBRA_COMMANDS.map((cmd, idx) => (
              <button
                key={cmd}
                type="button"
                onClick={() => onUpdateInstruction(cmd)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-[#DC2626] text-[11px] font-semibold cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>Command Preset {idx + 1}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            data-testid="cobra-deploy-pending-button"
            onClick={onDeployToPending}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#111827] hover:bg-gray-800 text-white text-xs font-bold cursor-pointer"
          >
            <Bot className="w-4 h-4" />
            <span>Deploy Baba AI to Pending Orders</span>
          </button>

          <button
            type="button"
            data-testid="cobra-voice-call-button"
            onClick={() =>
              onStartVoiceCall({
                orderId: assignments[0]?.orderId ?? null,
                orderNumber: assignments[0]?.orderNumber || 'BB-BABA-CARE',
                customerName: assignments[0]?.buyerName || 'Valued Customer',
                customerPhone: assignments[0]?.buyerPhone || '0300-0000000',
                shippingCity: assignments[0]?.buyerCity || 'Lahore',
                shippingAddress: assignments[0]?.buyerAddress || 'Main Boulevard',
                totalPkr: assignments[0]?.total,
                ownerInstruction,
                orderMessagesSnapshot: assignments[0]?.aiReplies,
              })
            }
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-[#DC2626] text-xs font-bold cursor-pointer"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Call Customer (Outgoing ONLY)</span>
          </button>

          {onOpenRecordings && (
            <button
              type="button"
              data-testid="open-baba-recordings-button"
              onClick={onOpenRecordings}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-900 text-xs font-bold cursor-pointer"
            >
              <MessageSquareText className="w-3.5 h-3.5 text-[#DC2626]" />
              <span>Open Recordings &amp; Chat Logs ({callLogs.length})</span>
            </button>
          )}
        </div>

        <p className="text-[11px] text-gray-500">
          Real PSTN calls and neural voice synthesis require server-side telephony/voice APIs plus customer call-recording disclosure. Without them, Baba AI runs browser simulation calibrated to the Owner&apos;s voice profile. Replies advance on a 10-minute pacing queue.
        </p>
      </div>

      {/* Saved Voice Calls + Reset Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-200 flex items-center gap-2">
            <Phone className="w-4 h-4 text-[#DC2626]" />
            <h3 className="font-display text-sm font-bold text-gray-900">
              Recent Voice Call Logs ({callLogs.length})
            </h3>
          </div>
          {callLogs.length === 0 ? (
            <div className="p-4 text-xs text-gray-500">
              No voice calls saved yet. Start a simulated call above to record a transcript.
            </div>
          ) : (
            <div className="divide-y divide-gray-100 max-h-52 overflow-y-auto">
              {callLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="px-4 py-2.5 text-xs space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-gray-900">
                      {log.orderNumber} · {log.customerName}
                    </span>
                    <span className="text-gray-500 tabular-nums">{log.durationSec}s</span>
                  </div>
                  <p className="text-gray-600">{log.summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-200 flex items-center gap-2">
            <History className="w-4 h-4 text-[#DC2626]" />
            <h3 className="font-display text-sm font-bold text-gray-900">
              Safety Reset Logs ({resetLogs.length})
            </h3>
          </div>
          {resetLogs.length === 0 ? (
            <div className="p-4 text-xs text-gray-500">
              No safety resets recorded yet. Pressing Reset restores Safe Owner control and logs it here.
            </div>
          ) : (
            <div className="divide-y divide-gray-100 max-h-52 overflow-y-auto">
              {resetLogs.slice(0, 6).map((entry) => (
                <div key={entry.id} className="px-4 py-2.5 text-xs space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-gray-900">{entry.action}</span>
                    <span className="text-gray-500 tabular-nums">
                      {new Date(entry.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-gray-600">{entry.note}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Prominent Bottom ON Toggle Button (exact placement requested) */}
      <div className="bg-white rounded-2xl border-2 border-[#DC2626]/30 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="font-display text-sm sm:text-base font-extrabold text-gray-900">
            Baba AI (بابا) Master Power
          </p>
          <p className="text-xs text-gray-600">
            {enabled
              ? 'Currently ON — covering missing staff, 10-minute paced replies & Owner-voiced outgoing fallback calls.'
              : 'Currently OFF — click ON to activate automatic no-employee fallback coverage.'}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          data-testid="cobra-bottom-on-button"
          onClick={onToggleOn}
          className={`inline-flex items-center justify-center gap-2 h-12 px-8 rounded-xl text-sm font-extrabold tracking-wide transition-colors cursor-pointer shrink-0 shadow-sm ${
            enabled
              ? 'bg-[#111827] hover:bg-gray-800 text-white'
              : 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
          }`}
        >
          <Power className="w-4 h-4" />
          <span>{enabled ? 'ON · Active (Click to Turn OFF)' : 'ON — Activate Baba AI (بابا)'}</span>
        </button>
      </div>
    </div>
  );
}
