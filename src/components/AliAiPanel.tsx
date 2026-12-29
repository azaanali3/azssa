import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  KeyRound,
  Lock,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  maskAliToken,
  type AliEventCategory,
  type AliHealthMetrics,
  type AliLogEntry,
  type AliSecurityStatus,
} from '../utils/aliGuard';

interface AliAiPanelProps {
  isOwner: boolean;
  ownerEmail: string;
  monitoringEnabled: boolean;
  securityStatus: AliSecurityStatus;
  sessionToken: string;
  metrics: AliHealthMetrics;
  logs: AliLogEntry[];
  onToggleMonitoring: () => void;
  onSoftRestart: (reason: string, category?: AliEventCategory) => void;
  onReportLagComplaint: () => void;
  onForceSafeReload: () => void;
  onRunIntegrityScan: () => void;
  onSimulateTamperTest: () => void;
  onSimulateRequestBurst: () => void;
  onRotateTokenAndUnlock: () => void;
  onClearLogs: () => void;
  connectedStats?: {
    productsCount: number;
    activeOrdersCount: number;
    activeTeamCount: number;
    activeSalesCount: number;
    likedProductsCount?: number;
    reviewsCount?: number;
    cartItemsCount?: number;
    totalOrdersCount?: number;
  };
}

type LogFilter = 'all' | 'lag' | 'security' | 'restart';

function formatLogTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function AliAiPanel({
  isOwner,
  ownerEmail,
  monitoringEnabled,
  securityStatus,
  sessionToken,
  metrics,
  logs,
  onToggleMonitoring,
  onSoftRestart,
  onReportLagComplaint,
  onForceSafeReload,
  onRunIntegrityScan,
  onSimulateTamperTest,
  onSimulateRequestBurst,
  onRotateTokenAndUnlock,
  onClearLogs,
  connectedStats,
}: AliAiPanelProps) {
  const [filter, setFilter] = useState<LogFilter>('all');
  const [confirmReload, setConfirmReload] = useState(false);

  const counts = useMemo(() => {
    let lag = 0;
    let security = 0;
    let restart = 0;
    for (const entry of logs) {
      if (entry.category === 'lag') lag++;
      else if (entry.category === 'security' || entry.category === 'integrity') security++;
      else if (entry.category === 'restart') restart++;
    }
    return { all: logs.length, lag, security, restart };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    if (filter === 'all') return logs;
    if (filter === 'security') {
      return logs.filter((l) => l.category === 'security' || l.category === 'integrity');
    }
    return logs.filter((l) => l.category === filter);
  }, [logs, filter]);

  // STRICT OWNER-ONLY GUARD: Ali AI is completely hidden from Employees & PEOPLE PERSON
  if (!isOwner) {
    return null;
  }

  const isLocked = securityStatus === 'locked';
  const frameTone =
    metrics.avgFrameMs >= 60
      ? 'text-[#DC2626]'
      : metrics.avgFrameMs >= 24
      ? 'text-amber-600'
      : 'text-emerald-700';

  return (
    <section
      id="ali-ai-section"
      data-testid="ali-ai-panel"
      aria-label="Ali AI App Health and Security Guard"
      className="space-y-4"
    >
      {/* Hero Status Header */}
      <div
        className={`rounded-2xl border p-5 transition-colors ${
          isLocked
            ? 'bg-gradient-to-br from-[#7F1D1D] via-[#991B1B] to-[#111827] border-red-900 text-white'
            : 'bg-white border-gray-200 text-gray-900'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                isLocked ? 'bg-amber-400 text-[#111827]' : 'bg-[#DC2626] text-white'
              }`}
            >
              {isLocked ? (
                <ShieldAlert className="w-6 h-6" />
              ) : (
                <ShieldCheck className="w-6 h-6" />
              )}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-tight">
                  Ali AI (علی) — Health & Security Guard
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    isLocked
                      ? 'bg-amber-400 text-[#111827]'
                      : monitoringEnabled
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {isLocked ? (
                    <>
                      <Lock className="w-2.5 h-2.5" />
                      Session Locked
                    </>
                  ) : monitoringEnabled ? (
                    'Active Guard'
                  ) : (
                    'Paused'
                  )}
                </span>
                <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#111827] text-white text-[10px] font-bold uppercase tracking-wider">
                  OWNER ONLY
                </span>
              </div>
              <p className={`text-xs sm:text-sm ${isLocked ? 'text-red-100' : 'text-gray-600'}`}>
                Dedicated app health, lag-recovery, and anti-tamper guardian exclusively for{' '}
                <strong className={isLocked ? 'text-white' : 'text-gray-900'}>
                  {ownerEmail}
                </strong>
                . Does not replace <strong>Baba AI (بابا)</strong> or order handling.
              </p>
              <div
                className={`inline-flex items-center gap-1.5 text-[11px] font-mono pt-0.5 ${
                  isLocked ? 'text-amber-200' : 'text-gray-500'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5 shrink-0" />
                <span>Active Token: {maskAliToken(sessionToken)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="ali-toggle-monitoring"
              onClick={onToggleMonitoring}
              className={`inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                isLocked
                  ? 'bg-white/15 hover:bg-white/25 text-white border border-white/30'
                  : monitoringEnabled
                  ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                  : 'bg-[#111827] hover:bg-gray-800 text-white'
              }`}
            >
              <Activity className="w-4 h-4" />
              <span>{monitoringEnabled ? 'Guard ON' : 'Guard PAUSED'}</span>
            </button>
            <button
              type="button"
              data-testid="ali-rotate-unlock-button"
              onClick={onRotateTokenAndUnlock}
              className={`inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                isLocked
                  ? 'bg-amber-400 hover:bg-amber-300 text-[#111827]'
                  : 'bg-gray-100 hover:bg-gray-200 text-gray-900'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>{isLocked ? 'Verify & Unlock Session' : 'Rotate Token & Reset'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Lightweight Telemetry KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-[#DC2626]" />
            Avg Frame Time
          </span>
          <p className={`font-display text-2xl font-extrabold tabular-nums ${frameTone}`}>
            {metrics.avgFrameMs > 0 ? `${metrics.avgFrameMs.toFixed(1)} ms` : '16.7 ms'}
          </p>
          <span className="text-[11px] text-gray-500 tabular-nums block">
            Peak: {metrics.maxFrameMs > 0 ? `${Math.round(metrics.maxFrameMs)} ms` : '—'}
          </span>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Lag Stalls
          </span>
          <p className="font-display text-2xl font-extrabold text-gray-900 tabular-nums">
            {metrics.stallCount}
          </p>
          <span className="text-[11px] text-gray-500 block">
            Auto trigger ≥ 2,500 ms
          </span>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
            <RotateCcw className="w-3.5 h-3.5 text-[#111827]" />
            Soft Restarts
          </span>
          <p className="font-display text-2xl font-extrabold text-gray-900 tabular-nums">
            {metrics.softRestarts}
          </p>
          <span className="text-[11px] text-gray-500 block">
            Preserves critical data
          </span>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-[#DC2626]" />
            Security Events
          </span>
          <p className="font-display text-2xl font-extrabold text-[#DC2626] tabular-nums">
            {metrics.integrityIssues + metrics.requestBurstCount}
          </p>
          <span className="text-[11px] text-gray-500 tabular-nums block">
            Bursts: {metrics.requestBurstCount} · Integrity: {metrics.integrityIssues}
          </span>
        </div>
      </div>

      {/* Connected Live Store Counters */}
      {connectedStats && (
        <div
          data-testid="ali-connected-counters"
          className="bg-white rounded-xl border border-gray-200 p-3.5"
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Connected Live Store Counters
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-red-50 text-[#DC2626]">
              Live Sync
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-lg bg-[#FAFAFA] border border-gray-100 px-3 py-2">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 block">
                Products Live
              </span>
              <span className="font-display text-lg font-extrabold text-gray-900 tabular-nums">
                {connectedStats.productsCount}
              </span>
            </div>
            <div className="rounded-lg bg-[#FAFAFA] border border-gray-100 px-3 py-2">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 block">
                Active Orders
              </span>
              <span className="font-display text-lg font-extrabold text-[#DC2626] tabular-nums">
                {connectedStats.activeOrdersCount}
              </span>
            </div>
            <div className="rounded-lg bg-[#FAFAFA] border border-gray-100 px-3 py-2">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 block">
                Active Team
              </span>
              <span className="font-display text-lg font-extrabold text-gray-900 tabular-nums">
                {connectedStats.activeTeamCount}
              </span>
            </div>
            <div className="rounded-lg bg-[#FAFAFA] border border-gray-100 px-3 py-2">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 block">
                Live Sales
              </span>
              <span className="font-display text-lg font-extrabold text-[#DC2626] tabular-nums">
                {connectedStats.activeSalesCount}
              </span>
            </div>
            <div className="rounded-lg bg-[#FAFAFA] border border-gray-100 px-3 py-2">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 block">
                Product Likes
              </span>
              <span
                data-testid="ali-counter-likes"
                className="font-display text-lg font-extrabold text-[#DC2626] tabular-nums"
              >
                {connectedStats.likedProductsCount ?? 0}
              </span>
            </div>
            <div className="rounded-lg bg-[#FAFAFA] border border-gray-100 px-3 py-2">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 block">
                Reviews Logged
              </span>
              <span
                data-testid="ali-counter-reviews"
                className="font-display text-lg font-extrabold text-gray-900 tabular-nums"
              >
                {connectedStats.reviewsCount ?? 0}
              </span>
            </div>
            <div className="rounded-lg bg-[#FAFAFA] border border-gray-100 px-3 py-2">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 block">
                Cart Items
              </span>
              <span className="font-display text-lg font-extrabold text-gray-900 tabular-nums">
                {connectedStats.cartItemsCount ?? 0}
              </span>
            </div>
            <div className="rounded-lg bg-[#FAFAFA] border border-gray-100 px-3 py-2">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 block">
                Total Orders
              </span>
              <span className="font-display text-lg font-extrabold text-gray-900 tabular-nums">
                {connectedStats.totalOrdersCount ?? 0}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Two-Column Controls: Lag Recovery & Client-Safe Security Defense */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Lag Detection & Soft Restart */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-gray-900 inline-flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#DC2626]" />
              Automatic Lag Detection & Recovery
            </h3>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-red-50 text-[#DC2626]">
              Zero-Data-Loss
            </span>
          </div>
          <p className="text-xs text-gray-600 leading-relaxed">
            Lightweight <code className="font-mono text-[11px] bg-gray-100 px-1 rounded">requestAnimationFrame</code> stall tracking runs purely in refs with zero per-frame React re-renders. When a stall is detected, Ali AI flushes throttled storage, clears transient timers/speech, and executes a <strong>Soft App Restart</strong>.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="ali-soft-restart-button"
              onClick={() => onSoftRestart('Manual Owner Soft App Restart', 'restart')}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Run Soft Restart</span>
            </button>

            <button
              type="button"
              data-testid="ali-report-lag-button"
              onClick={onReportLagComplaint}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-xs font-bold cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Report Lag Now</span>
            </button>

            {!confirmReload ? (
              <button
                type="button"
                data-testid="ali-force-reload-button"
                onClick={() => setConfirmReload(true)}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 text-xs font-bold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Force Safe Reload</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="ali-confirm-reload-button"
                  onClick={onForceSafeReload}
                  className="inline-flex items-center gap-1 h-9 px-3 rounded-lg bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-bold cursor-pointer"
                >
                  Flush & Reload Now
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReload(false)}
                  className="h-9 px-2.5 rounded-lg border border-gray-300 text-xs font-semibold text-gray-600 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Anti-Tamper / Security Defense */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-gray-900 inline-flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#DC2626]" />
              Anti-Tamper & Security Defense
            </h3>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-gray-100 text-gray-700">
              Client-Safe
            </span>
          </div>
          <p className="text-xs text-gray-600 leading-relaxed">
            Browser apps cannot hack back external attackers. Ali AI enforces safe containment: role/badge re-verification against <strong>OWNER_EMAIL</strong>, malformed <code className="font-mono text-[11px] bg-gray-100 px-1 rounded">localStorage</code> repair, rapid-burst throttling, Session Lock, and active token rotation.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="ali-integrity-scan-button"
              onClick={onRunIntegrityScan}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-xs font-bold cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Run Integrity Scan</span>
            </button>

            <button
              type="button"
              data-testid="ali-tamper-test-button"
              onClick={onSimulateTamperTest}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-red-300 bg-red-50 hover:bg-red-100 text-[#991B1B] text-xs font-bold cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Test Tamper Lock</span>
            </button>

            <button
              type="button"
              data-testid="ali-burst-test-button"
              onClick={onSimulateRequestBurst}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Test Burst Guard</span>
            </button>
          </div>
          {metrics.lastScanAt && (
            <p className="text-[11px] text-gray-500">
              Last integrity scan: {new Date(metrics.lastScanAt).toLocaleTimeString()}
            </p>
          )}
        </div>
      </div>

      {/* Owner Security & Lag Audit Log */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h3 className="font-display text-sm sm:text-base font-bold text-gray-900">
              Ali AI Security & Lag Audit Log
            </h3>
            <p className="text-[11px] text-gray-500">
              Visible exclusively to Owner ({ownerEmail}) · Persisted safely in local storage
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-0.5 rounded-lg bg-gray-100 text-[11px] font-bold">
              {(
                [
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'lag', label: `Lag (${counts.lag})` },
                  { id: 'security', label: `Security (${counts.security})` },
                  { id: 'restart', label: `Restarts (${counts.restart})` },
                ] as { id: LogFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    filter === tab.id
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {logs.length > 0 && (
              <button
                type="button"
                onClick={onClearLogs}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-[11px] font-semibold text-gray-600 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                Clear
              </button>
            )}
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="p-8 text-center text-xs sm:text-sm text-gray-500">
            No {filter === 'all' ? '' : `${filter} `}events recorded yet. Ali AI is actively standing guard.
          </div>
        ) : (
          <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
            {filteredLogs.map((entry) => {
              const badgeCls =
                entry.severity === 'critical'
                  ? 'bg-[#DC2626] text-white'
                  : entry.severity === 'warning'
                  ? 'bg-amber-100 text-amber-900'
                  : 'bg-gray-100 text-gray-700';
              return (
                <div
                  key={entry.id}
                  className="px-5 py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider ${badgeCls}`}
                      >
                        {entry.severity}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                        {entry.category}
                      </span>
                      <span className="font-bold text-gray-900">{entry.title}</span>
                      {typeof entry.frameDeltaMs === 'number' && (
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-50 text-[#DC2626] tabular-nums">
                          {entry.frameDeltaMs} ms
                        </span>
                      )}
                    </div>
                    <p className="text-gray-600 leading-relaxed">{entry.detail}</p>
                  </div>
                  <span className="text-[11px] text-gray-400 font-mono tabular-nums shrink-0">
                    {formatLogTime(entry.timestamp)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
