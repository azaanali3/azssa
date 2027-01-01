import { Gamepad2, Home, Lock, PlusCircle, ShoppingBag, User } from 'lucide-react';
import type { AppTab } from '../types/marketplace';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  cartCount: number;
  onOpenCart: () => void;
  sellerVerified: boolean;
  gameUnlocked: boolean;
  onJumpToGames: () => void;
}

export function BottomNav({
  activeTab,
  onSelectTab,
  cartCount,
  onOpenCart,
  sellerVerified,
  gameUnlocked,
  onJumpToGames,
}: BottomNavProps) {
  const items: { id: AppTab | 'games'; label: string; icon: typeof Home; action: () => void }[] = [
    { id: 'home', label: 'Shop', icon: Home, action: () => onSelectTab('home') },
    { id: 'games', label: 'Games', icon: gameUnlocked ? Gamepad2 : Lock, action: onJumpToGames },
    { id: 'sell', label: 'Sell', icon: sellerVerified ? PlusCircle : Lock, action: () => onSelectTab('sell') },
    { id: 'cart', label: 'Cart', icon: ShoppingBag, action: onOpenCart },
    { id: 'account', label: 'Orders', icon: User, action: () => onSelectTab('account') },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 min-h-[58px] pb-[env(safe-area-inset-bottom)] bg-[#FFFFFF]/95 backdrop-blur-md border-t border-gray-200 grid grid-cols-5 items-center"
    >
      {items.map(({ id, label, icon: Icon, action }) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={action}
            className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              active ? 'text-[#d90429]' : 'text-gray-600 hover:text-[#111827]'
            }`}
          >
            <div className="relative">
              <Icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.8} />
              {id === 'cart' && cartCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded bg-[#d90429] text-[#ffffff] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </div>
            <span className="text-[11px] font-medium leading-none">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
