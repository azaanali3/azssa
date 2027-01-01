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

export type VoiceGender = 'female' | 'male';

export interface SpeakOptions {
  enabled?: boolean;
  lang?: string;
  rate?: number;
  pitch?: number;
  gender?: VoiceGender;
  preferNatural?: boolean;
  onEnd?: () => void;
  onError?: () => void;
}

export function speakTextSafe(text: string, options: SpeakOptions = {}): void {
  const {
    enabled = true,
    lang = 'en-US',
    rate,
    pitch,
    gender,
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
      utter.rate = rate ?? (gender ? 0.96 : 0.98);
      utter.pitch =
        pitch ?? (gender === 'female' ? 1.12 : gender === 'male' ? 0.92 : 1.04);

      if (preferNatural || gender) {
        const voices = window.speechSynthesis.getVoices();
        let preferred: SpeechSynthesisVoice | undefined;
        if (gender === 'female') {
          preferred = voices.find((v) =>
            /female|samantha|zira|victoria|karen|aria|google uk english female/i.test(
              v.name
            )
          );
        } else if (gender === 'male') {
          preferred = voices.find((v) =>
            /male|david|daniel|mark|google uk english male/i.test(v.name)
          );
        } else {
          preferred = voices.find(
            (v) =>
              /natural|female|samantha|aria|zira|google/i.test(v.name) &&
              v.lang.startsWith('en')
          );
        }
        if (!preferred) {
          preferred = voices.find((v) => v.lang.startsWith('en'));
        }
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
