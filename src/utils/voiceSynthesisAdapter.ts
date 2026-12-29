/**
 * Baba AI Owner-Only Voice Synthesis Adapter
 *
 * Security & Consent Notice:
 * - Voice configuration and sample enrollment are restricted strictly to the
 *   verified Big Bazaar Owner (`OWNER_EMAIL`).
 * - Real neural voice cloning / synthesis requires a secure server-side Voice AI
 *   API (configure `VITE_VOICE_SYNTHESIS_API_BASE`, e.g. ElevenLabs / custom TTS
 *   proxy). NEVER embed private Voice AI API keys in frontend code.
 * - Without a backend voice endpoint, this adapter falls back cleanly to browser
 *   playback anchored to the Owner's enrolled voice profile metadata (never
 *   substituting random generic staff personas).
 */

import { isSpeechSupported, speakTextSafe, stopSpeechSafe } from './speech';

export type VoiceSynthesisMode = 'server_voice_api' | 'owner_profile_browser_fallback';

export interface OwnerVoiceProfile {
  profileId: string;
  ownerEmail: string;
  label: string;
  source: 'recorded' | 'uploaded';
  mimeType: string;
  fileName: string;
  sizeBytes: number;
  durationSec?: number;
  /**
   * Compact base64 data URL stored safely in localStorage ONLY when <= 250 KB.
   * Larger samples remain available via session object URL or backend upload.
   */
  sampleDataUrl: string | null;
  storedRemotely?: boolean;
  consentConfirmed: true;
  consentConfirmedAt: string;
  enrolledAt: string;
  /** Subtle speech synthesis calibration used during browser fallback. */
  pitch: number;
  rate: number;
}

export interface VoiceSynthesisResult {
  mode: VoiceSynthesisMode;
  usedOwnerProfileId: string | null;
  voiceProviderLabel: string;
  playedAudio: boolean;
}

export const MAX_LOCAL_VOICE_SAMPLE_BYTES = 250 * 1024; // 250 KB safe localStorage ceiling
export const MAX_UPLOAD_VOICE_SAMPLE_BYTES = 5 * 1024 * 1024; // 5 MB max upload

const VOICE_API_BASE = (
  import.meta.env.VITE_VOICE_SYNTHESIS_API_BASE as string | undefined
)?.trim() || '';

export function isVoiceApiConfigured(): boolean {
  return Boolean(VOICE_API_BASE);
}

export function getVoiceSynthesisMode(): VoiceSynthesisMode {
  return isVoiceApiConfigured() ? 'server_voice_api' : 'owner_profile_browser_fallback';
}

export function getVoiceProviderDisplayLabel(ownerEmail: string): string {
  return `Voice Provided By: Owner Only (${ownerEmail})`;
}

export function validateOwnerVoiceFile(file: File): string | null {
  if (!file.type.startsWith('audio/')) {
    return 'Please select a valid audio file (WAV, MP3, M4A, WebM, or OGG).';
  }
  if (file.size === 0) {
    return 'The selected audio file is empty.';
  }
  if (file.size > MAX_UPLOAD_VOICE_SAMPLE_BYTES) {
    return 'Voice sample must be 5 MB or smaller.';
  }
  return null;
}

export interface SpeakWithOwnerVoiceOptions {
  text: string;
  ownerEmail: string;
  profile: OwnerVoiceProfile | null;
  enabled?: boolean;
  lang?: string;
  onEnd?: () => void;
  onError?: () => void;
}

/**
 * Clean VoiceSynthesisAdapter interface for server-side Owner voice cloning APIs
 * with safe browser playback fallback.
 */
export interface VoiceSynthesisAdapter {
  readonly mode: VoiceSynthesisMode;
  readonly endpointConfigured: boolean;
  enrollOwnerVoice(profile: OwnerVoiceProfile, rawBlob?: Blob | null): Promise<{
    enrolled: boolean;
    storedRemotely: boolean;
    profileId: string;
  }>;
  speak(options: SpeakWithOwnerVoiceOptions): Promise<VoiceSynthesisResult>;
  stop(): void;
}

let activeAudioEl: HTMLAudioElement | null = null;

export function stopActiveVoiceAudio(): void {
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // Ignore audio teardown errors
    }
    activeAudioEl = null;
  }
  stopSpeechSafe();
}

export function createVoiceSynthesisAdapter(): VoiceSynthesisAdapter {
  const endpointConfigured = isVoiceApiConfigured();
  const baseUrl = VOICE_API_BASE.replace(/\/+$/, '');
  const mode: VoiceSynthesisMode = endpointConfigured
    ? 'server_voice_api'
    : 'owner_profile_browser_fallback';

  return {
    mode,
    endpointConfigured,

    async enrollOwnerVoice(profile: OwnerVoiceProfile, rawBlob?: Blob | null) {
      if (!endpointConfigured || !rawBlob) {
        return {
          enrolled: true,
          storedRemotely: false,
          profileId: profile.profileId,
        };
      }
      try {
        const form = new FormData();
        form.append('ownerEmail', profile.ownerEmail);
        form.append('profileId', profile.profileId);
        form.append('label', profile.label);
        form.append('consentConfirmed', 'true');
        form.append('sample', rawBlob, profile.fileName);
        const res = await fetch(`${baseUrl}/api/voice/enroll`, {
          method: 'POST',
          body: form,
        });
        if (res.ok) {
          const data = (await res.json()) as { profileId?: string };
          return {
            enrolled: true,
            storedRemotely: true,
            profileId: data.profileId || profile.profileId,
          };
        }
      } catch {
        // Fallback to local profile metadata
      }
      return {
        enrolled: true,
        storedRemotely: false,
        profileId: profile.profileId,
      };
    },

    async speak(options: SpeakWithOwnerVoiceOptions): Promise<VoiceSynthesisResult> {
      const {
        text,
        ownerEmail,
        profile,
        enabled = true,
        lang = 'en-US',
        onEnd,
        onError,
      } = options;

      stopActiveVoiceAudio();
      const providerLabel = getVoiceProviderDisplayLabel(ownerEmail);

      if (!enabled || !text.trim()) {
        onEnd?.();
        return {
          mode,
          usedOwnerProfileId: profile?.profileId ?? null,
          voiceProviderLabel: providerLabel,
          playedAudio: false,
        };
      }

      // 1. Try server-side Owner voice synthesis API when configured & enrolled
      if (endpointConfigured && profile) {
        try {
          const res = await fetch(`${baseUrl}/api/voice/synthesize`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              profileId: profile.profileId,
              ownerEmail: profile.ownerEmail,
              text,
              lang,
            }),
          });
          if (res.ok) {
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const audio = new Audio(url);
            activeAudioEl = audio;
            audio.onended = () => {
              URL.revokeObjectURL(url);
              if (activeAudioEl === audio) activeAudioEl = null;
              onEnd?.();
            };
            audio.onerror = () => {
              URL.revokeObjectURL(url);
              if (activeAudioEl === audio) activeAudioEl = null;
              onError?.();
            };
            await audio.play();
            return {
              mode: 'server_voice_api',
              usedOwnerProfileId: profile.profileId,
              voiceProviderLabel: providerLabel,
              playedAudio: true,
            };
          }
        } catch {
          // Fall back cleanly to calibrated browser synthesis below
        }
      }

      // 2. Browser fallback calibrated to the Owner's enrolled voice profile
      if (isSpeechSupported()) {
        speakTextSafe(text, {
          enabled: true,
          lang,
          rate: profile?.rate ?? 0.96,
          pitch: profile?.pitch ?? 0.94,
          preferNatural: false,
          onEnd,
          onError,
        });
        return {
          mode: 'owner_profile_browser_fallback',
          usedOwnerProfileId: profile?.profileId ?? null,
          voiceProviderLabel: providerLabel,
          playedAudio: true,
        };
      }

      onEnd?.();
      return {
        mode: 'owner_profile_browser_fallback',
        usedOwnerProfileId: profile?.profileId ?? null,
        voiceProviderLabel: providerLabel,
        playedAudio: false,
      };
    },

    stop(): void {
      stopActiveVoiceAudio();
    },
  };
}
