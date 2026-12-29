import { CheckCircle2, Clock, Download, ShieldCheck, X } from 'lucide-react';
import { formatDutyWindow, type TeamMember } from '../types/team';

interface TeamInviteDecisionModalProps {
  member: TeamMember | null;
  onAccept: (member: TeamMember) => void;
  onDecline: (member: TeamMember) => void;
}

/**
 * Instant, zero-code-entry invitation confirmation modal shown on frame 1 when
 * an invited teammate opens `?invite=TOKEN&email=...&role=EMPLOYEE#team`
 * without clicking `Yes` or `No` directly inside Gmail yet.
 *
 * Note: Browsers block silent auto-downloads, so tapping `Yes` activates
 * the EMPLOYEE role immediately and triggers the native PWA Install prompt
 * (user gesture) instead of downloading silently.
 */
export function TeamInviteDecisionModal({
  member,
  onAccept,
  onDecline,
}: TeamInviteDecisionModalProps) {
  if (!member) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Big Bazaar Team Invitation"
      data-testid="team-invite-decision-modal"
      className="fixed inset-0 z-[75] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl border-2 border-[#DC2626]/30 shadow-2xl max-w-md w-full overflow-hidden">
        <div className="bg-[#DC2626] px-5 py-4 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-black/25">
                TEAM INVITE
              </span>
              <h2 className="font-display text-lg font-extrabold leading-tight mt-0.5">
                Join as Employee?
              </h2>
            </div>
          </div>
          <button
            type="button"
            aria-label="Decline invitation"
            onClick={() => onDecline(member)}
            className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-gray-700 leading-relaxed">
            You have been invited to join <strong>Big Bazaar</strong> as an{' '}
            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#991B1B] text-white text-[10px] font-extrabold uppercase tracking-wider">
              EMPLOYEE
            </span>
            . No verification code is required.
          </p>

          <div className="rounded-xl bg-[#FAFAFA] border border-gray-200 p-3.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-gray-500 font-medium">Invited Email</span>
              <span className="font-bold text-gray-900 break-all">{member.email}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-gray-500 font-medium">Role</span>
              <span className="font-bold text-gray-900">{member.roleLabel}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-gray-500 font-medium flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#DC2626]" />
                Shift
              </span>
              <span className="font-bold text-gray-900 tabular-nums">
                {formatDutyWindow(member)}
              </span>
            </div>
          </div>

          <div className="rounded-lg bg-red-50/70 border border-red-100 px-3 py-2 flex items-start gap-2 text-[11px] text-gray-700">
            <Download className="w-3.5 h-3.5 text-[#DC2626] shrink-0 mt-0.5" />
            <span>
              Tapping <strong>Yes</strong> activates <strong>EMPLOYEE</strong>, opens <strong>Alerts</strong>, and prompts you to install the app (browsers block silent auto-downloads).
            </span>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              data-testid="invite-decision-yes-button"
              onClick={() => onAccept(member)}
              className="flex-1 h-11 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Yes</span>
            </button>
            <button
              type="button"
              data-testid="invite-decision-no-button"
              onClick={() => onDecline(member)}
              className="flex-1 h-11 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-[#111827] text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>No</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
