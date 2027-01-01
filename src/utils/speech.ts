/**
 * Speech synthesis is disabled. Safe no-op helpers preserve module compatibility.
 */

export function isSpeechSupported(): boolean {
  return false;
}

export function stopSpeechSafe(): void {
  // No-op: speech synthesis disabled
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

export function speakTextSafe(_text: string, options: SpeakOptions = {}): void {
  options.onEnd?.();
}
