import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

/**
 * Compact White & Red in-app PWA Install Button.
 * Automatically hides when Big Bazaar is already installed in standalone mode.
 * Shows an iOS Safari Add-to-Home-Screen guide modal on iPhone / iPad.
 */
export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        data-testid="pwa-install-button"
        onClick={() => {
          void install();
        }}
        title="Install Big Bazaar app"
        aria-label="Install Big Bazaar app"
        className="inline-flex items-center justify-center gap-1.5 h-9 md:h-10 px-2 sm:px-2.5 rounded-lg border border-[#DC2626]/30 bg-red-50 hover:bg-[#DC2626] text-[#DC2626] hover:text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <img
          src="/assets/aistudio/Big_Bazaar_Luxury_Shopping_Logo_14c29abe.png"
          alt="Big Bazaar"
          className="w-5 h-5 sm:w-6 sm:h-6 rounded object-contain bg-black ring-1 ring-amber-300/60 shrink-0"
        />
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          data-testid="pwa-ios-install-button"
          onClick={() => setShowIOSGuide(true)}
          title="Install Big Bazaar on iPhone / iPad"
          aria-label="Install Big Bazaar on iOS"
          className="inline-flex items-center justify-center gap-1 h-9 px-2 rounded-lg border border-[#DC2626]/30 bg-red-50 text-[#DC2626] hover:bg-[#DC2626] hover:text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <img
            src="/assets/aistudio/Big_Bazaar_Luxury_Shopping_Logo_14c29abe.png"
            alt="Big Bazaar"
            className="w-5 h-5 rounded object-contain bg-black ring-1 ring-amber-300/60 shrink-0"
          />
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">App</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install Big Bazaar on iPhone or iPad"
            className="fixed inset-0 z-[80] bg-white/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowIOSGuide(false);
            }}
          >
            <div className="bg-white w-full max-w-sm rounded-2xl border border-gray-200 shadow-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/assets/aistudio/Big_Bazaar_Luxury_Shopping_Logo_14c29abe.png"
                    alt="Big Bazaar Logo"
                    className="w-8 h-8 rounded-lg object-contain bg-black ring-1 ring-amber-300/60 shrink-0"
                  />
                  <h3 className="font-display text-base font-bold text-gray-900">
                    Install Big Bazaar
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Close install guide"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-3 text-sm text-gray-700">
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-red-50 text-[#DC2626] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <p>
                    Tap the{' '}
                    <span className="inline-flex items-center gap-1 font-bold text-gray-900">
                      Share <Share className="w-3.5 h-3.5 text-[#DC2626]" />
                    </span>{' '}
                    button in Safari&apos;s toolbar.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-red-50 text-[#DC2626] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <p>
                    Scroll down and tap <strong className="text-gray-900">Add to Home Screen</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-full h-10 mt-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-bold cursor-pointer"
                >
                  Got It
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
