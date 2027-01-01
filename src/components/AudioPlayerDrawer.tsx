import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Headphones,
  ListMusic,
  Music2,
  Pause,
  Play,
  Search,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatAudioTime, triggerDirectFileDownload } from '../utils/audioDownloads';
import { useAudioPlayer } from './AudioPlayerContext';

type AudioDrawerTab = 'top50' | 'downloads';

export function AudioPlayerDrawer() {
  const {
    playlist,
    currentTrack,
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
    clearNotice,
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
  } = useAudioPlayer();

  const [activeTab, setActiveTab] = useState<AudioDrawerTab>('top50');
  const [filterQuery, setFilterQuery] = useState('');

  const downloadedIds = useMemo(
    () => new Set(downloads.map((d) => d.id)),
    [downloads]
  );

  const filteredPlaylist = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return playlist.map((track, index) => ({ track, index }));
    return playlist
      .map((track, index) => ({ track, index }))
      .filter(
        ({ track }) =>
          track.title.toLowerCase().includes(q) ||
          track.artist.toLowerCase().includes(q)
      );
  }, [playlist, filterQuery]);

  if (!drawerOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Big Bazaar Audio Player"
      data-testid="audio-player-drawer"
      className="fixed inset-0 z-[75] bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) setDrawerOpen(false);
      }}
    >
      <div className="bg-white w-full sm:max-w-lg max-h-[90vh] sm:rounded-2xl rounded-t-2xl border border-gray-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between gap-3 bg-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-red-50 text-[#DC2626] flex items-center justify-center shrink-0">
              <Headphones className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-[#111827] leading-tight">
                Big Bazaar Audio
              </h2>
              <p className="text-[11px] text-gray-500 truncate">
                Top 50 Pakistan · Family-Friendly Playlist
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="audio-drawer-close"
            aria-label="Close Audio Player"
            onClick={() => setDrawerOpen(false)}
            className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-500 cursor-pointer shrink-0"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Now Playing Hero Card */}
        <div className="bg-[#111827] text-white px-5 py-4 space-y-3.5 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src="/assets/aistudio/Big_Bazaar_Luxury_Shopping_Logo_14c29abe.png"
              alt="Big Bazaar Audio"
              className="w-14 h-14 rounded-xl object-contain bg-black ring-2 ring-amber-300/60 shrink-0 p-0.5"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-1.5 py-0.5 rounded bg-[#DC2626] text-[10px] font-extrabold uppercase tracking-wider leading-none">
                  {currentTrack.region}
                </span>
                {isPlaying && !isMuted && (
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                    Playing Now
                  </span>
                )}
                {needsInteraction && !isPlaying && !isMuted && (
                  <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider animate-pulse">
                    Tap Play to Start
                  </span>
                )}
              </div>
              <p
                data-testid="audio-now-playing-title"
                className="font-display text-base font-bold text-white truncate mt-1"
              >
                {currentTrack.title}
              </p>
              <p className="text-xs text-gray-300 truncate">
                {currentTrack.subtitle
                  ? `${currentTrack.subtitle} · ${currentTrack.artist}`
                  : currentTrack.artist}
              </p>
            </div>
          </div>

          {/* Progress Seek Bar */}
          <div className="space-y-1">
            <input
              type="range"
              aria-label="Seek audio progress"
              data-testid="audio-seek-bar"
              min={0}
              max={duration > 0 ? duration : 100}
              step={0.1}
              value={duration > 0 ? Math.min(currentTime, duration) : 0}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="w-full h-1.5 rounded-full accent-[#DC2626] cursor-pointer bg-white/20"
            />
            <div className="flex items-center justify-between text-[11px] font-mono text-gray-400 tabular-nums">
              <span>{formatAudioTime(currentTime)}</span>
              <span>{formatAudioTime(duration)}</span>
            </div>
          </div>

          {/* Transport & Volume Controls */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous track"
                data-testid="audio-prev-button"
                onClick={playPrev}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer transition-colors"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
                data-testid="audio-play-pause-button"
                onClick={togglePlayPause}
                className="w-11 h-11 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] flex items-center justify-center text-white shadow-md cursor-pointer transition-colors"
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5" />
                ) : (
                  <Play className="w-5 h-5 ml-0.5" />
                )}
              </button>
              <button
                type="button"
                aria-label="Next track"
                data-testid="audio-next-button"
                onClick={playNext}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer transition-colors"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                data-testid="audio-mute-button"
                onClick={toggleMute}
                className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-gray-200 cursor-pointer shrink-0"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-red-400" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                aria-label="Volume control"
                data-testid="audio-volume-slider"
                min={0}
                max={1}
                step={0.01}
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="w-20 sm:w-24 h-1.5 rounded-full accent-[#DC2626] cursor-pointer bg-white/20"
              />
            </div>
          </div>
        </div>

        {/* Inline Status Notice */}
        {notice && (
          <div
            data-testid="audio-drawer-notice"
            className={`px-4 py-2 text-xs font-medium flex items-center justify-between gap-2 border-b shrink-0 ${
              notice.tone === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : notice.tone === 'error'
                ? 'bg-red-50 border-red-200 text-[#991B1B]'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <span>{notice.message}</span>
            <button
              type="button"
              aria-label="Dismiss notice"
              onClick={clearNotice}
              className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Two Tabs: Top 50 Pakistan & Downloads */}
        <div
          role="tablist"
          aria-label="Audio Drawer Tabs"
          className="flex border-b border-gray-200 bg-white px-4 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'top50'}
            data-testid="audio-tab-top50"
            onClick={() => setActiveTab('top50')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 h-11 border-b-2 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'top50'
                ? 'border-[#DC2626] text-[#DC2626]'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <ListMusic className="w-4 h-4 shrink-0" />
            <span>Top 50 Pakistan</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'downloads'}
            data-testid="audio-tab-downloads"
            onClick={() => setActiveTab('downloads')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 h-11 border-b-2 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
              activeTab === 'downloads'
                ? 'border-[#DC2626] text-[#DC2626]'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>Downloads</span>
            {downloads.length > 0 && (
              <span
                data-testid="audio-downloads-count"
                className="min-w-[18px] h-[18px] px-1 rounded bg-[#DC2626] text-white text-[10px] font-extrabold inline-flex items-center justify-center tabular-nums"
              >
                {downloads.length}
              </span>
            )}
          </button>
        </div>

        {/* Scrollable Playlist / Downloads Content */}
        <div className="flex-1 overflow-y-auto bg-[#FAFAFA] divide-y divide-gray-200">
          {activeTab === 'top50' && (
            <div data-testid="audio-panel-top50">
              <div className="sticky top-0 z-10 bg-white px-4 py-2.5 border-b border-gray-200">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={filterQuery}
                    onChange={(e) => setFilterQuery(e.target.value)}
                    placeholder="Search Top 50 Pakistani songs or artists..."
                    aria-label="Search Top 50 Pakistan songs"
                    className="w-full h-9 pl-8 pr-8 rounded-lg bg-[#FAFAFA] border border-gray-200 text-xs text-gray-900 placeholder:text-gray-400 focus:bg-white focus:border-[#DC2626] focus:outline-none"
                  />
                  {filterQuery && (
                    <button
                      type="button"
                      aria-label="Clear song search"
                      onClick={() => setFilterQuery('')}
                      className="p-1 absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {filteredPlaylist.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-500">
                  No Pakistani songs matched &ldquo;{filterQuery}&rdquo;.
                </div>
              ) : (
                filteredPlaylist.map(({ track, index }) => {
                  const isActive = currentTrack.id === track.id;
                  const isDownloaded = downloadedIds.has(track.id);
                  const isDownloading = downloadingId === track.id;
                  const hasSource = Boolean(track.audioUrl);

                  return (
                    <div
                      key={track.id}
                      data-testid={`audio-row-${track.id}`}
                      className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                        isActive ? 'bg-red-50/70' : 'bg-white hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span
                          className={`w-6 text-xs font-mono font-bold tabular-nums text-center shrink-0 ${
                            isActive ? 'text-[#DC2626]' : 'text-gray-400'
                          }`}
                        >
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`text-sm font-bold truncate ${
                                isActive ? 'text-[#DC2626]' : 'text-gray-900'
                              }`}
                            >
                              {track.title}
                            </span>
                            {hasSource ? (
                              <span className="px-1.5 py-[1px] rounded text-[9px] font-extrabold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                                Ready
                              </span>
                            ) : (
                              <span className="px-1.5 py-[1px] rounded text-[9px] font-bold bg-gray-100 text-gray-500 border border-gray-200 shrink-0">
                                audioUrl
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 truncate mt-0.5">
                            {track.artist}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label={`Play ${track.title}`}
                          data-testid={`audio-play-${track.id}`}
                          onClick={() => {
                            if (isActive) {
                              togglePlayPause();
                            } else {
                              void playTrack(track);
                            }
                          }}
                          className={`w-8 h-8 rounded-lg inline-flex items-center justify-center cursor-pointer transition-colors ${
                            isActive && isPlaying
                              ? 'bg-[#DC2626] text-white'
                              : 'border border-gray-200 bg-white hover:bg-red-50 hover:border-red-200 text-gray-800 hover:text-[#DC2626]'
                          }`}
                        >
                          {isActive && isPlaying ? (
                            <Pause className="w-3.5 h-3.5" />
                          ) : (
                            <Play className="w-3.5 h-3.5 ml-0.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={isDownloading}
                          aria-label={`Download ${track.title}`}
                          data-testid={`audio-download-${track.id}`}
                          onClick={() => {
                            void downloadTrack(track);
                          }}
                          className={`h-8 px-2.5 rounded-lg inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer transition-colors disabled:opacity-60 ${
                            isDownloaded
                              ? 'bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                              : 'border border-gray-200 bg-[#FAFAFA] hover:bg-[#DC2626] hover:border-[#DC2626] text-gray-700 hover:text-white'
                          }`}
                        >
                          {isDownloaded ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span className="hidden sm:inline">Saved</span>
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5 shrink-0" />
                              <span className="hidden sm:inline">
                                {isDownloading ? 'Saving...' : 'Download'}
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'downloads' && (
            <div data-testid="audio-panel-downloads">
              {downloads.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <Music2 className="w-9 h-9 text-gray-300 mx-auto" />
                  <p className="font-display text-sm font-bold text-gray-900">
                    No downloaded songs yet
                  </p>
                  <p className="text-xs text-gray-500 max-w-xs mx-auto">
                    Tap <strong>Download</strong> on any song in <strong>Top 50 Pakistan</strong> to save it here for offline playback and direct device download.
                  </p>
                </div>
              ) : (
                downloads.map((record) => {
                  const isActive = currentTrack.id === record.id;
                  return (
                    <div
                      key={record.id}
                      data-testid={`audio-downloaded-row-${record.id}`}
                      className={`px-4 py-3 flex items-center justify-between gap-3 ${
                        isActive ? 'bg-red-50/70' : 'bg-white'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-bold text-gray-900 truncate">
                            {record.title}
                          </span>
                          {record.cachedOffline && (
                            <span className="px-1.5 py-[1px] rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9px] font-extrabold uppercase tracking-wider shrink-0">
                              Offline Ready
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 truncate mt-0.5">
                          {record.artist}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label={`Play downloaded ${record.title}`}
                          onClick={() => {
                            if (isActive) {
                              togglePlayPause();
                            } else {
                              void playDownloadedTrack(record);
                            }
                          }}
                          className="w-8 h-8 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white inline-flex items-center justify-center cursor-pointer"
                        >
                          {isActive && isPlaying ? (
                            <Pause className="w-3.5 h-3.5" />
                          ) : (
                            <Play className="w-3.5 h-3.5 ml-0.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          aria-label={`Save ${record.title} again`}
                          onClick={() =>
                            triggerDirectFileDownload(
                              record.audioUrl,
                              record.downloadFilename
                            )
                          }
                          className="w-8 h-8 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 text-gray-700 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${record.title}`}
                          onClick={() => {
                            void removeDownload(record.id);
                          }}
                          className="w-8 h-8 rounded-lg border border-gray-200 bg-white hover:bg-red-50 hover:border-red-200 text-gray-500 hover:text-[#DC2626] inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
