import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

/**
 * Non-intrusive offline indicator positioned safely above mobile BottomNav.
 */
export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[70px] md:bottom-4 left-3 md:left-4 z-[60] inline-flex items-center gap-2 rounded-lg bg-[#111827] text-white border border-gray-700 px-3 py-1.5 text-xs font-semibold shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span>Offline Mode — Cached shell active</span>
    </div>
  );
}
