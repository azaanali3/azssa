import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Coins,
  Crown,
  Headphones,
  Lock,
  Search,
  ShoppingBag,
  User as UserIcon,
  Volume2,
  X,
} from 'lucide-react';
import { applyImageFallback, formatPKR } from '../data/catalog';
import { getSmartSuggestions } from '../data/search';
import type { AppTab, Product, SaleSlot } from '../types/marketplace';
import { computeProductSaleBreakdown } from '../utils/sales';
import { useAudioPlayer } from './AudioPlayerContext';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (overrideQuery?: string) => void;
  products: Product[];
  saleSlots: SaleSlot[];
  onSelectProduct: (product: Product) => void;
  isOwner: boolean;
  isTeamMate?: boolean;
  hasMembership?: boolean;
  coins: number;
  cartCount: number;
  onOpenCart: () => void;
  sellerVerified: boolean;
  verifiedEmail: string | null;
  onOpenCoinShop: () => void;
  onOpenAccount: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  products,
  saleSlots,
  onSelectProduct,
  isOwner,
  isTeamMate = false,
  hasMembership = false,
  coins,
  cartCount,
  onOpenCart,
  sellerVerified,
  verifiedEmail,
  onOpenCoinShop,
  onOpenAccount,
}: HeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { isPlaying, isMuted, needsInteraction, setDrawerOpen: setAudioDrawerOpen } =
    useAudioPlayer();

  const suggestions = useMemo(
    () => getSmartSuggestions(searchQuery, products),
    [searchQuery, products]
  );

  const hasResults =
    searchQuery.trim().length > 0 &&
    (suggestions.keywords.length > 0 || suggestions.products.length > 0);

  useEffect(() => {
    setHighlightedIndex(-1);
  }, [searchQuery]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  function applySuggestion(query: string) {
    onSearchChange(query);
    setDropdownOpen(false);
    setHighlightedIndex(-1);
    onSearchSubmit(query);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!dropdownOpen || suggestions.keywords.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % suggestions.keywords.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev <= 0 ? suggestions.keywords.length - 1 : prev - 1
      );
    } else if (e.key === 'Enter' && highlightedIndex >= 0) {
      e.preventDefault();
      applySuggestion(suggestions.keywords[highlightedIndex].query);
    } else if (e.key === 'Escape') {
      setDropdownOpen(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-200">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-4 md:px-6 min-h-[68px] md:min-h-[76px] py-1.5 flex items-center justify-between gap-2.5 md:gap-6">
        {/* Zone 1: Uploaded Big Bazaar Logo beside Role Badge + Big Bazaar title */}
        <button
          type="button"
          onClick={() => {
            onSelectTab('home');
            setDropdownOpen(false);
          }}
          className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] rounded-lg px-0.5 py-0.5"
        >
          <img
            src="/assets/aistudio/Big_Bazaar_Luxury_Shopping_Logo_14c29abe.png"
            alt="Big Bazaar Logo"
            data-testid="header-brand-logo"
            className="w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-lg object-contain bg-black ring-1 ring-amber-300/60 shadow-xs shrink-0 p-[1px]"
          />
          <span className="flex flex-col items-center justify-center">
            <span
              data-testid="header-role-badge"
              className={`inline-flex items-center justify-center gap-1 rounded leading-none mb-1 whitespace-nowrap ${
                isOwner
                  ? 'px-2 py-[3px] text-[10px] sm:text-[11px] font-extrabold tracking-[0.12em] uppercase bg-[#DC2626] text-white shadow-xs'
                  : isTeamMate
                  ? 'px-2.5 py-[3px] text-[10px] sm:text-[11px] font-extrabold tracking-[0.14em] uppercase bg-[#991B1B] text-white ring-1 ring-red-200 shadow-xs'
                  : 'px-1.5 py-[2px] text-[9px] sm:text-[10px] font-bold tracking-wider uppercase bg-[#111827] text-white'
              }`}
            >
              {isOwner && <Crown className="w-2.5 h-2.5 shrink-0" />}
              {isOwner ? 'OWNER' : isTeamMate ? 'EMPLOYEE' : 'PEOPLE PERSON'}
            </span>
            <span className="font-display text-base sm:text-lg md:text-2xl font-bold tracking-tight text-[#111827] leading-none">
              Big Bazaar
            </span>
          </span>
        </button>

        {/* Zone 2: Smart Auto-Suggest Search Bar */}
        <div ref={containerRef} className="flex-1 max-w-xl relative min-w-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setDropdownOpen(false);
              onSearchSubmit();
            }}
            className="relative"
          >
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setDropdownOpen(true)}
              onKeyDown={handleKeyDown}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setDropdownOpen(true);
              }}
              placeholder="Search 'cri', 'ps5', 'mob'..."
              aria-label="Search Big Bazaar products"
              aria-autocomplete="list"
              aria-expanded={dropdownOpen && hasResults}
              className="w-full h-9 md:h-10 pl-3.5 pr-14 sm:pr-16 rounded-lg bg-[#FAFAFA] border border-gray-200 text-xs sm:text-sm text-gray-900 placeholder:text-gray-500 focus:bg-white focus:border-[#DC2626] focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  setDropdownOpen(false);
                }}
                aria-label="Clear search"
                className="absolute right-9 sm:right-10 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="submit"
              aria-label="Submit search"
              className="absolute right-1 top-1/2 -translate-y-1/2 w-7 sm:w-8 h-7 md:h-8 rounded-md bg-[#DC2626] text-white flex items-center justify-center hover:bg-[#B91C1C] transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </form>

          {/* Live Auto-Suggest Dropdown */}
          {dropdownOpen && hasResults && (
            <div
              role="listbox"
              aria-label="Search suggestions"
              className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-xl border border-gray-200 shadow-xl overflow-hidden z-50 max-h-[70vh] overflow-y-auto"
            >
              {suggestions.keywords.length > 0 && (
                <div className="py-1.5">
                  {suggestions.keywords.map((kw, idx) => (
                    <button
                      key={`${kw.label}-${kw.category}`}
                      type="button"
                      role="option"
                      aria-selected={idx === highlightedIndex}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applySuggestion(kw.query)}
                      className={`w-full px-3.5 py-2 flex items-center justify-between gap-3 text-left text-sm transition-colors cursor-pointer ${
                        idx === highlightedIndex
                          ? 'bg-red-50 text-[#DC2626]'
                          : 'text-gray-800 hover:bg-gray-50'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span className="font-medium truncate">{kw.label}</span>
                      </span>
                      <span className="text-[11px] text-gray-500 shrink-0">
                        {kw.category}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {suggestions.products.length > 0 && (
                <div className="border-t border-gray-100 py-1.5">
                  {suggestions.products.map((prod) => {
                    const bd = computeProductSaleBreakdown(prod, saleSlots, hasMembership);
                    return (
                      <button
                        key={`sugg-${prod.id}`}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setDropdownOpen(false);
                          onSelectProduct(prod);
                        }}
                        className="w-full px-3.5 py-2 flex items-center gap-3 text-left hover:bg-gray-50 transition-colors cursor-pointer"
                      >
                        <img
                          src={prod.images[0]}
                          alt={prod.title}
                          referrerPolicy="no-referrer"
                          onError={applyImageFallback}
                          className="w-10 h-10 rounded-lg object-cover bg-[#FAFAFA] border border-gray-200 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs sm:text-[13px] font-semibold text-gray-900 truncate">
                            {prod.title}
                          </p>
                          <div className="flex items-center gap-2 text-[11px] mt-0.5 tabular-nums flex-wrap">
                            <span
                              className={`font-bold ${
                                bd.membershipApplied ? 'text-[#991B1B]' : 'text-[#DC2626]'
                              }`}
                            >
                              {formatPKR(bd.finalPrice)}
                            </span>
                            {bd.originalPrice > bd.finalPrice && (
                              <span className="text-gray-400 line-through">
                                {formatPKR(bd.originalPrice)}
                              </span>
                            )}
                            {bd.membershipApplied && (
                              <span className="px-1 py-[1px] rounded bg-[#DC2626] text-white text-[9px] font-bold leading-tight">
                                89% Member
                              </span>
                            )}
                            <span className="text-gray-400">·</span>
                            <span className="text-gray-500 truncate">{prod.category}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Zone 3: Top User Controls (Sell, Coins, Cart, Account) — NO Settings or Alerts here */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            data-testid="header-sell-button"
            onClick={() => onSelectTab('sell')}
            className={`hidden md:inline-flex whitespace-nowrap shrink-0 h-10 px-3 rounded-lg border items-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'sell'
                ? 'border-[#DC2626] bg-red-50 text-[#DC2626]'
                : 'border-gray-200 text-gray-800 hover:border-gray-300 hover:bg-gray-50'
            }`}
          >
            {!sellerVerified && <Lock className="w-3.5 h-3.5 text-gray-400" />}
            <span>Sell</span>
          </button>

          <PWAInstallButton />

          <button
            type="button"
            data-testid="header-coins-button"
            onClick={onOpenCoinShop}
            title="Open Big Bazaar Coin Shop"
            className="inline-flex items-center gap-1 h-9 md:h-10 px-2.5 sm:px-3 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs sm:text-sm font-bold tabular-nums whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 shrink-0" />
            <span>{coins.toLocaleString('en-PK')}</span>
          </button>

          <button
            type="button"
            data-testid="header-cart-button"
            onClick={onOpenCart}
            aria-label="Open Cart"
            className="hidden md:inline-flex relative items-center gap-1.5 h-10 px-3.5 rounded-lg bg-[#111827] text-white text-sm font-semibold hover:bg-gray-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Cart</span>
            {cartCount > 0 && (
              <span
                data-testid="header-cart-count"
                className="tabular-nums text-xs font-bold bg-[#DC2626] text-white px-1.5 py-0.5 rounded"
              >
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="header-audio-button"
            onClick={() => setAudioDrawerOpen(true)}
            aria-label="Open Big Bazaar Audio Player"
            title="Audio Player — Ye Deewane & Top 50 Pakistan Songs"
            className={`relative inline-flex items-center justify-center gap-1.5 h-9 md:h-10 px-2.5 sm:px-3 rounded-lg border text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              isPlaying && !isMuted
                ? 'bg-[#DC2626] border-[#DC2626] text-white hover:bg-[#B91C1C]'
                : needsInteraction && !isMuted
                ? 'bg-red-50 border-[#DC2626] text-[#DC2626] hover:bg-red-100 animate-pulse'
                : 'bg-white border-gray-200 text-gray-800 hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626]'
            }`}
          >
            {isPlaying && !isMuted ? (
              <Volume2 className="w-4 h-4 shrink-0" />
            ) : (
              <Headphones className="w-4 h-4 shrink-0" />
            )}
            <span className="hidden md:inline">
              {needsInteraction && !isPlaying && !isMuted ? 'Play' : 'Audio'}
            </span>
          </button>

          <button
            type="button"
            data-testid="header-account-button"
            onClick={onOpenAccount}
            title={
              verifiedEmail ? `Account (${verifiedEmail})` : 'Account & Sign In'
            }
            aria-label="Account"
            className="inline-flex items-center justify-center w-9 h-9 md:w-10 md:h-10 rounded-lg border border-gray-200 text-gray-800 hover:border-gray-300 hover:bg-gray-50 transition-colors shrink-0 cursor-pointer"
          >
            <UserIcon className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>
    </header>
  );
}
