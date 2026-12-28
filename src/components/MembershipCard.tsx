import { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  CreditCard,
  Crown,
  PowerOff,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { formatPKR } from '../data/catalog';

export interface MembershipState {
  active: boolean;
  method?: 'coins' | 'cash' | 'owner';
  activatedAt?: string;
}

/**
 * Membership Pricing:
 * Regular users: Rs. 4,000 cash OR 8,000 Coins.
 * Unlocks 89% OFF automatically on Main Page (even during a 1% sale).
 * Always FREE for Owner (amiranaz1122@gmail.com).
 */
export const MEMBERSHIP_DISCOUNT_PERCENT = 89;
export const MEMBERSHIP_ORIGINAL_PKR = 36364;
export const MEMBERSHIP_CASH_PKR = 4000;
export const MEMBERSHIP_COIN_COST = 8000;

interface MembershipCardProps {
  membership: MembershipState;
  membershipModeActive?: boolean;
  isOwner: boolean;
  coins: number;
  compact?: boolean;
  onClaimWithCoins: () => void;
  onBuyWithCash: (method: 'JazzCash' | 'Easypaisa' | 'Card') => void;
  onJumpToCoinShop: () => void;
  onOpenMainPage?: () => void;
  onCloseMembershipMode?: () => void;
}

const PERKS = [
  '89% OFF automatically on every active sale (even 1% sales)',
  'Active Big Bazaar Member badge on your profile',
  'Priority alerts on newly stacked Owner sales',
  'Free express dispatch perk on eligible orders',
];

export function MembershipCard({
  membership,
  membershipModeActive = true,
  isOwner,
  coins,
  compact = false,
  onClaimWithCoins,
  onBuyWithCash,
  onJumpToCoinShop,
  onOpenMainPage,
  onCloseMembershipMode,
}: MembershipCardProps) {
  const [showCashConfirm, setShowCashConfirm] = useState(false);
  const [cashMethod, setCashMethod] = useState<'JazzCash' | 'Easypaisa' | 'Card'>('JazzCash');

  const isActive = isOwner || membership.active;
  const eligibleViaCoins = coins >= MEMBERSHIP_COIN_COST;
  const progressPct = Math.min(100, Math.round((coins / MEMBERSHIP_COIN_COST) * 100));

  return (
    <section
      id="membership-section"
      aria-label="Big Bazaar Membership"
      data-testid="membership-section"
      className={`rounded-2xl border overflow-hidden ${
        isActive
          ? 'bg-gradient-to-br from-[#7F1D1D] to-[#991B1B] border-[#7F1D1D] text-white'
          : 'bg-white border-gray-200 text-gray-900'
      }`}
    >
      {/* 89% OFF Primary Promo Strip FIRST */}
      <div className="px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold bg-[#DC2626] text-white">
        <div className="inline-flex items-center gap-2 flex-wrap">
          <span className="px-2 py-0.5 rounded bg-white text-[#DC2626] text-[11px] font-extrabold tracking-wide tabular-nums">
            {MEMBERSHIP_DISCOUNT_PERCENT}% OFF FIRST
          </span>
          <span>
            {isOwner
              ? 'OWNER FREE — Big Bazaar Membership is always complimentary for the Owner'
              : `Big Bazaar Membership: ${formatPKR(MEMBERSHIP_CASH_PKR)} OR ${MEMBERSHIP_COIN_COST.toLocaleString('en-PK')} Coins — unlocks ${MEMBERSHIP_DISCOUNT_PERCENT}% OFF on Main Page`}
          </span>
        </div>
        {isOwner && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400 text-[#111827] text-[10px] font-extrabold uppercase tracking-wider">
            <Crown className="w-3 h-3" />
            OWNER FREE
          </span>
        )}
      </div>

      <div
        className={`p-5 ${compact ? 'flex flex-col gap-5' : 'sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6'}`}
      >
        <div className="space-y-3 max-w-xl">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                isActive ? 'bg-amber-400 text-[#111827]' : 'bg-amber-100 text-amber-700'
              }`}
            >
              <Award className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold leading-tight">
              Big Bazaar Membership
            </h2>
            {isOwner ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400 text-[#111827] text-[10px] font-bold uppercase tracking-wider">
                <Crown className="w-3 h-3" />
                OWNER FREE
              </span>
            ) : membership.active ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400 text-[#111827] text-[10px] font-bold uppercase tracking-wider">
                <Sparkles className="w-3 h-3" />
                Active Member
              </span>
            ) : eligibleViaCoins ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wider">
                Eligible via {MEMBERSHIP_COIN_COST.toLocaleString('en-PK')} Coins
              </span>
            ) : null}
          </div>

          {/* Highlighted membership price readout */}
          {!isOwner && !membership.active && (
            <div className="space-y-1">
              <div className="flex items-baseline gap-2.5 flex-wrap tabular-nums">
                <span className="font-display text-3xl font-bold text-[#DC2626]">
                  {formatPKR(MEMBERSHIP_CASH_PKR)}
                </span>
                <span className="text-sm font-bold text-gray-600">
                  OR {MEMBERSHIP_COIN_COST.toLocaleString('en-PK')} Coins
                </span>
                <span className="text-xs font-bold text-[#991B1B]">
                  · Unlocks {MEMBERSHIP_DISCOUNT_PERCENT}% OFF
                </span>
              </div>
              <p className="text-xs text-gray-600">
                Unlock via <strong className="text-gray-900">{formatPKR(MEMBERSHIP_CASH_PKR)}</strong> OR claim once you reach{' '}
                <strong className="text-gray-900">{MEMBERSHIP_COIN_COST.toLocaleString('en-PK')} coins / points</strong>.
              </p>
            </div>
          )}

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
            {PERKS.map((perk) => (
              <li
                key={perk}
                className={`flex items-center gap-1.5 ${
                  isActive ? 'text-red-100' : 'text-gray-700'
                }`}
              >
                <CheckCircle2
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isActive ? 'text-amber-300' : 'text-[#DC2626]'
                  }`}
                />
                <span>{perk}</span>
              </li>
            ))}
          </ul>

          {isOwner ? (
            <p className="text-xs text-red-100">
              Owned automatically with <strong className="text-white">OWNER FREE</strong> status.{' '}
              {membershipModeActive ? (
                <span>
                  <strong className="text-amber-300">89% OFF Membership Mode is ON</strong> on Main Page.
                </span>
              ) : (
                <span>
                  <strong className="text-amber-200">89% OFF Mode is currently CLOSED</strong> — Main Page shows regular seasonal sales.
                </span>
              )}
            </p>
          ) : (
            membership.active &&
            membership.activatedAt && (
              <p className="text-xs text-red-100">
                Unlocked via{' '}
                <strong className="text-white">
                  {membership.method === 'coins'
                    ? `${MEMBERSHIP_COIN_COST.toLocaleString('en-PK')} Coins`
                    : `${formatPKR(MEMBERSHIP_CASH_PKR)} Cash Pass`}
                </strong>{' '}
                on {new Date(membership.activatedAt).toLocaleDateString()}.{' '}
                {membershipModeActive ? (
                  <strong className="text-amber-300">89% OFF Mode is ON.</strong>
                ) : (
                  <strong className="text-amber-200">89% OFF Mode is CLOSED.</strong>
                )}
              </p>
            )
          )}
        </div>

        {/* Active OPEN + Close the Membership side-by-side OR Two Unlock Paths */}
        {isActive ? (
          (onOpenMainPage || onCloseMembershipMode) && (
            <div className={compact ? 'flex flex-col sm:flex-row gap-2.5 pt-1' : 'flex flex-col sm:flex-row gap-2.5 shrink-0'}>
              {onOpenMainPage && (
                <button
                  type="button"
                  data-testid="membership-open-main-button"
                  onClick={onOpenMainPage}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#111827] text-xs sm:text-sm font-extrabold tracking-tight transition-colors cursor-pointer shadow-sm whitespace-nowrap"
                >
                  <span>{membershipModeActive ? 'OPEN — Go to Main Page' : 'OPEN (Turn 89% OFF ON)'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              {onCloseMembershipMode && (
                <button
                  type="button"
                  data-testid="membership-close-button"
                  onClick={onCloseMembershipMode}
                  className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl text-xs sm:text-sm font-bold tracking-tight transition-colors cursor-pointer whitespace-nowrap border ${
                    membershipModeActive
                      ? 'bg-white/15 hover:bg-white/25 border-white/40 text-white'
                      : 'bg-black/30 hover:bg-black/40 border-white/25 text-red-100'
                  }`}
                >
                  <PowerOff className="w-4 h-4" />
                  <span>Close the Membership</span>
                </button>
              )}
            </div>
          )
        ) : (
          <div className={compact ? 'w-full space-y-3' : 'w-full lg:w-[400px] shrink-0 space-y-3'}>
            {/* Path 1: Cash 89% OFF FIRST */}
            <div className="rounded-xl bg-red-50/40 border border-red-200 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-gray-900">
                  Cash Path ({MEMBERSHIP_DISCOUNT_PERCENT}% OFF Access)
                </span>
                <span className="font-display font-bold text-[#DC2626] text-sm tabular-nums">
                  {formatPKR(MEMBERSHIP_CASH_PKR)}
                </span>
              </div>

              {!showCashConfirm ? (
                <button
                  type="button"
                  onClick={() => setShowCashConfirm(true)}
                  className="w-full h-9 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                >
                  Unlock 89% OFF Membership ({formatPKR(MEMBERSHIP_CASH_PKR)})
                </button>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'JazzCash', icon: Smartphone },
                        { id: 'Easypaisa', icon: Wallet },
                        { id: 'Card', icon: CreditCard },
                      ] as { id: 'JazzCash' | 'Easypaisa' | 'Card'; icon: typeof Wallet }[]
                    ).map(({ id, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setCashMethod(id)}
                        className={`h-8 rounded-md border text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
                          cashMethod === id
                            ? 'border-[#DC2626] bg-white text-[#DC2626]'
                            : 'border-gray-200 bg-white text-gray-700'
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        {id}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-amber-800 inline-flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3 shrink-0" />
                    Simulated payment only — no real money charged.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCashConfirm(false)}
                      className="h-8 px-3 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-gray-600 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onBuyWithCash(cashMethod);
                        setShowCashConfirm(false);
                      }}
                      className="flex-1 h-8 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                    >
                      Confirm {formatPKR(MEMBERSHIP_CASH_PKR)} via {cashMethod}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Path 2: Coins */}
            <div className="rounded-xl bg-[#FAFAFA] border border-gray-200 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-gray-900 inline-flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-amber-600" />
                  Coins Path ({MEMBERSHIP_COIN_COST.toLocaleString('en-PK')} Coins)
                </span>
                <span className="font-semibold text-gray-600 tabular-nums">
                  {coins.toLocaleString('en-PK')} / {MEMBERSHIP_COIN_COST.toLocaleString('en-PK')}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-gray-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#DC2626] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  disabled={!eligibleViaCoins}
                  onClick={onClaimWithCoins}
                  className="flex-1 h-9 rounded-lg bg-[#111827] hover:bg-gray-800 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer"
                >
                  {eligibleViaCoins
                    ? `Claim Membership (${MEMBERSHIP_COIN_COST.toLocaleString('en-PK')} Coins)`
                    : `Need ${(MEMBERSHIP_COIN_COST - coins).toLocaleString('en-PK')} more coins`}
                </button>
                {!eligibleViaCoins && (
                  <button
                    type="button"
                    onClick={onJumpToCoinShop}
                    className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer shrink-0"
                  >
                    Get Coins
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
