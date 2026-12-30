import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  Bot,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  FileText,
  Lock,
  LogOut,
  Mail,
  Phone,
  Power,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  UserMinus,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getPublicAppUrlInfo } from '../config/appUrl';
import { applyImageFallback, formatPKR } from '../data/catalog';
import {
  MAX_STRIKES,
  buildDirectTeamInviteUrl,
  buildTeamInviteActionUrl,
  createInviteToken,
  formatDutyWindow,
  formatSlaCountdown,
  isMemberOnDuty,
  type DutyAlarmLogEntry,
  type OrderAssignment,
  type SickReport,
  type TeamMember,
  type VoiceCallLog,
} from '../types/team';
import { SickReportForm } from './SickReportForm';
import type { VoiceCallTarget } from './VoiceCallModal';
import {
  INVITE_EMAIL_SUBJECT,
  buildGmailComposeUrl,
  buildInviteEmailBody,
  buildMailtoUrl,
  sendTeamInviteEmail,
  type TeamInviteEmailPayload,
} from '../utils/teamInviteEmail';

interface TeamBuildingPanelProps {
  isOwner: boolean;
  ownerEmail: string;
  currentTeamMate?: TeamMember | null;
  teamMembers: TeamMember[];
  assignments: OrderAssignment[];
  sickReports: SickReport[];
  staffShortageAiMode: boolean;
  ownerAiInstruction: string;
  callLogs: VoiceCallLog[];
  dutyAlarmLogs: DutyAlarmLogEntry[];
  dutyAlarmSoundEnabled: boolean;
  kickedEmails: string[];
  onToggleDutyAlarmSound: () => void;
  onAcknowledgeAlarms: () => void;
  onTriggerEmployeeAway: (memberId: string, reason: string) => void;
  onReturnEmployeeToDuty: (memberId: string) => void;
  onStrikeMember: (memberId: string) => void;
  onKickMember: (memberId: string) => void;
  onOpenOrderDetails: (assignment: OrderAssignment) => void;
  onToggleStaffShortageAi: () => void;
  onUpdateOwnerAiInstruction: (text: string) => void;
  onDeployAiToAllPending: () => void;
  onSendOrderQuestion: (assignmentId: string, question: string) => void;
  onStartVoiceCall: (target: VoiceCallTarget) => void;
  onAddMember: (member: Omit<TeamMember, 'id' | 'addedAt'>) => void;
  onMarkInviteSent?: (memberId: string) => void;
  onToggleMemberActive: (memberId: string) => void;
  onToggleAiCover: (memberId: string) => void;
  onAddSampleRoster: () => void;
  onSubmitSickReport: (report: Omit<SickReport, 'id' | 'status' | 'submittedAt'>) => void;
  onApproveSickReport: (reportId: string) => void;
  onDismissSickReport: (reportId: string) => void;
  onMarkOrderDone: (assignmentId: string) => void;
  onReassignOrder: (assignmentId: string, nextMemberId: string) => void;
  onNotify?: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

const ROLE_PRESETS = ['Order Handler', 'Pack & Dispatch', 'Delivery Coordinator', 'Support Lead'];

const QUICK_AI_COMMANDS = [
  'Team is short right now, handle incoming orders, customer replies, and confirmation calls.',
  'Cover all sick teammate shifts with warm Urdu & English updates inside the 5-minute SLA.',
  'Confirm COD & delivery addresses politely, and flag urgent address changes for the Owner.',
];

export function TeamBuildingPanel({
  isOwner,
  ownerEmail,
  currentTeamMate = null,
  teamMembers,
  assignments,
  sickReports,
  staffShortageAiMode,
  ownerAiInstruction,
  callLogs,
  dutyAlarmLogs,
  dutyAlarmSoundEnabled,
  kickedEmails,
  onToggleDutyAlarmSound,
  onAcknowledgeAlarms,
  onTriggerEmployeeAway,
  onReturnEmployeeToDuty,
  onStrikeMember,
  onKickMember,
  onOpenOrderDetails,
  onToggleStaffShortageAi,
  onUpdateOwnerAiInstruction,
  onDeployAiToAllPending,
  onSendOrderQuestion,
  onStartVoiceCall,
  onAddMember,
  onMarkInviteSent,
  onToggleMemberActive,
  onToggleAiCover,
  onAddSampleRoster,
  onSubmitSickReport,
  onApproveSickReport,
  onDismissSickReport,
  onMarkOrderDone,
  onReassignOrder,
  onNotify,
}: TeamBuildingPanelProps) {
  const [email, setEmail] = useState('');
  const [roleLabel, setRoleLabel] = useState('Order Handler');
  const [dutyStart, setDutyStart] = useState('09:00');
  const [dutyEnd, setDutyEnd] = useState('17:00');
  const [allDay, setAllDay] = useState(true);
  const [showOptionalShift, setShowOptionalShift] = useState(false);
  const [error, setError] = useState('');
  const [lastInviteLink, setLastInviteLink] = useState('');
  const [lastInvitedInfo, setLastInvitedInfo] = useState<{
    name: string;
    email: string;
    roleLabel: string;
    dutyText: string;
    inviteToken: string;
    url: string;
    acceptUrl: string;
    declineUrl: string;
    subject: string;
    bodyText: string;
    gmailUrl: string;
    mailtoUrl: string;
  } | null>(null);
  const [sendingEmailKey, setSendingEmailKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [chatDraftById, setChatDraftById] = useState<Record<string, string>>({});
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  function handleCopyInviteLink(
    memberOrEmail?: { email: string; inviteToken?: string } | string,
    key = 'primary'
  ) {
    // External platforms like Google AI Studio cannot be force-redirected by
    // third-party web apps due to browser security; zero-delay routing works
    // directly on the Big Bazaar live URL / invite link.
    const url = buildDirectTeamInviteUrl(memberOrEmail);
    setLastInviteLink(url);
    try {
      navigator.clipboard?.writeText(url);
    } catch {
      // Fallback gracefully
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
    onNotify?.(`Direct invite link copied: ${url}`, 'success');
  }

  // Dedicated Employee Duty View — auto-opened on Employee login / #team route
  if (!isOwner && currentTeamMate) {
    const nowDate = new Date(now);
    const onDuty = isMemberOnDuty(currentTeamMate, nowDate);
    const strikes = currentTeamMate.strikes || 0;
    const isAway = Boolean(currentTeamMate.steppedAway);
    const myOrders = assignments.filter(
      (a) =>
        a.assignedEmail &&
        a.assignedEmail.toLowerCase() === currentTeamMate.email.toLowerCase()
    );

    return (
      <div className="space-y-5" data-testid="employee-team-dashboard">
        {/* Employee Header Card */}
        <div className="bg-white rounded-2xl border-2 border-[#DC2626] overflow-hidden shadow-xs">
          <div className="px-5 py-4 bg-[#DC2626] text-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-black/25 mb-1">
                <span>EMPLOYEE</span>
                <span>·</span>
                <span>{currentTeamMate.roleLabel}</span>
              </div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold">
                Welcome, {currentTeamMate.name}
              </h2>
              <p className="text-xs text-red-100 mt-0.5">
                {currentTeamMate.email} · Duty Window:{' '}
                <strong className="text-white tabular-nums">
                  {formatDutyWindow(currentTeamMate)}
                </strong>
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span
                data-testid="employee-strike-badge"
                className={`px-3 py-1 rounded-full text-xs font-extrabold tabular-nums ${
                  strikes >= 2
                    ? 'bg-[#111827] text-white'
                    : strikes === 1
                    ? 'bg-amber-400 text-[#111827]'
                    : 'bg-white/20 text-white'
                }`}
              >
                Strikes: {strikes}/{MAX_STRIKES}
              </span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                  isAway
                    ? 'bg-amber-300 text-[#111827]'
                    : onDuty
                    ? 'bg-white text-[#DC2626]'
                    : 'bg-black/25 text-white'
                }`}
              >
                {isAway ? 'Stepped Away (Owner Alerted)' : onDuty ? 'On Duty Now' : 'Off Duty'}
              </span>
            </div>
          </div>

          <div className="p-4 flex flex-wrap items-center justify-between gap-3 bg-[#FAFAFA]">
            <p className="text-xs text-gray-600 max-w-xl">
              Stay active on this tab during your duty hours. Stepping away, switching tabs, or clicking <strong>Step Away</strong> alerts the Owner with a Duty Absence Alarm.
            </p>
            {isAway ? (
              <button
                type="button"
                data-testid="employee-return-duty-button"
                onClick={() => onReturnEmployeeToDuty(currentTeamMate.id)}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>I&apos;m Back On Duty</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="employee-step-away-button"
                onClick={() =>
                  onTriggerEmployeeAway(
                    currentTeamMate.id,
                    'Manual Step-Away / Leave pressed during shift'
                  )
                }
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#111827] hover:bg-gray-800 text-white text-xs font-bold cursor-pointer"
              >
                <BellRing className="w-4 h-4 text-amber-400" />
                <span>Step Away (Triggers Owner Alarm)</span>
              </button>
            )}
          </div>
        </div>

        {/* Employee Order Slips — Employee-ONLY Done Button */}
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#DC2626]" />
              <h3 className="font-display text-base font-bold text-gray-900">
                My Assigned Order Slips ({myOrders.length})
              </h3>
            </div>
            <span className="px-2 py-0.5 rounded bg-red-50 border border-red-200 text-[#DC2626] text-[10px] font-extrabold uppercase">
              Done: Employee ONLY
            </span>
          </div>

          {myOrders.length === 0 ? (
            <div className="p-6 text-center text-xs sm:text-sm text-gray-500">
              No orders assigned to your shift yet. New orders assigned to you will appear here with a 5-minute SLA timer and your Employee-only <strong>Done</strong> button.
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {myOrders.map((a) => {
                const rem = Math.max(0, a.deadlineAt - now);
                const status = a.status === 'active' && rem === 0 ? 'missed' : a.status;
                return (
                  <div key={a.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display text-sm font-bold text-gray-900 tabular-nums">
                          {a.orderNumber}
                        </span>
                        <span className="text-xs font-bold text-[#DC2626] tabular-nums">
                          {formatPKR(a.total)}
                        </span>
                        <span className="text-xs text-gray-500">
                          · {a.buyerName} · {a.itemCount} item{a.itemCount === 1 ? '' : 's'}
                        </span>
                        {status === 'active' && (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold font-mono tabular-nums">
                            {formatSlaCountdown(rem)}
                          </span>
                        )}
                        {status === 'completed' && (
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase">
                            Done
                          </span>
                        )}
                        {status === 'missed' && (
                          <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 text-[10px] font-bold uppercase">
                            Missed
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500">
                        Phone: <strong className="text-gray-800 tabular-nums">{a.buyerPhone || 'On file'}</strong>
                        {a.buyerCity ? ` · ${a.buyerCity}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenOrderDetails(a)}
                        className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 text-xs font-semibold cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open</span>
                      </button>
                      {status !== 'completed' && (
                        <button
                          type="button"
                          data-testid={`employee-order-done-${a.orderNumber}`}
                          onClick={() => onMarkOrderDone(a.id)}
                          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-extrabold cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Done</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sick / Leave Report File */}
        <SickReportForm
          teamMembers={teamMembers}
          defaultMember={currentTeamMate}
          defaultEmail={currentTeamMate.email}
          onSubmitReport={onSubmitSickReport}
        />
      </div>
    );
  }

  if (!isOwner) {
    return (
      <div
        data-testid="team-panel-restricted"
        className="bg-white rounded-2xl border border-gray-200 p-6 flex items-start gap-3.5"
      >
        <div className="w-11 h-11 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-display text-lg font-bold text-gray-900">
            Team Building — Owner &amp; Invited Employees Only
          </h3>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Only the verified Owner (<strong className="text-gray-900">{ownerEmail}</strong>) and invited <strong className="text-gray-900">EMPLOYEE</strong> emails can open Team Building.
          </p>
        </div>
      </div>
    );
  }

  function deriveNameFromEmail(cleanEmail: string): string {
    const localPart = cleanEmail.split('@')[0] || 'Teammate';
    const cleaned = localPart.replace(/[._-]+/g, ' ').trim();
    if (!cleaned) return 'Teammate';
    return cleaned
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid teammate email address.');
      return;
    }
    if (cleanEmail === ownerEmail.trim().toLowerCase()) {
      setError('Owner email already has full authority. Enter a teammate email instead.');
      return;
    }
    const existing = teamMembers.find((m) => m.email.toLowerCase() === cleanEmail);
    if (existing && existing.inviteStatus !== 'declined') {
      setError('This email is already in your team roster.');
      return;
    }

    const derivedName = existing?.name || deriveNameFromEmail(cleanEmail);
    const inviteToken = createInviteToken(cleanEmail);
    const cleanRole = roleLabel.trim() || 'Order Handler';
    const dutyText = allDay ? '24 Hours (All Day)' : `${dutyStart} – ${dutyEnd}`;

    onAddMember({
      name: derivedName,
      email: cleanEmail,
      roleLabel: cleanRole,
      dutyStart,
      dutyEnd,
      allDay,
      active: true,
      aiCoverActive: false,
      inviteToken,
      inviteStatus: 'pending',
    });

    const inviteUrl = buildDirectTeamInviteUrl({ email: cleanEmail, inviteToken });
    const acceptUrl = buildTeamInviteActionUrl({ email: cleanEmail, inviteToken }, 'accept');
    const declineUrl = buildTeamInviteActionUrl({ email: cleanEmail, inviteToken }, 'decline');
    const subject = INVITE_EMAIL_SUBJECT;
    const basePayload: TeamInviteEmailPayload = {
      toEmail: cleanEmail,
      toName: derivedName,
      ownerEmail,
      roleLabel: cleanRole,
      dutyWindow: dutyText,
      inviteToken,
      inviteUrl,
      acceptUrl,
      declineUrl,
      subject,
    };
    const bodyText = buildInviteEmailBody(basePayload);
    const emailPayload: TeamInviteEmailPayload = {
      ...basePayload,
      bodyText,
    };
    const gmailUrl = buildGmailComposeUrl(emailPayload);
    const mailtoUrl = buildMailtoUrl(emailPayload);

    if (!inviteToken.trim() || !inviteUrl.trim() || !bodyText.trim() || !gmailUrl) {
      setError('Could not generate a complete invite message. Please double-check the email and retry.');
      return;
    }

    setLastInviteLink(inviteUrl);
    setLastInvitedInfo({
      name: derivedName,
      email: cleanEmail,
      roleLabel: cleanRole,
      dutyText,
      inviteToken,
      url: inviteUrl,
      acceptUrl,
      declineUrl,
      subject,
      bodyText,
      gmailUrl,
      mailtoUrl,
    });
    setEmail('');
    setError('');
    // Trigger email adapter hook right away (Gmail compose fallback stays ready)
    void sendTeamInviteEmail(emailPayload).then((result) => {
      if (result.mode === 'provider' && result.ok) {
        onNotify?.(`Invite email sent automatically to ${cleanEmail}!`, 'success');
      } else if (!result.ok && result.error) {
        onNotify?.(result.error, 'info');
      }
    });
  }

  function buildMemberEmailPayload(member: TeamMember): TeamInviteEmailPayload {
    const token = member.inviteToken || '';
    const ref = { email: member.email, inviteToken: token || undefined };
    return {
      toEmail: member.email,
      toName: member.name,
      ownerEmail,
      roleLabel: member.roleLabel,
      dutyWindow: formatDutyWindow(member),
      inviteToken: token || 'roster-direct',
      inviteUrl: buildDirectTeamInviteUrl(ref),
      acceptUrl: buildTeamInviteActionUrl(ref, 'accept'),
      declineUrl: buildTeamInviteActionUrl(ref, 'decline'),
    };
  }

  async function handleSendAutomatedInvite(
    payload: TeamInviteEmailPayload,
    memberId?: string,
    key = 'primary'
  ) {
    setSendingEmailKey(key);
    try {
      const result = await sendTeamInviteEmail(payload);
      if (memberId) {
        onMarkInviteSent?.(memberId);
      }
      if (result.mode === 'provider' && result.ok) {
        onNotify?.(`Automated invite email sent to ${payload.toEmail}!`, 'success');
      } else if (result.error) {
        onNotify?.(result.error, 'info');
      } else {
        onNotify?.(
          `Gmail invite compose ready for ${payload.toEmail} (Yes / No).`,
          'info'
        );
      }
    } finally {
      setSendingEmailKey((prev) => (prev === key ? null : prev));
    }
  }

  const nowDate = new Date(now);
  const onDutyCount = teamMembers.filter((m) => isMemberOnDuty(m, nowDate)).length;
  const aiCoverCount = teamMembers.filter((m) => m.aiCoverActive).length;
  const activeSlaCount = assignments.filter((a) => a.status === 'active').length;
  const pendingReportsCount = sickReports.filter((r) => r.status === 'pending').length;
  const unackedAlarmsCount = dutyAlarmLogs.filter((l) => !l.acknowledged).length;

  return (
    <div className="space-y-5" data-testid="team-building-panel">
      {/* Owner-Only Duty Absence Alarm & Incident Log */}
      <div
        data-testid="duty-alarm-panel"
        className={`rounded-2xl border-2 overflow-hidden shadow-xs ${
          unackedAlarmsCount > 0
            ? 'bg-red-50 border-[#DC2626]'
            : 'bg-white border-gray-200'
        }`}
      >
        <div className="px-5 py-3.5 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2 bg-white">
          <div className="flex items-center gap-2">
            <BellRing
              className={`w-4 h-4 ${
                unackedAlarmsCount > 0 ? 'text-[#DC2626] animate-pulse' : 'text-gray-600'
              }`}
            />
            <h3 className="font-display text-sm sm:text-base font-extrabold text-gray-900">
              Duty Absence / Idle Alarm ({dutyAlarmLogs.length})
            </h3>
            {unackedAlarmsCount > 0 && (
              <span className="px-2 py-0.5 rounded bg-[#DC2626] text-white text-[10px] font-extrabold uppercase">
                {unackedAlarmsCount} Active Alert{unackedAlarmsCount === 1 ? '' : 's'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onToggleDutyAlarmSound}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              {dutyAlarmSoundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-[#DC2626]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-gray-400" />
              )}
              <span>Alarm Audio {dutyAlarmSoundEnabled ? 'ON' : 'OFF'}</span>
            </button>
            {unackedAlarmsCount > 0 && (
              <button
                type="button"
                onClick={onAcknowledgeAlarms}
                className="h-8 px-3 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-xs font-bold cursor-pointer"
              >
                Acknowledge All
              </button>
            )}
          </div>
        </div>
        {dutyAlarmLogs.length === 0 ? (
          <div className="px-5 py-3 text-xs text-gray-500">
            Monitors on-duty employee presence (<code className="text-gray-700">visibilityState</code>, window blur, or manual Step Away). Any brief absence logs a timestamped alert here.
          </div>
        ) : (
          <div className="divide-y divide-red-100 max-h-44 overflow-y-auto">
            {dutyAlarmLogs.slice(0, 8).map((log) => (
              <div key={log.id} className="px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-[#991B1B]">{log.memberName}</span>
                  <span className="text-gray-500 ml-1">({log.memberEmail})</span>
                  <p className="text-gray-700">{log.reason}</p>
                </div>
                <span className="text-[11px] text-gray-500 tabular-nums shrink-0">
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Owner-Only Staff Shortage / AI Backup Command */}
      <div
        data-testid="staff-shortage-ai-control"
        className={`rounded-2xl border-2 overflow-hidden shadow-xs ${
          staffShortageAiMode
            ? 'bg-gradient-to-br from-[#991B1B] via-[#B91C1C] to-[#7F1D1D] border-[#DC2626] text-white'
            : 'bg-white border-red-200 text-gray-900'
        }`}
      >
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider flex-wrap">
                <Bot className="w-4 h-4 shrink-0" />
                <span>Baba AI (بابا) — Staff Shortage Control</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold leading-none ${
                    staffShortageAiMode
                      ? 'bg-white text-[#DC2626]'
                      : 'bg-[#DC2626] text-white'
                  }`}
                >
                  OWNER ONLY
                </span>
              </div>
              <p
                className={`text-xs leading-relaxed ${
                  staffShortageAiMode ? 'text-red-100' : 'text-gray-600'
                }`}
              >
                When enabled (or when no Employee is online), <strong>Baba AI (بابا)</strong> automatically handles unassigned orders with <strong>Owner-voiced outgoing customer fallback calls</strong> and a <strong>10-minute paced reply queue</strong>.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={staffShortageAiMode}
              data-testid="staff-shortage-toggle"
              onClick={onToggleStaffShortageAi}
              className={`inline-flex items-center gap-2 h-10 px-4 rounded-xl text-xs font-extrabold transition-colors cursor-pointer shrink-0 border ${
                staffShortageAiMode
                  ? 'bg-white text-[#DC2626] border-white hover:bg-red-50'
                  : 'bg-[#DC2626] text-white border-[#DC2626] hover:bg-[#B91C1C]'
              }`}
            >
              <Power className="w-4 h-4" />
              <span>
                {staffShortageAiMode ? 'Staff Shortage Mode: ON' : 'Staff Shortage Mode: OFF'}
              </span>
            </button>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="owner-ai-instruction"
              className={`text-xs font-bold block ${
                staffShortageAiMode ? 'text-white' : 'text-gray-800'
              }`}
            >
              Owner Instruction / Command for Baba AI (بابا)
            </label>
            <textarea
              id="owner-ai-instruction"
              data-testid="owner-ai-instruction-input"
              rows={2}
              value={ownerAiInstruction}
              onChange={(e) => onUpdateOwnerAiInstruction(e.target.value)}
              placeholder='e.g., "Team is short right now, handle incoming orders, customer replies, and confirmation calls."'
              className={`w-full rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:outline-none resize-none border ${
                staffShortageAiMode
                  ? 'bg-white/95 text-gray-900 border-white/60 placeholder:text-gray-500'
                  : 'bg-[#FAFAFA] text-gray-900 border-gray-300 focus:bg-white focus:border-[#DC2626]'
              }`}
            />
            <div className="flex flex-wrap gap-1.5">
              {QUICK_AI_COMMANDS.map((cmd, idx) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => onUpdateOwnerAiInstruction(cmd)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border transition-colors ${
                    staffShortageAiMode
                      ? 'bg-white/15 hover:bg-white/25 border-white/30 text-white'
                      : 'bg-red-50 hover:bg-red-100 border-red-200 text-[#DC2626]'
                  }`}
                >
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>Preset {idx + 1}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              data-testid="deploy-ai-pending-button"
              onClick={onDeployAiToAllPending}
              className={`inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-bold cursor-pointer ${
                staffShortageAiMode
                  ? 'bg-amber-400 hover:bg-amber-300 text-[#111827]'
                  : 'bg-[#111827] hover:bg-gray-800 text-white'
              }`}
            >
              <Bot className="w-4 h-4" />
              <span>Deploy AI to Pending Orders</span>
            </button>

            <button
              type="button"
              data-testid="owner-test-voice-call-button"
              onClick={() =>
                onStartVoiceCall({
                  orderId: assignments[0]?.orderId ?? null,
                  orderNumber: assignments[0]?.orderNumber || 'BB-LIVE-CARE',
                  customerName: assignments[0]?.buyerName || 'Valued Customer',
                  customerPhone: assignments[0]?.buyerPhone || '0300-0000000',
                  shippingCity: assignments[0]?.buyerCity || 'Lahore',
                  shippingAddress: assignments[0]?.buyerAddress || 'Main Boulevard',
                  totalPkr: assignments[0]?.total,
                  ownerInstruction: ownerAiInstruction,
                  orderMessagesSnapshot: assignments[0]?.aiReplies,
                })
              }
              className={`inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-bold cursor-pointer border ${
                staffShortageAiMode
                  ? 'bg-white/15 hover:bg-white/25 border-white/40 text-white'
                  : 'bg-red-50 hover:bg-red-100 border-red-200 text-[#DC2626]'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call Customer / AI Voice Call</span>
            </button>

            <span
              className={`text-[11px] font-medium ${
                staffShortageAiMode ? 'text-red-100' : 'text-gray-500'
              }`}
            >
              In-app browser voice simulation (no PSTN telecom charges)
            </span>
          </div>
        </div>
      </div>

      {/* Header Summary + Add Teammate Form */}
      <div className="bg-white rounded-2xl border-2 border-[#DC2626]/25 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-gray-100">
          <div className="space-y-0.5 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#DC2626] flex-wrap">
              <Crown className="w-3.5 h-3.5" />
              <span>Owner-Only Team Building</span>
              <span className="px-1.5 py-0.5 rounded bg-[#DC2626] text-white text-[9px] font-bold leading-none">
                {ownerEmail}
              </span>
            </div>
            <p className="text-xs text-gray-600">
              Assign teammates by email and duty shift. Approve sick/leave Report Files (<span dir="rtl">رپورٹ فائل</span>) with <strong>OK</strong> to activate <strong>Baba AI (بابا)</strong> (5-minute auto-dispatch).
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold tabular-nums shrink-0 flex-wrap">
            <span className="px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-[#DC2626]">
              {onDutyCount} On Duty
            </span>
            {aiCoverCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DC2626] text-white">
                <Bot className="w-3.5 h-3.5" />
                {aiCoverCount} AI Cover
              </span>
            )}
            <span className="px-2.5 py-1 rounded-lg bg-gray-100 border border-gray-200 text-gray-800">
              {activeSlaCount} Active SLA
            </span>
            {pendingReportsCount > 0 && (
              <span className="px-2.5 py-1 rounded-lg bg-amber-100 border border-amber-300 text-amber-900">
                {pendingReportsCount} Pending Report
              </span>
            )}
          </div>
        </div>

        {/* Email-Only Team Invite Form (NO phone field, NO code entry required) */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5">
            <div className="flex-1 space-y-1">
              <label htmlFor="tm-email" className="text-xs font-semibold text-gray-700 block">
                Teammate Email (Email Only)
              </label>
              <input
                id="tm-email"
                data-testid="team-email-input"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="teammate@gmail.com"
                className="w-full h-10 px-3.5 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              data-testid="team-invite-button"
              className="h-10 px-6 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-xs"
            >
              <UserPlus className="w-4 h-4" />
              <span>Invite</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-gray-500">
              Only email is required — no phone number or verification code needed. Recipient receives <strong>Yes</strong> / <strong>No</strong> in Gmail to join as <strong>EMPLOYEE</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowOptionalShift((v) => !v)}
              className="text-[11px] font-bold text-[#DC2626] hover:underline cursor-pointer"
            >
              {showOptionalShift ? 'Hide role & shift' : 'Optional: Role & shift'}
            </button>
          </div>

          {showOptionalShift && (
            <div className="rounded-xl bg-[#FAFAFA] border border-gray-200 p-3 flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-2">
                <label htmlFor="tm-role" className="font-semibold text-gray-700">
                  Role:
                </label>
                <select
                  id="tm-role"
                  value={roleLabel}
                  onChange={(e) => setRoleLabel(e.target.value)}
                  className="h-8 px-2.5 rounded-md border border-gray-300 bg-white text-xs font-semibold focus:border-[#DC2626] focus:outline-none"
                >
                  {ROLE_PRESETS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <label className="inline-flex items-center gap-1.5 font-semibold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allDay}
                  onChange={(e) => setAllDay(e.target.checked)}
                  className="w-3.5 h-3.5 accent-[#DC2626]"
                />
                <span>24-Hour Shift</span>
              </label>
              {!allDay && (
                <div className="flex items-center gap-1.5">
                  <input
                    type="time"
                    aria-label="Duty start time"
                    value={dutyStart}
                    onChange={(e) => setDutyStart(e.target.value)}
                    className="h-8 px-2 rounded-md border border-gray-300 bg-white text-xs font-semibold tabular-nums"
                  />
                  <span className="text-gray-400">to</span>
                  <input
                    type="time"
                    aria-label="Duty end time"
                    value={dutyEnd}
                    onChange={(e) => setDutyEnd(e.target.value)}
                    className="h-8 px-2 rounded-md border border-gray-300 bg-white text-xs font-semibold tabular-nums"
                  />
                </div>
              )}
            </div>
          )}

          {error && (
            <p className="text-xs font-semibold text-[#DC2626]">{error}</p>
          )}

          <div className="rounded-xl bg-red-50/70 border border-red-200 px-3.5 py-3 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <span className="font-bold text-red-900 flex items-center gap-1.5 flex-wrap">
                  <span>
                    {lastInvitedInfo
                      ? `Gmail Invite Ready — ${lastInvitedInfo.email}`
                      : 'Direct Team Building Invite Link'}
                  </span>
                  <code className="text-[11px] text-[#DC2626] font-mono bg-white/80 px-1.5 py-0.5 rounded border border-red-200">
                    /?invite_email=...&amp;role=employee
                  </code>
                </span>
                {lastInvitedInfo && (
                  <span className="text-[11px] text-red-800 block mt-0.5">
                    Includes clickable <strong>Yes</strong> (opens <strong>Accept Invite &amp; Install Big Bazaar</strong> -&gt; <strong>EMPLOYEE</strong>) &amp; <strong>No</strong> (keeps <strong>PEOPLE PERSON</strong>) options.
                  </span>
                )}
                <span
                  data-testid="direct-invite-url-preview"
                  className="text-[11px] text-gray-700 font-mono break-all block mt-1 bg-white/80 border border-red-100 rounded-md px-2 py-1"
                >
                  {lastInvitedInfo?.url || lastInviteLink || buildDirectTeamInviteUrl()}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {lastInvitedInfo && (
                  <>
                    <a
                      href={lastInvitedInfo.gmailUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="send-invite-gmail-button"
                      onClick={() => {
                        const matchedMember = teamMembers.find(
                          (tm) => tm.email.toLowerCase() === lastInvitedInfo.email
                        );
                        void handleSendAutomatedInvite(
                          {
                            toEmail: lastInvitedInfo.email,
                            toName: lastInvitedInfo.name,
                            ownerEmail,
                            roleLabel: lastInvitedInfo.roleLabel,
                            dutyWindow: lastInvitedInfo.dutyText,
                            inviteToken: lastInvitedInfo.inviteToken,
                            inviteUrl: lastInvitedInfo.url,
                            acceptUrl: lastInvitedInfo.acceptUrl,
                            declineUrl: lastInvitedInfo.declineUrl,
                            subject: lastInvitedInfo.subject,
                            bodyText: lastInvitedInfo.bodyText,
                          },
                          matchedMember?.id,
                          'primary'
                        );
                      }}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-extrabold cursor-pointer shadow-xs"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>
                        {sendingEmailKey === 'primary'
                          ? 'Preparing...'
                          : 'Send via Gmail'}
                      </span>
                    </a>
                    <a
                      href={lastInvitedInfo.mailtoUrl}
                      data-testid="send-invite-mailto-button"
                      onClick={() => {
                        const matchedMember = teamMembers.find(
                          (tm) => tm.email.toLowerCase() === lastInvitedInfo.email
                        );
                        if (matchedMember) onMarkInviteSent?.(matchedMember.id);
                      }}
                      className="inline-flex items-center gap-1 h-9 px-3 rounded-lg bg-white border border-red-200 hover:bg-red-50 text-[#991B1B] text-xs font-bold cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Email App</span>
                    </a>
                  </>
                )}
                <button
                  type="button"
                  data-testid="copy-team-invite-link-button"
                  onClick={() =>
                    handleCopyInviteLink(
                      lastInvitedInfo
                        ? {
                            email: lastInvitedInfo.email,
                            inviteToken: lastInvitedInfo.inviteToken,
                          }
                        : undefined,
                      'primary'
                    )
                  }
                  className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-bold shrink-0 cursor-pointer ${
                    lastInvitedInfo
                      ? 'bg-[#111827] hover:bg-gray-800 text-white'
                      : 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                  }`}
                >
                  {copiedKey === 'primary' ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Invite Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            {lastInvitedInfo && (
              <div
                data-testid="invite-email-preview"
                className="rounded-lg bg-white border border-red-200 p-2.5 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#991B1B]">
                    Subject: <span className="text-gray-900 font-semibold">{lastInvitedInfo.subject}</span>
                  </span>
                  <button
                    type="button"
                    data-testid="copy-invite-body-button"
                    onClick={() => {
                      const fullMsg = `Subject: ${lastInvitedInfo.subject}\n\n${lastInvitedInfo.bodyText}`;
                      try {
                        navigator.clipboard?.writeText(fullMsg);
                      } catch {
                        // Fallback silently
                      }
                      setCopiedKey('email-body');
                      window.setTimeout(() => {
                        setCopiedKey((prev) => (prev === 'email-body' ? null : prev));
                      }, 2000);
                      onNotify?.('Full invite email copied to clipboard!', 'success');
                    }}
                    className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-gray-200 bg-[#FAFAFA] hover:bg-gray-100 text-[11px] font-bold text-gray-800 cursor-pointer"
                  >
                    {copiedKey === 'email-body' ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Copied Email</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Full Email</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="text-[11px] leading-relaxed text-gray-700 whitespace-pre-wrap font-sans max-h-36 overflow-y-auto bg-[#FAFAFA] border border-gray-100 rounded p-2">
                  {lastInvitedInfo.bodyText}
                </pre>
              </div>
            )}
            {(() => {
              const urlInfo = getPublicAppUrlInfo();
              return (
                <p className="text-[11px] text-gray-600 leading-snug">
                  <strong>Direct App URL:</strong>{' '}
                  <code className="font-mono text-[10px] bg-white px-1 rounded border border-gray-200">
                    {urlInfo.url}
                  </code>{' '}
                  (never links to Google AI Studio).{' '}
                  {urlInfo.isAiStudioBlocked ? (
                    <span className="text-[#991B1B] font-semibold">
                      Set <code className="font-mono text-[10px] bg-white px-1 rounded border border-red-200">VITE_PUBLIC_APP_URL</code> to your live Vercel/Netlify/custom URL before inviting real teammates.
                    </span>
                  ) : (
                    <>
                      Override with{' '}
                      <code className="font-mono text-[10px] bg-white px-1 rounded border border-gray-200">
                        VITE_PUBLIC_APP_URL
                      </code>{' '}
                      when deploying to a custom domain.
                    </>
                  )}{' '}
                  For automated email &amp; cross-device sync, configure{' '}
                  <code className="font-mono text-[10px] bg-white px-1 rounded border border-gray-200">
                    VITE_INVITE_EMAIL_ENDPOINT
                  </code>{' '}
                  and{' '}
                  <code className="font-mono text-[10px] bg-white px-1 rounded border border-gray-200">
                    VITE_TEAM_INVITE_API_BASE
                  </code>
                  .
                </p>
              );
            })()}
          </div>
        </form>
      </div>

      {/* Team Roster */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#DC2626]" />
            <h3 className="font-display text-base font-bold text-gray-900">
              Team Roster ({teamMembers.length})
            </h3>
          </div>
          {teamMembers.length === 0 && (
            <button
              type="button"
              onClick={onAddSampleRoster}
              className="text-xs font-bold text-[#DC2626] hover:underline cursor-pointer"
            >
              Quick-add Azan, Ali & Abbas shifts
            </button>
          )}
        </div>

        {teamMembers.length === 0 ? (
          <div className="p-6 text-center text-xs sm:text-sm text-gray-500">
            No teammates assigned yet. Add emails above (e.g., Azan, Ali, Abbas) to route orders with 5-minute duty timers.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {teamMembers.map((m) => {
              const onDuty = isMemberOnDuty(m, nowDate);
              const memberEmailPayload = buildMemberEmailPayload(m);
              const memberGmailUrl = buildGmailComposeUrl(memberEmailPayload);
              const isJoined = m.inviteStatus === 'joined';
              const isDeclined = m.inviteStatus === 'declined';
              return (
                <div
                  key={m.id}
                  data-testid={`team-member-${m.email}`}
                  className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-gray-900">{m.name}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-gray-100 text-gray-700">
                        {m.roleLabel}
                      </span>
                      <span
                        data-testid={`member-invite-status-${m.email}`}
                        className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                          isJoined
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : isDeclined
                            ? 'bg-gray-200 text-gray-700 border border-gray-300'
                            : m.inviteSentAt
                            ? 'bg-red-50 text-[#DC2626] border border-red-200'
                            : 'bg-amber-50 text-amber-900 border border-amber-200'
                        }`}
                      >
                        {isJoined ? (
                          <>
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            Joined
                          </>
                        ) : isDeclined ? (
                          <>
                            <X className="w-2.5 h-2.5" />
                            Declined
                          </>
                        ) : m.inviteSentAt ? (
                          <>
                            <Mail className="w-2.5 h-2.5" />
                            Invite Sent
                          </>
                        ) : (
                          'Pending Invite'
                        )}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                          onDuty
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {!m.active ? 'Paused' : onDuty ? 'On Duty Now' : 'Off Duty'}
                      </span>
                      {m.aiCoverActive && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#DC2626] text-white">
                          <Bot className="w-3 h-3" />
                          AI Cover Active
                        </span>
                      )}
                      {m.steppedAway && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-400 text-[#111827]">
                          <BellRing className="w-3 h-3" />
                          Stepped Away
                        </span>
                      )}
                      <span
                        data-testid={`member-strikes-${m.email}`}
                        className={`text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded tabular-nums ${
                          (m.strikes || 0) >= MAX_STRIKES
                            ? 'bg-[#111827] text-white'
                            : (m.strikes || 0) > 0
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        Strikes {m.strikes || 0}/{MAX_STRIKES}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5 break-all">
                      {m.email} · Duty:{' '}
                      <strong className="text-gray-700 tabular-nums">
                        {formatDutyWindow(m)}
                      </strong>
                      {isJoined && m.joinedAt && (
                        <span className="text-emerald-700 font-semibold">
                          {' '}· Joined {new Date(m.joinedAt).toLocaleDateString()}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                    <a
                      href={memberGmailUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid={`gmail-invite-${m.email}`}
                      onClick={() => {
                        void handleSendAutomatedInvite(memberEmailPayload, m.id, `gmail_${m.id}`);
                      }}
                      title="Send invite via Gmail"
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer bg-[#DC2626] hover:bg-[#B91C1C] text-white"
                    >
                      <Mail className="w-3 h-3" />
                      {isJoined ? 'Resend Gmail' : 'Gmail'}
                    </a>
                    <button
                      type="button"
                      data-testid={`strike-member-${m.email}`}
                      onClick={() => onStrikeMember(m.id)}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer border bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100"
                    >
                      <ShieldAlert className="w-3 h-3" />
                      Strike ({m.strikes || 0}/{MAX_STRIKES})
                    </button>
                    <button
                      type="button"
                      data-testid={`test-away-${m.email}`}
                      onClick={() =>
                        m.steppedAway
                          ? onReturnEmployeeToDuty(m.id)
                          : onTriggerEmployeeAway(
                              m.id,
                              `Owner detected ${m.name} away during active shift`
                            )
                      }
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer border bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                    >
                      <BellRing className="w-3 h-3 text-[#DC2626]" />
                      {m.steppedAway ? 'Mark Back' : 'Away Alarm'}
                    </button>
                    <button
                      type="button"
                      data-testid={`copy-invite-${m.email}`}
                      onClick={() => handleCopyInviteLink(m, m.id)}
                      title="Copy direct zero-delay invite link"
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer border bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                    >
                      {copiedKey === m.id ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Invite</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleAiCover(m.id)}
                      className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer border ${
                        m.aiCoverActive
                          ? 'bg-red-50 text-[#DC2626] border-red-200 hover:bg-red-100'
                          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <Bot className="w-3 h-3" />
                      {m.aiCoverActive ? 'AI Cover ON' : 'AI Cover OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleMemberActive(m.id)}
                      className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                        m.active
                          ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200'
                      }`}
                    >
                      <Power className="w-3 h-3" />
                      {m.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      data-testid={`kick-member-${m.email}`}
                      onClick={() => onKickMember(m.id)}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-[#111827] hover:bg-[#DC2626] text-white text-[11px] font-extrabold cursor-pointer transition-colors"
                    >
                      <UserMinus className="w-3 h-3" />
                      Kick
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {kickedEmails.length > 0 && (
          <div className="px-5 py-2.5 bg-gray-50 border-t border-gray-200 text-[11px] text-gray-600 flex flex-wrap items-center gap-1.5">
            <LogOut className="w-3 h-3 text-[#DC2626]" />
            <span className="font-bold text-gray-800">Recently Kicked:</span>
            <span>{kickedEmails.slice(0, 6).join(', ')}</span>
          </div>
        )}
      </div>

      {/* Owner Inbox: Submitted Report Files (Approve OK -> AI Assistant Takeover) */}
      <div
        data-testid="owner-report-inbox"
        className="bg-white rounded-2xl border-2 border-red-200 overflow-hidden"
      >
        <div className="px-5 py-3.5 bg-red-50 border-b border-red-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#DC2626]" />
            <h3 className="font-display text-base font-bold text-gray-900">
              Owner Report File Inbox ({sickReports.length})
            </h3>
            <span dir="rtl" className="text-sm font-bold text-[#DC2626]">
              رپورٹ فائل
            </span>
          </div>
          <span className="text-[11px] font-semibold text-red-900">
            Click OK to approve & activate Baba AI (بابا) 5-min cover
          </span>
        </div>

        {sickReports.length === 0 ? (
          <div className="p-6 text-center text-xs sm:text-sm text-gray-500">
            No teammate Sick / Leave Report Files submitted yet. Use the form below to test a report.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {sickReports.map((r) => (
              <div
                key={r.id}
                data-testid={`report-row-${r.email}`}
                className="p-5 flex flex-col md:flex-row gap-4 justify-between"
              >
                <div className="flex gap-3.5 min-w-0 flex-1">
                  {r.photoDataUrl && (
                    <img
                      src={r.photoDataUrl}
                      alt={`${r.name} report proof`}
                      onError={applyImageFallback}
                      className="w-20 h-20 rounded-xl object-cover border border-gray-200 shrink-0"
                    />
                  )}
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-gray-900">{r.name}</span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                          r.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : r.status === 'dismissed'
                            ? 'bg-gray-100 text-gray-600'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {r.status === 'approved'
                          ? 'Approved · AI Cover Active'
                          : r.status === 'dismissed'
                          ? 'Dismissed'
                          : 'Pending Owner OK'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 break-all">
                      {r.email} · Phone: <strong className="text-gray-800">{r.phone}</strong> · Address: <strong className="text-gray-800">{r.address}</strong>
                    </p>
                    <p className="text-xs text-gray-600">
                      Duty Time: <strong className="text-[#DC2626] tabular-nums">{r.dutyTime}</strong>
                    </p>
                    <div className="rounded-lg bg-[#FAFAFA] border border-gray-200 px-3 py-2 mt-1.5">
                      <span
                        dir="rtl"
                        className="text-[11px] font-bold text-[#DC2626] block mb-0.5"
                      >
                        کیا مسئلہ ہے؟
                      </span>
                      <p dir="auto" className="text-xs sm:text-sm text-gray-800 whitespace-pre-line">
                        {r.issueText}
                      </p>
                    </div>
                  </div>
                </div>

                {r.status === 'pending' && (
                  <div className="flex md:flex-col items-center md:items-end justify-end gap-2 shrink-0">
                    <button
                      type="button"
                      data-testid={`approve-report-${r.email}`}
                      onClick={() => onApproveSickReport(r.id)}
                      className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      <Bot className="w-4 h-4" />
                      <span>OK — Activate AI Cover</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDismissSickReport(r.id)}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Dismiss</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live 5-Minute Order SLA Queue (with Live AI Reply Log) */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#DC2626]" />
            <h3 className="font-display text-base font-bold text-gray-900">
              5-Minute Order SLA Queue ({assignments.length})
            </h3>
          </div>
          <span className="text-[11px] text-gray-500">
            Baba AI (بابا) auto-replies in Urdu & English
          </span>
        </div>

        {assignments.length === 0 ? (
          <div className="p-6 text-center text-xs sm:text-sm text-gray-500">
            Orders placed at checkout will appear here immediately with live 5-minute timers and AI replies when covering a shift.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {assignments.map((a) => {
              const remainingMs = Math.max(0, a.deadlineAt - now);
              const status =
                a.status === 'active' && remainingMs === 0 ? 'missed' : a.status;
              return (
                <div
                  key={a.id}
                  data-testid={`sla-row-${a.orderNumber}`}
                  className="px-5 py-4 space-y-3"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display text-sm font-bold text-gray-900 tabular-nums">
                          {a.orderNumber}
                        </span>
                        <span className="text-xs font-semibold text-[#DC2626] tabular-nums">
                          {formatPKR(a.total)}
                        </span>
                        <span className="text-xs text-gray-500">
                          · {a.itemCount} item{a.itemCount === 1 ? '' : 's'} · Buyer: {a.buyerName}
                        </span>
                        {a.handledByAI && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#DC2626] text-white text-[10px] font-bold uppercase tracking-wider">
                            <Bot className="w-3 h-3" />
                            AI Assistant Covering
                          </span>
                        )}
                        {status === 'active' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold uppercase tracking-wider tabular-nums">
                            <Clock className="w-3 h-3" />
                            Active · {formatSlaCountdown(remainingMs)}
                          </span>
                        )}
                        {status === 'completed' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase tracking-wider">
                            <CheckCircle2 className="w-3 h-3" />
                            {a.handledByAI ? 'AI Dispatched On Time' : 'Completed On Time'}
                          </span>
                        )}
                        {status === 'missed' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-100 text-red-800 text-[10px] font-bold uppercase tracking-wider">
                            <AlertTriangle className="w-3 h-3" />
                            Missed / Escalated
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-600">
                        Assigned to: <strong className="text-gray-900">{a.assignedName}</strong>{' '}
                        <span className="text-gray-500">({a.assignedRole})</span>
                        {a.assignedEmail && (
                          <span className="text-gray-400"> · {a.assignedEmail}</span>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenOrderDetails(a)}
                        className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 text-xs font-semibold cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open
                      </button>

                      <button
                        type="button"
                        data-testid={`call-sla-${a.orderNumber}`}
                        onClick={() =>
                          onStartVoiceCall({
                            orderId: a.orderId,
                            orderNumber: a.orderNumber,
                            customerName: a.buyerName,
                            customerPhone: a.buyerPhone || '0300-0000000',
                            shippingCity: a.buyerCity,
                            shippingAddress: a.buyerAddress,
                            totalPkr: a.total,
                            ownerInstruction: ownerAiInstruction,
                            orderMessagesSnapshot: a.aiReplies,
                          })
                        }
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-[#DC2626] text-xs font-semibold cursor-pointer"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        AI Voice Call
                      </button>

                      {status !== 'completed' && (
                        <span className="text-[10px] font-semibold text-gray-500 px-2 py-1 rounded bg-gray-100">
                          Done: Employee ONLY
                        </span>
                      )}

                      {status !== 'completed' && teamMembers.some((m) => m.active) && (
                        <label className="inline-flex items-center gap-1.5 text-xs text-gray-600">
                          <RefreshCw className="w-3 h-3" />
                          <select
                            aria-label={`Reassign order ${a.orderNumber}`}
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value) {
                                onReassignOrder(a.id, e.target.value);
                                e.target.value = '';
                              }
                            }}
                            className="h-8 px-2 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-gray-800 cursor-pointer"
                          >
                            <option value="">Reassign…</option>
                            {teamMembers
                              .filter((m) => m.active)
                              .map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.name} ({m.aiCoverActive ? 'AI Cover' : isMemberOnDuty(m, nowDate) ? 'On Duty' : 'Off Duty'})
                                </option>
                              ))}
                          </select>
                        </label>
                      )}
                    </div>
                  </div>

                  {/* Live AI Assistant Urdu / English Reply Log + 3-Step Progression */}
                  {a.aiReplies && a.aiReplies.length > 0 && (
                    <div className="rounded-xl bg-red-50/50 border border-red-200 p-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#DC2626]">
                          <Bot className="w-3.5 h-3.5" />
                          Baba AI (بابا) — Human-Like Chat Log
                        </span>
                        <div className="flex items-center gap-1.5 text-[10px] font-bold flex-wrap">
                          {(
                            [
                              { key: 'received', label: 'Order Received' },
                              { key: 'verifying', label: 'AI Verifying' },
                              { key: 'dispatched', label: 'Dispatched On Time' },
                            ] as const
                          ).map((step, idx) => {
                            const orderStages = ['received', 'verifying', 'dispatched'];
                            const curIdx = a.aiStage ? orderStages.indexOf(a.aiStage) : 0;
                            const done = idx <= curIdx;
                            return (
                              <span
                                key={step.key}
                                className={`px-2 py-0.5 rounded leading-tight ${
                                  done
                                    ? 'bg-[#DC2626] text-white'
                                    : 'bg-white border border-gray-200 text-gray-400'
                                }`}
                              >
                                {step.label}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        {a.aiReplies.map((msg) => (
                          <div
                            key={msg.id}
                            className={`rounded-lg px-3 py-2 text-xs space-y-0.5 ${
                              msg.sender === 'buyer'
                                ? 'bg-[#111827] text-white ml-6'
                                : 'bg-white border border-red-100 text-gray-800 mr-4'
                            }`}
                          >
                            <span
                              className={`text-[9px] font-bold uppercase tracking-wider block ${
                                msg.sender === 'buyer' ? 'text-gray-300' : 'text-[#DC2626]'
                              }`}
                            >
                              {msg.sender === 'buyer' ? `Customer (${a.buyerName})` : 'Baba AI (بابا)'}
                            </span>
                            {msg.urduText && (
                              <p dir="rtl" className="font-bold text-gray-900">
                                {msg.urduText}
                              </p>
                            )}
                            <p className={msg.sender === 'buyer' ? 'text-white' : 'text-gray-600'}>
                              {msg.englishText}
                            </p>
                          </div>
                        ))}
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const text = (chatDraftById[a.id] || '').trim();
                          if (!text) return;
                          onSendOrderQuestion(a.id, text);
                          setChatDraftById((prev) => ({ ...prev, [a.id]: '' }));
                        }}
                        className="flex items-center gap-2 pt-1"
                      >
                        <input
                          type="text"
                          value={chatDraftById[a.id] || ''}
                          onChange={(e) =>
                            setChatDraftById((prev) => ({ ...prev, [a.id]: e.target.value }))
                          }
                          placeholder="Test a buyer question (e.g., When will it arrive? / COD?)"
                          className="flex-1 h-8 px-3 rounded-lg bg-white border border-red-200 text-xs focus:border-[#DC2626] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-xs font-semibold cursor-pointer shrink-0"
                        >
                          <Send className="w-3 h-3" />
                          Reply
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Saved AI Voice Call Logs */}
      {callLogs.length > 0 && (
        <div
          data-testid="voice-call-logs"
          className="bg-white rounded-2xl border border-gray-200 overflow-hidden"
        >
          <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#DC2626]" />
              <h3 className="font-display text-base font-bold text-gray-900">
                Saved AI Voice Call Logs ({callLogs.length})
              </h3>
            </div>
            <span className="text-[11px] text-gray-500">Saved locally in browser</span>
          </div>
          <div className="divide-y divide-gray-100">
            {callLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="px-5 py-3 text-xs space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-gray-900">
                    {log.orderNumber} · {log.customerName}
                  </span>
                  <span className="text-gray-500 tabular-nums">
                    {new Date(log.endedAt).toLocaleTimeString()} · {log.durationSec}s
                  </span>
                </div>
                <p className="text-gray-600">{log.summary}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Teammate Sick / Leave Report File Form */}
      <SickReportForm
        teamMembers={teamMembers}
        onSubmitReport={onSubmitSickReport}
      />
    </div>
  );
}
