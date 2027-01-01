import { useState } from 'react';
import { AlertTriangle, Mail, RefreshCw, ShieldX, X } from 'lucide-react';
import type { TeamInviteError } from '../types/team';

interface TeamInviteErrorModalProps {
  error: TeamInviteError | null;
  onRetryUnlock: (email: string) => void;
  onClose: () => void;
}

const ERROR_TITLES: Record<TeamInviteError['code'], string> = {
  invalid_token: 'Invalid Invite Token',
  expired: 'Invitation Link Expired',
  not_found: 'Invite Not Found in This Browser',
  kicked: 'Access Revoked',
  email_mismatch: 'Email Mismatch',
  missing_token: 'Unlock Employee Access',
};

/**
 * Friendly White & Red error/retry modal shown whenever a teammate opens an
 * invalid, expired, mismatched, revoked, or incomplete `#team` invite link.
 * Prevents silent fallbacks or blank screens.
 */
export function TeamInviteErrorModal({
  error,
  onRetryUnlock,
  onClose,
}: TeamInviteErrorModalProps) {
  const [emailInput, setEmailInput] = useState(error?.attemptedEmail || '');
  const [localValidation, setLocalValidation] = useState('');

  if (!error) return null;

  const isRevoked = error.code === 'kicked';

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = emailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setLocalValidation('Enter a valid invited email address.');
      return;
    }
    setLocalValidation('');
    onRetryUnlock(clean);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Team Invite Status"
      data-testid="team-invite-error-modal"
      className="fixed inset-0 z-[80] bg-white/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl border-2 border-[#DC2626]/30 shadow-2xl max-w-md w-full overflow-hidden">
        <div
          className={`px-5 py-4 text-white flex items-center justify-between gap-3 ${
            isRevoked ? 'bg-[#111827]' : 'bg-[#DC2626]'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              {isRevoked ? (
                <ShieldX className="w-5 h-5" />
              ) : (
                <AlertTriangle className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-black/25">
                TEAM INVITE
              </span>
              <h2 className="font-display text-base sm:text-lg font-extrabold leading-tight mt-0.5 truncate">
                {ERROR_TITLES[error.code]}
              </h2>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close invite message"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
            {error.message}
          </p>

          {(error.attemptedEmail || error.attemptedToken) && (
            <div className="rounded-xl bg-[#FAFAFA] border border-gray-200 px-3.5 py-2.5 text-[11px] space-y-1">
              {error.attemptedEmail && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-500">Email</span>
                  <span className="font-bold text-gray-900 break-all">
                    {error.attemptedEmail}
                  </span>
                </div>
              )}
              {error.attemptedToken && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-500">Token</span>
                  <span className="font-mono font-bold text-[#991B1B] break-all">
                    {error.attemptedToken}
                  </span>
                </div>
              )}
            </div>
          )}

          {!isRevoked && (
            <form onSubmit={handleSubmit} className="space-y-2.5">
              <label
                htmlFor="retry-invite-email"
                className="text-xs font-bold text-gray-800 block"
              >
                Retry with your invited email
              </label>
              <div className="flex items-stretch gap-2">
                <div className="relative flex-1">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="retry-invite-email"
                    data-testid="invite-retry-email-input"
                    type="email"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      if (localValidation) setLocalValidation('');
                    }}
                    placeholder="teammate@gmail.com"
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  data-testid="invite-retry-submit-button"
                  className="h-10 px-4 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry</span>
                </button>
              </div>
              {localValidation && (
                <p className="text-xs font-semibold text-[#DC2626]">{localValidation}</p>
              )}
            </form>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              data-testid="invite-error-back-button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-bold text-gray-800 cursor-pointer"
            >
              Back to Big Bazaar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
