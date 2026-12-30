import { Suspense, lazy, useState } from 'react';
import {
  Award,
  Bell,
  Bot,
  Coins,
  Crown,
  Gamepad2,
  ImageDown,
  Lock,
  LogOut,
  MessageSquareText,
  Package,
  RotateCcw,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  User as UserIcon,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { PANEL_PASS_PRICES } from '../config/owner';
import { downloadBigBazaarLogo } from '../utils/logoDownload';
import type {
  DiscountLogEntry,
  Order,
  OrderStatus,
  Product,
  SaleSlot,
} from '../types/marketplace';
import {
  formatDutyWindow,
  isMemberOnDuty,
  type CallReviewStatus,
  type CobraResetLogEntry,
  type CobraSafetyStatus,
  type DutyAlarmLogEntry,
  type OrderAssignment,
  type SickReport,
  type TeamMember,
  type VoiceCallLog,
} from '../types/team';
import type { OwnerVoiceProfile } from '../utils/voiceSynthesisAdapter';
import type {
  AliEventCategory,
  AliHealthMetrics,
  AliLogEntry,
  AliSecurityStatus,
} from '../utils/aliGuard';
import type { PhoneLookupResult } from '../utils/phoneLookup';
import { AccountView } from './AccountView';
import type { SavedShippingInfo } from './CartCheckoutDrawer';
import { CoinShopSection, type CoinPack } from './CoinShopSection';
import type { GameState } from './GamePanel';
import {
  MEMBERSHIP_COIN_COST,
  MembershipCard,
  type MembershipState,
} from './MembershipCard';
import { SickReportForm } from './SickReportForm';
import type { VoiceCallTarget } from './VoiceCallModal';

const AliAiPanel = lazy(() =>
  import('./AliAiPanel').then((m) => ({ default: m.AliAiPanel }))
);

const BabaRecordingsPanel = lazy(() =>
  import('./BabaRecordingsPanel').then((m) => ({ default: m.BabaRecordingsPanel }))
);
const CobraMillionDollarPanel = lazy(() =>
  import('./CobraMillionDollarPanel').then((m) => ({ default: m.CobraMillionDollarPanel }))
);
const GamePanel = lazy(() =>
  import('./GamePanel').then((m) => ({ default: m.GamePanel }))
);
const OwnerDiscountPanel = lazy(() =>
  import('./OwnerDiscountPanel').then((m) => ({ default: m.OwnerDiscountPanel }))
);
const TeamBuildingPanel = lazy(() =>
  import('./TeamBuildingPanel').then((m) => ({ default: m.TeamBuildingPanel }))
);

export type SettingsTab =
  | 'coins'
  | 'membership'
  | 'games'
  | 'discounts'
  | 'account'
  | 'team'
  | 'cobra'
  | 'baba-recordings'
  | 'ali-ai'
  | 'orders';

export interface AppPreferences {
  soundEnabled: boolean;
  compactGrid: boolean;
}

interface SettingsDrawerProps {
  open: boolean;
  activeTab: SettingsTab;
  onChangeTab: (tab: SettingsTab) => void;
  onClose: () => void;
  onOpenMainPage: () => void;
  verifiedEmail: string | null;
  ownerEmail: string;
  isOwner: boolean;
  ownerPanelUnlocked: boolean;
  gamePanelUnlocked: boolean;
  hasMembership: boolean;
  membershipOwned: boolean;
  membershipModeActive: boolean;
  coins: number;
  membership: MembershipState;
  preferences: AppPreferences;
  products: Product[];
  pricedProducts: Product[];
  saleSlots: SaleSlot[];
  discountHistory: DiscountLogEntry[];
  gameState: GameState;
  orders: Order[];
  savedShipping: SavedShippingInfo;
  teamMembers: TeamMember[];
  currentTeamMate: TeamMember | null;
  orderAssignments: OrderAssignment[];
  sickReports: SickReport[];
  staffShortageAiMode: boolean;
  ownerAiInstruction: string;
  ownerVoiceProfile: OwnerVoiceProfile | null;
  onlineEmployeesCount: number;
  callLogs: VoiceCallLog[];
  cobraSafetyStatus: CobraSafetyStatus;
  cobraDeadlineAt: number | null;
  cobraResetLogs: CobraResetLogEntry[];
  activeCobraPhone: string;
  activeCobraOrderId: string | null;
  phoneLookups: PhoneLookupResult[];
  onSaveOwnerVoiceProfile: (profile: OwnerVoiceProfile) => void;
  onClearOwnerVoiceProfile: () => void;
  onChangeActiveCobraPhone: (phone: string) => void;
  onTracePhone: (phone: string, preferredOrderId?: string | null) => PhoneLookupResult;
  onTriggerPendingAiReplyNow: (assignmentId: string) => void;
  onToggleStaffShortageAi: () => void;
  onUpdateOwnerAiInstruction: (text: string) => void;
  onDeployAiToAllPending: () => void;
  onSendOrderQuestion: (assignmentId: string, question: string) => void;
  onStartVoiceCall: (target: VoiceCallTarget) => void;
  onTriggerCobraWarningTest: () => void;
  onSimulateCobraOutOfControl: () => void;
  onResetCobraSafety: () => void;
  onUpdateCallReview: (callId: string, status: CallReviewStatus, note?: string) => void;
  onSaveSaleSlot: (updatedSlot: SaleSlot, affectedCount: number) => void;
  onToggleSaleSlot: (slotId: string, nextActive: boolean) => void;
  onTurnOffAllSales: () => void;
  onRequestUnlockOwnerPanel: () => void;
  onRequestUnlockGamePanel: () => void;
  onUpdateGameState: (updater: (prev: GameState) => GameState) => void;
  onSelectCoinPack: (pack: CoinPack) => void;
  onClaimMembershipWithCoins: () => void;
  onBuyMembershipWithCash: (method: 'JazzCash' | 'Easypaisa' | 'Card') => void;
  onCloseMembershipMode: () => void;
  onSaveShipping: (info: SavedShippingInfo) => void;
  onAdvanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
  onAddTeamMember: (member: Omit<TeamMember, 'id' | 'addedAt'>) => void;
  onMarkInviteSent?: (memberId: string) => void;
  onToggleTeamMemberActive: (memberId: string) => void;
  onToggleAiCover: (memberId: string) => void;
  onKickMember: (memberId: string) => void;
  onStrikeMember: (memberId: string) => void;
  dutyAlarmLogs: DutyAlarmLogEntry[];
  dutyAlarmSoundEnabled: boolean;
  kickedEmails: string[];
  onToggleDutyAlarmSound: () => void;
  onAcknowledgeAlarms: () => void;
  onTriggerEmployeeAway: (memberId: string, reason: string) => void;
  onReturnEmployeeToDuty: (memberId: string) => void;
  onOpenOrderDetails: (assignment: OrderAssignment) => void;
  onAddSampleRoster: () => void;
  onSubmitSickReport: (report: Omit<SickReport, 'id' | 'status' | 'submittedAt'>) => void;
  onApproveSickReport: (reportId: string) => void;
  onDismissSickReport: (reportId: string) => void;
  onMarkOrderDone: (assignmentId: string) => void;
  onReassignOrder: (assignmentId: string, nextMemberId: string) => void;
  onOpenNotifications: () => void;
  onUpdatePreferences: (next: Partial<AppPreferences>) => void;
  onJumpToEmailGate: () => void;
  onSignOut: () => void;
  onResetStorage: () => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
  // Ali AI (علی) — Owner-Only Health, Lag-Recovery & Security Guard
  aliMonitoringEnabled: boolean;
  aliSecurityStatus: AliSecurityStatus;
  aliSessionToken: string;
  aliMetrics: AliHealthMetrics;
  aliLogs: AliLogEntry[];
  aliConnectedStats?: {
    productsCount: number;
    activeOrdersCount: number;
    activeTeamCount: number;
    activeSalesCount: number;
    likedProductsCount: number;
    reviewsCount: number;
    cartItemsCount: number;
    totalOrdersCount: number;
  };
  onAliToggleMonitoring: () => void;
  onAliSoftRestart: (reason: string, category?: AliEventCategory) => void;
  onAliReportLagComplaint: () => void;
  onAliForceSafeReload: () => void;
  onAliRunIntegrityScan: () => void;
  onAliSimulateTamperTest: () => void;
  onAliSimulateRequestBurst: () => void;
  onAliRotateTokenAndUnlock: () => void;
  onAliClearLogs: () => void;
}

const ALL_TABS: {
  id: SettingsTab;
  label: string;
  icon: typeof SlidersHorizontal;
  ownerOnly?: boolean;
  teamOrOwner?: boolean;
}[] = [
  { id: 'coins', label: 'Coin Shop', icon: Coins },
  { id: 'membership', label: 'Membership', icon: Award },
  { id: 'games', label: 'Wheel Spin', icon: Gamepad2 },
  { id: 'discounts', label: 'Owner Sales', icon: SlidersHorizontal },
  { id: 'account', label: 'Account', icon: UserIcon },
  { id: 'team', label: 'Team Building', icon: Users, teamOrOwner: true },
  { id: 'cobra', label: 'Baba AI (بابا)', icon: Bot, ownerOnly: true },
  { id: 'baba-recordings', label: 'Baba AI Recordings', icon: MessageSquareText, ownerOnly: true },
  { id: 'ali-ai', label: 'Ali AI (علی)', icon: ShieldCheck, ownerOnly: true },
  { id: 'orders', label: 'Order Address', icon: Package },
];

export function SettingsDrawer({
  open,
  activeTab,
  onChangeTab,
  onClose,
  onOpenMainPage,
  verifiedEmail,
  ownerEmail,
  isOwner,
  ownerPanelUnlocked,
  gamePanelUnlocked,
  hasMembership,
  membershipOwned,
  membershipModeActive,
  coins,
  membership,
  preferences,
  products,
  pricedProducts,
  saleSlots,
  discountHistory,
  gameState,
  orders,
  savedShipping,
  teamMembers,
  currentTeamMate,
  orderAssignments,
  sickReports,
  staffShortageAiMode,
  ownerAiInstruction,
  ownerVoiceProfile,
  onlineEmployeesCount,
  callLogs,
  cobraSafetyStatus,
  cobraDeadlineAt,
  cobraResetLogs,
  activeCobraPhone,
  activeCobraOrderId,
  phoneLookups,
  onSaveOwnerVoiceProfile,
  onClearOwnerVoiceProfile,
  onChangeActiveCobraPhone,
  onTracePhone,
  onTriggerPendingAiReplyNow,
  onToggleStaffShortageAi,
  onUpdateOwnerAiInstruction,
  onDeployAiToAllPending,
  onSendOrderQuestion,
  onStartVoiceCall,
  onTriggerCobraWarningTest,
  onSimulateCobraOutOfControl,
  onResetCobraSafety,
  onUpdateCallReview,
  onSaveSaleSlot,
  onToggleSaleSlot,
  onTurnOffAllSales,
  onRequestUnlockOwnerPanel,
  onRequestUnlockGamePanel,
  onUpdateGameState,
  onSelectCoinPack,
  onClaimMembershipWithCoins,
  onBuyMembershipWithCash,
  onCloseMembershipMode,
  onSaveShipping,
  onAdvanceOrderStatus,
  onAddTeamMember,
  onMarkInviteSent,
  onToggleTeamMemberActive,
  onToggleAiCover,
  onKickMember,
  onStrikeMember,
  dutyAlarmLogs,
  dutyAlarmSoundEnabled,
  kickedEmails,
  onToggleDutyAlarmSound,
  onAcknowledgeAlarms,
  onTriggerEmployeeAway,
  onReturnEmployeeToDuty,
  onOpenOrderDetails,
  onAddSampleRoster,
  onSubmitSickReport,
  onApproveSickReport,
  onDismissSickReport,
  onMarkOrderDone,
  onReassignOrder,
  onOpenNotifications,
  onUpdatePreferences,
  onJumpToEmailGate,
  onSignOut,
  onResetStorage,
  onNotify,
  aliMonitoringEnabled,
  aliSecurityStatus,
  aliSessionToken,
  aliMetrics,
  aliLogs,
  aliConnectedStats,
  onAliToggleMonitoring,
  onAliSoftRestart,
  onAliReportLagComplaint,
  onAliForceSafeReload,
  onAliRunIntegrityScan,
  onAliSimulateTamperTest,
  onAliSimulateRequestBurst,
  onAliRotateTokenAndUnlock,
  onAliClearLogs,
}: SettingsDrawerProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const isEmployee = !isOwner && Boolean(currentTeamMate);
  const visibleTabs = ALL_TABS.filter((t) => {
    if (t.ownerOnly) return isOwner;
    if (t.teamOrOwner) return isOwner;
    return true;
  });
  const activeSlaCount = orderAssignments.filter((a) => a.status === 'active').length;
  const pendingReportsCount = sickReports.filter((r) => r.status === 'pending').length;
  const unackedAlarmsCount = dutyAlarmLogs.filter((l) => !l.acknowledged).length;
  const teamBadgeCount = isOwner ? activeSlaCount + pendingReportsCount + unackedAlarmsCount : activeSlaCount;
  const recordingsAttentionCount = callLogs.filter(
    (l) => l.reviewStatus === 'flagged' || !l.reviewStatus || l.reviewStatus === 'pending'
  ).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Big Bazaar Settings"
      data-testid="settings-drawer"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex justify-end"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-5xl h-full flex flex-col shadow-2xl">
        {/* Top Bar */}
        <div className="px-4 sm:px-6 h-16 border-b border-gray-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {isOwner && <Settings className="w-5 h-5 text-[#111827] shrink-0" />}
            <h2 className="font-display text-lg font-bold text-gray-900 truncate">
              {isOwner ? 'Big Bazaar Settings' : 'Big Bazaar Account & Shop'}
            </h2>
            <span
              className={`hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider leading-none ${
                isOwner
                  ? 'bg-[#DC2626] text-white'
                  : isEmployee
                  ? 'bg-[#991B1B] text-white'
                  : 'bg-[#111827] text-white'
              }`}
            >
              {isOwner && <Crown className="w-2.5 h-2.5" />}
              {isOwner ? 'OWNER' : isEmployee ? 'EMPLOYEE' : 'PEOPLE PERSON'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onChangeTab('coins')}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold tabular-nums cursor-pointer"
            >
              <Coins className="w-3.5 h-3.5 text-amber-600" />
              {coins.toLocaleString('en-PK')}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className="w-9 h-9 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Clean Tab Bar */}
        <div
          role="tablist"
          aria-label="Settings sections"
          className="px-4 sm:px-6 border-b border-gray-200 bg-[#FAFAFA] flex items-center gap-1 overflow-x-auto shrink-0"
        >
          {visibleTabs.map(({ id, label, icon: Icon }) => {
            const isSelected = activeTab === id;
            const lockedBadge =
              (id === 'discounts' && !ownerPanelUnlocked) ||
              (id === 'games' && !gamePanelUnlocked);
            const activeMemberBadge = id === 'membership' && membershipOwned;
            const orderCountBadge = id === 'orders' && orders.length > 0;
            const slaBadge = id === 'team' && teamBadgeCount > 0;
            const cobraAlertBadge =
              id === 'cobra' &&
              (cobraSafetyStatus === 'warning' || cobraSafetyStatus === 'out_of_control');
            const cobraOnBadge = id === 'cobra' && staffShortageAiMode && !cobraAlertBadge;
            const recordingsBadge = id === 'baba-recordings' && recordingsAttentionCount > 0;
            const aliLockBadge = id === 'ali-ai' && aliSecurityStatus === 'locked';
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                data-testid={`settings-tab-${id}`}
                onClick={() => onChangeTab(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-3 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer shrink-0 ${
                  isSelected
                    ? 'border-[#DC2626] text-[#111827] bg-white'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                {lockedBadge ? (
                  <Lock className="w-3.5 h-3.5 text-gray-400" />
                ) : (
                  <Icon className="w-3.5 h-3.5" />
                )}
                <span>{label}</span>
                {activeMemberBadge && (
                  <span
                    className={`px-1.5 py-[1px] rounded text-white text-[9px] font-bold uppercase leading-tight ${
                      membershipModeActive ? 'bg-[#DC2626]' : 'bg-gray-500'
                    }`}
                  >
                    {membershipModeActive ? '89%' : 'OFF'}
                  </span>
                )}
                {slaBadge && (
                  <span className="px-1.5 py-[1px] rounded bg-[#DC2626] text-white text-[9px] font-bold tabular-nums leading-tight">
                    {teamBadgeCount}
                  </span>
                )}
                {cobraAlertBadge && (
                  <span className="px-1.5 py-[1px] rounded bg-amber-500 text-white text-[9px] font-bold uppercase leading-tight">
                    !
                  </span>
                )}
                {cobraOnBadge && (
                  <span className="px-1.5 py-[1px] rounded bg-[#DC2626] text-white text-[9px] font-bold uppercase leading-tight">
                    ON
                  </span>
                )}
                {recordingsBadge && (
                  <span className="px-1.5 py-[1px] rounded bg-[#991B1B] text-white text-[9px] font-bold tabular-nums leading-tight">
                    {recordingsAttentionCount}
                  </span>
                )}
                {aliLockBadge && (
                  <span className="px-1.5 py-[1px] rounded bg-[#DC2626] text-white text-[9px] font-extrabold uppercase leading-tight">
                    LOCK
                  </span>
                )}
                {orderCountBadge && (
                  <span className="px-1.5 py-[1px] rounded bg-[#111827] text-white text-[9px] font-bold tabular-nums leading-tight">
                    {orders.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Active Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#FAFAFA]">
          <Suspense
            fallback={
              <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-xs font-semibold text-gray-500">
                Loading panel...
              </div>
            }
          >
          {activeTab === 'coins' && (
            <CoinShopSection
              coins={coins}
              compact
              onSelectPack={onSelectCoinPack}
            />
          )}

          {activeTab === 'membership' && (
            <MembershipCard
              membership={membership}
              membershipModeActive={membershipModeActive}
              isOwner={isOwner}
              coins={coins}
              compact
              onClaimWithCoins={onClaimMembershipWithCoins}
              onBuyWithCash={onBuyMembershipWithCash}
              onJumpToCoinShop={() => onChangeTab('coins')}
              onOpenMainPage={onOpenMainPage}
              onCloseMembershipMode={onCloseMembershipMode}
            />
          )}

          {activeTab === 'games' && (
            <GamePanel
              products={pricedProducts}
              unlocked={gamePanelUnlocked}
              isOwner={isOwner}
              soundEnabled={preferences.soundEnabled}
              gameState={gameState}
              onUpdateGameState={onUpdateGameState}
              onRequestUnlock={onRequestUnlockGamePanel}
              onJumpToCoinShop={() => onChangeTab('coins')}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'discounts' && (
            ownerPanelUnlocked ? (
              <OwnerDiscountPanel
                ownerEmail={ownerEmail}
                isOwner={isOwner}
                hasMembership={hasMembership}
                products={products}
                saleSlots={saleSlots}
                discountHistory={discountHistory}
                onSaveSlot={onSaveSaleSlot}
                onToggleSlot={onToggleSaleSlot}
                onTurnOffAllSales={onTurnOffAllSales}
              />
            ) : (
              <div
                data-testid="owner-panel-locked"
                className="bg-white rounded-2xl border border-gray-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center shrink-0">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display text-lg font-bold text-gray-900">
                        Owner Discount Panel
                      </h3>
                      <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-[10px] font-bold uppercase tracking-wider">
                        Locked · Paid Access
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-gray-600 mt-1">
                      Free for Owner (<strong className="text-gray-900">{ownerEmail}</strong>). Non-owner <strong className="text-gray-900">PEOPLE PERSON</strong> users require a simulated paid pass to edit the 4 simultaneous sales (header badge remains PEOPLE PERSON).
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRequestUnlockOwnerPanel}
                  className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs sm:text-sm font-semibold transition-colors shrink-0 cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>Unlock (Rs. {PANEL_PASS_PRICES.owner.toLocaleString('en-PK')})</span>
                </button>
              </div>
            )
          )}

          {activeTab === 'team' && (
            <TeamBuildingPanel
              isOwner={isOwner}
              ownerEmail={ownerEmail}
              currentTeamMate={currentTeamMate}
              teamMembers={teamMembers}
              assignments={orderAssignments}
              sickReports={sickReports}
              staffShortageAiMode={staffShortageAiMode}
              ownerAiInstruction={ownerAiInstruction}
              callLogs={callLogs}
              dutyAlarmLogs={dutyAlarmLogs}
              dutyAlarmSoundEnabled={dutyAlarmSoundEnabled}
              kickedEmails={kickedEmails}
              onToggleDutyAlarmSound={onToggleDutyAlarmSound}
              onAcknowledgeAlarms={onAcknowledgeAlarms}
              onTriggerEmployeeAway={onTriggerEmployeeAway}
              onReturnEmployeeToDuty={onReturnEmployeeToDuty}
              onStrikeMember={onStrikeMember}
              onKickMember={onKickMember}
              onOpenOrderDetails={onOpenOrderDetails}
              onToggleStaffShortageAi={onToggleStaffShortageAi}
              onUpdateOwnerAiInstruction={onUpdateOwnerAiInstruction}
              onDeployAiToAllPending={onDeployAiToAllPending}
              onSendOrderQuestion={onSendOrderQuestion}
              onStartVoiceCall={onStartVoiceCall}
              onAddMember={onAddTeamMember}
              onMarkInviteSent={onMarkInviteSent}
              onToggleMemberActive={onToggleTeamMemberActive}
              onToggleAiCover={onToggleAiCover}
              onAddSampleRoster={onAddSampleRoster}
              onSubmitSickReport={onSubmitSickReport}
              onApproveSickReport={onApproveSickReport}
              onDismissSickReport={onDismissSickReport}
              onMarkOrderDone={onMarkOrderDone}
              onReassignOrder={onReassignOrder}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'cobra' && (
            <CobraMillionDollarPanel
              isOwner={isOwner}
              ownerEmail={ownerEmail}
              ownerVoiceProfile={ownerVoiceProfile}
              onlineEmployeesCount={onlineEmployeesCount}
              enabled={staffShortageAiMode}
              safetyStatus={cobraSafetyStatus}
              deadlineAt={cobraDeadlineAt}
              ownerInstruction={ownerAiInstruction}
              assignments={orderAssignments}
              callLogs={callLogs}
              resetLogs={cobraResetLogs}
              activePhone={activeCobraPhone}
              activeOrderId={activeCobraOrderId}
              phoneLookups={phoneLookups}
              onSaveOwnerVoiceProfile={onSaveOwnerVoiceProfile}
              onClearOwnerVoiceProfile={onClearOwnerVoiceProfile}
              onChangeActivePhone={onChangeActiveCobraPhone}
              onTracePhone={onTracePhone}
              onTriggerPendingAiReplyNow={onTriggerPendingAiReplyNow}
              onToggleOn={onToggleStaffShortageAi}
              onUpdateInstruction={onUpdateOwnerAiInstruction}
              onDeployToPending={onDeployAiToAllPending}
              onStartVoiceCall={onStartVoiceCall}
              onTriggerWarningTest={onTriggerCobraWarningTest}
              onSimulateOutOfControl={onSimulateCobraOutOfControl}
              onResetSafety={onResetCobraSafety}
              onOpenRecordings={() => onChangeTab('baba-recordings')}
            />
          )}

          {activeTab === 'baba-recordings' && (
            <BabaRecordingsPanel
              isOwner={isOwner}
              ownerEmail={ownerEmail}
              ownerVoiceProfile={ownerVoiceProfile}
              callLogs={callLogs}
              assignments={orderAssignments}
              onUpdateCallReview={onUpdateCallReview}
            />
          )}

          {activeTab === 'ali-ai' && isOwner && (
            <AliAiPanel
              isOwner={isOwner}
              ownerEmail={ownerEmail}
              monitoringEnabled={aliMonitoringEnabled}
              securityStatus={aliSecurityStatus}
              sessionToken={aliSessionToken}
              metrics={aliMetrics}
              logs={aliLogs}
              onToggleMonitoring={onAliToggleMonitoring}
              onSoftRestart={onAliSoftRestart}
              onReportLagComplaint={onAliReportLagComplaint}
              onForceSafeReload={onAliForceSafeReload}
              onRunIntegrityScan={onAliRunIntegrityScan}
              onSimulateTamperTest={onAliSimulateTamperTest}
              onSimulateRequestBurst={onAliSimulateRequestBurst}
              onRotateTokenAndUnlock={onAliRotateTokenAndUnlock}
              onClearLogs={onAliClearLogs}
              connectedStats={
                aliConnectedStats || {
                  productsCount: products.length,
                  activeOrdersCount: orderAssignments.filter((a) => a.status === 'active').length,
                  activeTeamCount: teamMembers.filter((m) => m.active).length,
                  activeSalesCount: saleSlots.filter((s) => s.active && s.percent > 0).length,
                }
              }
            />
          )}

          {activeTab === 'orders' && (
            <AccountView
              verifiedEmail={verifiedEmail}
              isOwner={isOwner}
              isMember={hasMembership}
              onGoToSellGate={() => {
                onClose();
                onJumpToEmailGate();
              }}
              onSignOutSeller={() => {
                onSignOut();
                onClose();
              }}
              orders={orders}
              orderAssignments={orderAssignments}
              callLogs={callLogs}
              onSendOrderQuestion={onSendOrderQuestion}
              onStartVoiceCall={isOwner ? onStartVoiceCall : undefined}
              savedShipping={savedShipping}
              onSaveShipping={onSaveShipping}
              onAdvanceOrderStatus={onAdvanceOrderStatus}
            />
          )}

          {activeTab === 'account' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Account & Role Gate */}
              <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Account & Role
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider leading-none ${
                      isOwner ? 'bg-[#DC2626] text-white' : 'bg-[#111827] text-white'
                    }`}
                  >
                    {isOwner && <Crown className="w-2.5 h-2.5" />}
                    {isOwner ? 'OWNER' : 'PEOPLE PERSON'}
                  </span>
                </div>

                {verifiedEmail ? (
                  <div className="space-y-3">
                    <p className="text-xs sm:text-sm text-gray-700 inline-flex items-center gap-1.5 break-all">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <strong className="text-gray-900">{verifiedEmail}</strong>
                    </p>
                    <p className="text-xs text-gray-500">
                      Membership:{' '}
                      <strong className={hasMembership ? 'text-emerald-700' : 'text-gray-700'}>
                        {isOwner
                          ? membershipModeActive
                            ? 'OWNER FREE (89% OFF Live)'
                            : 'OWNER FREE (89% Mode Closed)'
                          : membership.active
                          ? membershipModeActive
                            ? 'Active Member (89% OFF Live)'
                            : 'Active Member (89% Mode Closed)'
                          : coins >= MEMBERSHIP_COIN_COST
                          ? 'Ready to Claim!'
                          : `${coins.toLocaleString('en-PK')} / ${MEMBERSHIP_COIN_COST.toLocaleString('en-PK')} Coins`}
                      </strong>
                    </p>
                    {currentTeamMate && !isOwner && (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-900">
                            Assigned Team Mate · {currentTeamMate.roleLabel}
                          </span>
                          <span
                            className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                              isMemberOnDuty(currentTeamMate)
                                ? 'bg-emerald-600 text-white'
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            {isMemberOnDuty(currentTeamMate) ? 'On Duty' : 'Off Duty'}
                          </span>
                        </div>
                        <p className="text-xs text-emerald-900">
                          Shift: <strong className="tabular-nums">{formatDutyWindow(currentTeamMate)}</strong>
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenNotifications();
                          }}
                          className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:underline cursor-pointer"
                        >
                          <Bell className="w-3.5 h-3.5" />
                          View My Duty Orders
                        </button>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onJumpToEmailGate();
                        }}
                        className="h-9 px-3.5 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        Go to Seller Studio
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSignOut();
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs sm:text-sm text-gray-600">
                      No email verified yet. Verify your email to unlock Selling (photo upload, PKR price, stock & description) or sign in as Owner.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onJumpToEmailGate();
                      }}
                      className="h-9 px-4 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                    >
                      Verify Email to Sell
                    </button>
                  </div>
                )}
              </div>

              {/* Sound & Display Prefs */}
              <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500 block">
                  Sound & Display
                </span>

                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="inline-flex items-center gap-2 text-sm text-gray-800">
                    {preferences.soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-[#DC2626]" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-gray-400" />
                    )}
                    Game Sound Effects
                  </span>
                  <input
                    type="checkbox"
                    checked={preferences.soundEnabled}
                    onChange={(e) => onUpdatePreferences({ soundEnabled: e.target.checked })}
                    className="w-4 h-4 accent-[#DC2626]"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-sm text-gray-800">Compact Product Grid</span>
                  <input
                    type="checkbox"
                    checked={preferences.compactGrid}
                    onChange={(e) => onUpdatePreferences({ compactGrid: e.target.checked })}
                    className="w-4 h-4 accent-[#DC2626]"
                  />
                </label>
              </div>

              <div className="md:col-span-2 bg-white rounded-2xl border border-gray-200 p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src="/assets/aistudio/Big_Bazaar_Luxury_Shopping_Logo_14c29abe.png"
                    alt="Big Bazaar Luxury Shopping Logo"
                    className="w-14 h-14 rounded-xl object-contain ring-1 ring-amber-300/60 shadow-xs shrink-0 bg-black p-0.5"
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500 block">
                      Big Bazaar App Icon
                    </span>
                    <p className="text-xs text-gray-600 mt-0.5">
                      Save the official Big Bazaar Luxury Shopping Logo PNG directly to your phone gallery or downloads.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="settings-save-logo-button"
                  onClick={() => {
                    void downloadBigBazaarLogo();
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold cursor-pointer shrink-0 transition-colors"
                >
                  <ImageDown className="w-3.5 h-3.5" />
                  <span>Save Logo to Gallery</span>
                </button>
              </div>

              {/* Teammate Sick / Leave Report File (accessible directly to signed-in Team Mates) */}
              {currentTeamMate && !isOwner && (
                <div className="md:col-span-2">
                  <SickReportForm
                    teamMembers={teamMembers}
                    defaultMember={currentTeamMate}
                    defaultEmail={verifiedEmail}
                    onSubmitReport={onSubmitSickReport}
                  />
                </div>
              )}

              {/* Storage Reset */}
              <div className="md:col-span-2 bg-white rounded-2xl border border-red-200 p-5 space-y-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-red-800 block">
                  Local Data Reset
                </span>
                <p className="text-xs text-gray-600">
                  Resets saved listings, cart, orders, delivery address, coins, Wheel Spin cooldown & bonus spins, membership, paid unlocks, team reports, and all 4 sale slots in this browser.
                </p>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-red-300 bg-white text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Browser Data
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-gray-700 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetStorage();
                        setConfirmReset(false);
                        onClose();
                      }}
                      className="h-9 px-3.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold hover:bg-[#B91C1C] cursor-pointer"
                    >
                      Confirm Full Reset
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
          </Suspense>
        </div>
      </div>
    </div>
  );
}
