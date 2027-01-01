import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Volume2,
  Zap,
} from 'lucide-react';
import type { Order } from '../types/marketplace';
import {
  isSpeechSupported,
  speakTextSafe,
  stopSpeechSafe,
  type VoiceGender,
} from '../utils/speech';

const STORAGE_KEY = 'big_bazaar_auto_order_agent_v1';
const MAX_ALI_CYCLES = 2;

export interface Agent10OrderEntry {
  id: number;
  name: string;
  item: string;
  phone: string;
  address: string;
  status: 'cleared' | 'missing';
  voiceReply: string;
  createdAt: string;
}

interface PersistedAgent10State {
  aliCycles: number;
  voiceGender: VoiceGender;
  orders: Agent10OrderEntry[];
}

function loadAgent10State(): PersistedAgent10State {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { aliCycles: 0, voiceGender: 'female', orders: [] };
    const parsed = JSON.parse(raw) as Partial<PersistedAgent10State>;
    const aliCycles =
      typeof parsed.aliCycles === 'number' && Number.isFinite(parsed.aliCycles)
        ? Math.max(0, Math.min(MAX_ALI_CYCLES, Math.floor(parsed.aliCycles)))
        : 0;
    const voiceGender: VoiceGender =
      parsed.voiceGender === 'male' ? 'male' : 'female';
    const orders = Array.isArray(parsed.orders)
      ? parsed.orders.filter(
          (o): o is Agent10OrderEntry =>
            Boolean(o) &&
            typeof o.id === 'number' &&
            typeof o.name === 'string' &&
            typeof o.item === 'string' &&
            typeof o.voiceReply === 'string' &&
            (o.status === 'cleared' || o.status === 'missing')
        )
      : [];
    return { aliCycles, voiceGender, orders: orders.slice(0, 50) };
  } catch {
    return { aliCycles: 0, voiceGender: 'female', orders: [] };
  }
}

interface Agent10SidebarCardProps {
  isOwner: boolean;
  storeOrders?: Order[];
  onNotify?: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

/**
 * Standalone "Agent 10" card pinned at the very top of the Owner's LEFT sidebar,
 * completely outside Alerts, Settings, and any tab panel or drawer.
 * Styled in the WhatsApp dark theme (#0b141a / #111b21 / #222e35 / #00a884), 100% English.
 */
export function Agent10SidebarCard({
  isOwner,
  storeOrders = [],
  onNotify,
}: Agent10SidebarCardProps) {
  const [initial] = useState<PersistedAgent10State>(() => loadAgent10State());
  const [aliCycles, setAliCycles] = useState<number>(initial.aliCycles);
  const [voiceGender, setVoiceGender] = useState<VoiceGender>(initial.voiceGender);
  const [agentOrders, setAgentOrders] = useState<Agent10OrderEntry[]>(initial.orders);
  const [babaMessage, setBabaMessage] = useState<string>('Standing By');
  const [runnerOpen, setRunnerOpen] = useState<boolean>(false);

  const [custName, setCustName] = useState('');
  const [orderItem, setOrderItem] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custAddress, setCustAddress] = useState('');

  const babaTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedAgent10State = {
        aliCycles,
        voiceGender,
        orders: agentOrders.slice(0, 50),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [aliCycles, voiceGender, agentOrders]);

  useEffect(() => {
    return () => {
      if (babaTimerRef.current !== null) {
        window.clearTimeout(babaTimerRef.current);
      }
      stopSpeechSafe();
    };
  }, []);

  // Strictly Owner-only — never shown to Employees or Customers
  if (!isOwner) return null;

  const needsReset = aliCycles >= MAX_ALI_CYCLES;
  const remainingCycles = Math.max(0, MAX_ALI_CYCLES - aliCycles);
  const speechAvailable = isSpeechSupported();

  function speakHuman(text: string, overrideGender?: VoiceGender) {
    const g = overrideGender ?? voiceGender;
    speakTextSafe(text, {
      enabled: true,
      gender: g,
      rate: 0.96,
      pitch: g === 'female' ? 1.12 : 0.92,
    });
  }

  function flashBabaResetDone() {
    setBabaMessage('Reset Completed');
    if (babaTimerRef.current !== null) {
      window.clearTimeout(babaTimerRef.current);
    }
    babaTimerRef.current = window.setTimeout(() => {
      setBabaMessage('Standing By');
      babaTimerRef.current = null;
    }, 3000);
  }

  function handleBabaResetAli() {
    setAliCycles(0);
    flashBabaResetDone();
    speakHuman(
      'Baba AI has successfully reset Ali AI. Agent 10 auto-clearing is back online.'
    );
    onNotify?.('Baba AI reset Ali AI — Agent 10 is back online.', 'success');
  }

  function handleSimulateAliLimit() {
    setAliCycles(MAX_ALI_CYCLES);
    speakHuman(
      'Ali AI cycle is complete. Please press Reset Ali AI so Baba AI can restart it.'
    );
    onNotify?.('Ali AI reached its cycle limit. Reset via Baba AI.', 'info');
  }

  function handleSelectVoice(next: VoiceGender) {
    setVoiceGender(next);
    if (speechAvailable) {
      speakHuman(
        next === 'female'
          ? 'Agent 10 female voice active.'
          : 'Agent 10 male voice active.',
        next
      );
    }
  }

  function handleProcessOrder() {
    let nextCycles = aliCycles;
    if (aliCycles >= MAX_ALI_CYCLES) {
      nextCycles = 0;
      flashBabaResetDone();
    }

    const name = custName.trim() || 'Valued Customer';
    const item = orderItem.trim() || 'Big Bazaar Order';
    const phone = custPhone.trim();
    const address = custAddress.trim();

    const missingAddress = !address;
    const missingPhone = !phone;

    let status: 'cleared' | 'missing' = 'cleared';
    let voiceReply = '';

    if (missingAddress || missingPhone) {
      status = 'missing';
      if (missingAddress && missingPhone) {
        voiceReply = `Hello ${name}, your order for ${item} is received in alerts, but your address and phone number are missing. Where is your delivery address, and what is your phone number?`;
      } else if (missingAddress) {
        voiceReply = `Hello ${name}, we received your order for ${item}. Please tell us, where is your delivery address?`;
      } else {
        voiceReply = `Hello ${name}, we received your order for ${item}. Please share your phone number so we can dispatch it.`;
      }
    } else {
      voiceReply = `Order cleared for ${name}! ${item} is confirmed for ${address}. Thank you for shopping at Big Bazaar.`;
    }

    const entry: Agent10OrderEntry = {
      id: Date.now(),
      name,
      item,
      phone,
      address,
      status,
      voiceReply,
      createdAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setAgentOrders((prev) => [entry, ...prev].slice(0, 50));
    setAliCycles(nextCycles + 1);
    speakHuman(voiceReply);

    setCustName('');
    setOrderItem('');
    setCustPhone('');
    setCustAddress('');

    onNotify?.(
      status === 'cleared'
        ? `Agent 10 auto-cleared order for ${name}.`
        : `Agent 10 flagged missing details for ${name}.`,
      status === 'cleared' ? 'success' : 'info'
    );
  }

  function handleLoadLatestOrder() {
    const latest = storeOrders[0];
    if (!latest) return;
    const summary = latest.items
      .map((it) => `${it.quantity}x ${it.title}`)
      .join(', ');
    setCustName(latest.buyerName || '');
    setOrderItem(
      `${summary || latest.orderNumber} - PKR ${Math.round(
        latest.total
      ).toLocaleString('en-PK')}`
    );
    setCustPhone(latest.shippingPhone || '');
    setCustAddress(
      [latest.shippingAddress, latest.shippingCity].filter(Boolean).join(', ')
    );
    onNotify?.(`Loaded ${latest.orderNumber} into Agent 10.`, 'info');
  }

  return (
    <section
      id="agent-10-card"
      data-testid="agent-10-sidebar-card"
      aria-label="Agent 10 Auto-Order Control"
      className="rounded-2xl bg-[#0b141a] border border-[#222e35] p-3 text-[#e9edef] shadow-lg"
    >
      {/* Inner Card Surface */}
      <div className="rounded-xl bg-[#111b21] border border-[#222e35] p-3.5 space-y-3">
        {/* Title & Live Status */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#00a884]/15 border border-[#00a884]/40 flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5 text-[#00a884]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-[#e9edef] leading-tight truncate">
                Agent 10
              </h2>
              <p className="text-[11px] text-[#8696a0] leading-tight mt-0.5 truncate">
                Auto-Order &amp; Voice Control
              </p>
            </div>
          </div>

          <span
            data-testid="agent-10-status-badge"
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap shrink-0 ${
              needsReset
                ? 'bg-[#f5b942]/15 border-[#f5b942]/60 text-[#f5b942]'
                : 'bg-[#00a884]/15 border-[#00a884]/60 text-[#00a884]'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                needsReset ? 'bg-[#f5b942]' : 'bg-[#00a884] animate-pulse'
              }`}
            />
            {needsReset ? 'Reset Needed' : 'Active / Auto-Clearing'}
          </span>
        </div>

        {/* Ali AI & Baba AI Status Pills */}
        <div className="grid grid-cols-2 gap-2">
          <div
            data-testid="agent-10-ali-status"
            className={`rounded-lg border px-2.5 py-2 ${
              needsReset
                ? 'bg-[#f5b942]/10 border-[#f5b942]/50'
                : 'bg-[#202c33] border-[#222e35]'
            }`}
          >
            <div className="flex items-center gap-1 text-[10px] font-bold text-[#8696a0] uppercase tracking-wider">
              {needsReset ? (
                <AlertTriangle className="w-3 h-3 text-[#f5b942] shrink-0" />
              ) : (
                <ShieldCheck className="w-3 h-3 text-[#00a884] shrink-0" />
              )}
              <span>Ali AI</span>
            </div>
            <p
              className={`text-xs font-bold mt-0.5 truncate ${
                needsReset ? 'text-[#f5b942]' : 'text-[#00a884]'
              }`}
            >
              {needsReset ? 'Limit Hit' : `Active (${remainingCycles} left)`}
            </p>
          </div>

          <div
            data-testid="agent-10-baba-status"
            className={`rounded-lg border px-2.5 py-2 ${
              babaMessage === 'Reset Completed'
                ? 'bg-[#00a884]/15 border-[#00a884]/50'
                : 'bg-[#202c33] border-[#222e35]'
            }`}
          >
            <div className="flex items-center gap-1 text-[10px] font-bold text-[#8696a0] uppercase tracking-wider">
              <Bot className="w-3 h-3 text-[#00a884] shrink-0" />
              <span>Baba AI</span>
            </div>
            <p className="text-xs font-bold text-[#e9edef] mt-0.5 truncate">
              {babaMessage}
            </p>
          </div>
        </div>

        {/* Male / Female Voice Quick Toggle */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#8696a0]">
              Voice Persona
            </span>
            <button
              type="button"
              disabled={!speechAvailable}
              onClick={() =>
                speakHuman(
                  voiceGender === 'female'
                    ? 'Hello from Agent 10. Female voice is ready.'
                    : 'Hello from Agent 10. Male voice is ready.'
                )
              }
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00a884] hover:opacity-80 disabled:opacity-40 cursor-pointer"
            >
              <Volume2 className="w-3 h-3" />
              Test
            </button>
          </div>
          <div
            role="group"
            aria-label="Agent 10 Voice Gender"
            className="grid grid-cols-2 gap-1.5 bg-[#0b141a] p-1 rounded-lg border border-[#222e35]"
          >
            <button
              type="button"
              data-testid="agent-10-voice-female"
              aria-pressed={voiceGender === 'female'}
              onClick={() => handleSelectVoice('female')}
              className={`h-8 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                voiceGender === 'female'
                  ? 'bg-[#00a884] text-[#0b141a]'
                  : 'text-[#8696a0] hover:text-[#e9edef]'
              }`}
            >
              Female
            </button>
            <button
              type="button"
              data-testid="agent-10-voice-male"
              aria-pressed={voiceGender === 'male'}
              onClick={() => handleSelectVoice('male')}
              className={`h-8 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                voiceGender === 'male'
                  ? 'bg-[#00a884] text-[#0b141a]'
                  : 'text-[#8696a0] hover:text-[#e9edef]'
              }`}
            >
              Male
            </button>
          </div>
        </div>

        {/* Baba AI -> Ali AI Reset Trigger */}
        <button
          type="button"
          data-testid="agent-10-reset-button"
          onClick={handleBabaResetAli}
          className={`w-full h-9 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-opacity hover:opacity-90 cursor-pointer ${
            needsReset
              ? 'bg-[#f5b942] text-[#0b141a]'
              : 'bg-[#202c33] text-[#e9edef] border border-[#222e35] hover:border-[#00a884]/60'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5 shrink-0" />
          <span>Baba AI → Reset Ali AI</span>
        </button>

        {/* Expandable Quick Auto-Clear Order Runner */}
        <button
          type="button"
          data-testid="agent-10-toggle-runner"
          onClick={() => setRunnerOpen((v) => !v)}
          className="w-full flex items-center justify-between gap-2 pt-2 border-t border-[#222e35] text-[11px] font-bold text-[#8696a0] hover:text-[#e9edef] cursor-pointer"
        >
          <span>
            Quick Auto-Clear ({agentOrders.length} logged)
          </span>
          {runnerOpen ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>

        {runnerOpen && (
          <div className="space-y-2.5 pt-1">
            {storeOrders.length > 0 && (
              <button
                type="button"
                onClick={handleLoadLatestOrder}
                className="w-full h-8 rounded-lg bg-[#202c33] border border-[#222e35] hover:border-[#00a884] text-[11px] font-bold text-[#00a884] cursor-pointer"
              >
                Load Latest Store Order
              </button>
            )}

            <input
              data-testid="agent-10-input-name"
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              placeholder="Customer name"
              className="w-full h-9 px-2.5 rounded-lg bg-[#202c33] border border-[#222e35] text-xs text-[#e9edef] placeholder:text-[#8696a0] focus:outline-none focus:border-[#00a884]"
            />
            <input
              data-testid="agent-10-input-item"
              value={orderItem}
              onChange={(e) => setOrderItem(e.target.value)}
              placeholder="Item & price (e.g. Jacket - PKR 3500)"
              className="w-full h-9 px-2.5 rounded-lg bg-[#202c33] border border-[#222e35] text-xs text-[#e9edef] placeholder:text-[#8696a0] focus:outline-none focus:border-[#00a884]"
            />
            <input
              data-testid="agent-10-input-phone"
              value={custPhone}
              onChange={(e) => setCustPhone(e.target.value)}
              placeholder="Phone (optional to test alert)"
              className="w-full h-9 px-2.5 rounded-lg bg-[#202c33] border border-[#222e35] text-xs text-[#e9edef] placeholder:text-[#8696a0] focus:outline-none focus:border-[#00a884]"
            />
            <input
              data-testid="agent-10-input-address"
              value={custAddress}
              onChange={(e) => setCustAddress(e.target.value)}
              placeholder="Delivery address (optional)"
              className="w-full h-9 px-2.5 rounded-lg bg-[#202c33] border border-[#222e35] text-xs text-[#e9edef] placeholder:text-[#8696a0] focus:outline-none focus:border-[#00a884]"
            />

            <div className="flex gap-1.5">
              <button
                type="button"
                data-testid="agent-10-process-button"
                onClick={handleProcessOrder}
                className="flex-1 h-9 px-3 rounded-lg bg-[#00a884] text-[#0b141a] text-xs font-extrabold flex items-center justify-center gap-1 hover:opacity-90 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5 shrink-0" />
                Auto-Clear
              </button>
              <button
                type="button"
                data-testid="agent-10-simulate-limit"
                onClick={handleSimulateAliLimit}
                className="h-9 px-2.5 rounded-lg bg-[#202c33] border border-[#222e35] text-[11px] font-bold text-[#f5b942] hover:opacity-90 cursor-pointer whitespace-nowrap"
              >
                Sim Limit
              </button>
            </div>

            {agentOrders.length > 0 && (
              <div className="space-y-2 pt-1 max-h-52 overflow-y-auto pr-0.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#8696a0]">
                    Recent Activity
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAgentOrders([]);
                      stopSpeechSafe();
                    }}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-[#8696a0] hover:text-[#f15c6d] cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Clear
                  </button>
                </div>
                {agentOrders.slice(0, 6).map((o) => (
                  <div
                    key={o.id}
                    className="rounded-lg bg-[#202c33] border border-[#222e35] p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-bold text-[#e9edef] truncate">
                        {o.name}
                      </span>
                      <span
                        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold shrink-0 ${
                          o.status === 'cleared'
                            ? 'bg-[#00a884]/20 text-[#00a884]'
                            : 'bg-[#f15c6d]/20 text-[#f15c6d]'
                        }`}
                      >
                        {o.status === 'cleared' ? (
                          <CheckCircle2 className="w-2.5 h-2.5" />
                        ) : (
                          <AlertTriangle className="w-2.5 h-2.5" />
                        )}
                        {o.status === 'cleared' ? 'Cleared' : 'Missing'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#8696a0] truncate">{o.item}</p>
                    <button
                      type="button"
                      disabled={!speechAvailable}
                      onClick={() => speakHuman(o.voiceReply)}
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-[#00a884] hover:opacity-80 disabled:opacity-40 cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                      Replay Voice
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
