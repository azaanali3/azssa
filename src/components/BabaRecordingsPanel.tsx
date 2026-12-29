import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Flag,
  Lock,
  Maximize2,
  MessageSquareText,
  PhoneOutgoing,
  Play,
  ShieldCheck,
  Square,
  X,
} from 'lucide-react';
import type { CallReviewStatus, OrderAssignment, VoiceCallLog } from '../types/team';
import { isSpeechSupported } from '../utils/speech';
import {
  createVoiceSynthesisAdapter,
  getVoiceProviderDisplayLabel,
  type OwnerVoiceProfile,
} from '../utils/voiceSynthesisAdapter';

interface BabaRecordingsPanelProps {
  isOwner: boolean;
  ownerEmail: string;
  ownerVoiceProfile?: OwnerVoiceProfile | null;
  callLogs: VoiceCallLog[];
  assignments: OrderAssignment[];
  onUpdateCallReview: (
    callId: string,
    status: CallReviewStatus,
    note?: string
  ) => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function BabaRecordingsPanel({
  isOwner,
  ownerEmail,
  ownerVoiceProfile = null,
  callLogs,
  assignments,
  onUpdateCallReview,
}: BabaRecordingsPanelProps) {
  const [fullScreenLogId, setFullScreenLogId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [mistakeDraft, setMistakeDraft] = useState<string>('');
  const [filter, setFilter] = useState<'all' | CallReviewStatus>('all');

  const speechSupported = isSpeechSupported();
  const voiceAdapter = useMemo(() => createVoiceSynthesisAdapter(), []);
  const ownerVoiceLabel = getVoiceProviderDisplayLabel(ownerEmail);

  useEffect(() => {
    return () => {
      voiceAdapter.stop();
    };
  }, [voiceAdapter]);

  const { flaggedCount, reviewedCount, pendingCount, filteredLogs } = useMemo(() => {
    let flagged = 0;
    let reviewed = 0;
    for (const c of callLogs) {
      if (c.reviewStatus === 'flagged') flagged += 1;
      else if (c.reviewStatus === 'reviewed') reviewed += 1;
    }
    const pending = callLogs.length - flagged - reviewed;
    const filtered =
      filter === 'all'
        ? callLogs
        : callLogs.filter((log) => (log.reviewStatus || 'pending') === filter);
    return {
      flaggedCount: flagged,
      reviewedCount: reviewed,
      pendingCount: pending,
      filteredLogs: filtered,
    };
  }, [callLogs, filter]);

  if (!isOwner) {
    return (
      <div
        data-testid="baba-recordings-restricted"
        className="bg-white rounded-2xl border border-gray-200 p-6 flex items-start gap-3.5"
      >
        <div className="w-11 h-11 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-display text-lg font-bold text-gray-900">
            Baba AI (بابا) Recordings &amp; Chat Logs — Owner Only
          </h3>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Restricted strictly to the verified Owner (<strong className="text-gray-900">{ownerEmail}</strong>). Employees and People Person users cannot view call recordings or full-screen chat audits.
          </p>
        </div>
      </div>
    );
  }

  function stopPlayback() {
    setPlayingId(null);
    voiceAdapter.stop();
  }

  function togglePlayback(log: VoiceCallLog) {
    if (playingId === log.id) {
      stopPlayback();
      return;
    }
    stopPlayback();
    if (!speechSupported || log.transcript.length === 0) return;

    const fullText = log.transcript
      .map(
        (line) =>
          `${line.speaker === 'ai' ? 'Baba AI' : log.customerName}: ${line.englishText}`
      )
      .join('. ');

    setPlayingId(log.id);
    void voiceAdapter.speak({
      text: fullText,
      ownerEmail,
      profile: ownerVoiceProfile,
      enabled: true,
      lang: 'en-US',
      onEnd: () => setPlayingId(null),
      onError: () => setPlayingId(null),
    });
  }

  const activeFullScreenLog =
    fullScreenLogId ? callLogs.find((c) => c.id === fullScreenLogId) || null : null;

  const matchedOrderMessages = activeFullScreenLog
    ? activeFullScreenLog.orderMessagesSnapshot &&
      activeFullScreenLog.orderMessagesSnapshot.length > 0
      ? activeFullScreenLog.orderMessagesSnapshot
      : assignments.find(
          (a) =>
            (activeFullScreenLog.orderId && a.orderId === activeFullScreenLog.orderId) ||
            a.orderNumber === activeFullScreenLog.orderNumber
        )?.aiReplies || []
    : [];

  return (
    <div className="space-y-5" data-testid="baba-recordings-panel">
      {/* Header Summary Card */}
      <div className="bg-white rounded-2xl border-2 border-[#DC2626]/30 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#DC2626] text-white flex items-center justify-center shrink-0">
              <MessageSquareText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-lg font-extrabold text-gray-900">
                  Baba AI (بابا) Recordings &amp; Chat Logs
                </h2>
                <span className="px-2 py-0.5 rounded bg-[#DC2626] text-white text-[10px] font-extrabold uppercase tracking-wider">
                  OWNER ONLY
                </span>
              </div>
                <p className="text-xs text-gray-600 mt-0.5">
                  Every outgoing Baba AI customer call &amp; conversation auto-archives here. Open any entry in <strong>Full Screen View</strong> to inspect transcripts, replay audio recap, flag mistakes, or mark reviewed.
                </p>
                <p className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-[11px] font-bold text-[#991B1B]">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{ownerVoiceLabel}</span>
                </p>
              </div>
            </div>

          <div className="flex items-center gap-2 text-xs font-bold tabular-nums flex-wrap">
            <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-800">
              {pendingCount} Pending
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800">
              {reviewedCount} Reviewed
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-red-100 text-[#991B1B]">
              {flaggedCount} Flagged
            </span>
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All (${callLogs.length})` },
              { id: 'pending', label: `Pending Review (${pendingCount})` },
              { id: 'flagged', label: `Mistake Flagged (${flaggedCount})` },
              { id: 'reviewed', label: `Reviewed (${reviewedCount})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer border transition-colors ${
                filter === f.id
                  ? 'bg-[#DC2626] text-white border-[#DC2626]'
                  : 'bg-[#FAFAFA] text-gray-700 border-gray-200 hover:bg-gray-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Recordings Archive List */}
      {filteredLogs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-2">
          <Bot className="w-8 h-8 text-gray-300 mx-auto" />
          <p className="font-display text-sm font-bold text-gray-900">
            No call recordings in this view yet
          </p>
          <p className="text-xs text-gray-500 max-w-md mx-auto">
            Start an outgoing customer call from the <strong>Baba AI (بابا)</strong> tab. When the call ends, its recording recap and complete word-for-word transcript save here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredLogs.map((log) => {
            const st = log.reviewStatus || 'pending';
            const isPlaying = playingId === log.id;
            return (
              <div
                key={log.id}
                data-testid={`recording-card-${log.id}`}
                className={`bg-white rounded-2xl border p-4 sm:p-5 space-y-3 transition-colors ${
                  st === 'flagged'
                    ? 'border-[#DC2626] bg-red-50/20'
                    : st === 'reviewed'
                    ? 'border-emerald-200'
                    : 'border-gray-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-50 border border-red-200 text-[#DC2626] text-[10px] font-bold uppercase">
                        <PhoneOutgoing className="w-3 h-3" />
                        Outgoing → Customer
                      </span>
                      <span className="font-display text-sm font-extrabold text-gray-900 tabular-nums">
                        {log.orderNumber}
                      </span>
                      <span className="text-xs font-bold text-gray-700">
                        · {log.customerName}
                      </span>
                      <span className="text-xs font-semibold text-[#DC2626] tabular-nums">
                        {log.customerPhone}
                      </span>
                      {log.fallbackReason === 'no_employee_available' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-extrabold uppercase">
                          No-Employee Fallback
                        </span>
                      )}
                      {log.providerMode && (
                        <span className="px-2 py-0.5 rounded bg-gray-100 border border-gray-200 text-gray-700 text-[10px] font-bold uppercase">
                          {log.providerMode === 'twilio_sip_api' ? 'Twilio/SIP' : 'Browser Sim'}
                        </span>
                      )}
                      {log.recordingDisclosed && (
                        <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold uppercase">
                          Disclosure Logged
                        </span>
                      )}
                      {st === 'flagged' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#DC2626] text-white text-[10px] font-extrabold uppercase">
                          <Flag className="w-3 h-3" />
                          Mistake Flagged
                        </span>
                      )}
                      {st === 'reviewed' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-extrabold uppercase">
                          <CheckCircle2 className="w-3 h-3" />
                          Reviewed
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-gray-500 tabular-nums flex items-center gap-2 flex-wrap">
                      <span>Call ID: {log.id}</span>
                      <span>·</span>
                      <span>{new Date(log.endedAt).toLocaleString()}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-gray-700">
                        <Clock className="w-3 h-3" />
                        {formatDuration(log.durationSec)}
                      </span>
                      <span>·</span>
                      <span>{log.transcript.length} transcript turns</span>
                    </p>
                    <p className="text-xs text-gray-700">{log.summary}</p>
                    {log.reviewNote && (
                      <p className="text-xs font-semibold text-[#991B1B] bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 inline-block mt-1">
                        Owner Note: {log.reviewNote}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() => togglePlayback(log)}
                        className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-bold cursor-pointer border ${
                          isPlaying
                            ? 'bg-[#111827] text-white border-[#111827]'
                            : 'bg-red-50 hover:bg-red-100 border-red-200 text-[#DC2626]'
                        }`}
                      >
                        {isPlaying ? (
                          <>
                            <Square className="w-3.5 h-3.5" />
                            Stop Recap
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            Play Recap
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      data-testid={`fullscreen-recording-${log.id}`}
                      onClick={() => {
                        setMistakeDraft(log.reviewNote || '');
                        setFullScreenLogId(log.id);
                      }}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-extrabold cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Full Screen View</span>
                    </button>
                  </div>
                </div>

                {/* Quick Review Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    data-testid={`mark-reviewed-${log.id}`}
                    onClick={() => onUpdateCallReview(log.id, 'reviewed', '')}
                    className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Reviewed</span>
                  </button>
                  <button
                    type="button"
                    data-testid={`flag-mistake-${log.id}`}
                    onClick={() =>
                      onUpdateCallReview(
                        log.id,
                        'flagged',
                        log.reviewNote || 'Owner flagged for Baba AI review'
                      )
                    }
                    className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Flag Mistake</span>
                  </button>
                  <span className="text-[11px] text-gray-400">
                    Playback uses browser speech recap of saved transcript
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full-Screen Owner Audit Modal */}
      {activeFullScreenLog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full Screen Baba AI Call Recording & Chat Audit"
          data-testid="baba-fullscreen-audit-modal"
          className="fixed inset-0 z-[78] bg-white flex flex-col"
        >
          {/* Top Full-Screen Bar */}
          <div className="px-5 py-4 bg-[#DC2626] text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded bg-black/25 text-[10px] font-extrabold uppercase">
                  Full Screen Audit · Owner Only
                </span>
                <span className="text-xs text-red-100 tabular-nums">
                  {activeFullScreenLog.id}
                </span>
              </div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold truncate mt-0.5">
                Outgoing Call via Baba AI (بابا) → {activeFullScreenLog.customerPhone} ({activeFullScreenLog.customerName})
              </h2>
              <p className="text-xs text-red-100 tabular-nums">
                Order {activeFullScreenLog.orderNumber} · {new Date(activeFullScreenLog.endedAt).toLocaleString()} · Duration {formatDuration(activeFullScreenLog.durationSec)} · {ownerVoiceLabel}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {speechSupported && (
                <button
                  type="button"
                  onClick={() => togglePlayback(activeFullScreenLog)}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-white text-[#DC2626] text-xs font-extrabold cursor-pointer"
                >
                  {playingId === activeFullScreenLog.id ? (
                    <>
                      <Square className="w-3.5 h-3.5" />
                      Stop Recap
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      Play Audio Recap
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                data-testid="close-fullscreen-audit-button"
                onClick={() => {
                  stopPlayback();
                  setFullScreenLogId(null);
                }}
                className="inline-flex items-center gap-1 h-9 px-3.5 rounded-lg bg-black/25 hover:bg-black/40 text-white text-xs font-bold cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Exit Full Screen</span>
              </button>
            </div>
          </div>

          {/* Full-Screen Content */}
          <div className="flex-1 overflow-y-auto bg-[#FAFAFA] p-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Call Transcript Column */}
            <div className="bg-white rounded-2xl border border-gray-200 flex flex-col overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-200 font-display text-sm font-bold text-gray-900">
                Complete Word-for-Word Call Transcript ({activeFullScreenLog.transcript.length} turns)
              </div>
              <div className="p-4 space-y-3 overflow-y-auto flex-1">
                {activeFullScreenLog.transcript.length === 0 ? (
                  <p className="text-xs text-gray-500">
                    Call ended before any transcript turns were recorded.
                  </p>
                ) : (
                  activeFullScreenLog.transcript.map((line) => (
                    <div
                      key={line.id}
                      className={`rounded-xl px-4 py-3 text-xs sm:text-sm space-y-1 border ${
                        line.speaker === 'customer'
                          ? 'bg-[#111827] text-white border-[#111827] ml-6'
                          : 'bg-red-50/40 text-gray-900 border-red-200 mr-6'
                      }`}
                    >
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider block ${
                          line.speaker === 'customer' ? 'text-gray-300' : 'text-[#DC2626]'
                        }`}
                      >
                        {line.speaker === 'ai'
                          ? `Baba AI (بابا) · ${line.timeLabel}`
                          : `${activeFullScreenLog.customerName} · ${line.timeLabel}`}
                      </span>
                      {line.urduText && (
                        <p dir="rtl" className="font-bold leading-relaxed">
                          {line.urduText}
                        </p>
                      )}
                      <p className="leading-relaxed">{line.englishText}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Order Chat Messages Column */}
            <div className="bg-white rounded-2xl border border-gray-200 flex flex-col overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-200 font-display text-sm font-bold text-gray-900">
                Related Order Chat History ({matchedOrderMessages.length} messages)
              </div>
              <div className="p-4 space-y-3 overflow-y-auto flex-1">
                {matchedOrderMessages.length === 0 ? (
                  <p className="text-xs text-gray-500">
                    No separate order chat messages recorded for {activeFullScreenLog.orderNumber}.
                  </p>
                ) : (
                  matchedOrderMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl px-4 py-3 text-xs sm:text-sm space-y-1 border ${
                        msg.sender === 'buyer'
                          ? 'bg-[#111827] text-white border-[#111827] ml-6'
                          : 'bg-[#FAFAFA] text-gray-900 border-gray-200 mr-6'
                      }`}
                    >
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider block ${
                          msg.sender === 'buyer' ? 'text-gray-300' : 'text-[#DC2626]'
                        }`}
                      >
                        {msg.sender === 'buyer'
                          ? `Customer · ${new Date(msg.timestamp).toLocaleTimeString()}`
                          : `Baba AI (بابا) · ${new Date(msg.timestamp).toLocaleTimeString()}`}
                      </span>
                      {msg.urduText && (
                        <p dir="rtl" className="font-bold leading-relaxed">
                          {msg.urduText}
                        </p>
                      )}
                      <p className="leading-relaxed">{msg.englishText}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Bottom Oversight Controls */}
          <div className="px-5 py-4 bg-white border-t border-gray-200 flex flex-col md:flex-row md:items-center gap-3 shrink-0">
            <div className="flex-1 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" />
              <input
                type="text"
                data-testid="audit-mistake-note-input"
                value={mistakeDraft}
                onChange={(e) => setMistakeDraft(e.target.value)}
                placeholder="Optional oversight note (e.g., Baba AI missed confirming apartment number)…"
                className="flex-1 h-10 px-3.5 rounded-xl bg-[#FAFAFA] border border-gray-300 text-xs sm:text-sm focus:bg-white focus:border-[#DC2626] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  onUpdateCallReview(
                    activeFullScreenLog.id,
                    'flagged',
                    mistakeDraft.trim() || 'Flagged for mistake review'
                  );
                }}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-extrabold cursor-pointer"
              >
                <Flag className="w-4 h-4" />
                <span>Flag Mistake</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateCallReview(
                    activeFullScreenLog.id,
                    'reviewed',
                    mistakeDraft.trim()
                  );
                }}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark Reviewed</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
