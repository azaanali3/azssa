/**
 * Big Bazaar — Audio Downloads Storage & Offline Cache API Helpers
 *
 * - Persists downloaded track metadata in `localStorage` so the "Downloads" tab
 *   stays intact across reloads and PWA restarts.
 * - Caches playable audio files in the browser Cache API (`big-bazaar-audio-downloads-v1`)
 *   so downloaded tracks can be played offline right inside the Audio Drawer.
 * - Triggers direct file downloads to the user's device via `<a download>`.
 */

import {
  AUDIO_CACHE_NAME,
  AUDIO_DOWNLOADS_STORAGE_KEY,
  type AudioTrack,
  type DownloadedAudioRecord,
} from '../data/audioPlaylist';

export function readDownloadedTracks(): DownloadedAudioRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(AUDIO_DOWNLOADS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DownloadedAudioRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveDownloadedTracks(records: DownloadedAudioRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUDIO_DOWNLOADS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildDownloadCacheKey(trackId: string): string {
  return `/__bb_offline_audio__/${encodeURIComponent(trackId)}`;
}

export async function cacheAudioTrackForOffline(track: AudioTrack): Promise<boolean> {
  if (typeof window === 'undefined' || !('caches' in window) || !track.audioUrl) {
    return false;
  }
  try {
    const response = await fetch(track.audioUrl);
    if (!response.ok) return false;
    const cache = await window.caches.open(AUDIO_CACHE_NAME);
    await cache.put(buildDownloadCacheKey(track.id), response.clone());
    return true;
  } catch {
    return false;
  }
}

export async function getCachedAudioObjectUrl(trackId: string): Promise<string | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    const cache = await window.caches.open(AUDIO_CACHE_NAME);
    const match = await cache.match(buildDownloadCacheKey(trackId));
    if (!match) return null;
    const blob = await match.blob();
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export async function removeCachedAudioTrack(trackId: string): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await window.caches.open(AUDIO_CACHE_NAME);
    await cache.delete(buildDownloadCacheKey(trackId));
  } catch {
    // Ignore cache delete errors
  }
}

export function triggerDirectFileDownload(src: string, filename: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !src) {
    return false;
  }
  try {
    const link = document.createElement('a');
    link.href = src;
    link.download = filename || 'Big-Bazaar-Audio.mp4';
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch {
    return false;
  }
}

export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
