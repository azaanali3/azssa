/**
 * Big Bazaar — Public Live App URL Configuration
 *
 * Ensures Team Building Gmail invite links (`Yes` / `No` / Direct Join) ALWAYS
 * open the Big Bazaar app directly — NEVER Google AI Studio (`aistudio.google.com`).
 *
 * Production deployment setup:
 *   Set `VITE_PUBLIC_APP_URL="https://your-big-bazaar-domain.vercel.app"` (or Netlify /
 *   custom domain) in your environment variables before building/deploying.
 */

const PLACEHOLDER_FALLBACK_URL = 'https://bigbazaar.app';

export function isAiStudioUrl(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return host === 'aistudio.google.com' || host.endsWith('.aistudio.google.com');
  } catch {
    return rawUrl.toLowerCase().includes('aistudio.google.com');
  }
}

function normalizeOrigin(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

function readConfiguredPublicAppUrl(): string {
  try {
    const envVal = (
      import.meta as unknown as { env?: Record<string, string | undefined> }
    ).env?.VITE_PUBLIC_APP_URL;
    return envVal ? normalizeOrigin(envVal) : '';
  } catch {
    return '';
  }
}

export interface PublicAppUrlInfo {
  url: string;
  source: 'env' | 'origin' | 'placeholder';
  isAiStudioBlocked: boolean;
}

/**
 * Resolves the live Big Bazaar base URL used for invite links:
 *  1. `VITE_PUBLIC_APP_URL` if set and not an `aistudio.google.com` URL
 *  2. `window.location.origin` if running outside `aistudio.google.com`
 *  3. Safe placeholder (`https://bigbazaar.app`) if the current origin is AI Studio
 */
export function getPublicAppUrlInfo(overrideUrl?: string): PublicAppUrlInfo {
  const candidate = overrideUrl ? normalizeOrigin(overrideUrl) : readConfiguredPublicAppUrl();
  if (candidate && !isAiStudioUrl(candidate)) {
    return { url: candidate, source: 'env', isAiStudioBlocked: false };
  }

  const envWasAiStudio = Boolean(candidate && isAiStudioUrl(candidate));

  if (typeof window !== 'undefined' && window.location?.origin) {
    const origin = normalizeOrigin(window.location.origin);
    if (!isAiStudioUrl(origin)) {
      return {
        url: origin,
        source: 'origin',
        isAiStudioBlocked: envWasAiStudio,
      };
    }
    return {
      url: PLACEHOLDER_FALLBACK_URL,
      source: 'placeholder',
      isAiStudioBlocked: true,
    };
  }

  return {
    url: PLACEHOLDER_FALLBACK_URL,
    source: 'placeholder',
    isAiStudioBlocked: envWasAiStudio,
  };
}

export function resolvePublicAppUrl(overrideUrl?: string): string {
  return getPublicAppUrlInfo(overrideUrl).url;
}

/**
 * Active public Big Bazaar URL evaluated at module load time.
 * Always guaranteed NOT to point to `aistudio.google.com`.
 */
export const PUBLIC_APP_URL: string = resolvePublicAppUrl();
