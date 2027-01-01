import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Bell, Download, ExternalLink, Gift, Settings, Share, Truck, X } from 'lucide-react';
import { ActiveSalesStrip } from './components/ActiveSalesStrip';
import { Agent10SidebarCard } from './components/Agent10SidebarCard';
import { BottomNav } from './components/BottomNav';
import type { SavedShippingInfo } from './components/CartCheckoutDrawer';
import type { CoinPayMethod } from './components/CoinCheckoutModal';
import {
  COBRA_CYCLE_TOTAL_MS,
  COBRA_WARNING_WINDOW_MS,
} from './components/CobraMillionDollarPanel';
import { CobraWarningBanner } from './components/CobraWarningBanner';
import type { CoinPack } from './components/CoinShopSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import type { GameState } from './components/GamePanel';
import { Header } from './components/Header';
import { LeftActionDock } from './components/LeftActionDock';
import {
  MEMBERSHIP_CASH_PKR,
  MEMBERSHIP_COIN_COST,
  type MembershipState,
} from './components/MembershipCard';
import { AcceptInviteInstallScreen } from './components/AcceptInviteInstallScreen';
import { AudioProvider } from './components/AudioPlayerContext';
import { AudioPlayerDrawer } from './components/AudioPlayerDrawer';
import { EmployeeWorkspace } from './components/EmployeeWorkspace';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProductCard } from './components/ProductCard';
import { SplashScreen } from './components/SplashScreen';
import type { AppPreferences, SettingsTab } from './components/SettingsDrawer';
import { TeamInviteDecisionModal } from './components/TeamInviteDecisionModal';
import { TeamInviteErrorModal } from './components/TeamInviteErrorModal';
import { Toast, type ToastState } from './components/Toast';
import { NotificationsDrawer, TopOrderBanner } from './components/TopOrderBanner';
import type { VoiceCallTarget } from './components/VoiceCallModal';
import {
  ALI_BURST_MAX_ACTIONS,
  ALI_BURST_WINDOW_MS,
  ALI_SOFT_RESTART_COOLDOWN_MS,
  ALI_STALL_THRESHOLD_MS,
  appendAliLogs,
  auditLocalStorageIntegrity,
  createAliLogEntry,
  createAliSessionToken,
  type AliEventCategory,
  type AliHealthMetrics,
  type AliLogEntry,
  type AliSecurityStatus,
} from './utils/aliGuard';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  createAlertsQueueAdapter,
  getBrowserNotificationPermission,
  requestOwnerBrowserNotificationPermission,
  showOwnerOrderBrowserNotification,
  type BrowserNotificationPermissionState,
} from './utils/alertsQueueAdapter';
import { stopSpeechSafe } from './utils/speech';
import { flushStorageWrites, scheduleStorageWrite } from './utils/storage';
import { acceptTeamInviteViaApi, declineTeamInviteViaApi } from './utils/teamInviteEmail';
import {
  clearPendingEmployeeInvite,
  createTeamMemberFromInvite,
  isStandalonePwa,
  normalizeInviteEmail,
  readPendingEmployeeInvite,
  resolveStrictAppRole,
  savePendingEmployeeInvite,
  type PendingEmployeeInvite,
} from './utils/pendingEmployeeInvite';

const CartCheckoutDrawer = lazy(() =>
  import('./components/CartCheckoutDrawer').then((m) => ({ default: m.CartCheckoutDrawer }))
);
const CoinCheckoutModal = lazy(() =>
  import('./components/CoinCheckoutModal').then((m) => ({ default: m.CoinCheckoutModal }))
);
const FullOrderDetailsModal = lazy(() =>
  import('./components/FullOrderDetailsModal').then((m) => ({ default: m.FullOrderDetailsModal }))
);
const PaidUnlockModal = lazy(() =>
  import('./components/PaidUnlockModal').then((m) => ({ default: m.PaidUnlockModal }))
);
const ProductDetailModal = lazy(() =>
  import('./components/ProductDetailModal').then((m) => ({ default: m.ProductDetailModal }))
);
const SellView = lazy(() =>
  import('./components/SellView').then((m) => ({ default: m.SellView }))
);
const SettingsDrawer = lazy(() =>
  import('./components/SettingsDrawer').then((m) => ({ default: m.SettingsDrawer }))
);
const VoiceCallModal = lazy(() =>
  import('./components/VoiceCallModal').then((m) => ({ default: m.VoiceCallModal }))
);
import {
  MAX_STRIKES,
  ORDER_SLA_MS,
  buildAiReply,
  buildConversationalSupportReply,
  buildDirectTeamInviteUrl,
  createInviteToken,
  formatDutyWindow,
  isMemberOnDuty,
  pickHumanPacedDelayMs,
  playDutyAlarmBeep,
  INVITE_EXPIRY_MS,
  resolveSynchronousTeamEntry,
  type CallReviewStatus,
  type CobraResetLogEntry,
  type CobraSafetyStatus,
  type DutyAlarmLogEntry,
  type OrderAssignment,
  type SickReport,
  type TeamInviteError,
  type TeamInviteRecord,
  type TeamMember,
  type VoiceCallLog,
} from './types/team';
import { lookupPhoneRegion, type PhoneLookupResult } from './utils/phoneLookup';
import type { OwnerVoiceProfile } from './utils/voiceSynthesisAdapter';
import {
  OWNER_EMAIL,
  isOwnerEmail,
  type LockedPanelType,
  type PaidUnlockState,
} from './config/owner';
import {
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  calcDiscountPercent,
} from './data/catalog';
import { productMatchesSmartQuery } from './data/search';
import type {
  AppTab,
  CartItem,
  DiscountLogEntry,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductCategory,
  Review,
  SaleSlot,
} from './types/marketplace';
import {
  DEFAULT_SALE_SLOTS,
  computeProductSaleBreakdown,
  describeSaleScope,
  saleSlotAppliesToProduct,
} from './utils/sales';

const STORAGE_KEYS = {
  ownerEmail: 'big_bazaar_owner_email_v1',
  verifiedEmail: 'big_bazaar_verified_email_v1',
  products: 'big_bazaar_products_v1',
  saleSlots: 'big_bazaar_sale_slots_v1',
  discountLog: 'big_bazaar_discount_log_v1',
  paidUnlocks: 'big_bazaar_paid_unlocks_v1',
  gameState: 'big_bazaar_game_state_v1',
  membership: 'big_bazaar_membership_v1',
  membershipMode: 'big_bazaar_membership_mode_v1',
  preferences: 'big_bazaar_preferences_v1',
  cart: 'big_bazaar_cart_v1',
  orders: 'big_bazaar_orders_v1',
  reviews: 'big_bazaar_reviews_v1',
  shipping: 'big_bazaar_shipping_v1',
  teamMembers: 'big_bazaar_team_v1',
  teamInvites: 'big_bazaar_team_invites_v1',
  orderAssignments: 'big_bazaar_order_sla_v1',
  sickReports: 'big_bazaar_sick_reports_v1',
  staffShortageAi: 'big_bazaar_staff_shortage_ai_v1',
  ownerAiInstruction: 'big_bazaar_owner_ai_instruction_v1',
  ownerVoiceProfile: 'big_bazaar_owner_voice_profile_v1',
  callLogs: 'big_bazaar_voice_call_logs_v1',
  cobraSafetyStatus: 'big_bazaar_cobra_safety_status_v1',
  cobraDeadlineAt: 'big_bazaar_cobra_deadline_v1',
  cobraResetLogs: 'big_bazaar_cobra_reset_logs_v1',
  phoneLookups: 'big_bazaar_phone_lookups_v1',
  activeCobraPhone: 'big_bazaar_active_cobra_phone_v1',
  activeCobraOrderId: 'big_bazaar_active_cobra_order_id_v1',
  dutyAlarmLogs: 'big_bazaar_duty_alarm_logs_v1',
  dutyAlarmSoundEnabled: 'big_bazaar_duty_alarm_sound_v1',
  kickedEmails: 'big_bazaar_kicked_emails_v1',
  dockCollapsed: 'big_bazaar_dock_collapsed_v1',
  aliLogs: 'big_bazaar_ali_logs_v1',
  aliMetrics: 'big_bazaar_ali_metrics_v1',
  aliMonitoring: 'big_bazaar_ali_monitoring_v1',
  aliSecurityStatus: 'big_bazaar_ali_security_status_v1',
  aliToken: 'big_bazaar_ali_token_v1',
  likedProducts: 'big_bazaar_liked_products_v1',
} as const;

const LEGACY_KEYS = {
  verifiedEmail: 'bazaarly_verified_email_v1',
  products: 'bazaarly_products_v4',
  discountLog: 'bazaarly_discount_log_v1',
  cart: 'bazaarly_cart_v2',
  orders: 'bazaarly_orders_v2',
  reviews: 'bazaarly_reviews_v2',
  shipping: 'bazaarly_shipping_v2',
} as const;

function readStorage<T>(key: string, fallback: T, legacyKey?: string): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
    if (legacyKey) {
      const legacyRaw = window.localStorage.getItem(legacyKey);
      if (legacyRaw) return JSON.parse(legacyRaw) as T;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function hydrateProductDiscount(p: Product): Product {
  const computed =
    typeof p.discountPercent === 'number'
      ? p.discountPercent
      : calcDiscountPercent(p.price, p.originalPrice);
  const reason =
    p.discountReason !== undefined
      ? p.discountReason
      : computed === 50
      ? 'Christmas Sale'
      : computed > 0
      ? 'Special Sale'
      : '';
  return {
    ...p,
    discountPercent: computed,
    discountReason: reason,
  };
}

function loadInitialProducts(): Product[] {
  const saved = readStorage<Product[] | null>(
    STORAGE_KEYS.products,
    null,
    LEGACY_KEYS.products
  );
  if (saved && saved.length > 0) return saved.map(hydrateProductDiscount);
  return INITIAL_PRODUCTS;
}

function loadInitialSaleSlots(): SaleSlot[] {
  const saved = readStorage<SaleSlot[] | null>(STORAGE_KEYS.saleSlots, null);
  if (saved && Array.isArray(saved) && saved.length === 4) {
    return saved;
  }
  return DEFAULT_SALE_SLOTS;
}

function MarketplaceApp() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSaleFilterId, setActiveSaleFilterId] = useState<string | null>(null);

  // Synchronous frame-1 team entry resolution — matches signed-in or #team?email=...
  // invite link BEFORE rendering the storefront (no setTimeout, no splash, no delay).
  // External platforms like Google AI Studio cannot be force-redirected by third-party
  // web apps due to browser security; direct zero-delay routing works inside Big Bazaar.
  const initialTeamBootstrapRef = useRef<{
    teamMembers: TeamMember[];
    teamInvites: TeamInviteRecord[];
    kickedEmails: string[];
    resolution: ReturnType<typeof resolveSynchronousTeamEntry>;
  } | null>(null);
  if (initialTeamBootstrapRef.current === null) {
    const bootTeamRaw = readStorage<TeamMember[]>(STORAGE_KEYS.teamMembers, []);
    const bootInvitesRaw = readStorage<TeamInviteRecord[]>(STORAGE_KEYS.teamInvites, []);
    const bootKicked = readStorage<string[]>(STORAGE_KEYS.kickedEmails, []);
    const bootStoredEmail = readStorage<string | null>(
      STORAGE_KEYS.verifiedEmail,
      null,
      LEGACY_KEYS.verifiedEmail
    );
    const bootPendingInvite = readPendingEmployeeInvite();
    const bootStandalone = isStandalonePwa();
    const resolution = resolveSynchronousTeamEntry({
      storedEmail: bootStoredEmail,
      teamMembers: bootTeamRaw,
      teamInvites: bootInvitesRaw,
      kickedEmails: bootKicked,
      ownerEmail: OWNER_EMAIL,
      pendingInvite: bootPendingInvite,
      isStandalone: bootStandalone,
    });

    if (resolution.shouldSavePendingInvite && resolution.pendingInstallInvite) {
      savePendingEmployeeInvite(resolution.pendingInstallInvite);
    }

    let bootTeam = bootTeamRaw;
    let bootInvites = bootInvitesRaw;
    if (resolution.shouldMarkJoined && resolution.matchedTeammate) {
      const joinedIso = new Date().toISOString();
      const targetId = resolution.matchedTeammate.id;
      const targetEmail = resolution.matchedTeammate.email.trim().toLowerCase();
      bootTeam = bootTeamRaw.map((m) =>
        m.id === targetId
          ? {
              ...m,
              inviteStatus: 'joined',
              joinedAt: m.joinedAt || joinedIso,
            }
          : m
      );
      bootInvites = bootInvitesRaw.map((inv) =>
        inv.memberId === targetId || inv.email.trim().toLowerCase() === targetEmail
          ? {
              ...inv,
              status: 'joined',
              joinedAt: inv.joinedAt || joinedIso,
            }
          : inv
      );
    } else if (resolution.shouldMarkDeclined && resolution.declinedMemberId) {
      const declinedIso = new Date().toISOString();
      const targetId = resolution.declinedMemberId;
      bootTeam = bootTeamRaw.map((m) =>
        m.id === targetId
          ? {
              ...m,
              inviteStatus: 'declined',
              declinedAt: declinedIso,
            }
          : m
      );
      bootInvites = bootInvitesRaw.map((inv) =>
        inv.memberId === targetId
          ? {
              ...inv,
              status: 'declined',
              declinedAt: declinedIso,
            }
          : inv
      );
    }

    // Materialize a joined TeamMember on frame 1 when an accepted invite came
    // from a cross-device `?invite_email=...&role=employee` link or standalone relaunch.
    if (
      resolution.pendingInstallInvite?.status === 'accepted' &&
      !isOwnerEmail(resolution.pendingInstallInvite.email) &&
      !bootKicked.some(
        (e) => normalizeInviteEmail(e) === normalizeInviteEmail(resolution.pendingInstallInvite?.email)
      )
    ) {
      const acceptedInv = resolution.pendingInstallInvite;
      const acceptedEmail = normalizeInviteEmail(acceptedInv.email);
      const existingMatch = bootTeam.find(
        (m) => normalizeInviteEmail(m.email) === acceptedEmail
      );
      const materialized = createTeamMemberFromInvite(acceptedInv, existingMatch);
      bootTeam = existingMatch
        ? bootTeam.map((m) => (m.id === existingMatch.id ? materialized : m))
        : [materialized, ...bootTeam];
    }

    initialTeamBootstrapRef.current = {
      teamMembers: bootTeam,
      teamInvites: bootInvites,
      kickedEmails: bootKicked,
      resolution,
    };
  }
  const initialBoot = initialTeamBootstrapRef.current;

  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(
    () => initialBoot.resolution.effectiveEmail
  );
  const [products, setProducts] = useState<Product[]>(() => loadInitialProducts());
  const [saleSlots, setSaleSlots] = useState<SaleSlot[]>(() => loadInitialSaleSlots());
  const [discountHistory, setDiscountHistory] = useState<DiscountLogEntry[]>(() =>
    readStorage<DiscountLogEntry[]>(STORAGE_KEYS.discountLog, [], LEGACY_KEYS.discountLog)
  );
  const [paidUnlocks, setPaidUnlocks] = useState<PaidUnlockState>(() =>
    readStorage<PaidUnlockState>(STORAGE_KEYS.paidUnlocks, {
      ownerPanel: false,
      gamePanel: false,
    })
  );
  const [gameState, setGameState] = useState<GameState>(() => {
    const saved = readStorage<Partial<GameState>>(STORAGE_KEYS.gameState, {});
    return {
      coins: typeof saved.coins === 'number' ? saved.coins : 100,
      bestStreak: typeof saved.bestStreak === 'number' ? saved.bestStreak : 0,
      spinsCount: typeof saved.spinsCount === 'number' ? saved.spinsCount : 0,
      vouchers: Array.isArray(saved.vouchers) ? saved.vouchers : [],
      lastSpinAt: typeof saved.lastSpinAt === 'number' ? saved.lastSpinAt : null,
      bonusSpins: typeof saved.bonusSpins === 'number' ? saved.bonusSpins : 0,
    };
  });
  const [membership, setMembership] = useState<MembershipState>(() =>
    readStorage<MembershipState>(STORAGE_KEYS.membership, { active: false })
  );
  const [membershipModeActive, setMembershipModeActive] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.membershipMode, true)
  );
  const [preferences, setPreferences] = useState<AppPreferences>(() =>
    readStorage<AppPreferences>(STORAGE_KEYS.preferences, {
      soundEnabled: true,
      compactGrid: false,
    })
  );
  const [cart, setCart] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(STORAGE_KEYS.cart, [], LEGACY_KEYS.cart)
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    readStorage<Order[]>(STORAGE_KEYS.orders, [], LEGACY_KEYS.orders)
  );
  const [reviewsByProduct, setReviewsByProduct] = useState<Record<string, Review[]>>(() =>
    readStorage<Record<string, Review[]>>(
      STORAGE_KEYS.reviews,
      INITIAL_REVIEWS,
      LEGACY_KEYS.reviews
    )
  );
  const [likedProductIds, setLikedProductIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.likedProducts, [])
  );
  const [savedShipping, setSavedShipping] = useState<SavedShippingInfo>(() =>
    readStorage<SavedShippingInfo>(
      STORAGE_KEYS.shipping,
      { fullName: '', phone: '', city: '', postalCode: '', address: '' },
      LEGACY_KEYS.shipping
    )
  );
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(() => initialBoot.teamMembers);
  const [teamInvites, setTeamInvites] = useState<TeamInviteRecord[]>(() => initialBoot.teamInvites);
  const [orderAssignments, setOrderAssignments] = useState<OrderAssignment[]>(() =>
    readStorage<OrderAssignment[]>(STORAGE_KEYS.orderAssignments, [])
  );
  const [sickReports, setSickReports] = useState<SickReport[]>(() =>
    readStorage<SickReport[]>(STORAGE_KEYS.sickReports, [])
  );
  const [staffShortageAiMode, setStaffShortageAiMode] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.staffShortageAi, false)
  );
  const [ownerAiInstruction, setOwnerAiInstruction] = useState<string>(() =>
    readStorage<string>(
      STORAGE_KEYS.ownerAiInstruction,
      'Team is short right now, handle incoming orders, customer replies, and confirmation calls.'
    )
  );
  const [callLogs, setCallLogs] = useState<VoiceCallLog[]>(() =>
    readStorage<VoiceCallLog[]>(STORAGE_KEYS.callLogs, [])
  );
  const [cobraSafetyStatus, setCobraSafetyStatus] = useState<CobraSafetyStatus>(() =>
    readStorage<CobraSafetyStatus>(STORAGE_KEYS.cobraSafetyStatus, 'safe')
  );
  const [cobraDeadlineAt, setCobraDeadlineAt] = useState<number | null>(() =>
    readStorage<number | null>(STORAGE_KEYS.cobraDeadlineAt, null)
  );
  const [cobraResetLogs, setCobraResetLogs] = useState<CobraResetLogEntry[]>(() =>
    readStorage<CobraResetLogEntry[]>(STORAGE_KEYS.cobraResetLogs, [])
  );
  const [phoneLookups, setPhoneLookups] = useState<PhoneLookupResult[]>(() =>
    readStorage<PhoneLookupResult[]>(STORAGE_KEYS.phoneLookups, [])
  );
  const [activeCobraPhone, setActiveCobraPhone] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.activeCobraPhone, '')
  );
  const [activeCobraOrderId, setActiveCobraOrderId] = useState<string | null>(() =>
    readStorage<string | null>(STORAGE_KEYS.activeCobraOrderId, null)
  );
  const [dutyAlarmLogs, setDutyAlarmLogs] = useState<DutyAlarmLogEntry[]>(() =>
    readStorage<DutyAlarmLogEntry[]>(STORAGE_KEYS.dutyAlarmLogs, [])
  );
  const [dutyAlarmSoundEnabled, setDutyAlarmSoundEnabled] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.dutyAlarmSoundEnabled, true)
  );
  const [kickedEmails, setKickedEmails] = useState<string[]>(() => initialBoot.kickedEmails);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEYS.dockCollapsed);
      if (saved !== null) return JSON.parse(saved) as boolean;
    } catch {
      // Ignore
    }
    return typeof window !== 'undefined' ? window.innerWidth < 768 : false;
  });
  const [openOrderAssignmentId, setOpenOrderAssignmentId] = useState<string | null>(null);
  const [orderModalInitialStep, setOrderModalInitialStep] = useState<'details' | 'next'>('details');
  const [browserNotifPermission, setBrowserNotifPermission] =
    useState<BrowserNotificationPermissionState>(() => getBrowserNotificationPermission());
  const alertsQueue = useMemo(() => createAlertsQueueAdapter(), []);
  const [voiceCallTarget, setVoiceCallTarget] = useState<VoiceCallTarget | null>(null);
  const [ownerVoiceProfile, setOwnerVoiceProfile] = useState<OwnerVoiceProfile | null>(() =>
    readStorage<OwnerVoiceProfile | null>(STORAGE_KEYS.ownerVoiceProfile, null)
  );

  const [cartOpen, setCartOpen] = useState(false);
  const [cartStep, setCartStep] = useState<'cart' | 'checkout'>('cart');
  const [settingsOpen, setSettingsOpen] = useState<boolean>(
    () => initialBoot.resolution.shouldAutoOpenOwnerTeam
  );
  const [settingsTab, setSettingsTab] = useState<SettingsTab>(() =>
    initialBoot.resolution.shouldAutoOpenOwnerTeam ? 'team' : 'coins'
  );
  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(
    () => initialBoot.resolution.shouldAutoOpenEmployeeAlerts
  );
  const [pendingDecisionInvite, setPendingDecisionInvite] = useState<TeamMember | null>(
    () => initialBoot.resolution.pendingDecisionInvite
  );
  const [pendingInstallInvite, setPendingInstallInvite] = useState<PendingEmployeeInvite | null>(
    () =>
      initialBoot.resolution.pendingInstallInvite?.status === 'pending_install'
        ? initialBoot.resolution.pendingInstallInvite
        : null
  );
  const [inviteError, setInviteError] = useState<TeamInviteError | null>(
    () => initialBoot.resolution.inviteError
  );
  const promotePendingInviteRef = useRef<
    ((invite: PendingEmployeeInvite, source: 'install' | 'button') => void) | null
  >(null);
  const pwaInstall = usePWAInstall({
    onInstalled: () => {
      const latest = readPendingEmployeeInvite();
      if (latest && latest.status === 'pending_install') {
        promotePendingInviteRef.current?.(latest, 'install');
      }
    },
  });
  const [showPostJoinInstallBanner, setShowPostJoinInstallBanner] = useState(false);
  const [showLaunchSplash, setShowLaunchSplash] = useState<boolean>(true);
  const isPwaLaunch = useMemo(() => {
    if (typeof window === 'undefined') return false;
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('source') === 'pwa' || isStandalonePwa();
    } catch {
      return false;
    }
  }, []);
  const [selectedCoinPack, setSelectedCoinPack] = useState<CoinPack | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [unlockModalPanel, setUnlockModalPanel] = useState<LockedPanelType | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const shopRef = useRef<HTMLElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  // Ali AI (علی) — Owner-Only App Health, Lag-Recovery & Security Guard state
  const [aliMonitoringEnabled, setAliMonitoringEnabled] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.aliMonitoring, true)
  );
  const [aliSecurityStatus, setAliSecurityStatus] = useState<AliSecurityStatus>(() =>
    readStorage<AliSecurityStatus>(STORAGE_KEYS.aliSecurityStatus, 'secure')
  );
  const [aliSessionToken, setAliSessionToken] = useState<string>(() => {
    const existing = readStorage<string>(STORAGE_KEYS.aliToken, '');
    return existing || createAliSessionToken();
  });
  const [aliLogs, setAliLogs] = useState<AliLogEntry[]>(() =>
    readStorage<AliLogEntry[]>(STORAGE_KEYS.aliLogs, [])
  );
  const [aliMetrics, setAliMetrics] = useState<AliHealthMetrics>(() =>
    readStorage<AliHealthMetrics>(STORAGE_KEYS.aliMetrics, {
      avgFrameMs: 16.7,
      maxFrameMs: 16.7,
      stallCount: 0,
      requestBurstCount: 0,
      integrityIssues: 0,
      softRestarts: 0,
      lastScanAt: null,
    })
  );
  const [aliSoftRestartKey, setAliSoftRestartKey] = useState<number>(0);

  // Lightweight Ali AI refs (zero per-frame React re-renders)
  const aliFrameRef = useRef<{
    avgMs: number;
    maxMs: number;
    lastSoftRestartAt: number;
    samples: number;
  }>({
    avgMs: 16.7,
    maxMs: 16.7,
    lastSoftRestartAt: 0,
    samples: 0,
  });
  const aliActionTimestampsRef = useRef<number[]>([]);

  // Strict owner check: ONLY amiranaz1122@gmail.com grants OWNER status & free access
  const isOwner = isOwnerEmail(verifiedEmail);
  const ownerPanelUnlocked = isOwner || paidUnlocks.ownerPanel;
  const gamePanelUnlocked = isOwner || paidUnlocks.gamePanel;
  const membershipOwned = isOwner || membership.active;
  const effectiveMembershipActive = membershipOwned && membershipModeActive;

  // Strict role resolution (OWNER > EMPLOYEE > PEOPLE PERSON)
  const resolvedAppRole = useMemo(
    () =>
      resolveStrictAppRole({
        email: verifiedEmail,
        ownerEmail: OWNER_EMAIL,
        pendingInvite: pendingInstallInvite || readPendingEmployeeInvite(),
        teamMembers,
        kickedEmails,
      }),
    [verifiedEmail, pendingInstallInvite, teamMembers, kickedEmails]
  );

  // Recognized Team Mate (non-owner, non-kicked, non-declined verified email inside Owner's roster)
  const currentTeamMate = useMemo(() => {
    if (!verifiedEmail || isOwner || resolvedAppRole !== 'EMPLOYEE') return null;
    const normalized = verifiedEmail.trim().toLowerCase();
    if (kickedEmails.some((e) => e.trim().toLowerCase() === normalized)) return null;
    return (
      teamMembers.find(
        (m) => m.email.trim().toLowerCase() === normalized && m.inviteStatus !== 'declined'
      ) || null
    );
  }, [verifiedEmail, isOwner, resolvedAppRole, teamMembers, kickedEmails]);

  // Targeted notifications: Owner sees all; Teammate sees only their own assigned orders
  const visibleAssignments = useMemo(() => {
    if (isOwner) return orderAssignments;
    if (!currentTeamMate) return [];
    return orderAssignments.filter(
      (a) =>
        a.assignedEmail &&
        a.assignedEmail.toLowerCase() === currentTeamMate.email.toLowerCase()
    );
  }, [isOwner, currentTeamMate, orderAssignments]);

  const activeBannerAssignment = useMemo(() => {
    if (!isOwner && !currentTeamMate) return null;
    return (
      visibleAssignments.find((a) => !a.dismissedBanner && a.status !== 'completed') ||
      null
    );
  }, [isOwner, currentTeamMate, visibleAssignments]);

  const pendingReportsCount = sickReports.filter((r) => r.status === 'pending').length;
  const unackedAlarmsCount = dutyAlarmLogs.filter((l) => !l.acknowledged).length;

  const activeNotificationCount =
    visibleAssignments.filter((a) => a.status !== 'completed').length +
    (isOwner ? pendingReportsCount + unackedAlarmsCount : 0);

  function openSettings(tab: SettingsTab = 'coins') {
    if (
      !isOwner &&
      (tab === 'team' ||
        tab === 'cobra' ||
        tab === 'baba-recordings' ||
        tab === 'ali-ai')
    ) {
      if (currentTeamMate) {
        setNotificationsOpen(true);
        return;
      }
      setSettingsTab('coins');
      setSettingsOpen(true);
      return;
    }
    setSettingsTab(tab);
    setSettingsOpen(true);
  }

  function handleMarkOwnerAlertRead(assignmentId: string) {
    if (!isOwner) return;
    const existing = orderAssignments.find((a) => a.id === assignmentId);
    if (!existing || !existing.ownerUnread) return;
    const updated: OrderAssignment = { ...existing, ownerUnread: false };
    setOrderAssignments((prev) =>
      prev.map((a) => (a.id === assignmentId ? updated : a))
    );
    alertsQueue.updateAlert(updated);
  }

  function handleOpenOrderAssignment(
    assignmentId: string,
    step: 'details' | 'next' = 'details'
  ) {
    if (isOwner) {
      handleMarkOwnerAlertRead(assignmentId);
      setOrderModalInitialStep(step);
    } else {
      setOrderModalInitialStep('details');
    }
    setOpenOrderAssignmentId(assignmentId);
  }

  async function handleEnableOwnerBrowserAlerts() {
    if (!isOwner) return;
    const perm = await requestOwnerBrowserNotificationPermission();
    setBrowserNotifPermission(perm);
    if (perm === 'granted') {
      notify('Owner browser order notifications enabled!', 'success');
    } else if (perm === 'denied') {
      notify('Browser notifications are blocked in site settings.', 'info');
    } else {
      notify('Browser notifications are unavailable in this view.', 'info');
    }
  }

  function notify(
    message: string,
    tone: 'success' | 'info' | 'error' = 'success',
    action?: ToastState['action']
  ) {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, tone, action });
    toastTimerRef.current = window.setTimeout(() => setToast(null), action ? 5500 : 3200);
  }

  function jumpToSection(tab: AppTab) {
    if (tab === 'account') {
      openSettings('orders');
      return;
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Throttled, non-blocking LocalStorage persistence (flushes cleanly on tab hide/unload)
  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.ownerEmail, OWNER_EMAIL, 0);
  }, []);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.verifiedEmail, verifiedEmail ?? undefined, 250);
  }, [verifiedEmail]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.products, products, 6000);
  }, [products]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.saleSlots, saleSlots, 300);
  }, [saleSlots]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.discountLog, discountHistory, 6000);
  }, [discountHistory]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.paidUnlocks, paidUnlocks, 250);
  }, [paidUnlocks]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.gameState, gameState, 400);
  }, [gameState]);

  useEffect(() => {
    scheduleStorageWrite(
      STORAGE_KEYS.membership,
      { ...membership, ownerFree: isOwner, membershipModeActive },
      250
    );
    scheduleStorageWrite(STORAGE_KEYS.membershipMode, membershipModeActive, 250);
  }, [membership, isOwner, membershipModeActive]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.preferences, preferences, 300);
  }, [preferences]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.cart, cart, 250);
  }, [cart]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.orders, orders, 5000);
  }, [orders]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.reviews, reviewsByProduct, 6000);
  }, [reviewsByProduct]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.likedProducts, likedProductIds, 500);
  }, [likedProductIds]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.shipping, savedShipping, 500);
  }, [savedShipping]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.teamMembers, teamMembers, 400);
  }, [teamMembers]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.teamInvites, teamInvites, 400);
  }, [teamInvites]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.orderAssignments, orderAssignments, 6000);
  }, [orderAssignments]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.sickReports, sickReports, 6000);
  }, [sickReports]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.staffShortageAi, staffShortageAiMode, 250);
    scheduleStorageWrite(STORAGE_KEYS.ownerAiInstruction, ownerAiInstruction, 600);
  }, [staffShortageAiMode, ownerAiInstruction]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.callLogs, callLogs, 6000);
  }, [callLogs]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.ownerVoiceProfile, ownerVoiceProfile, 500);
  }, [ownerVoiceProfile]);

  useEffect(() => {
    scheduleStorageWrite(STORAGE_KEYS.cobraSafetyStatus, cobraSafetyStatus, 2000);
    scheduleStorageWrite(STORAGE_KEYS.cobraDeadlineAt, cobraDeadlineAt, 5000);
    scheduleStorageWrite(STORAGE_KEYS.cobraResetLogs, cobraResetLogs, 6000);
    scheduleStorageWrite(STORAGE_KEYS.phoneLookups, phoneLookups, 6000);
    scheduleStorageWrite(STORAGE_KEYS.activeCobraPhone, activeCobraPhone, 400);
    scheduleStorageWrite(STORAGE_KEYS.activeCobraOrderId, activeCobraOrderId, 400);
    scheduleStorageWrite(STORAGE_KEYS.dutyAlarmLogs, dutyAlarmLogs, 6000);
    scheduleStorageWrite(STORAGE_KEYS.dutyAlarmSoundEnabled, dutyAlarmSoundEnabled, 300);
    scheduleStorageWrite(STORAGE_KEYS.kickedEmails, kickedEmails, 400);
    scheduleStorageWrite(STORAGE_KEYS.dockCollapsed, dockCollapsed, 250);
    scheduleStorageWrite(STORAGE_KEYS.aliMonitoring, aliMonitoringEnabled, 400);
    scheduleStorageWrite(STORAGE_KEYS.aliSecurityStatus, aliSecurityStatus, 400);
    scheduleStorageWrite(STORAGE_KEYS.aliToken, aliSessionToken, 400);
    scheduleStorageWrite(STORAGE_KEYS.aliLogs, aliLogs, 6000);
    scheduleStorageWrite(STORAGE_KEYS.aliMetrics, aliMetrics, 6000);
  }, [
    cobraSafetyStatus,
    cobraDeadlineAt,
    cobraResetLogs,
    phoneLookups,
    activeCobraPhone,
    activeCobraOrderId,
    dutyAlarmLogs,
    dutyAlarmSoundEnabled,
    kickedEmails,
    dockCollapsed,
    aliMonitoringEnabled,
    aliSecurityStatus,
    aliSessionToken,
    aliLogs,
    aliMetrics,
  ]);

  // Promote a pending employee invite into an active EMPLOYEE session (called on
  // `appinstalled`, standalone launch, or clicking "Accept & Enter EMPLOYEE Workspace").
  const promotePendingInviteToEmployee = useCallback(
    (inviteToPromote: PendingEmployeeInvite, source: 'install' | 'button') => {
      const cleanEmail = normalizeInviteEmail(inviteToPromote.email);
      if (!cleanEmail || isOwnerEmail(cleanEmail)) return;
      if (kickedEmails.some((e) => normalizeInviteEmail(e) === cleanEmail)) {
        setInviteError({
          code: 'kicked',
          message: `Access for ${cleanEmail} has been revoked by the Big Bazaar Owner.`,
          attemptedEmail: cleanEmail,
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const accepted: PendingEmployeeInvite = {
        ...inviteToPromote,
        email: cleanEmail,
        role: 'employee',
        status: 'accepted',
        acceptedAt: inviteToPromote.acceptedAt || nowIso,
        installedAt: source === 'install' ? nowIso : inviteToPromote.installedAt,
      };
      savePendingEmployeeInvite(accepted);

      setTeamMembers((prev) => {
        const existing = prev.find((m) => normalizeInviteEmail(m.email) === cleanEmail);
        const materialized = createTeamMemberFromInvite(accepted, existing);
        return existing
          ? prev.map((m) => (m.id === existing.id ? materialized : m))
          : [materialized, ...prev];
      });
      setTeamInvites((prev) =>
        prev.map((inv) =>
          normalizeInviteEmail(inv.email) === cleanEmail
            ? { ...inv, status: 'joined', joinedAt: inv.joinedAt || nowIso, declinedAt: undefined }
            : inv
        )
      );
      setVerifiedEmail(cleanEmail);
      setPendingInstallInvite(null);
      setPendingDecisionInvite(null);
      setInviteError(null);
      setSettingsOpen(false);
      setNotificationsOpen(false);
      void acceptTeamInviteViaApi({
        inviteToken: accepted.inviteToken || '',
        email: cleanEmail,
      });
      notify('EMPLOYEE workspace (Alerts, Orders & Address) opened.', 'success');
    },
    [kickedEmails]
  );

  useEffect(() => {
    promotePendingInviteRef.current = promotePendingInviteToEmployee;
  }, [promotePendingInviteToEmployee]);

  // Live #team / ?invite_email=...&role=employee routing inside the Big Bazaar app URL
  // (initial frame-1 routing already happened synchronously before first render).
  useEffect(() => {
    function handleTeamHashChange() {
      const resolved = resolveSynchronousTeamEntry({
        storedEmail: verifiedEmail,
        teamMembers,
        teamInvites,
        kickedEmails,
        ownerEmail: OWNER_EMAIL,
        pendingInvite: readPendingEmployeeInvite(),
        isStandalone: isStandalonePwa(),
      });
      if (!resolved.isTeamRoute) return;
      if (resolved.shouldSavePendingInvite && resolved.pendingInstallInvite) {
        savePendingEmployeeInvite(resolved.pendingInstallInvite);
      }
      if (resolved.inviteError) {
        setPendingDecisionInvite(null);
        setPendingInstallInvite(null);
        setInviteError(resolved.inviteError);
        return;
      }
      setInviteError(null);
      if (resolved.shouldAutoOpenOwnerTeam) {
        setSettingsTab('team');
        setSettingsOpen(true);
      } else if (resolved.pendingInstallInvite?.status === 'pending_install') {
        setPendingDecisionInvite(null);
        setPendingInstallInvite(resolved.pendingInstallInvite);
      } else if (resolved.pendingInstallInvite?.status === 'accepted') {
        promotePendingInviteToEmployee(
          resolved.pendingInstallInvite,
          isStandalonePwa() ? 'install' : 'button'
        );
      } else if (resolved.pendingInstallInvite?.status === 'declined') {
        setPendingInstallInvite(null);
        setPendingDecisionInvite(null);
        setNotificationsOpen(false);
        notify('Invitation declined. Continuing as PEOPLE PERSON.', 'info');
      } else if (resolved.shouldMarkDeclined && resolved.declinedMemberId) {
        const declinedIso = new Date().toISOString();
        const targetId = resolved.declinedMemberId;
        setTeamMembers((prev) =>
          prev.map((m) =>
            m.id === targetId ? { ...m, inviteStatus: 'declined', declinedAt: declinedIso } : m
          )
        );
        setTeamInvites((prev) =>
          prev.map((inv) =>
            inv.memberId === targetId ? { ...inv, status: 'declined', declinedAt: declinedIso } : inv
          )
        );
        setPendingDecisionInvite(null);
        setPendingInstallInvite(null);
        setNotificationsOpen(false);
        if (resolved.effectiveEmail !== verifiedEmail) {
          setVerifiedEmail(resolved.effectiveEmail);
        }
        notify('Invitation declined. Continuing as PEOPLE PERSON.', 'info');
      } else if (resolved.pendingDecisionInvite) {
        setPendingDecisionInvite(resolved.pendingDecisionInvite);
      } else if (resolved.matchedTeammate && resolved.shouldAutoOpenEmployeeAlerts) {
        setPendingDecisionInvite(null);
        setPendingInstallInvite(null);
        if (resolved.resolvedFromInviteLink && resolved.effectiveEmail) {
          setVerifiedEmail(resolved.effectiveEmail);
        }
        if (resolved.shouldMarkJoined) {
          const joinedIso = new Date().toISOString();
          const targetId = resolved.matchedTeammate.id;
          const targetEmail = resolved.matchedTeammate.email.trim().toLowerCase();
          setTeamMembers((prev) =>
            prev.map((m) =>
              m.id === targetId
                ? { ...m, inviteStatus: 'joined', joinedAt: m.joinedAt || joinedIso }
                : m
            )
          );
          setTeamInvites((prev) =>
            prev.map((inv) =>
              inv.memberId === targetId || inv.email.trim().toLowerCase() === targetEmail
                ? { ...inv, status: 'joined', joinedAt: inv.joinedAt || joinedIso }
                : inv
            )
          );
        }
        setNotificationsOpen(true);
      }
    }
    window.addEventListener('hashchange', handleTeamHashChange);
    return () => window.removeEventListener('hashchange', handleTeamHashChange);
  }, [verifiedEmail, teamMembers, teamInvites, kickedEmails, promotePendingInviteToEmployee]);

  // Live shared Owner-First AlertsQueueAdapter sync (BroadcastChannel + storage event + optional remote API).
  // Incoming customer orders ALWAYS notify Owner Alerts first, then route via Owner's `Next` dispatch.
  useEffect(() => {
    const unsubscribe = alertsQueue.subscribe({
      onNewOrderAlert: (incomingOrder, incomingAssignment) => {
        setOrders((prev) =>
          prev.some((o) => o.id === incomingOrder.id) ? prev : [incomingOrder, ...prev]
        );
        setOrderAssignments((prev) =>
          prev.some((a) => a.id === incomingAssignment.id)
            ? prev
            : [incomingAssignment, ...prev]
        );
        if (isOwnerRef.current) {
          showOwnerOrderBrowserNotification(incomingAssignment);
          notify(
            `New order ${incomingAssignment.orderNumber} arrived in Owner Alerts! Open to click Next.`,
            'success',
            {
              label: 'Open',
              onClick: () => {
                setOrderModalInitialStep('details');
                setOpenOrderAssignmentId(incomingAssignment.id);
              },
            }
          );
        } else if (
          currentTeamMate &&
          incomingAssignment.assignedEmail &&
          incomingAssignment.assignedEmail.toLowerCase() ===
            currentTeamMate.email.toLowerCase()
        ) {
          notify(
            `New order alert: ${incomingAssignment.orderNumber}!`,
            'success',
            {
              label: 'Open',
              onClick: () => {
                setOrderModalInitialStep('details');
                setOpenOrderAssignmentId(incomingAssignment.id);
              },
            }
          );
        }
      },
      onAssignmentUpdated: (updated) => {
        const isAssignedToCurrentEmployee =
          !isOwnerRef.current &&
          Boolean(currentTeamMate) &&
          Boolean(updated.assignedEmail) &&
          updated.assignedEmail!.toLowerCase() === currentTeamMate!.email.toLowerCase();

        setOrderAssignments((prev) => {
          const prevItem = prev.find((a) => a.id === updated.id);
          if (
            isAssignedToCurrentEmployee &&
            updated.status === 'active' &&
            updated.ownerTriageStatus === 'dispatched_employee' &&
            (!prevItem ||
              prevItem.assignedEmail?.toLowerCase() !==
                updated.assignedEmail?.toLowerCase())
          ) {
            notify(
              `Order ${updated.orderNumber} assigned to your Alerts!`,
              'success',
              {
                label: 'Open',
                onClick: () => {
                  setOrderModalInitialStep('details');
                  setOpenOrderAssignmentId(updated.id);
                },
              }
            );
          }
          return prevItem
            ? prev.map((a) => (a.id === updated.id ? updated : a))
            : [updated, ...prev];
        });
      },
      onStorageSnapshot: (snapshot) => {
        setOrderAssignments(snapshot);
      },
      onRemoteSync: (remote) => {
        if (remote.orders.length > 0) {
          setOrders((prev) => {
            const seen = new Set(prev.map((o) => o.id));
            const fresh = remote.orders.filter((o) => !seen.has(o.id));
            return fresh.length > 0 ? [...fresh, ...prev] : prev;
          });
        }
        if (remote.assignments.length > 0) {
          setOrderAssignments((prev) => {
            const map = new Map(prev.map((a) => [a.id, a]));
            for (const item of remote.assignments) {
              map.set(item.id, item);
            }
            return Array.from(map.values()).sort((a, b) => b.assignedAt - a.assignedAt);
          });
        }
      },
    });

    if (isOwner || currentTeamMate) {
      void alertsQueue.fetchLatest().then((remote) => {
        if (!remote) return;
        if (remote.orders.length > 0) {
          setOrders((prev) => {
            const seen = new Set(prev.map((o) => o.id));
            const fresh = remote.orders.filter((o) => !seen.has(o.id));
            return fresh.length > 0 ? [...fresh, ...prev] : prev;
          });
        }
        if (remote.assignments.length > 0) {
          setOrderAssignments((prev) => {
            const map = new Map(prev.map((a) => [a.id, a]));
            for (const item of remote.assignments) {
              map.set(item.id, item);
            }
            return Array.from(map.values()).sort((a, b) => b.assignedAt - a.assignedAt);
          });
        }
      });
    }

    return unsubscribe;
  }, [alertsQueue, isOwner, currentTeamMate]);

  // Monitor active on-duty Employee presence (visibilitychange / window blur)
  // with a 2-second grace debounce before triggering the Owner's Duty Absence Alarm.
  const lastBlurAlarmRef = useRef<number>(0);
  const presenceGraceTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (!currentTeamMate || isOwner) return;
    if (!isMemberOnDuty(currentTeamMate)) return;

    function cancelGraceTimer() {
      if (presenceGraceTimerRef.current !== null) {
        window.clearTimeout(presenceGraceTimerRef.current);
        presenceGraceTimerRef.current = null;
      }
    }

    function schedulePresenceAlarm(reason: string) {
      if (!currentTeamMate) return;
      cancelGraceTimer();
      presenceGraceTimerRef.current = window.setTimeout(() => {
        presenceGraceTimerRef.current = null;
        if (!currentTeamMate) return;
        const nowMs = Date.now();
        if (nowMs - lastBlurAlarmRef.current < 8000) return;
        lastBlurAlarmRef.current = nowMs;
        handleTriggerEmployeeAway(currentTeamMate.id, reason);
      }, 2000);
    }

    function handleVisibility() {
      if (document.visibilityState === 'hidden') {
        schedulePresenceAlarm('Tab hidden / switched away during active duty shift');
      } else {
        cancelGraceTimer();
      }
    }
    function handleBlur() {
      schedulePresenceAlarm('App window lost focus during active duty shift');
    }
    function handleFocus() {
      cancelGraceTimer();
    }

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    return () => {
      cancelGraceTimer();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTeamMate?.id, currentTeamMate?.active, currentTeamMate?.allDay, isOwner, dutyAlarmSoundEnabled]);

  // Ref-backed snapshots so the single lightweight background scheduler
  // never tears down/recreates intervals or causes unnecessary re-renders.
  const orderAssignmentsRef = useRef(orderAssignments);
  orderAssignmentsRef.current = orderAssignments;
  const ownerAiInstructionRef = useRef(ownerAiInstruction);
  ownerAiInstructionRef.current = ownerAiInstruction;
  const staffShortageAiRef = useRef(staffShortageAiMode);
  staffShortageAiRef.current = staffShortageAiMode;
  const cobraDeadlineAtRef = useRef(cobraDeadlineAt);
  cobraDeadlineAtRef.current = cobraDeadlineAt;
  const cobraSafetyStatusRef = useRef(cobraSafetyStatus);
  cobraSafetyStatusRef.current = cobraSafetyStatus;
  const isOwnerRef = useRef(isOwner);
  isOwnerRef.current = isOwner;

  useEffect(() => {
    const tick = window.setInterval(() => {
      const nowMs = Date.now();

      // 1. 10-minute pre-out-of-control drift watch for Baba AI (بابا)
      const deadline = cobraDeadlineAtRef.current;
      const safety = cobraSafetyStatusRef.current;
      if (staffShortageAiRef.current && deadline && safety !== 'out_of_control') {
        const remainingMs = deadline - nowMs;
        if (remainingMs <= 0) {
          cobraSafetyStatusRef.current = 'out_of_control';
          setCobraSafetyStatus('out_of_control');
          if (isOwnerRef.current) {
            notify(
              'ALERT: Baba AI (بابا) reached simulated Out-of-Control state. Press Reset immediately!',
              'error'
            );
          }
        } else if (remainingMs <= COBRA_WARNING_WINDOW_MS && safety === 'safe') {
          cobraSafetyStatusRef.current = 'warning';
          setCobraSafetyStatus('warning');
          if (isOwnerRef.current) {
            notify(
              '10-Minute Warning: Baba AI (بابا) approaching Out-of-Control timer. Reset anytime.',
              'info'
            );
          }
        }
      }

      // 2. Auto-transition expired 5-minute SLA timers & Baba AI 10-minute paced replies
      const currentAssignments = orderAssignmentsRef.current;
      let needsUpdate = false;
      for (const a of currentAssignments) {
        if (a.status !== 'active') continue;
        if (nowMs >= a.deadlineAt) {
          needsUpdate = true;
          break;
        }
        if (
          a.handledByAI &&
          (!a.aiStage ||
            !a.pendingAiReplyAt ||
            nowMs >= a.pendingAiReplyAt)
        ) {
          needsUpdate = true;
          break;
        }
      }
      if (!needsUpdate) return;

      const dispatchedOrders: { orderId: string; orderNumber: string }[] = [];
      const instruction = ownerAiInstructionRef.current;

      setOrderAssignments((prev) => {
        let changed = false;
        const next = prev.map((a) => {
          if (a.status !== 'active') return a;

          // Baba AI automated progression with 10-minute pacing queue per turn
          if (a.handledByAI) {
            const replies = a.aiReplies ? [...a.aiReplies] : [];
            const ctx = {
              buyerName: a.buyerName,
              shippingCity: a.buyerCity,
              shippingAddress: a.buyerAddress,
              totalPkr: a.total,
              itemCount: a.itemCount,
              ownerInstruction: instruction,
            };

            if (!a.aiStage) {
              changed = true;
              return {
                ...a,
                aiStage: 'received' as const,
                aiReplies: [...replies, buildAiReply('received', a.orderNumber, ctx)],
                pendingAiNextStage: 'verifying' as const,
                pendingAiReplyAt: nowMs + pickHumanPacedDelayMs(),
              };
            }

            if (!a.pendingAiReplyAt && a.aiStage === 'received') {
              changed = true;
              return {
                ...a,
                pendingAiNextStage: 'verifying' as const,
                pendingAiReplyAt: nowMs + pickHumanPacedDelayMs(),
              };
            }

            if (!a.pendingAiReplyAt && a.aiStage === 'verifying') {
              changed = true;
              return {
                ...a,
                pendingAiNextStage: 'dispatched' as const,
                pendingAiReplyAt: nowMs + pickHumanPacedDelayMs(),
              };
            }

            if (a.pendingAiReplyAt && nowMs >= a.pendingAiReplyAt) {
              const nextStage =
                a.pendingAiNextStage ||
                (a.aiStage === 'received' ? 'verifying' : 'dispatched');
              changed = true;
              if (nextStage === 'verifying') {
                return {
                  ...a,
                  aiStage: 'verifying' as const,
                  aiReplies: [...replies, buildAiReply('verifying', a.orderNumber, ctx)],
                  pendingAiNextStage: 'dispatched' as const,
                  pendingAiReplyAt: nowMs + pickHumanPacedDelayMs(),
                };
              }
              dispatchedOrders.push({ orderId: a.orderId, orderNumber: a.orderNumber });
              return {
                ...a,
                aiStage: 'dispatched' as const,
                aiReplies: [...replies, buildAiReply('dispatched', a.orderNumber, ctx)],
                pendingAiNextStage: null,
                pendingAiReplyAt: null,
                status: 'completed' as const,
                completedAt: nowMs,
              };
            }
          }

          if (nowMs >= a.deadlineAt) {
            changed = true;
            return { ...a, status: 'missed' as const };
          }
          return a;
        });
        return changed ? next : prev;
      });

      if (dispatchedOrders.length > 0) {
        const ids = new Set(dispatchedOrders.map((d) => d.orderId));
        setOrders((prev) =>
          prev.map((o) =>
            ids.has(o.id) && o.status === 'Pending'
              ? { ...o, status: 'Shipped', updatedAt: new Date() }
              : o
          )
        );
        const latest = dispatchedOrders[0];
        if (isOwnerRef.current) {
          notify(
            `Baba AI (بابا) dispatched ${latest.orderNumber} on time inside the 5:00 SLA!`,
            'success'
          );
        }
      }
    }, 1000);

    return () => window.clearInterval(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Precompute live stacked sale breakdown per product (with automatic 89% Membership override)
  const breakdownByProductId = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeProductSaleBreakdown>>();
    for (const p of products) {
      map.set(p.id, computeProductSaleBreakdown(p, saleSlots, effectiveMembershipActive));
    }
    return map;
  }, [products, saleSlots, effectiveMembershipActive]);

  // Derive products with live stacked price for Price Guess Blitz game
  const pricedProducts = useMemo(
    () =>
      products.map((p) => {
        const bd = breakdownByProductId.get(p.id);
        return bd
          ? { ...p, price: bd.finalPrice, discountPercent: bd.totalDiscountPercent }
          : p;
      }),
    [products, breakdownByProductId]
  );

  // Sync cart prices automatically whenever sale slots or products update
  useEffect(() => {
    setCart((prev) => {
      if (prev.length === 0) return prev;
      let changed = false;
      const next = prev.map((item) => {
        const bd = breakdownByProductId.get(item.productId);
        if (bd && item.price !== bd.finalPrice) {
          changed = true;
          return { ...item, price: bd.finalPrice, originalPrice: bd.originalPrice };
        }
        return item;
      });
      return changed ? next : prev;
    });
  }, [breakdownByProductId]);

  const activeSaleFilter = useMemo(
    () => saleSlots.find((s) => s.id === activeSaleFilterId && s.active) || null,
    [saleSlots, activeSaleFilterId]
  );

  const activeSalesList = useMemo(
    () => saleSlots.filter((s) => s.active && s.percent > 0),
    [saleSlots]
  );

  // Continuous single-page product list (NO pagination)
  const activeProducts = useMemo(() => {
    const q = searchQuery.trim();
    return products.filter((p) => {
      if (!p.isActive) return false;
      if (activeSaleFilter && !saleSlotAppliesToProduct(activeSaleFilter, p)) return false;
      if (!q) return true;
      return productMatchesSmartQuery(p, q);
    });
  }, [products, searchQuery, activeSaleFilter]);

  const firstRows = useMemo(() => activeProducts.slice(0, 10), [activeProducts]);
  const remainingRows = useMemo(() => activeProducts.slice(10), [activeProducts]);

  const breakdownByProductIdRef = useRef(breakdownByProductId);
  breakdownByProductIdRef.current = breakdownByProductId;

  const handleSelectProductCard = useCallback((p: Product) => {
    setSelectedProductId(p.id);
  }, []);

  const handleAddToCartCard = useCallback((product: Product) => {
    if (product.stock <= 0) return;
    const bd = breakdownByProductIdRef.current.get(product.id);
    const livePrice = bd ? bd.finalPrice : product.price;
    const liveOriginal = bd ? bd.originalPrice : product.originalPrice;

    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + 1);
        return prev.map((i) =>
          i.productId === product.id
            ? { ...i, quantity: nextQty, price: livePrice, originalPrice: liveOriginal }
            : i
        );
      }
      return [
        {
          productId: product.id,
          quantity: 1,
          title: product.title,
          price: livePrice,
          originalPrice: liveOriginal,
          image: product.images[0] || '',
          sellerId: product.sellerId,
          storeName: product.storeName,
          freeShipping: product.freeShipping,
          shippingFee: product.shippingFee,
          stock: product.stock,
        },
        ...prev,
      ];
    });
    notify(`Added "${product.title}" to cart.`, 'success');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || null,
    [products, selectedProductId]
  );

  const sellerProducts = useMemo(
    () => (verifiedEmail ? products.filter((p) => p.sellerId === verifiedEmail) : []),
    [products, verifiedEmail]
  );

  const sellerOrders = useMemo(
    () => (verifiedEmail ? orders.filter((o) => o.sellerIds.includes(verifiedEmail)) : []),
    [orders, verifiedEmail]
  );

  function handleAddToCart(product: Product, quantity = 1) {
    if (product.stock <= 0) return;
    const bd = breakdownByProductId.get(product.id);
    const livePrice = bd ? bd.finalPrice : product.price;
    const liveOriginal = bd ? bd.originalPrice : product.originalPrice;

    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + quantity);
        return prev.map((i) =>
          i.productId === product.id
            ? { ...i, quantity: nextQty, price: livePrice, originalPrice: liveOriginal }
            : i
        );
      }
      return [
        {
          productId: product.id,
          quantity: Math.min(product.stock, quantity),
          title: product.title,
          price: livePrice,
          originalPrice: liveOriginal,
          image: product.images[0] || '',
          sellerId: product.sellerId,
          storeName: product.storeName,
          freeShipping: product.freeShipping,
          shippingFee: product.shippingFee,
        },
        ...prev,
      ];
    });
    notify(`Added "${product.title}" to cart.`, 'success');
  }

  function handleBuyNow(product: Product, quantity = 1) {
    handleAddToCart(product, quantity);
    setCartStep('checkout');
    setCartOpen(true);
  }

  function handleUpdateCartQuantity(productId: string, nextQty: number) {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((it) => it.productId !== productId));
      return;
    }
    const prod = products.find((p) => p.id === productId);
    const maxAllowed = prod ? Math.max(1, prod.stock) : 99;
    setCart((prev) =>
      prev.map((it) =>
        it.productId === productId ? { ...it, quantity: Math.min(maxAllowed, nextQty) } : it
      )
    );
  }

  function handlePlaceOrder(payload: {
    shipping: SavedShippingInfo;
    paymentMethod: PaymentMethod;
    subtotal: number;
    deliveryFee: number;
    total: number;
  }): Order {
    const sellerIds = Array.from(new Set(cart.map((it) => it.sellerId)));
    const order: Order = {
      id: `ord_${Date.now()}`,
      orderNumber: `BB-${Date.now().toString().slice(-6)}`,
      buyerId: verifiedEmail || 'guest_buyer',
      buyerName: payload.shipping.fullName,
      sellerIds,
      items: cart.map((it) => ({
        productId: it.productId,
        title: it.title,
        price: it.price,
        quantity: it.quantity,
        image: it.image,
        sellerId: it.sellerId,
        storeName: it.storeName,
      })),
      subtotal: payload.subtotal,
      deliveryFee: payload.deliveryFee,
      total: payload.total,
      paymentMethod: payload.paymentMethod,
      paymentStatus: payload.paymentMethod === 'COD' ? 'Pending' : 'Paid',
      status: 'Pending',
      shippingAddress: payload.shipping.address,
      shippingCity: payload.shipping.city,
      shippingPhone: payload.shipping.phone,
      shippingPostal: payload.shipping.postalCode,
      whatsappConfirmed: Boolean(payload.shipping.whatsappConfirmed),
      whatsappNumber: payload.shipping.whatsappNumber || '',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    setProducts((prev) =>
      prev.map((prod) => {
        const bought = cart.find((it) => it.productId === prod.id);
        if (!bought) return prod;
        return {
          ...prod,
          stock: Math.max(0, prod.stock - bought.quantity),
          soldCount: prod.soldCount + bought.quantity,
        };
      })
    );

    // ALWAYS notify the OWNER Alerts queue first (unread + awaiting_owner).
    // Owner reviews the alert and clicks `Next` to dispatch to an Employee
    // OR to Baba AI (Owner-voiced outgoing customer call).
    const assignedAt = Date.now();
    const itemCount = cart.reduce((sum, it) => sum + it.quantity, 0);

    const assignment: OrderAssignment = {
      id: `sla_${assignedAt}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      buyerName: order.buyerName,
      buyerPhone: order.shippingPhone,
      buyerWhatsapp: order.whatsappNumber || '',
      whatsappConfirmed: Boolean(order.whatsappConfirmed),
      buyerCity: order.shippingCity,
      buyerAddress: order.shippingAddress,
      total: order.total,
      itemCount,
      assignedMemberId: null,
      assignedEmail: null,
      assignedName: 'Owner Alerts (Awaiting Next)',
      assignedRole: 'Owner Dispatch',
      assignedAt,
      deadlineAt: assignedAt + ORDER_SLA_MS,
      status: 'active',
      dismissedBanner: false,
      handledByAI: false,
      ownerTriageStatus: 'awaiting_owner',
      ownerUnread: true,
      pendingAiNextStage: null,
      pendingAiReplyAt: null,
    };

    setSavedShipping(payload.shipping);
    setOrders((prev) => [order, ...prev]);
    setOrderAssignments((prev) => [assignment, ...prev]);
    // Push immediately into shared AlertsQueueAdapter (zero debounce lag)
    alertsQueue.pushOrderAlert({ order, assignment });
    setCart([]);

    // STRICT ROLE-GATED ORDER NOTIFICATIONS:
    // ONLY Owner receives incoming order Alerts ("Open" -> details -> "Next").
    // Regular PEOPLE PERSON customers receive a clean storefront confirmation ONLY.
    if (isOwner) {
      showOwnerOrderBrowserNotification(assignment);
      notify(
        `New order ${order.orderNumber} arrived in Owner Alerts! Click Open → Next to dispatch.`,
        'success',
        {
          label: 'Open',
          onClick: () => handleOpenOrderAssignment(assignment.id, 'details'),
        }
      );
    } else {
      notify(
        `Order ${order.orderNumber} placed successfully! Thank you for shopping with Big Bazaar.`,
        'success'
      );
    }
    return order;
  }

  function handleAddTeamMember(member: Omit<TeamMember, 'id' | 'addedAt'>) {
    if (!isOwner) return;
    const cleanEmail = member.email.trim().toLowerCase();
    const token = member.inviteToken || createInviteToken(cleanEmail);
    const nowIso = new Date().toISOString();
    const existingMember = teamMembers.find((m) => m.email.toLowerCase() === cleanEmail);
    const newMember: TeamMember = {
      ...member,
      email: cleanEmail,
      inviteToken: token,
      inviteStatus: 'pending',
      declinedAt: undefined,
      id: existingMember ? existingMember.id : `tm_${Date.now()}`,
      addedAt: nowIso,
    };
    const inviteRecord: TeamInviteRecord = {
      id: `inv_${Date.now()}`,
      token,
      memberId: newMember.id,
      name: newMember.name,
      email: cleanEmail,
      roleLabel: newMember.roleLabel,
      dutyWindow: formatDutyWindow(newMember),
      inviteUrl: buildDirectTeamInviteUrl({ email: cleanEmail, inviteToken: token }),
      status: 'pending',
      createdAt: nowIso,
      expiresAt: new Date(Date.now() + INVITE_EXPIRY_MS).toISOString(),
    };
    setTeamMembers((prev) => [
      newMember,
      ...prev.filter((m) => m.email.toLowerCase() !== cleanEmail),
    ]);
    setTeamInvites((prev) => [
      inviteRecord,
      ...prev.filter((inv) => inv.email.toLowerCase() !== cleanEmail),
    ]);
    notify(
      `Invite ready for ${cleanEmail}. Send via Gmail so they can tap Yes or No.`,
      'success'
    );
  }

  function handleAcceptTeamInvite(member: TeamMember) {
    // Trigger browser's native PWA install prompt inside the user's "Yes" gesture
    // (browsers block silent auto-downloads without user confirmation).
    if (!pwaInstall.isInstalled) {
      if (pwaInstall.isInstallable) {
        void pwaInstall.install();
      } else {
        setShowPostJoinInstallBanner(true);
      }
    }

    const joinedIso = new Date().toISOString();
    const targetEmail = member.email.trim().toLowerCase();
    savePendingEmployeeInvite({
      email: targetEmail,
      role: 'employee',
      status: 'accepted',
      inviteToken: member.inviteToken,
      savedAt: joinedIso,
      acceptedAt: joinedIso,
    });
    setTeamMembers((prev) =>
      prev.map((m) =>
        m.id === member.id
          ? { ...m, inviteStatus: 'joined', joinedAt: m.joinedAt || joinedIso, declinedAt: undefined }
          : m
      )
    );
    setTeamInvites((prev) =>
      prev.map((inv) =>
        inv.memberId === member.id || inv.email.trim().toLowerCase() === targetEmail
          ? { ...inv, status: 'joined', joinedAt: inv.joinedAt || joinedIso, declinedAt: undefined }
          : inv
      )
    );
    setVerifiedEmail(targetEmail);
    setPendingDecisionInvite(null);
    setPendingInstallInvite(null);
    setInviteError(null);
    setSettingsOpen(false);
    setNotificationsOpen(false);
    void acceptTeamInviteViaApi({
      inviteToken: member.inviteToken || '',
      email: targetEmail,
    });
    notify(`Welcome ${member.name}! EMPLOYEE workspace (Alerts, Orders & Address) opened.`, 'success');
  }

  function handleDeclineTeamInvite(member: TeamMember) {
    const declinedIso = new Date().toISOString();
    const targetEmail = member.email.trim().toLowerCase();
    savePendingEmployeeInvite({
      email: targetEmail,
      role: 'employee',
      status: 'declined',
      inviteToken: member.inviteToken,
      savedAt: declinedIso,
    });
    setTeamMembers((prev) =>
      prev.map((m) =>
        m.id === member.id ? { ...m, inviteStatus: 'declined', declinedAt: declinedIso } : m
      )
    );
    setTeamInvites((prev) =>
      prev.map((inv) =>
        inv.memberId === member.id || inv.email.trim().toLowerCase() === targetEmail
          ? { ...inv, status: 'declined', declinedAt: declinedIso }
          : inv
      )
    );
    if (verifiedEmail && verifiedEmail.trim().toLowerCase() === targetEmail) {
      setVerifiedEmail(null);
    }
    setPendingDecisionInvite(null);
    setPendingInstallInvite(null);
    setInviteError(null);
    setNotificationsOpen(false);
    void declineTeamInviteViaApi({
      inviteToken: member.inviteToken || '',
      email: targetEmail,
    });
    notify('Invitation declined. You remain a PEOPLE PERSON shopper.', 'info');
  }

  function handleClearInviteError() {
    setInviteError(null);
    try {
      if (typeof window !== 'undefined' && (window.location.search || window.location.hash)) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    } catch {
      // Ignore restricted history APIs
    }
  }

  function handleRetryInviteUnlock(emailInput: string) {
    const clean = emailInput.trim().toLowerCase();
    if (kickedEmails.some((e) => e.trim().toLowerCase() === clean)) {
      setInviteError({
        code: 'kicked',
        message: `Access for ${clean} has been revoked by the Big Bazaar Owner.`,
        attemptedEmail: clean,
      });
      return;
    }
    const matched = teamMembers.find(
      (m) => m.email.trim().toLowerCase() === clean && m.inviteStatus !== 'declined'
    );
    if (matched) {
      setInviteError(null);
      if (matched.inviteStatus === 'joined') {
        setVerifiedEmail(matched.email);
        setSettingsOpen(false);
        setNotificationsOpen(false);
        notify(`Welcome back ${matched.name}! EMPLOYEE workspace unlocked.`, 'success');
      } else {
        setPendingDecisionInvite(matched);
      }
      return;
    }
    setInviteError({
      code: 'not_found',
      message: `No active team invitation was found in this browser for ${clean}. Ask the Owner to invite this email in Settings → Team Building (or connect VITE_TEAM_INVITE_API_BASE for cross-device invites).`,
      attemptedEmail: clean,
    });
  }

  function handleMarkInviteSent(memberId: string) {
    if (!isOwner) return;
    const sentIso = new Date().toISOString();
    setTeamMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, inviteSentAt: sentIso } : m))
    );
    setTeamInvites((prev) =>
      prev.map((inv) => (inv.memberId === memberId ? { ...inv, sentAt: sentIso } : inv))
    );
  }

  function handleAddSampleRoster() {
    if (!isOwner) return;
    const nowIso = new Date().toISOString();
    const samples: TeamMember[] = [
      {
        id: `tm_azan_${Date.now()}`,
        name: 'Azan',
        email: 'azan@bigbazaar.pk',
        roleLabel: 'Order Handler',
        dutyStart: '00:00',
        dutyEnd: '23:59',
        allDay: true,
        active: true,
        inviteToken: createInviteToken('azan@bigbazaar.pk'),
        inviteStatus: 'pending',
        addedAt: nowIso,
      },
      {
        id: `tm_ali_${Date.now() + 1}`,
        name: 'Ali',
        email: 'ali@bigbazaar.pk',
        roleLabel: 'Pack & Dispatch',
        dutyStart: '09:00',
        dutyEnd: '17:00',
        allDay: false,
        active: true,
        inviteToken: createInviteToken('ali@bigbazaar.pk'),
        inviteStatus: 'pending',
        addedAt: nowIso,
      },
      {
        id: `tm_abbas_${Date.now() + 2}`,
        name: 'Abbas',
        email: 'abbas@bigbazaar.pk',
        roleLabel: 'Delivery Coordinator',
        dutyStart: '17:00',
        dutyEnd: '01:00',
        allDay: false,
        active: true,
        inviteToken: createInviteToken('abbas@bigbazaar.pk'),
        inviteStatus: 'pending',
        addedAt: nowIso,
      },
    ];
    setTeamMembers((prev) => {
      const existing = new Set(prev.map((m) => m.email.toLowerCase()));
      const additions = samples.filter((s) => !existing.has(s.email));
      return [...prev, ...additions];
    });
    setTeamInvites((prev) => {
      const existing = new Set(prev.map((inv) => inv.email.toLowerCase()));
      const additions: TeamInviteRecord[] = samples
        .filter((s) => !existing.has(s.email.toLowerCase()))
        .map((s) => ({
          id: `inv_${s.id}`,
          token: s.inviteToken || createInviteToken(s.email),
          memberId: s.id,
          name: s.name,
          email: s.email,
          roleLabel: s.roleLabel,
          dutyWindow: formatDutyWindow(s),
          inviteUrl: buildDirectTeamInviteUrl({
            email: s.email,
            inviteToken: s.inviteToken,
          }),
          status: 'pending',
          createdAt: nowIso,
        }));
      return [...prev, ...additions];
    });
    notify('Added sample team shifts: Azan (24h), Ali (09:00–17:00), Abbas (17:00–01:00).', 'success');
  }

  function handleToggleTeamMemberActive(memberId: string) {
    if (!isOwner) return;
    setTeamMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, active: !m.active } : m))
    );
  }

  function handleToggleStaffShortageAi() {
    if (!isOwner) return;
    const next = !staffShortageAiMode;
    setStaffShortageAiMode(next);
    if (next) {
      setCobraSafetyStatus('safe');
      setCobraDeadlineAt(Date.now() + COBRA_CYCLE_TOTAL_MS);
    } else {
      setCobraSafetyStatus('safe');
      setCobraDeadlineAt(null);
    }
    notify(
      next
        ? 'Baba AI (بابا) ON — covering missing staff, replies & outgoing customer calls!'
        : 'Baba AI (بابا) turned OFF (Standby).',
      next ? 'success' : 'info'
    );
  }

  function handleTriggerCobraWarningTest() {
    if (!isOwner) return;
    setStaffShortageAiMode(true);
    setCobraDeadlineAt(Date.now() + COBRA_WARNING_WINDOW_MS);
    setCobraSafetyStatus('warning');
    notify(
      '10-Minute Warning active! Global alert banner is live with Reset control.',
      'info'
    );
  }

  function handleSimulateCobraOutOfControl() {
    if (!isOwner) return;
    setStaffShortageAiMode(true);
    setCobraDeadlineAt(Date.now());
    setCobraSafetyStatus('out_of_control');
    notify(
      'Simulated Out-of-Control alert triggered. Click Reset to restore Safe Owner control!',
      'error'
    );
  }

  function handleResetCobraSafety() {
    if (!isOwner) return;
    const prevStatus = cobraSafetyStatus;
    setCobraSafetyStatus('safe');
    setCobraDeadlineAt(staffShortageAiMode ? Date.now() + COBRA_CYCLE_TOTAL_MS : null);
    const log: CobraResetLogEntry = {
      id: `cr_${Date.now()}`,
      action:
        prevStatus === 'out_of_control'
          ? 'Reset from Out of Control'
          : prevStatus === 'warning'
          ? 'Reset from 10-Min Warning'
          : 'Manual Safety Reset',
      note: 'Restored Baba AI (بابا) to Safe Owner control and refreshed autonomous timer.',
      timestamp: new Date().toISOString(),
    };
    setCobraResetLogs((prev) => [log, ...prev].slice(0, 25));
    notify('Baba AI (بابا) reset to Safe Owner control!', 'success');
  }

  function handleTracePhone(
    phone: string,
    preferredOrderId?: string | null
  ): PhoneLookupResult {
    const result = lookupPhoneRegion(phone, orders, preferredOrderId);
    setPhoneLookups((prev) => [result, ...prev].slice(0, 20));
    notify(
      result.addressMissing
        ? `Prefix lookup: ${result.cityEstimate} · Address missing — ask customer on call!`
        : `Prefix lookup: ${result.cityEstimate} (${result.carrier}).`,
      result.addressMissing ? 'info' : 'success'
    );
    return result;
  }

  function handleAssignOrderToCobraAi(assignment: OrderAssignment) {
    if (!isOwner) {
      notify('Baba AI (بابا) is restricted strictly to the Owner.', 'error');
      return;
    }
    const nowMs = Date.now();
    const orderMatch = orders.find((o) => o.id === assignment.orderId);
    const phone = orderMatch?.shippingPhone || assignment.buyerPhone || '';
    const hasOnlineEmployee = teamMembers.some(
      (m) => m.inviteStatus !== 'declined' && !m.aiCoverActive && isMemberOnDuty(m) && !m.steppedAway
    );
    const existing = orderAssignments.find((a) => a.id === assignment.id) || assignment;
    const replies = existing.aiReplies ? [...existing.aiReplies] : [];
    const newReply = buildAiReply('received', existing.orderNumber, {
      buyerName: existing.buyerName,
      shippingCity: existing.buyerCity,
      shippingAddress: existing.buyerAddress,
      totalPkr: existing.total,
      itemCount: existing.itemCount,
      ownerInstruction: ownerAiInstruction,
    });
    const updatedAssignment: OrderAssignment = {
      ...existing,
      assignedMemberId: null,
      assignedEmail: null,
      assignedName: 'Baba AI (بابا)',
      assignedRole: 'AI Dispatch & Outgoing Call',
      assignedAt: nowMs,
      deadlineAt: nowMs + ORDER_SLA_MS,
      status: 'active',
      handledByAI: true,
      ownerTriageStatus: 'dispatched_baba_ai',
      ownerUnread: false,
      aiReason: hasOnlineEmployee ? 'manual' : 'no-employee-fallback',
      aiStage: 'received',
      aiReplies: [...replies, newReply],
      pendingAiNextStage: 'verifying',
      pendingAiReplyAt: nowMs + pickHumanPacedDelayMs(),
      dismissedBanner: false,
    };

    setStaffShortageAiMode(true);
    setCobraSafetyStatus('safe');
    setCobraDeadlineAt((prev) => prev || nowMs + COBRA_CYCLE_TOTAL_MS);
    setActiveCobraPhone(phone);
    setActiveCobraOrderId(assignment.orderId);

    setOrderAssignments((prev) =>
      prev.map((a) => (a.id === assignment.id ? updatedAssignment : a))
    );
    alertsQueue.updateAlert(updatedAssignment);

    setVoiceCallTarget({
      orderId: existing.orderId,
      orderNumber: existing.orderNumber,
      customerName: existing.buyerName,
      customerPhone: phone || 'Not provided',
      shippingCity: orderMatch?.shippingCity || existing.buyerCity,
      shippingAddress: orderMatch?.shippingAddress || existing.buyerAddress,
      totalPkr: existing.total,
      ownerInstruction: ownerAiInstruction,
      addressMissing: !(orderMatch?.shippingAddress || existing.buyerAddress || '').trim(),
      whatsappConfirmed: Boolean(orderMatch?.whatsappConfirmed ?? existing.whatsappConfirmed),
      whatsappNumber: orderMatch?.whatsappNumber || existing.buyerWhatsapp || phone,
      fallbackReason: hasOnlineEmployee ? 'manual_owner' : 'no_employee_available',
      orderMessagesSnapshot: updatedAssignment.aiReplies,
    });

    notify(
      `Dispatched ${assignment.orderNumber} to Baba AI (بابا) — starting Owner-voiced outgoing call!`,
      'success'
    );
  }

  function handleTriggerPendingAiReplyNow(assignmentId: string) {
    if (!isOwner) return;
    const target = orderAssignments.find((a) => a.id === assignmentId);
    if (!target || target.status !== 'active') return;
    const nowMs = Date.now();
    const nextStage =
      target.pendingAiNextStage ||
      (target.aiStage === 'received' ? 'verifying' : 'dispatched');
    const ctx = {
      buyerName: target.buyerName,
      shippingCity: target.buyerCity,
      shippingAddress: target.buyerAddress,
      totalPkr: target.total,
      itemCount: target.itemCount,
      ownerInstruction: ownerAiInstruction,
    };

    setOrderAssignments((prev) =>
      prev.map((a) => {
        if (a.id !== assignmentId) return a;
        const replies = a.aiReplies ? [...a.aiReplies] : [];
        if (nextStage === 'verifying') {
          return {
            ...a,
            aiStage: 'verifying',
            aiReplies: [...replies, buildAiReply('verifying', a.orderNumber, ctx)],
            pendingAiNextStage: 'dispatched',
            pendingAiReplyAt: nowMs + pickHumanPacedDelayMs(),
          };
        }
        return {
          ...a,
          aiStage: 'dispatched',
          aiReplies: [...replies, buildAiReply('dispatched', a.orderNumber, ctx)],
          pendingAiNextStage: null,
          pendingAiReplyAt: null,
          status: 'completed',
          completedAt: nowMs,
        };
      })
    );

    if (nextStage === 'dispatched') {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === target.orderId && o.status === 'Pending'
            ? { ...o, status: 'Shipped', updatedAt: new Date() }
            : o
        )
      );
      notify(`Test Now: ${target.orderNumber} dispatched by Baba AI (بابا)!`, 'success');
    } else {
      notify(`Test Now: Sent verifying reply for ${target.orderNumber}!`, 'info');
    }
  }

  function handleDeployAiToAllPending() {
    if (!isOwner) return;
    const nowMs = Date.now();
    let covered = 0;
    setOrderAssignments((prev) =>
      prev.map((a) => {
        if (a.status === 'completed' || a.handledByAI) return a;
        covered += 1;
        return {
          ...a,
          status: 'active',
          deadlineAt: Math.max(a.deadlineAt, nowMs + ORDER_SLA_MS),
          handledByAI: true,
          aiReason: 'staff-shortage',
          aiStage: 'received',
          aiReplies: [
            buildAiReply('received', a.orderNumber, {
              buyerName: a.buyerName,
              shippingCity: a.buyerCity,
              shippingAddress: a.buyerAddress,
              totalPkr: a.total,
              itemCount: a.itemCount,
              ownerInstruction: ownerAiInstruction,
            }),
          ],
          pendingAiNextStage: 'verifying',
          pendingAiReplyAt: nowMs + pickHumanPacedDelayMs(),
          dismissedBanner: false,
        };
      })
    );
    notify(
      covered > 0
        ? `Deployed Baba AI (بابا) to ${covered} pending order${covered === 1 ? '' : 's'}!`
        : 'All pending orders are already handled or completed.',
      covered > 0 ? 'success' : 'info'
    );
  }

  function handleSendOrderQuestion(assignmentId: string, question: string) {
    const clean = question.trim();
    if (!clean) return;
    const nowMs = Date.now();
    setOrderAssignments((prev) =>
      prev.map((a) => {
        if (a.id !== assignmentId) return a;
        const replies = a.aiReplies ? [...a.aiReplies] : [];
        const buyerMsg = {
          id: `buyer_${nowMs}`,
          sender: 'buyer' as const,
          stage: 'reply' as const,
          urduText: '',
          englishText: clean,
          timestamp: nowMs,
        };
        const aiReply = buildConversationalSupportReply(clean, a.orderNumber, {
          buyerName: a.buyerName,
          shippingCity: a.buyerCity,
          shippingAddress: a.buyerAddress,
          totalPkr: a.total,
          itemCount: a.itemCount,
          ownerInstruction: ownerAiInstruction,
        });
        return {
          ...a,
          handledByAI: true,
          aiReplies: [...replies, buyerMsg, aiReply],
        };
      })
    );
  }

  function handleSaveOwnerVoiceProfile(profile: OwnerVoiceProfile) {
    if (!isOwner) {
      notify('Only the Owner can configure Baba AI voice.', 'error');
      return;
    }
    setOwnerVoiceProfile(profile);
    notify(`Owner voice profile saved (${profile.label}).`, 'success');
  }

  function handleClearOwnerVoiceProfile() {
    if (!isOwner) return;
    setOwnerVoiceProfile(null);
    notify('Owner voice profile removed.', 'info');
  }

  function handleSaveCallLog(log: VoiceCallLog) {
    if (!isOwner) return;
    setCallLogs((prev) => [log, ...prev].slice(0, 50));
    notify(
      `Auto-saved Baba AI outgoing call for ${log.orderNumber} (${log.durationSec}s) in Baba AI Recordings.`,
      'info'
    );
  }

  function handleUpdateCallReview(
    callId: string,
    status: CallReviewStatus,
    note?: string
  ) {
    if (!isOwner) return;
    setCallLogs((prev) =>
      prev.map((log) =>
        log.id === callId
          ? {
              ...log,
              reviewStatus: status,
              reviewNote: note !== undefined ? note : log.reviewNote,
            }
          : log
      )
    );
    notify(
      status === 'flagged'
        ? 'Mistake flagged on Baba AI call log for Owner review.'
        : 'Baba AI call recording marked as reviewed.',
      status === 'flagged' ? 'error' : 'success'
    );
  }

  function handleToggleAiCover(memberId: string) {
    if (!isOwner) return;
    const target = teamMembers.find((m) => m.id === memberId);
    if (!target) return;
    const nextCover = !target.aiCoverActive;
    setTeamMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, aiCoverActive: nextCover } : m))
    );
    if (nextCover) {
      const nowMs = Date.now();
      setOrderAssignments((prev) =>
        prev.map((a) => {
          if (a.assignedMemberId !== memberId || a.status === 'completed' || a.handledByAI) {
            return a;
          }
          return {
            ...a,
            status: 'active',
            deadlineAt: Math.max(a.deadlineAt, nowMs + ORDER_SLA_MS),
            handledByAI: true,
            aiReason: 'manual',
            aiStage: 'received',
            aiReplies: [
              buildAiReply('received', a.orderNumber, {
                buyerName: a.buyerName,
                shippingCity: a.buyerCity,
                shippingAddress: a.buyerAddress,
                totalPkr: a.total,
                itemCount: a.itemCount,
                ownerInstruction: ownerAiInstruction,
              }),
            ],
            pendingAiNextStage: 'verifying',
            pendingAiReplyAt: nowMs + pickHumanPacedDelayMs(),
            dismissedBanner: false,
          };
        })
      );
      notify(`Baba AI (بابا) ON for ${target.name}. Active orders covered!`, 'success');
    } else {
      notify(`Baba AI (بابا) turned OFF for ${target.name}.`, 'info');
    }
  }

  function handleSubmitSickReport(
    report: Omit<SickReport, 'id' | 'status' | 'submittedAt'>
  ) {
    const newReport: SickReport = {
      ...report,
      email: report.email.trim().toLowerCase(),
      id: `sr_${Date.now()}`,
      status: 'pending',
      submittedAt: new Date().toISOString(),
    };
    setSickReports((prev) => [newReport, ...prev]);
    notify(
      `Report File (رپورٹ فائل) submitted by ${newReport.name}. Owner alerted for Baba AI (بابا) approval!`,
      'success'
    );
  }

  function handleApproveSickReport(reportId: string) {
    if (!isOwner) return;
    const report = sickReports.find((r) => r.id === reportId);
    if (!report) return;
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    const reportEmail = report.email.trim().toLowerCase();

    setSickReports((prev) =>
      prev.map((r) =>
        r.id === reportId ? { ...r, status: 'approved', approvedAt: nowIso } : r
      )
    );

    // Match teammate by id or email and activate AI Backup cover
    const matched = teamMembers.find(
      (m) =>
        (report.memberId && m.id === report.memberId) ||
        m.email.toLowerCase() === reportEmail
    );
    if (matched) {
      setTeamMembers((prev) =>
        prev.map((m) => (m.id === matched.id ? { ...m, aiCoverActive: true } : m))
      );
    }

    // Immediately take over any active/missed orders assigned to that teammate
    let takenOverCount = 0;
    setOrderAssignments((prev) =>
      prev.map((a) => {
        const matchesOrder =
          (matched && a.assignedMemberId === matched.id) ||
          (a.assignedEmail && a.assignedEmail.toLowerCase() === reportEmail);
        if (!matchesOrder || a.status === 'completed' || a.handledByAI) return a;
        takenOverCount += 1;
        return {
          ...a,
          status: 'active',
          deadlineAt: Math.max(a.deadlineAt, nowMs + ORDER_SLA_MS),
          handledByAI: true,
          aiReason: 'sick-cover',
          aiStage: 'received',
          aiReplies: [
            buildAiReply('received', a.orderNumber, {
              buyerName: a.buyerName,
              shippingCity: a.buyerCity,
              shippingAddress: a.buyerAddress,
              totalPkr: a.total,
              itemCount: a.itemCount,
              ownerInstruction: ownerAiInstruction,
            }),
          ],
          dismissedBanner: false,
        };
      })
    );

    notify(
      takenOverCount > 0
        ? `OK! Approved ${report.name}'s report. Baba AI (بابا) took over ${takenOverCount} pending order${takenOverCount === 1 ? '' : 's'}!`
        : `OK! Approved ${report.name}'s report. Baba AI (بابا) is now active for their shift.`,
      'success'
    );
  }

  function handleDismissSickReport(reportId: string) {
    if (!isOwner) return;
    setSickReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status: 'dismissed' } : r))
    );
    notify('Sick report dismissed.', 'info');
  }

  function handleTriggerEmployeeAway(memberId: string, reason: string) {
    const member = teamMembers.find((m) => m.id === memberId);
    if (!member) return;
    setTeamMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, steppedAway: true } : m))
    );
    const entry: DutyAlarmLogEntry = {
      id: `alarm_${Date.now()}`,
      memberId: member.id,
      memberName: member.name,
      memberEmail: member.email,
      reason,
      timestamp: new Date().toISOString(),
      acknowledged: false,
    };
    setDutyAlarmLogs((prev) => [entry, ...prev].slice(0, 40));
    if (isOwner || currentTeamMate?.id === memberId) {
      if (dutyAlarmSoundEnabled) playDutyAlarmBeep();
      notify(`DUTY ALARM: ${member.name} stepped away (${reason}).`, 'error');
    }
  }

  function handleReturnEmployeeToDuty(memberId: string) {
    const member = teamMembers.find((m) => m.id === memberId);
    setTeamMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, steppedAway: false } : m))
    );
    if (member && (isOwner || currentTeamMate?.id === memberId)) {
      notify(`${member.name} is back On Duty.`, 'success');
    }
  }

  function handleAcknowledgeAlarms() {
    if (!isOwner) return;
    setDutyAlarmLogs((prev) => prev.map((l) => ({ ...l, acknowledged: true })));
    notify('All Duty Absence Alarms acknowledged.', 'info');
  }

  function handleStrikeMember(memberId: string) {
    if (!isOwner) return;
    const member = teamMembers.find((m) => m.id === memberId);
    if (!member) return;
    const nextStrikes = Math.min(MAX_STRIKES, (member.strikes || 0) + 1);
    setTeamMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, strikes: nextStrikes } : m))
    );
    notify(
      nextStrikes >= MAX_STRIKES
        ? `Issued Strike ${nextStrikes}/${MAX_STRIKES} to ${member.name}! Consider Kick or AI Cover.`
        : `Issued Strike ${nextStrikes}/${MAX_STRIKES} to ${member.name}.`,
      nextStrikes >= MAX_STRIKES ? 'error' : 'info'
    );
  }

  function handleKickMember(memberId: string) {
    if (!isOwner) return;
    const member = teamMembers.find((m) => m.id === memberId);
    if (!member) return;
    const kickedEmail = member.email.trim().toLowerCase();
    setTeamMembers((prev) => prev.filter((m) => m.id !== memberId));
    setKickedEmails((prev) => [kickedEmail, ...prev.filter((e) => e !== kickedEmail)].slice(0, 20));
    notify(
      `Kicked ${member.name} (${kickedEmail}). EMPLOYEE badge and Team Building access revoked immediately.`,
      'error'
    );
  }

  function handleMarkOrderDone(assignmentId: string) {
    const target = orderAssignments.find((a) => a.id === assignmentId);
    if (!target) return;
    if (!currentTeamMate || isOwner) {
      notify('Order "Done" button is restricted strictly to verified Employees.', 'error');
      return;
    }
    const updatedTarget: OrderAssignment = {
      ...target,
      status: 'completed',
      completedAt: Date.now(),
      dismissedBanner: true,
    };
    setOrderAssignments((prev) =>
      prev.map((a) => (a.id === assignmentId ? updatedTarget : a))
    );
    alertsQueue.updateAlert(updatedTarget);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === target.orderId && o.status === 'Pending'
          ? { ...o, status: 'Shipped', updatedAt: new Date() }
          : o
      )
    );
    notify(`Order ${target.orderNumber} marked Done (${target.status === 'missed' ? 'escalated resolve' : 'Completed On Time'})!`, 'success');
  }

  function handleReassignOrder(assignmentId: string, nextMemberId: string) {
    if (!isOwner) return;
    const member = teamMembers.find((m) => m.id === nextMemberId);
    const existing = orderAssignments.find((a) => a.id === assignmentId);
    if (!member || !existing) return;
    const nowMs = Date.now();
    const updatedAssignment: OrderAssignment = {
      ...existing,
      assignedMemberId: member.id,
      assignedEmail: member.email,
      assignedName: member.name,
      assignedRole: member.roleLabel,
      assignedAt: nowMs,
      deadlineAt: nowMs + ORDER_SLA_MS,
      status: 'active',
      dismissedBanner: false,
      handledByAI: false,
      aiReason: undefined,
      ownerTriageStatus: 'dispatched_employee',
      ownerUnread: false,
      pendingAiNextStage: null,
      pendingAiReplyAt: null,
    };
    setOrderAssignments((prev) =>
      prev.map((a) => (a.id === assignmentId ? updatedAssignment : a))
    );
    alertsQueue.updateAlert(updatedAssignment);
    notify(
      `Dispatched ${existing.orderNumber} to ${member.name}'s Alerts with a fresh 5:00 timer${
        isMemberOnDuty(member) ? ' (On Duty).' : ' (Off Duty).'
      }`,
      'info'
    );
  }

  function handleDismissBanner(assignmentId: string) {
    const existing = orderAssignments.find((a) => a.id === assignmentId);
    if (existing) {
      alertsQueue.updateAlert({ ...existing, dismissedBanner: true });
    }
    setOrderAssignments((prev) =>
      prev.map((a) => (a.id === assignmentId ? { ...a, dismissedBanner: true } : a))
    );
  }

  function handleAdvanceOrderStatus(orderId: string, nextStatus: OrderStatus) {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: nextStatus,
              paymentStatus: nextStatus === 'Delivered' ? 'Paid' : o.paymentStatus,
              updatedAt: new Date(),
            }
          : o
      )
    );
    notify(`Order updated to ${nextStatus}.`, 'success');
  }

  function handleAddReview(
    productId: string,
    rating: number,
    comment: string,
    authorName: string
  ) {
    const newReview: Review = {
      id: `rev_${Date.now()}`,
      productId,
      authorId: verifiedEmail || 'buyer',
      authorName,
      rating,
      comment,
      createdAt: new Date(),
    };
    setReviewsByProduct((prev) => ({
      ...prev,
      [productId]: [newReview, ...(prev[productId] || [])],
    }));
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        const nextCount = p.reviewCount + 1;
        const nextAvg = Math.round(((p.rating * p.reviewCount + rating) / nextCount) * 10) / 10;
        return { ...p, rating: nextAvg, reviewCount: nextCount };
      })
    );
    notify('Review posted.', 'success');
  }

  function handleCreateProduct(input: {
    title: string;
    description: string;
    category: ProductCategory;
    price: number;
    originalPrice: number;
    stock: number;
    images: string[];
    storeName: string;
    freeShipping: boolean;
    shippingFee: number;
    estimatedDelivery: string;
  }) {
    if (!verifiedEmail) return;
    const resolvedOriginal = Math.max(input.price, input.originalPrice);
    const computedDiscount = calcDiscountPercent(input.price, resolvedOriginal);
    const newProd: Product = {
      id: `bz-user-${Date.now()}`,
      title: input.title,
      description: input.description,
      category: input.category,
      price: input.price,
      originalPrice: resolvedOriginal,
      discountPercent: computedDiscount,
      discountReason: computedDiscount > 0 ? 'Seller Offer' : '',
      stock: input.stock,
      images: input.images,
      sellerId: verifiedEmail,
      sellerName: verifiedEmail.split('@')[0],
      storeName: input.storeName,
      sellerRating: 5,
      rating: 0,
      reviewCount: 0,
      soldCount: 0,
      freeShipping: input.freeShipping,
      shippingFee: input.shippingFee,
      estimatedDelivery: input.estimatedDelivery,
      isFlashSale: computedDiscount >= 50,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    setProducts((prev) => [newProd, ...prev]);
    notify(`"${newProd.title}" published live to Big Bazaar!`, 'success');
  }

  function handleUpdateProduct(productId: string, updates: Partial<Product>) {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        const nextPrice = updates.price ?? p.price;
        const nextOriginal = Math.max(nextPrice, updates.originalPrice ?? p.originalPrice);
        const nextDiscount = calcDiscountPercent(nextPrice, nextOriginal);
        return {
          ...p,
          ...updates,
          originalPrice: nextOriginal,
          discountPercent: updates.discountPercent ?? nextDiscount,
          updatedAt: new Date(),
        };
      })
    );
  }

  function handleDeleteProduct(productId: string) {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setCart((prev) => prev.filter((it) => it.productId !== productId));
    notify('Listing deleted.', 'info');
  }

  function handleConfirmPaidUnlock(panel: LockedPanelType, method: string) {
    setPaidUnlocks((prev) => ({
      ...prev,
      ownerPanel: panel === 'owner' ? true : prev.ownerPanel,
      gamePanel: panel === 'game' ? true : prev.gamePanel,
    }));
    notify(
      `${panel === 'owner' ? 'Owner Panel' : 'Game Panel'} unlocked via simulated ${method} pass. Header badge stays PEOPLE PERSON.`,
      'success'
    );
    if (panel === 'game') {
      openSettings('games');
    } else {
      openSettings('discounts');
    }
  }

  function handleSaveSaleSlot(updatedSlot: SaleSlot, affectedCount: number) {
    if (!ownerPanelUnlocked) {
      notify('Owner Panel is locked. Sign in as owner or unlock with paid access.', 'error');
      setUnlockModalPanel('owner');
      return;
    }

    setSaleSlots((prev) => prev.map((s) => (s.id === updatedSlot.id ? updatedSlot : s)));

    const logEntry: DiscountLogEntry = {
      id: `dlog_${Date.now()}`,
      scope: updatedSlot.scope,
      targetLabel: `Sale ${updatedSlot.slotNumber} (${describeSaleScope(updatedSlot)})`,
      percent: updatedSlot.active ? updatedSlot.percent : 0,
      reason: updatedSlot.reason,
      appliedBy: verifiedEmail || 'paid_pass_guest',
      appliedAt: new Date().toISOString(),
      affectedCount,
    };
    setDiscountHistory((prev) => [logEntry, ...prev].slice(0, 30));

    notify(
      updatedSlot.active
        ? `Sale ${updatedSlot.slotNumber} live: ${updatedSlot.percent}% OFF (${updatedSlot.reason}) on ${affectedCount} item${affectedCount === 1 ? '' : 's'}.`
        : `Sale ${updatedSlot.slotNumber} (${updatedSlot.reason}) saved as paused.`,
      'success'
    );
  }

  function handleToggleSaleSlot(slotId: string, nextActive: boolean) {
    if (!ownerPanelUnlocked) {
      setUnlockModalPanel('owner');
      return;
    }
    const target = saleSlots.find((s) => s.id === slotId);
    if (!target) return;
    if (nextActive && target.reason.trim().length < 2) {
      notify('Open the slot and enter a mandatory sale reason before activating it.', 'error');
      return;
    }
    setSaleSlots((prev) =>
      prev.map((s) => (s.id === slotId ? { ...s, active: nextActive } : s))
    );
    if (!nextActive && activeSaleFilterId === slotId) {
      setActiveSaleFilterId(null);
    }
    notify(
      nextActive
        ? `Sale ${target.slotNumber} (${target.percent}% ${target.reason}) turned ON.`
        : `Sale ${target.slotNumber} (${target.reason}) turned OFF.`,
      'info'
    );
  }

  function handleTurnOffAllSales() {
    if (!ownerPanelUnlocked) {
      setUnlockModalPanel('owner');
      return;
    }
    setSaleSlots((prev) => prev.map((s) => ({ ...s, active: false })));
    setActiveSaleFilterId(null);
    notify('All 4 sale slots turned off. Original PKR prices restored.', 'info');
  }

  function handleBuyCoinPack(pack: CoinPack, method: CoinPayMethod) {
    setGameState((prev) => ({ ...prev, coins: prev.coins + pack.coins }));
    notify(
      `+${pack.coins.toLocaleString('en-PK')} Coins added via simulated ${method} payment!`,
      'success'
    );
  }

  function handleClaimMembershipWithCoins() {
    if (membership.active) return;
    if (gameState.coins < MEMBERSHIP_COIN_COST) {
      notify(
        `You need ${MEMBERSHIP_COIN_COST.toLocaleString('en-PK')} coins to claim membership.`,
        'error'
      );
      return;
    }
    setGameState((prev) => ({ ...prev, coins: Math.max(0, prev.coins - MEMBERSHIP_COIN_COST) }));
    setMembership({
      active: true,
      method: 'coins',
      activatedAt: new Date().toISOString(),
    });
    setMembershipModeActive(true);
    notify(
      `Big Bazaar Membership unlocked with ${MEMBERSHIP_COIN_COST.toLocaleString('en-PK')} Coins! 89% OFF Mode is ON.`,
      'success'
    );
  }

  function handleBuyMembershipWithCash(method: string) {
    if (membership.active) return;
    setMembership({
      active: true,
      method: 'cash',
      activatedAt: new Date().toISOString(),
    });
    setMembershipModeActive(true);
    notify(
      `Big Bazaar Membership unlocked via simulated Rs. ${MEMBERSHIP_CASH_PKR.toLocaleString('en-PK')} ${method} pass! 89% OFF Mode is ON.`,
      'success'
    );
  }

  function handleOpenMembershipMode() {
    setMembershipModeActive(true);
    setSettingsOpen(false);
    setActiveTab('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    notify('89% OFF Membership Mode is ON — enjoy Membership prices on Main Page!', 'success');
  }

  function handleCloseMembershipMode() {
    setMembershipModeActive(false);
    setSettingsOpen(false);
    setActiveTab('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    notify('Membership mode closed — Main Page now shows regular active sales.', 'info');
  }

  function handleResetStorage() {
    try {
      Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore
    }
    setVerifiedEmail(null);
    setProducts(INITIAL_PRODUCTS);
    setSaleSlots(DEFAULT_SALE_SLOTS);
    setDiscountHistory([]);
    setPaidUnlocks({ ownerPanel: false, gamePanel: false });
    setGameState({
      coins: 100,
      bestStreak: 0,
      spinsCount: 0,
      vouchers: [],
      lastSpinAt: null,
      bonusSpins: 0,
    });
    setMembership({ active: false });
    setMembershipModeActive(true);
    setPreferences({ soundEnabled: true, compactGrid: false });
    setCart([]);
    setOrders([]);
    setReviewsByProduct(INITIAL_REVIEWS);
    setSavedShipping({ fullName: '', phone: '', city: '', postalCode: '', address: '' });
    setTeamMembers([]);
    setTeamInvites([]);
    setOrderAssignments([]);
    setSickReports([]);
    setStaffShortageAiMode(false);
    setOwnerAiInstruction(
      'Team is short right now, handle incoming orders, customer replies, and confirmation calls.'
    );
    setCallLogs([]);
    setCobraSafetyStatus('safe');
    setCobraDeadlineAt(null);
    setCobraResetLogs([]);
    setPhoneLookups([]);
    setActiveCobraPhone('');
    setActiveCobraOrderId(null);
    setDutyAlarmLogs([]);
    setDutyAlarmSoundEnabled(true);
    setKickedEmails([]);
    setDockCollapsed(typeof window !== 'undefined' ? window.innerWidth < 768 : false);
    setOpenOrderAssignmentId(null);
    setActiveSaleFilterId(null);
    setSearchQuery('');
    notify('All Big Bazaar local browser data has been reset.', 'info');
  }

  // ---- Ali AI (علی) — Owner-Only Lag-Recovery & Security Guard Handlers ----

  const likedProductSet = useMemo(() => new Set(likedProductIds), [likedProductIds]);

  const handleToggleLikeProduct = useCallback((productId: string) => {
    setLikedProductIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [productId, ...prev]
    );
  }, []);

  const onlineEmployeesCount = useMemo(
    () => teamMembers.filter((m) => isMemberOnDuty(m) && !m.steppedAway).length,
    [teamMembers]
  );

  const aliConnectedStats = useMemo(() => {
    let reviewsCount = 0;
    for (const list of Object.values(reviewsByProduct)) {
      reviewsCount += Array.isArray(list) ? list.length : 0;
    }
    let cartItemsCount = 0;
    for (const item of cart) {
      cartItemsCount += item.quantity;
    }
    return {
      productsCount: products.length,
      activeOrdersCount: orderAssignments.filter((a) => a.status === 'active').length,
      activeTeamCount: teamMembers.filter((m) => m.active).length,
      activeSalesCount: saleSlots.filter((s) => s.active && s.percent > 0).length,
      likedProductsCount: likedProductIds.length,
      reviewsCount,
      cartItemsCount,
      totalOrdersCount: orders.length,
    };
  }, [products, orderAssignments, teamMembers, saleSlots, likedProductIds, reviewsByProduct, cart, orders]);

  const runAliSoftRestart = useCallback(
    (reason: string, category: AliEventCategory = 'restart', frameDeltaMs?: number) => {
      if (!isOwnerRef.current) return;
      // 1. Flush throttled writes safely so zero critical localStorage data (incl. likes/reviews) is lost
      flushStorageWrites();
      // 2. Stop non-essential speech & clear transient overlays
      stopSpeechSafe();
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      setVoiceCallTarget(null);
      setUnlockModalPanel(null);
      setOpenOrderAssignmentId(null);
      // 3. Rotate Ali AI active session token & soft-remount transient main view
      const nextToken = createAliSessionToken();
      setAliSessionToken(nextToken);
      setAliSoftRestartKey((k) => k + 1);
      aliFrameRef.current.lastSoftRestartAt = Date.now();
      setAliMetrics((prev) => ({
        ...prev,
        softRestarts: prev.softRestarts + 1,
        stallCount: category === 'lag' ? prev.stallCount + 1 : prev.stallCount,
        maxFrameMs:
          typeof frameDeltaMs === 'number'
            ? Math.max(prev.maxFrameMs, frameDeltaMs)
            : prev.maxFrameMs,
      }));
      setAliLogs((prev) =>
        appendAliLogs(
          prev,
          createAliLogEntry(
            category,
            category === 'lag' ? 'warning' : 'info',
            category === 'lag' ? 'Lag Stall — Soft Restart Executed' : 'Soft App Restart Completed',
            `${reason}. Throttled storage flushed, transient overlays cleared, and session token rotated without losing saved data.`,
            frameDeltaMs
          )
        )
      );
      notify('Ali AI (علی) completed a Soft App Restart safely — your data is preserved.', 'success');
    },
    []
  );

  function handleAliReportLagComplaint() {
    if (!isOwner) return;
    runAliSoftRestart(
      'Owner reported UI lag complaint — immediate preventive recovery initiated',
      'lag',
      Math.max(aliFrameRef.current.maxMs, aliFrameRef.current.avgMs)
    );
  }

  function handleAliForceSafeReload() {
    if (!isOwner) return;
    const entry = createAliLogEntry(
      'restart',
      'info',
      'Owner Triggered Force Safe Reload',
      'All pending throttled localStorage writes flushed immediately before full browser reload.'
    );
    const nextLogs = appendAliLogs(aliLogs, entry);
    scheduleStorageWrite(STORAGE_KEYS.aliLogs, nextLogs, 0);
    flushStorageWrites();
    window.location.reload();
  }

  const handleAliRunIntegrityScan = useCallback(() => {
    const result = auditLocalStorageIntegrity(
      OWNER_EMAIL,
      {
        verifiedEmail: STORAGE_KEYS.verifiedEmail,
        ownerUnlocked: STORAGE_KEYS.paidUnlocks,
        gameUnlocked: STORAGE_KEYS.paidUnlocks,
        membership: STORAGE_KEYS.membership,
        gameState: STORAGE_KEYS.gameState,
        teamMembers: STORAGE_KEYS.teamMembers,
      },
      isOwner
    );
    setAliMetrics((prev) => ({
      ...prev,
      integrityIssues: prev.integrityIssues + result.issuesFound,
      lastScanAt: Date.now(),
    }));
    if (result.issuesFound > 0) {
      setAliLogs((prev) => appendAliLogs(prev, result.entries));
      if (result.tamperDetected) {
        setAliSecurityStatus('locked');
        setAliSessionToken(createAliSessionToken());
      }
      if (isOwner) {
        notify(
          `Ali AI repaired ${result.issuesFound} issue(s)${result.tamperDetected ? ' and locked the session for re-verification.' : '.'}`,
          result.tamperDetected ? 'error' : 'info'
        );
      }
    } else {
      setAliLogs((prev) =>
        appendAliLogs(
          prev,
          createAliLogEntry(
            'integrity',
            'info',
            'Integrity Scan Passed',
            'Verified email, role badge consistency, membership, game economy, and team roster JSON are clean.'
          )
        )
      );
      if (isOwner) {
        notify('Ali AI integrity scan passed — no tampering or malformed data found.', 'success');
      }
    }
  }, [isOwner]);

  function handleAliSimulateTamperTest() {
    if (!isOwner) return;
    const nextToken = createAliSessionToken();
    setAliSessionToken(nextToken);
    setAliSecurityStatus('locked');
    setAliMetrics((prev) => ({
      ...prev,
      integrityIssues: prev.integrityIssues + 1,
    }));
    setAliLogs((prev) =>
      appendAliLogs(
        prev,
        createAliLogEntry(
          'security',
          'critical',
          'Simulated Role/Badge Tamper Contained',
          'Ali AI detected unauthorized role mutation test, activated Session Lock, rotated active token, and logged the incident.'
        )
      )
    );
    notify('Ali AI Tamper Test triggered — Session Locked and token rotated.', 'error');
  }

  function handleAliSimulateRequestBurst() {
    if (!isOwner) return;
    const now = Date.now();
    aliActionTimestampsRef.current = [
      ...aliActionTimestampsRef.current.filter((t) => now - t < ALI_BURST_WINDOW_MS),
      ...Array.from({ length: ALI_BURST_MAX_ACTIONS + 1 }, () => now),
    ];
    setAliMetrics((prev) => ({
      ...prev,
      requestBurstCount: prev.requestBurstCount + 1,
    }));
    setAliLogs((prev) =>
      appendAliLogs(
        prev,
        createAliLogEntry(
          'security',
          'warning',
          'Rapid Request Burst Throttled',
          `Detected >${ALI_BURST_MAX_ACTIONS} sensitive actions inside ${ALI_BURST_WINDOW_MS / 1000}s. Client-safe containment applied.`
        )
      )
    );
    notify('Ali AI Burst Guard triggered — rapid requests contained and logged.', 'info');
  }

  function handleAliRotateTokenAndUnlock() {
    if (!isOwner) return;
    const nextToken = createAliSessionToken();
    setAliSessionToken(nextToken);
    setAliSecurityStatus('secure');
    setAliLogs((prev) =>
      appendAliLogs(
        prev,
        createAliLogEntry(
          'system',
          'info',
          'Owner Verified & Token Rotated',
          `Owner (${OWNER_EMAIL}) re-verified session. Active token rotated and Session Lock cleared.`
        )
      )
    );
    notify('Session verified, unlocked, and active token rotated by Ali AI.', 'success');
  }

  // Lightweight requestAnimationFrame stall detector (Owner-only, refs only — zero per-frame React re-renders)
  useEffect(() => {
    if (!aliMonitoringEnabled || !isOwner) return;
    let rafId = 0;
    let lastTs = performance.now();
    let cancelled = false;

    const tick = (nowTs: number) => {
      if (cancelled) return;
      const delta = nowTs - lastTs;
      lastTs = nowTs;

      if (document.visibilityState === 'visible' && delta > 0 && delta < 60000) {
        const ref = aliFrameRef.current;
        ref.samples += 1;
        ref.avgMs = ref.samples === 1 ? delta : ref.avgMs * 0.92 + delta * 0.08;
        if (delta > ref.maxMs) ref.maxMs = delta;

        if (
          delta >= ALI_STALL_THRESHOLD_MS &&
          Date.now() - ref.lastSoftRestartAt > ALI_SOFT_RESTART_COOLDOWN_MS
        ) {
          runAliSoftRestart(
            `Main-thread frame stall detected (${Math.round(delta)} ms delta)`,
            'lag',
            delta
          );
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [aliMonitoringEnabled, isOwner, runAliSoftRestart]);

  // Periodically sync ref telemetry into React state ONLY while Owner views Ali AI tab
  useEffect(() => {
    if (!isOwner || !settingsOpen || settingsTab !== 'ali-ai') return;
    const sync = window.setInterval(() => {
      setAliMetrics((prev) => ({
        ...prev,
        avgFrameMs: aliFrameRef.current.avgMs,
        maxFrameMs: Math.max(prev.maxFrameMs, aliFrameRef.current.maxMs),
      }));
    }, 3000);
    return () => window.clearInterval(sync);
  }, [isOwner, settingsOpen, settingsTab]);

  // Cross-tab localStorage tamper detection listener
  useEffect(() => {
    const watchedKeys = new Set<string>([
      STORAGE_KEYS.verifiedEmail,
      STORAGE_KEYS.paidUnlocks,
      STORAGE_KEYS.membership,
      STORAGE_KEYS.gameState,
      STORAGE_KEYS.teamMembers,
    ]);
    const onStorage = (e: StorageEvent) => {
      if (!e.key || !watchedKeys.has(e.key)) return;
      if (e.newValue === null) return;
      try {
        JSON.parse(e.newValue);
      } catch {
        setAliSecurityStatus('locked');
        setAliSessionToken(createAliSessionToken());
        setAliMetrics((prev) => ({ ...prev, integrityIssues: prev.integrityIssues + 1 }));
        setAliLogs((prev) =>
          appendAliLogs(
            prev,
            createAliLogEntry(
              'security',
              'critical',
              'Cross-Tab Malformed Storage Write Blocked',
              `Invalid JSON written externally to "${e.key}". Ali AI locked session and rotated token.`
            )
          )
        );
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const gridColsClass = preferences.compactGrid
    ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2.5'
    : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4';

  // STEP 1 & 2 OF ZERO-404 EMPLOYEE INVITE FLOW:
  // Whenever an invited email lands on `/?invite_email=<ENCODED>&role=employee`,
  // show "Accept Invite & Install Big Bazaar" instead of 404 or storefront.
  if (
    pendingInstallInvite &&
    pendingInstallInvite.status === 'pending_install' &&
    !isOwner &&
    !currentTeamMate
  ) {
    return (
      <>
        <AcceptInviteInstallScreen
          invite={pendingInstallInvite}
          isInstallable={pwaInstall.isInstallable}
          isInstalled={pwaInstall.isInstalled}
          isIOS={pwaInstall.isIOS}
          onInstallApp={pwaInstall.install}
          onActivateEmployee={() =>
            promotePendingInviteToEmployee(pendingInstallInvite, 'button')
          }
          onDecline={() => {
            savePendingEmployeeInvite({
              ...pendingInstallInvite,
              status: 'declined',
            });
            setPendingInstallInvite(null);
            handleClearInviteError();
            notify('Invitation declined. Continuing as PEOPLE PERSON.', 'info');
          }}
        />
        <OfflineIndicator />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
        {showLaunchSplash && (
          <SplashScreen
            durationMs={isPwaLaunch ? 900 : 550}
            onDone={() => setShowLaunchSplash(false)}
          />
        )}
      </>
    );
  }

  // STRICT EMPLOYEE WORKSPACE:
  // For non-Owner EMPLOYEES, render ONLY Alerts, Orders, and Address.
  // Hide Settings, Owner Left Dock, Trace, Baba AI, Ali AI, and storefront/cart/membership controls.
  if (currentTeamMate && !isOwner) {
    return (
      <>
        <EmployeeWorkspace
          employee={currentTeamMate}
          assignments={visibleAssignments}
          orders={orders}
          showInstallBanner={showPostJoinInstallBanner}
          isIOS={pwaInstall.isIOS}
          isInstalled={pwaInstall.isInstalled}
          isInstallable={pwaInstall.isInstallable}
          onInstallApp={() => {
            void pwaInstall.install();
          }}
          onDismissInstallBanner={() => setShowPostJoinInstallBanner(false)}
          onOpenOrder={(assignment) => handleOpenOrderAssignment(assignment.id, 'details')}
          onMarkDone={handleMarkOrderDone}
          onSignOut={() => {
            clearPendingEmployeeInvite();
            setPendingInstallInvite(null);
            setVerifiedEmail(null);
            setOpenOrderAssignmentId(null);
            setNotificationsOpen(false);
            setSettingsOpen(false);
            handleClearInviteError();
            notify('Signed out of Employee workspace.', 'info');
          }}
          onNotify={notify}
        />

        {openOrderAssignmentId && (
          <Suspense fallback={null}>
            <FullOrderDetailsModal
              assignment={visibleAssignments.find((a) => a.id === openOrderAssignmentId) || null}
              order={(() => {
                const a = visibleAssignments.find((x) => x.id === openOrderAssignmentId);
                return a ? orders.find((o) => o.id === a.orderId) || null : null;
              })()}
              teamMembers={teamMembers}
              isOwner={false}
              isEmployee
              initialStep="details"
              ownerEmail={OWNER_EMAIL}
              onClose={() => {
                setOpenOrderAssignmentId(null);
                setOrderModalInitialStep('details');
              }}
              onAssignToEmployee={() => {}}
              onAssignToCobraAi={() => {}}
              onMarkDone={handleMarkOrderDone}
            />
          </Suspense>
        )}

        <TeamInviteErrorModal
          error={inviteError}
          onRetryUnlock={handleRetryInviteUnlock}
          onClose={handleClearInviteError}
        />

        <OfflineIndicator />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
        {showLaunchSplash && (
          <SplashScreen
            durationMs={isPwaLaunch ? 900 : 550}
            onDone={() => setShowLaunchSplash(false)}
          />
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111827] flex flex-col overflow-x-clip pb-[calc(70px+env(safe-area-inset-bottom))] md:pb-0">
      <Header
        activeTab={activeTab}
        onSelectTab={jumpToSection}
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (q.trim()) setActiveSaleFilterId(null);
        }}
        onSearchSubmit={(override) => {
          if (override !== undefined) setSearchQuery(override);
          setActiveTab('home');
          gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        products={products}
        saleSlots={saleSlots}
        onSelectProduct={(p) => setSelectedProductId(p.id)}
        isOwner={isOwner}
        isTeamMate={Boolean(currentTeamMate)}
        hasMembership={effectiveMembershipActive}
        coins={gameState.coins}
        cartCount={cartCount}
        onOpenCart={() => {
          setCartStep('cart');
          setCartOpen(true);
        }}
        sellerVerified={Boolean(verifiedEmail)}
        verifiedEmail={verifiedEmail}
        onOpenCoinShop={() => openSettings('coins')}
        onOpenAccount={() => openSettings('account')}
      />

      <CobraWarningBanner
        visible={isOwner}
        status={cobraSafetyStatus}
        deadlineAt={cobraDeadlineAt}
        onReset={handleResetCobraSafety}
        onOpenCobraPanel={() => openSettings('cobra')}
      />

      <TopOrderBanner
        assignment={activeBannerAssignment}
        isOwner={isOwner}
        onOpenOrder={(assignment) => handleOpenOrderAssignment(assignment.id, 'details')}
        onDismiss={handleDismissBanner}
      />

      {showPostJoinInstallBanner && !pwaInstall.isInstalled && currentTeamMate && !isOwner && (
        <div
          role="region"
          aria-label="Install Big Bazaar App"
          data-testid="post-join-pwa-banner"
          className="bg-[#111827] text-white px-3 sm:px-6 py-2.5 border-b border-gray-800"
        >
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              {pwaInstall.isIOS ? (
                <Share className="w-4 h-4 text-[#DC2626] shrink-0" />
              ) : (
                <Download className="w-4 h-4 text-[#DC2626] shrink-0" />
              )}
              <span>
                {pwaInstall.isIOS
                  ? 'Install Big Bazaar for fast shift Alerts: tap Share → Add to Home Screen.'
                  : 'Install Big Bazaar on your device for instant Alerts (browsers block silent auto-downloads).'}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {pwaInstall.isInstallable && (
                <button
                  type="button"
                  onClick={async () => {
                    const installed = await pwaInstall.install();
                    if (installed) setShowPostJoinInstallBanner(false);
                  }}
                  className="h-8 px-3 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold cursor-pointer"
                >
                  Install App
                </button>
              )}
              <button
                type="button"
                aria-label="Dismiss install banner"
                onClick={() => setShowPostJoinInstallBanner(false)}
                className="p-1 text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {isOwner && aliSecurityStatus === 'locked' && (
        <div
          role="alert"
          data-testid="ali-session-lock-banner"
          className="bg-[#7F1D1D] text-white border-b border-red-950 px-4 py-2.5"
        >
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold">
              ALI AI (علی) SESSION LOCK: Tamper or integrity alert detected. Re-verify Owner session to continue safely.
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openSettings('ali-ai')}
                className="h-7 px-3 rounded-lg bg-white/15 hover:bg-white/25 font-bold cursor-pointer"
              >
                Inspect Log
              </button>
              <button
                type="button"
                onClick={handleAliRotateTokenAndUnlock}
                className="h-7 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#111827] font-extrabold cursor-pointer"
              >
                Verify & Unlock
              </button>
            </div>
          </div>
        </div>
      )}

      <main
        key={aliSoftRestartKey}
        className={`flex-1 max-w-[1440px] w-full mx-auto px-4 md:pr-6 py-4 md:py-5 transition-[padding] duration-200 ${
          isOwner
            ? 'md:pl-6'
            : currentTeamMate
            ? dockCollapsed
              ? 'md:pl-12'
              : 'md:pl-[92px]'
            : 'md:pl-6'
        }`}
      >
        <div
          className={
            isOwner
              ? 'flex flex-col lg:flex-row lg:items-start gap-5'
              : 'space-y-6'
          }
        >
          {isOwner && (
            <aside
              aria-label="Agent 10 and Owner Controls Sidebar"
              data-testid="owner-left-sidebar"
              className="w-full lg:w-[320px] xl:w-[336px] shrink-0 space-y-3 lg:sticky lg:top-[76px]"
            >
              {/* 1. Standalone Agent 10 Card — ALWAYS FIRST, outside Alerts & Settings */}
              <Agent10SidebarCard
                isOwner={isOwner}
                storeOrders={orders}
                onNotify={notify}
              />

              {/* 2. Alerts & Settings Controls — strictly BELOW Agent 10 */}
              <div
                data-testid="owner-sidebar-nav"
                className="bg-white border border-gray-200 rounded-2xl p-2.5 shadow-sm space-y-1.5"
              >
                <div className="px-2 pt-0.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  Orders &amp; Controls
                </div>
                <button
                  type="button"
                  data-testid="sidebar-alerts-button"
                  onClick={() => setNotificationsOpen(true)}
                  className={`w-full h-11 px-3 rounded-xl flex items-center justify-between gap-2 text-sm font-bold transition-colors cursor-pointer ${
                    notificationsOpen
                      ? 'bg-[#DC2626] text-white'
                      : 'bg-gray-50 hover:bg-red-50 text-gray-900 hover:text-[#DC2626] border border-gray-200'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <Bell className="w-4 h-4 shrink-0" />
                    <span className="truncate">Alerts</span>
                  </span>
                  {activeNotificationCount > 0 && (
                    <span
                      className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-extrabold flex items-center justify-center tabular-nums ${
                        notificationsOpen
                          ? 'bg-white text-[#DC2626]'
                          : 'bg-[#DC2626] text-white'
                      }`}
                    >
                      {activeNotificationCount > 99 ? '99+' : activeNotificationCount}
                    </span>
                  )}
                </button>

                {activeBannerAssignment &&
                  !activeBannerAssignment.dismissedBanner &&
                  activeBannerAssignment.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenOrderAssignment(activeBannerAssignment.id, 'details')
                      }
                      className="w-full h-9 px-3 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-[#DC2626] text-xs font-extrabold flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Open Latest Order</span>
                      </span>
                      <span className="font-mono text-[10px] shrink-0">
                        {activeBannerAssignment.orderNumber}
                      </span>
                    </button>
                  )}

                <button
                  type="button"
                  data-testid="sidebar-settings-button"
                  onClick={() => openSettings('team')}
                  className={`w-full h-11 px-3 rounded-xl flex items-center justify-between gap-2 text-sm font-bold transition-colors cursor-pointer ${
                    settingsOpen
                      ? 'bg-[#DC2626] text-white'
                      : 'bg-gray-50 hover:bg-red-50 text-gray-900 hover:text-[#DC2626] border border-gray-200'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <Settings className="w-4 h-4 shrink-0" />
                    <span className="truncate">Settings</span>
                  </span>
                </button>
              </div>
            </aside>
          )}

          <div className={isOwner ? 'flex-1 min-w-0 space-y-6' : 'space-y-6'}>
        {activeTab === 'sell' ? (
          /* FOCUSED EMAIL-GATED SELL STUDIO (Strictly Inside Sell) */
          <section
            id="sell-section"
            aria-label="Sell on Big Bazaar"
            className="space-y-4"
          >
            <button
              type="button"
              onClick={() => jumpToSection('home')}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-gray-600 hover:text-[#DC2626] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Main Page</span>
            </button>
            <Suspense
              fallback={
                <div className="bg-white border border-gray-200 rounded-xl p-10 flex items-center justify-center">
                  <div className="w-7 h-7 rounded-full border-2 border-[#DC2626] border-t-transparent animate-spin" />
                </div>
              }
            >
              <SellView
                verifiedEmail={verifiedEmail}
                onEmailVerified={(email) => {
                  setVerifiedEmail(email);
                  const ownerMatch = isOwnerEmail(email);
                  const mateMatch = !ownerMatch
                    ? teamMembers.find((m) => m.email.toLowerCase() === email.trim().toLowerCase())
                    : null;
                  if (mateMatch) {
                    // Auto-route invited Employee directly into Alerts (Settings is hidden from Employees)
                    setSettingsOpen(false);
                    setNotificationsOpen(true);
                    try {
                      window.location.hash = 'team';
                    } catch {
                      // Ignore
                    }
                  }
                  notify(
                    ownerMatch
                      ? `Welcome OWNER (${email})! Team Building, Baba AI (بابا), Recordings, Sales, Games & free Membership unlocked.`
                      : mateMatch
                      ? `Welcome EMPLOYEE ${mateMatch.name} (${mateMatch.roleLabel})! Opened your Alerts & duty shift.`
                      : `Email verified (${email})! Selling unlocked as PEOPLE PERSON.`,
                    'success'
                  );
                }}
                onSignOutSeller={() => {
                  setVerifiedEmail(null);
                  notify('Signed out. Selling locked until email is verified.', 'info');
                }}
                onBackToShop={() => jumpToSection('home')}
                sellerProducts={sellerProducts}
                sellerOrders={sellerOrders}
                onCreateProduct={handleCreateProduct}
                onUpdateProduct={handleUpdateProduct}
                onDeleteProduct={handleDeleteProduct}
                onAdvanceOrderStatus={handleAdvanceOrderStatus}
                onNotify={notify}
              />
            </Suspense>
          </section>
        ) : (
        /* ULTRA-CLEAN MAIN PAGE — ONLY ACTIVE SALES STRIP + CONTINUOUS 5-COLUMN GRID */
        <section
          ref={shopRef}
          id="shop-section"
          aria-label="Big Bazaar Marketplace"
          className="space-y-4 md:space-y-5 scroll-mt-20"
        >
          {/* Compact 1–4 Simultaneous Active Sale Cards & Stacked Header */}
          {!searchQuery.trim() && (
            <ActiveSalesStrip
              saleSlots={saleSlots}
              hasMembership={effectiveMembershipActive}
              onFilterBySale={(slot) => {
                setSearchQuery('');
                if (slot.scope === 'all') {
                  setActiveSaleFilterId(null);
                } else {
                  setActiveSaleFilterId((curr) => (curr === slot.id ? null : slot.id));
                }
                gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              onShopAllDeals={() => {
                setActiveSaleFilterId(null);
                gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />
          )}

          {(searchQuery.trim() || activeSaleFilter) && (
            <div className="flex items-center justify-between gap-3 text-xs text-gray-600 flex-wrap">
              <span>
                Showing <strong className="tabular-nums">{activeProducts.length}</strong> result
                {activeProducts.length === 1 ? '' : 's'}
                {activeSaleFilter && (
                  <>
                    {' '}in{' '}
                    <strong className="text-[#DC2626]">
                      Sale {activeSaleFilter.slotNumber}: {activeSaleFilter.percent}% {activeSaleFilter.reason}
                    </strong>{' '}
                    ({describeSaleScope(activeSaleFilter)})
                  </>
                )}
                {searchQuery.trim() && <> for &ldquo;{searchQuery.trim()}&rdquo;</>}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveSaleFilterId(null);
                }}
                className="inline-flex items-center gap-1 text-[#DC2626] font-semibold hover:underline cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Clear filter
              </button>
            </div>
          )}

          {/* Continuous 5-Column Product Grid — NO pagination */}
          <div ref={gridRef} className="space-y-4 scroll-mt-20">
            {activeProducts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
                <p className="font-display text-lg font-semibold text-gray-900 mb-1">
                  No matching products found
                </p>
                <p className="text-sm text-gray-500 mb-4">
                  Try another keyword like &ldquo;cri&rdquo;, &ldquo;ps5&rdquo;, &ldquo;mob&rdquo;, or clear the active sale filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveSaleFilterId(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#111827] text-white text-sm font-semibold cursor-pointer"
                >
                  Show All Products
                </button>
              </div>
            ) : (
              <>
                <div className={`grid ${gridColsClass}`}>
                  {firstRows.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      saleBreakdown={breakdownByProductId.get(product.id)}
                      liked={likedProductSet.has(product.id)}
                      onToggleLike={handleToggleLikeProduct}
                      onSelect={handleSelectProductCard}
                      onAddToCart={handleAddToCartCard}
                    />
                  ))}
                </div>

                {/* Mid-grid Active Multi-Sale Strip */}
                {remainingRows.length > 0 && !searchQuery.trim() && activeSalesList.length > 0 && (
                  <div
                    className={`rounded-xl text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 ${
                      effectiveMembershipActive
                        ? 'bg-[#991B1B] border border-[#DC2626]'
                        : 'bg-[#DC2626]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                        <Gift className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-sm sm:text-base font-bold leading-tight truncate">
                          {effectiveMembershipActive
                            ? `89% OFF (Membership Active) · ${activeSalesList.map((s) => `${s.percent}% ${s.reason}`).join(' · ')}`
                            : activeSalesList.map((s) => `${s.percent}% ${s.reason}`).join(' · ')}
                        </p>
                        <p className="text-xs leading-snug text-red-100">
                          {effectiveMembershipActive
                            ? 'Automatic 89% Membership discount applied to all Main Page items while any sale is live.'
                            : 'Free Delivery on orders over Rs. 5,000 nationwide · COD, Card, JazzCash & Easypaisa'}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/95 shrink-0">
                      <Truck className="w-4 h-4" />
                      Fast Dispatch · 7-Day Returns
                    </span>
                  </div>
                )}

                {remainingRows.length > 0 && (
                  <div className={`grid ${gridColsClass}`}>
                    {remainingRows.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        saleBreakdown={breakdownByProductId.get(product.id)}
                        liked={likedProductSet.has(product.id)}
                        onToggleLike={handleToggleLikeProduct}
                        onSelect={handleSelectProductCard}
                        onAddToCart={handleAddToCartCard}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </section>
        )}
          </div>
        </div>
      </main>

      <footer className="hidden md:block border-t border-gray-200 bg-white mt-6">
        <div
          className={`max-w-[1440px] mx-auto pr-6 py-4 flex items-center justify-between text-xs text-gray-500 transition-[padding] duration-200 ${
            isOwner
              ? 'md:pl-6'
              : currentTeamMate
              ? dockCollapsed
                ? 'md:pl-12'
                : 'md:pl-[92px]'
              : 'md:pl-6'
          }`}
        >
          <span>
            © 2026 Big Bazaar
            {activeSalesList.length > 0
              ? ` · ${activeSalesList.length} Simultaneous Sale${activeSalesList.length === 1 ? '' : 's'} Active`
              : ''}
          </span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => jumpToSection('home')}
              className="hover:text-gray-900 cursor-pointer"
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => jumpToSection('sell')}
              className="hover:text-gray-900 cursor-pointer"
            >
              Sell
            </button>
            <button
              type="button"
              onClick={() => openSettings('coins')}
              className="hover:text-gray-900 cursor-pointer"
            >
              Coin Shop
            </button>
            <button
              type="button"
              onClick={() => openSettings('games')}
              className="hover:text-gray-900 cursor-pointer"
            >
              Wheel Spin
            </button>
            <button
              type="button"
              onClick={() => openSettings('orders')}
              className="hover:text-gray-900 cursor-pointer"
            >
              Orders
            </button>
          </div>
        </div>
      </footer>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={jumpToSection}
        cartCount={cartCount}
        onOpenCart={() => {
          setCartStep('cart');
          setCartOpen(true);
        }}
        sellerVerified={Boolean(verifiedEmail)}
        gameUnlocked={gamePanelUnlocked}
        onJumpToGames={() => openSettings('games')}
      />

      {selectedProduct && (
        <Suspense fallback={null}>
          <ProductDetailModal
            product={selectedProduct}
            saleBreakdown={breakdownByProductId.get(selectedProduct.id)}
            reviews={reviewsByProduct[selectedProduct.id] || []}
            onClose={() => setSelectedProductId(null)}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onAddReview={handleAddReview}
            defaultAuthorName={
              savedShipping.fullName || (verifiedEmail ? verifiedEmail.split('@')[0] : '')
            }
          />
        </Suspense>
      )}

      {cartOpen && (
        <Suspense fallback={null}>
          <CartCheckoutDrawer
            open={cartOpen}
            initialStep={cartStep}
            onClose={() => setCartOpen(false)}
            items={cart}
            savedShipping={savedShipping}
            onUpdateQuantity={handleUpdateCartQuantity}
            onRemoveItem={(id) => setCart((prev) => prev.filter((it) => it.productId !== id))}
            onPlaceOrder={handlePlaceOrder}
            onViewOrders={() => openSettings('orders')}
          />
        </Suspense>
      )}

      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsDrawer
            open={settingsOpen}
            activeTab={settingsTab}
            onChangeTab={setSettingsTab}
            onClose={() => setSettingsOpen(false)}
            onOpenMainPage={handleOpenMembershipMode}
            onCloseMembershipMode={handleCloseMembershipMode}
            verifiedEmail={verifiedEmail}
            ownerEmail={OWNER_EMAIL}
            isOwner={isOwner}
            ownerPanelUnlocked={ownerPanelUnlocked}
            gamePanelUnlocked={gamePanelUnlocked}
            hasMembership={effectiveMembershipActive}
            membershipOwned={membershipOwned}
            membershipModeActive={membershipModeActive}
            coins={gameState.coins}
            membership={membership}
            preferences={preferences}
            products={products}
            pricedProducts={pricedProducts}
            saleSlots={saleSlots}
            discountHistory={discountHistory}
            gameState={gameState}
            orders={orders}
            savedShipping={savedShipping}
            teamMembers={teamMembers}
            currentTeamMate={currentTeamMate}
            orderAssignments={orderAssignments}
            sickReports={sickReports}
            staffShortageAiMode={staffShortageAiMode}
            ownerAiInstruction={ownerAiInstruction}
            ownerVoiceProfile={ownerVoiceProfile}
            onlineEmployeesCount={onlineEmployeesCount}
            callLogs={callLogs}
            cobraSafetyStatus={cobraSafetyStatus}
            cobraDeadlineAt={cobraDeadlineAt}
            cobraResetLogs={cobraResetLogs}
            activeCobraPhone={activeCobraPhone}
            activeCobraOrderId={activeCobraOrderId}
            phoneLookups={phoneLookups}
            onSaveOwnerVoiceProfile={handleSaveOwnerVoiceProfile}
            onClearOwnerVoiceProfile={handleClearOwnerVoiceProfile}
            onChangeActiveCobraPhone={setActiveCobraPhone}
            onTracePhone={handleTracePhone}
            onTriggerPendingAiReplyNow={handleTriggerPendingAiReplyNow}
            onToggleStaffShortageAi={handleToggleStaffShortageAi}
            onUpdateOwnerAiInstruction={setOwnerAiInstruction}
            onDeployAiToAllPending={handleDeployAiToAllPending}
            onSendOrderQuestion={handleSendOrderQuestion}
            onStartVoiceCall={(target) => {
              if (!isOwner) return;
              setVoiceCallTarget(target);
            }}
            onTriggerCobraWarningTest={handleTriggerCobraWarningTest}
            onSimulateCobraOutOfControl={handleSimulateCobraOutOfControl}
            onResetCobraSafety={handleResetCobraSafety}
            onUpdateCallReview={handleUpdateCallReview}
            onSaveSaleSlot={handleSaveSaleSlot}
            onToggleSaleSlot={handleToggleSaleSlot}
            onTurnOffAllSales={handleTurnOffAllSales}
            onRequestUnlockOwnerPanel={() => setUnlockModalPanel('owner')}
            onRequestUnlockGamePanel={() => setUnlockModalPanel('game')}
            onUpdateGameState={setGameState}
            onSelectCoinPack={(pack) => setSelectedCoinPack(pack)}
            onClaimMembershipWithCoins={handleClaimMembershipWithCoins}
            onBuyMembershipWithCash={handleBuyMembershipWithCash}
            onSaveShipping={(info) => {
              setSavedShipping(info);
              notify('Delivery address saved.', 'success');
            }}
            onAdvanceOrderStatus={handleAdvanceOrderStatus}
            onAddTeamMember={handleAddTeamMember}
            onMarkInviteSent={handleMarkInviteSent}
            onToggleTeamMemberActive={handleToggleTeamMemberActive}
            onToggleAiCover={handleToggleAiCover}
            onKickMember={handleKickMember}
            onStrikeMember={handleStrikeMember}
            dutyAlarmLogs={dutyAlarmLogs}
            dutyAlarmSoundEnabled={dutyAlarmSoundEnabled}
            kickedEmails={kickedEmails}
            onToggleDutyAlarmSound={() => setDutyAlarmSoundEnabled((v) => !v)}
            onAcknowledgeAlarms={handleAcknowledgeAlarms}
            onTriggerEmployeeAway={handleTriggerEmployeeAway}
            onReturnEmployeeToDuty={handleReturnEmployeeToDuty}
            onOpenOrderDetails={(assignment) => handleOpenOrderAssignment(assignment.id, 'details')}
            onAddSampleRoster={handleAddSampleRoster}
            onSubmitSickReport={handleSubmitSickReport}
            onApproveSickReport={handleApproveSickReport}
            onDismissSickReport={handleDismissSickReport}
            onMarkOrderDone={handleMarkOrderDone}
            onReassignOrder={handleReassignOrder}
            onOpenNotifications={() => setNotificationsOpen(true)}
            onUpdatePreferences={(next) =>
              setPreferences((prev) => ({ ...prev, ...next }))
            }
            onJumpToEmailGate={() => jumpToSection('sell')}
            onSignOut={() => {
              setVerifiedEmail(null);
              notify('Signed out. Selling locked until email is verified.', 'info');
            }}
            onResetStorage={handleResetStorage}
            onNotify={notify}
            aliMonitoringEnabled={aliMonitoringEnabled}
            aliSecurityStatus={aliSecurityStatus}
            aliSessionToken={aliSessionToken}
            aliMetrics={aliMetrics}
            aliLogs={aliLogs}
            aliConnectedStats={aliConnectedStats}
            onAliToggleMonitoring={() => setAliMonitoringEnabled((v) => !v)}
            onAliSoftRestart={runAliSoftRestart}
            onAliReportLagComplaint={handleAliReportLagComplaint}
            onAliForceSafeReload={handleAliForceSafeReload}
            onAliRunIntegrityScan={handleAliRunIntegrityScan}
            onAliSimulateTamperTest={handleAliSimulateTamperTest}
            onAliSimulateRequestBurst={handleAliSimulateRequestBurst}
            onAliRotateTokenAndUnlock={handleAliRotateTokenAndUnlock}
            onAliClearLogs={() => setAliLogs([])}
          />
        </Suspense>
      )}

      {/* Owner uses the pinned Left Sidebar (Agent 10 above Alerts & Settings); keep floating dock for Employees */}
      {!isOwner && (
        <LeftActionDock
          isOwner={false}
          isEmployee={Boolean(currentTeamMate) && !isOwner}
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        notificationCount={activeNotificationCount}
        activeBannerAssignment={activeBannerAssignment}
        onOpenNotifications={() => setNotificationsOpen(true)}
        onOpenBannerOrder={(assignment) => handleOpenOrderAssignment(assignment.id, 'details')}
        onOpenSettings={() => openSettings('team')}
        activeSection={
          notificationsOpen
            ? 'notifications'
            : settingsOpen && isOwner
            ? 'settings'
            : null
        }
        />
      )}

      {/* Rendered eagerly (no Suspense) so matched EMPLOYEE invite links land directly on frame 1 */}
      {notificationsOpen && (isOwner || Boolean(currentTeamMate)) && (
        <NotificationsDrawer
          open={notificationsOpen}
          onClose={() => setNotificationsOpen(false)}
          isOwner={isOwner}
          isEmployee={Boolean(currentTeamMate) && !isOwner}
          currentTeamMate={currentTeamMate}
          teamMembers={teamMembers}
          assignments={visibleAssignments}
          pendingReportsCount={isOwner ? pendingReportsCount : 0}
          browserNotifPermission={isOwner ? browserNotifPermission : 'unsupported'}
          syncMode={alertsQueue.syncMode}
          onEnableBrowserNotifications={isOwner ? handleEnableOwnerBrowserAlerts : undefined}
          onOpenOrder={(assignment) => handleOpenOrderAssignment(assignment.id, 'details')}
          onOpenOrderNext={
            isOwner
              ? (assignment) => handleOpenOrderAssignment(assignment.id, 'next')
              : undefined
          }
          onMarkOwnerRead={isOwner ? handleMarkOwnerAlertRead : undefined}
          onMarkDone={handleMarkOrderDone}
          onOpenTeamPanel={() => openSettings('team')}
          onTriggerEmployeeAway={handleTriggerEmployeeAway}
          onReturnEmployeeToDuty={handleReturnEmployeeToDuty}
          onSubmitSickReport={handleSubmitSickReport}
        />
      )}

      {openOrderAssignmentId && (isOwner || Boolean(currentTeamMate)) && (
        <Suspense fallback={null}>
          <FullOrderDetailsModal
            assignment={orderAssignments.find((a) => a.id === openOrderAssignmentId) || null}
            order={(() => {
              const a = orderAssignments.find((x) => x.id === openOrderAssignmentId);
              return a ? orders.find((o) => o.id === a.orderId) || null : null;
            })()}
            teamMembers={teamMembers}
            isOwner={isOwner}
            isEmployee={Boolean(currentTeamMate) && !isOwner}
            initialStep={orderModalInitialStep}
            ownerEmail={OWNER_EMAIL}
            onClose={() => {
              setOpenOrderAssignmentId(null);
              setOrderModalInitialStep('details');
            }}
            onAssignToEmployee={handleReassignOrder}
            onAssignToCobraAi={handleAssignOrderToCobraAi}
            onMarkDone={handleMarkOrderDone}
          />
        </Suspense>
      )}

      {unlockModalPanel && (
        <Suspense fallback={null}>
          <PaidUnlockModal
            panel={unlockModalPanel}
            verifiedEmail={verifiedEmail}
            onClose={() => setUnlockModalPanel(null)}
            onConfirmUnlock={handleConfirmPaidUnlock}
          />
        </Suspense>
      )}

      {selectedCoinPack && (
        <Suspense fallback={null}>
          <CoinCheckoutModal
            pack={selectedCoinPack}
            onClose={() => setSelectedCoinPack(null)}
            onConfirmPayment={handleBuyCoinPack}
          />
        </Suspense>
      )}

      {isOwner && voiceCallTarget && (
        <Suspense fallback={null}>
          <VoiceCallModal
            target={voiceCallTarget}
            ownerEmail={OWNER_EMAIL}
            ownerVoiceProfile={ownerVoiceProfile}
            onClose={() => setVoiceCallTarget(null)}
            onSaveCallLog={handleSaveCallLog}
          />
        </Suspense>
      )}

      {/* Instant OK / No thanks confirmation modal when invite link has no explicit action */}
      <TeamInviteDecisionModal
        member={pendingDecisionInvite}
        onAccept={handleAcceptTeamInvite}
        onDecline={handleDeclineTeamInvite}
      />

      {/* Error / retry card for invalid, expired, mismatched, revoked, or incomplete invite links */}
      <TeamInviteErrorModal
        error={inviteError}
        onRetryUnlock={handleRetryInviteUnlock}
        onClose={handleClearInviteError}
      />

      <OfflineIndicator />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
      {showLaunchSplash && (
        <SplashScreen
          durationMs={isPwaLaunch ? 900 : 550}
          onDone={() => setShowLaunchSplash(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AudioProvider>
        <MarketplaceApp />
        <AudioPlayerDrawer />
      </AudioProvider>
    </ErrorBoundary>
  );
}
