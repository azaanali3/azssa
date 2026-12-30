import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  ImageDown,
  Mail,
  MoreVertical,
  Share,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import type { PendingEmployeeInvite } from '../utils/pendingEmployeeInvite';
import { downloadBigBazaarLogo } from '../utils/logoDownload';

interface AcceptInviteInstallScreenProps {
  invite: PendingEmployeeInvite;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallApp: () => Promise<boolean>;
  onActivateEmployee: () => void;
  onDecline: () => void;
}

/**
 * Full-screen "Accept Invite & Install Big Bazaar" view rendered whenever an
 * invited employee opens `https://<APP_DOMAIN>/?invite_email=<EMAIL>&role=employee`.
 *
 * Guarantees:
 * - Zero 404 / Not Found view on invite links.
 * - Pending invite stays saved in `localStorage` before, during, and after install.
 * - Uses `beforeinstallprompt` (`onInstallApp`) when supported, plus clear manual
 *   install hints for iOS Safari & browsers without `beforeinstallprompt`.
 */
export function AcceptInviteInstallScreen({
  invite,
  isInstallable,
  isInstalled,
  isIOS,
  onInstallApp,
  onActivateEmployee,
  onDecline,
}: AcceptInviteInstallScreenProps) {
  const [logoSaved, setLogoSaved] = useState(false);

  async function handleSaveLogo() {
    const ok = await downloadBigBazaarLogo();
    if (ok) {
      setLogoSaved(true);
      window.setTimeout(() => setLogoSaved(false), 2600);
    }
  }

  return (
    <div
      data-testid="accept-invite-install-screen"
      className="min-h-screen bg-[#FAFAFA] text-[#111827] flex flex-col"
    >
      {/* Clean White & Red Top Bar with EMPLOYEE badge directly above Big Bazaar */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-xl mx-auto px-4 min-h-[72px] py-2 flex items-center justify-center">
          <div className="inline-flex items-center gap-2.5 whitespace-nowrap">
            <img
              src="/assets/aistudio/Big_Bazaar_Luxury_Shopping_Logo_14c29abe.png"
              alt="Big Bazaar Logo"
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg object-contain bg-black ring-1 ring-amber-300/60 shadow-xs shrink-0 p-[1px]"
            />
            <div className="flex flex-col items-center justify-center">
              <span
                data-testid="header-role-badge"
                className="inline-flex items-center justify-center px-2.5 py-[3px] rounded text-[10px] sm:text-[11px] font-extrabold tracking-[0.14em] uppercase leading-none mb-1 bg-[#991B1B] text-white ring-1 ring-red-200 shadow-xs"
              >
                EMPLOYEE
              </span>
              <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#111827] leading-none">
                Big Bazaar
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white rounded-2xl border-2 border-[#DC2626]/25 shadow-xl overflow-hidden">
          <div className="bg-[#DC2626] px-5 py-5 text-white flex items-center gap-3">
            <img
              src="/assets/aistudio/Big_Bazaar_Luxury_Shopping_Logo_14c29abe.png"
              alt="Big Bazaar Luxury Shopping Logo"
              className="w-14 h-14 rounded-xl object-contain ring-2 ring-amber-300/60 shadow-sm shrink-0 bg-black p-0.5"
            />
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-red-100">
                Team Invitation
              </p>
              <h1 className="font-display text-lg sm:text-xl font-extrabold leading-tight mt-0.5">
                Accept Invite &amp; Install Big Bazaar
              </h1>
            </div>
          </div>

          <div className="p-5 space-y-4">
            {/* Invited Email & Saved Status Card */}
            <div className="rounded-xl bg-[#FAFAFA] border border-gray-200 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-gray-500 font-medium inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#DC2626]" />
                  Invited Email
                </span>
                <span
                  data-testid="pending-invite-email"
                  className="font-bold text-gray-900 break-all text-right"
                >
                  {invite.email}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-gray-500 font-medium">Assigned Role</span>
                <span className="px-2 py-0.5 rounded bg-[#991B1B] text-white text-[10px] font-extrabold uppercase tracking-wider">
                  EMPLOYEE
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-gray-500 font-medium">Invite Status</span>
                <span
                  data-testid="pending-invite-status"
                  className={`inline-flex items-center gap-1 font-bold ${
                    isInstalled ? 'text-emerald-700' : 'text-[#DC2626]'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isInstalled ? 'App Installed — Ready' : 'Saved (Pending Install)'}
                </span>
              </div>
            </div>

            {/* 3-Step Checklist */}
            <ol className="space-y-2 text-xs text-gray-700">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Step 1 — Invite Saved:</strong> Your invite is safely saved in this browser and stays preserved during installation.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Smartphone
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    isInstalled ? 'text-emerald-600' : 'text-[#DC2626]'
                  }`}
                />
                <span>
                  <strong>Step 2 — Install Big Bazaar:</strong> Install the app to your home screen or desktop for instant order alerts.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#991B1B] shrink-0 mt-0.5" />
                <span>
                  <strong>Step 3 — Open EMPLOYEE Workspace:</strong> Automatically unlocks <strong>Alerts</strong>, <strong>Orders</strong>, and <strong>Address</strong>.
                </span>
              </li>
            </ol>

            {/* Primary Install Button (beforeinstallprompt) */}
            {!isInstalled && isInstallable && (
              <button
                type="button"
                data-testid="invite-install-app-button"
                onClick={() => {
                  void onInstallApp();
                }}
                className="w-full h-12 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-colors"
              >
                <img
                  src="/assets/aistudio/Big_Bazaar_Luxury_Shopping_Logo_14c29abe.png"
                  alt=""
                  className="w-6 h-6 rounded-md object-contain bg-black ring-1 ring-amber-300/60 shrink-0"
                />
                <Download className="w-4 h-4 shrink-0" />
                <span>Install App</span>
              </button>
            )}

            {/* Manual Install Hint when beforeinstallprompt isn't available */}
            {!isInstalled && !isInstallable && (
              <div
                data-testid="invite-manual-install-hint"
                className="rounded-xl bg-red-50/70 border border-red-200 p-3.5 text-xs text-gray-800 space-y-1.5"
              >
                <p className="font-extrabold text-[#991B1B] inline-flex items-center gap-1.5">
                  {isIOS ? (
                    <Share className="w-4 h-4 shrink-0" />
                  ) : (
                    <MoreVertical className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {isIOS
                      ? 'Manual Install (iPhone / iPad Safari)'
                      : 'Manual Install Hint'}
                  </span>
                </p>
                <p className="leading-relaxed text-gray-700">
                  {isIOS ? (
                    <>
                      Tap the <strong>Share</strong> button in Safari, then choose{' '}
                      <strong>Add to Home Screen</strong>. Your invite stays saved automatically.
                    </>
                  ) : (
                    <>
                      Open your browser menu (<strong>⋮</strong>) and tap{' '}
                      <strong>Install app</strong> or <strong>Add to Home screen</strong>. Your invite remains saved before, during, and after install.
                    </>
                  )}
                </p>
              </div>
            )}

            {/* Activate / Enter Employee Workspace CTA */}
            <button
              type="button"
              data-testid="invite-accept-enter-button"
              onClick={onActivateEmployee}
              className={`w-full h-11 rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                isInstalled || !isInstallable
                  ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white shadow-sm'
                  : 'bg-[#111827] hover:bg-gray-800 text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {isInstalled
                  ? 'Open EMPLOYEE Workspace'
                  : 'Accept & Enter EMPLOYEE Workspace'}
              </span>
            </button>

            <button
              type="button"
              data-testid="invite-save-logo-button"
              onClick={() => {
                void handleSaveLogo();
              }}
              className="w-full h-10 rounded-xl border border-red-200 bg-red-50/70 hover:bg-red-100/80 text-[#991B1B] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              {logoSaved ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-700">Logo PNG Saved!</span>
                </>
              ) : (
                <>
                  <ImageDown className="w-4 h-4" />
                  <span>Save Logo to Gallery (PNG)</span>
                </>
              )}
            </button>

            <button
              type="button"
              data-testid="invite-decline-button"
              onClick={onDecline}
              className="w-full h-9 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-600 cursor-pointer"
            >
              No thanks, continue as regular shopper
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
