import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  AUDIO_MUTED_STORAGE_KEY,
  AUDIO_PLAYLIST,
  AUDIO_VOLUME_STORAGE_KEY,
  type AudioTrack,
  type DownloadedAudioRecord,
} from '../data/audioPlaylist';
import {
  cacheAudioTrackForOffline,
  getCachedAudioObjectUrl,
  readDownloadedTracks,
  removeCachedAudioTrack,
  saveDownloadedTracks,
  triggerDirectFileDownload,
} from '../utils/audioDownloads';

export interface AudioNotice {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'error';
}

interface AudioPlayerContextValue {
  playlist: AudioTrack[];
  currentTrack: AudioTrack;
  currentIndex: number;
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  needsInteraction: boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  downloads: DownloadedAudioRecord[];
  downloadingId: string | null;
  notice: AudioNotice | null;
  clearNotice: () => void;
  togglePlayPause: () => void;
  playTrack: (track: AudioTrack) => Promise<void>;
  playDownloadedTrack: (record: DownloadedAudioRecord) => Promise<void>;
  playNext: () => void;
  playPrev: () => void;
  seekTo: (timeSec: number) => void;
  setVolume: (nextVol: number) => void;
  toggleMute: () => void;
  downloadTrack: (track: AudioTrack) => Promise<void>;
  removeDownload: (trackId: string) => Promise<void>;
}

const AudioPlayerContext = createContext<AudioPlayerContextValue | null>(null);

export function AudioProvider({ children }: { children: ReactNode }) {
  const mediaRef = useRef<HTMLVideoElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentTrack, setCurrentTrack] = useState<AudioTrack>(AUDIO_PLAYLIST[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [needsInteraction, setNeedsInteraction] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [downloads, setDownloads] = useState<DownloadedAudioRecord[]>(() =>
    readDownloadedTracks()
  );
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<AudioNotice | null>(null);

  const [isMuted, setIsMuted] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(AUDIO_MUTED_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [volume, setVolumeState] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem(AUDIO_VOLUME_STORAGE_KEY));
      if (Number.isFinite(saved) && saved >= 0 && saved <= 1) return saved;
    } catch {
      // Ignore
    }
    return 0.7;
  });

  const showNotice = useCallback(
    (message: string, tone: 'success' | 'info' | 'error' = 'info') => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
      setNotice({ id: Date.now(), message, tone });
      noticeTimerRef.current = window.setTimeout(() => setNotice(null), 3800);
    },
    []
  );

  const revokeActiveObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeActiveObjectUrl();
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, [revokeActiveObjectUrl]);

  // Sync mute & volume to underlying media element
  useEffect(() => {
    const el = mediaRef.current;
    if (!el) return;
    el.muted = isMuted;
    el.volume = volume;
  }, [isMuted, volume]);

  const attemptAutoplay = useCallback(async () => {
    const el = mediaRef.current;
    if (!el || isMuted || !currentTrack.audioUrl) return false;
    try {
      el.muted = false;
      el.volume = volume;
      await el.play();
      setIsPlaying(true);
      setNeedsInteraction(false);
      return true;
    } catch {
      setIsPlaying(false);
      setNeedsInteraction(true);
      return false;
    }
  }, [isMuted, currentTrack.audioUrl, volume]);

  // Attempt autoplay once on app open
  const initialAutoplayTriedRef = useRef(false);
  useEffect(() => {
    if (initialAutoplayTriedRef.current) return;
    initialAutoplayTriedRef.current = true;
    if (!isMuted) {
      void attemptAutoplay();
    }
  }, [attemptAutoplay, isMuted]);

  // Unlock autoplay on the user's very first tap/click/key anywhere in the app
  useEffect(() => {
    if (isMuted || isPlaying || !needsInteraction) return;

    const unlock = () => {
      void attemptAutoplay().then((started) => {
        if (started) cleanup();
      });
    };

    const cleanup = () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('touchstart', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };

    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('touchstart', unlock, true);
    window.addEventListener('keydown', unlock, true);

    return cleanup;
  }, [attemptAutoplay, isMuted, isPlaying, needsInteraction]);

  const loadAndPlaySource = useCallback(
    async (src: string, track: AudioTrack, idx: number, useBlobUrl = false) => {
      const el = mediaRef.current;
      if (!el) return;
      if (!useBlobUrl) revokeActiveObjectUrl();
      setCurrentTrack(track);
      setCurrentIndex(idx);
      setCurrentTime(0);
      setDuration(0);
      el.src = src;
      el.load();
      setIsMuted(false);
      try {
        window.localStorage.setItem(AUDIO_MUTED_STORAGE_KEY, 'false');
      } catch {
        // Ignore
      }
      el.muted = false;
      el.volume = volume;
      try {
        await el.play();
        setIsPlaying(true);
        setNeedsInteraction(false);
      } catch {
        setIsPlaying(false);
        setNeedsInteraction(true);
      }
    },
    [revokeActiveObjectUrl, volume]
  );

  const playTrack = useCallback(
    async (track: AudioTrack) => {
      if (!track.audioUrl) {
        // Check if user already cached an offline copy for this track ID
        const cachedUrl = await getCachedAudioObjectUrl(track.id);
        if (cachedUrl) {
          revokeActiveObjectUrl();
          objectUrlRef.current = cachedUrl;
          const idx = AUDIO_PLAYLIST.findIndex((t) => t.id === track.id);
          await loadAndPlaySource(cachedUrl, track, idx >= 0 ? idx : 0, true);
          return;
        }
        showNotice(
          `Add your licensed MP3 URL in audioUrl for "${track.title}" inside src/data/audioPlaylist.ts to play it.`,
          'info'
        );
        return;
      }

      const idx = AUDIO_PLAYLIST.findIndex((t) => t.id === track.id);
      const cachedUrl = await getCachedAudioObjectUrl(track.id);
      if (cachedUrl) {
        revokeActiveObjectUrl();
        objectUrlRef.current = cachedUrl;
        await loadAndPlaySource(cachedUrl, track, idx >= 0 ? idx : 0, true);
        return;
      }
      await loadAndPlaySource(track.audioUrl, track, idx >= 0 ? idx : 0, false);
    },
    [loadAndPlaySource, revokeActiveObjectUrl, showNotice]
  );

  const playDownloadedTrack = useCallback(
    async (record: DownloadedAudioRecord) => {
      const track: AudioTrack = {
        id: record.id,
        title: record.title,
        artist: record.artist,
        region: record.region,
        audioUrl: record.audioUrl,
        downloadFilename: record.downloadFilename,
        subtitle: record.subtitle,
      };
      const cachedUrl = await getCachedAudioObjectUrl(record.id);
      if (cachedUrl) {
        revokeActiveObjectUrl();
        objectUrlRef.current = cachedUrl;
        const idx = AUDIO_PLAYLIST.findIndex((t) => t.id === record.id);
        await loadAndPlaySource(cachedUrl, track, idx >= 0 ? idx : 0, true);
        showNotice(`Playing "${record.title}" offline from Downloads.`, 'success');
        return;
      }
      await playTrack(track);
    },
    [loadAndPlaySource, playTrack, revokeActiveObjectUrl, showNotice]
  );

  const togglePlayPause = useCallback(() => {
    const el = mediaRef.current;
    if (!el) return;

    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
      return;
    }

    setIsMuted(false);
    try {
      window.localStorage.setItem(AUDIO_MUTED_STORAGE_KEY, 'false');
    } catch {
      // Ignore
    }
    el.muted = false;
    el.volume = volume;
    void el
      .play()
      .then(() => {
        setIsPlaying(true);
        setNeedsInteraction(false);
      })
      .catch(() => {
        setNeedsInteraction(true);
      });
  }, [isPlaying, volume]);

  const playableTracks = useMemo(
    () => AUDIO_PLAYLIST.filter((t) => Boolean(t.audioUrl)),
    []
  );

  const playNext = useCallback(() => {
    const list = playableTracks.length > 0 ? playableTracks : [AUDIO_PLAYLIST[0]];
    const pos = list.findIndex((t) => t.id === currentTrack.id);
    const next = list[(pos + 1) % list.length];
    if (next) void playTrack(next);
  }, [playableTracks, currentTrack.id, playTrack]);

  const playPrev = useCallback(() => {
    const el = mediaRef.current;
    if (el && el.currentTime > 4) {
      el.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    const list = playableTracks.length > 0 ? playableTracks : [AUDIO_PLAYLIST[0]];
    const pos = list.findIndex((t) => t.id === currentTrack.id);
    const prev = list[(pos - 1 + list.length) % list.length];
    if (prev) void playTrack(prev);
  }, [playableTracks, currentTrack.id, playTrack]);

  const seekTo = useCallback((timeSec: number) => {
    const el = mediaRef.current;
    if (!el || !Number.isFinite(timeSec)) return;
    const clamped = Math.max(0, Math.min(el.duration || 0, timeSec));
    el.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const setVolume = useCallback((nextVol: number) => {
    const clamped = Math.max(0, Math.min(1, nextVol));
    setVolumeState(clamped);
    try {
      window.localStorage.setItem(AUDIO_VOLUME_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore
    }
    if (clamped > 0 && isMuted) {
      setIsMuted(false);
      try {
        window.localStorage.setItem(AUDIO_MUTED_STORAGE_KEY, 'false');
      } catch {
        // Ignore
      }
    }
  }, [isMuted]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(AUDIO_MUTED_STORAGE_KEY, String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const downloadTrack = useCallback(
    async (track: AudioTrack) => {
      if (!track.audioUrl) {
        showNotice(
          `Add your licensed MP3 URL in audioUrl for "${track.title}" inside src/data/audioPlaylist.ts before downloading.`,
          'info'
        );
        return;
      }

      setDownloadingId(track.id);
      const triggered = triggerDirectFileDownload(track.audioUrl, track.downloadFilename);
      const cachedOffline = await cacheAudioTrackForOffline(track);

      const record: DownloadedAudioRecord = {
        id: track.id,
        title: track.title,
        artist: track.artist,
        region: track.region,
        audioUrl: track.audioUrl,
        downloadFilename: track.downloadFilename,
        downloadedAt: new Date().toISOString(),
        cachedOffline,
        subtitle: track.subtitle,
      };

      setDownloads((prev) => {
        const next = [record, ...prev.filter((d) => d.id !== track.id)];
        saveDownloadedTracks(next);
        return next;
      });
      setDownloadingId(null);

      if (triggered) {
        showNotice(
          cachedOffline
            ? `"${track.title}" downloaded & saved for offline playback in Downloads.`
            : `"${track.title}" download started & added to your Downloads tab.`,
          'success'
        );
      } else {
        showNotice(`Could not start download for "${track.title}".`, 'error');
      }
    },
    [showNotice]
  );

  const removeDownload = useCallback(
    async (trackId: string) => {
      await removeCachedAudioTrack(trackId);
      setDownloads((prev) => {
        const next = prev.filter((d) => d.id !== trackId);
        saveDownloadedTracks(next);
        return next;
      });
      showNotice('Removed from Downloads.', 'info');
    },
    [showNotice]
  );

  const value = useMemo<AudioPlayerContextValue>(
    () => ({
      playlist: AUDIO_PLAYLIST,
      currentTrack,
      currentIndex,
      isPlaying,
      isMuted,
      volume,
      currentTime,
      duration,
      needsInteraction,
      drawerOpen,
      setDrawerOpen,
      downloads,
      downloadingId,
      notice,
      clearNotice: () => setNotice(null),
      togglePlayPause,
      playTrack,
      playDownloadedTrack,
      playNext,
      playPrev,
      seekTo,
      setVolume,
      toggleMute,
      downloadTrack,
      removeDownload,
    }),
    [
      currentTrack,
      currentIndex,
      isPlaying,
      isMuted,
      volume,
      currentTime,
      duration,
      needsInteraction,
      drawerOpen,
      downloads,
      downloadingId,
      notice,
      togglePlayPause,
      playTrack,
      playDownloadedTrack,
      playNext,
      playPrev,
      seekTo,
      setVolume,
      toggleMute,
      downloadTrack,
      removeDownload,
    ]
  );

  return (
    <AudioPlayerContext.Provider value={value}>
      {children}
      {/* Single persistent hidden MP4/audio player so music never doubles or restarts */}
      <video
        ref={mediaRef}
        src={AUDIO_PLAYLIST[0].audioUrl}
        loop={playableTracks.length <= 1}
        playsInline
        preload="metadata"
        aria-hidden="true"
        tabIndex={-1}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) {
            setDuration(e.currentTarget.duration);
          }
        }}
        onPlay={() => {
          setIsPlaying(true);
          setNeedsInteraction(false);
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          if (playableTracks.length > 1) playNext();
        }}
        className="fixed -left-10 -top-10 w-px h-px opacity-0 pointer-events-none"
      />
    </AudioPlayerContext.Provider>
  );
}

export function useAudioPlayer(): AudioPlayerContextValue {
  const ctx = useContext(AudioPlayerContext);
  if (!ctx) {
    throw new Error('useAudioPlayer must be used inside <AudioProvider>');
  }
  return ctx;
}
