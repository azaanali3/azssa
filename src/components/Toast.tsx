import { CheckCircle2, Info, X } from 'lucide-react';

export interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'error';
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface ToastProps {
  toast: ToastState | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const toneClass =
    toast.tone === 'error'
      ? 'bg-red-700 text-white'
      : toast.tone === 'info'
      ? 'bg-[#111827] text-white'
      : 'bg-[#111827] text-white';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[80] px-4 w-full max-w-md pointer-events-none"
    >
      <div
        className={`pointer-events-auto rounded-xl shadow-lg px-4 py-3 flex items-center gap-2.5 text-sm font-medium ${toneClass}`}
      >
        {toast.tone === 'success' ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
        ) : (
          <Info className="w-4 h-4 text-red-300 shrink-0" />
        )}
        <span className="flex-1 leading-snug">{toast.message}</span>
        {toast.action && (
          <button
            type="button"
            data-testid="toast-open-order-button"
            onClick={() => {
              const handler = toast.action?.onClick;
              onDismiss();
              handler?.();
            }}
            className="h-7 px-3 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-extrabold shrink-0 cursor-pointer"
          >
            {toast.action.label}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="text-white/70 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
