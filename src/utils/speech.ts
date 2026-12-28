/**
 * Non-blocking, safely guarded browser speechSynthesis helper.
 * Defers audio synthesis onto a macrotask so UI interactions never stall.
 */

let speakTimerId: number | null = null;

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeechSafe(): void {
  if (speakTimerId !== null) {
    window.clearTimeout(speakTimerId);
    speakTimerId = null;
  }
  try {
    if (isSpeechSupported()) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore blocked/unsupported synthesis errors
  }
}

export interface SpeakOptions {
  enabled?: boolean;
  lang?: string;
  rate?: number;
  pitch?: number;
  preferNatural?: boolean;
  onEnd?: () => void;
  onError?: () => void;
}

export function speakTextSafe(text: string, options: SpeakOptions = {}): void {
  const {
    enabled = true,
    lang = 'en-US',
    rate = 0.98,
    pitch = 1.04,
    preferNatural = true,
    onEnd,
    onError,
  } = options;

  stopSpeechSafe();
  if (!enabled || !text.trim() || !isSpeechSupported()) {
    onEnd?.();
    return;
  }

  speakTimerId = window.setTimeout(() => {
    speakTimerId = null;
    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang;
      utter.rate = rate;
      utter.pitch = pitch;
      if (preferNatural) {
        const voices = window.speechSynthesis.getVoices();
        const preferred =
          voices.find(
            (v) =>
              /natural|female|samantha|aria|zira|google/i.test(v.name) &&
              v.lang.startsWith('en')
          ) || voices.find((v) => v.lang.startsWith('en'));
        if (preferred) utter.voice = preferred;
      }
      utter.onend = () => onEnd?.();
      utter.onerror = () => onError?.();
      window.speechSynthesis.speak(utter);
    } catch {
      onError?.();
    }
  }, 0);
}
