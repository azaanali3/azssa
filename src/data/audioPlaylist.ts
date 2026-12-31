/**
 * Big Bazaar — Editable Top 15 Pakistan & World Songs Playlist
 *
 * Track #1 ("Ye Deewane") uses the exact uploaded audio/video file so it
 * preloads and starts playing automatically when Big Bazaar opens.
 *
 * To activate any of the remaining 14 curated slots, simply paste your own
 * licensed MP3/M4A/MP4 audio URL into its `src` field below (or place files
 * inside `public/audio/` and reference them like `/audio/pasoori.mp3`).
 */

export type SongRegion = 'Pakistan' | 'World';

export interface AudioTrack {
  id: string;
  title: string;
  artist: string;
  region: SongRegion;
  /** Audio/MP4 file URL. Leave empty until you add your licensed file/URL. */
  src: string;
  /** Suggested filename when downloaded directly to the user's device. */
  downloadFilename: string;
  /** Optional display subtitle (e.g. album or session label). */
  subtitle?: string;
  isDefault?: boolean;
}

export interface DownloadedAudioRecord {
  id: string;
  title: string;
  artist: string;
  region: SongRegion;
  src: string;
  downloadFilename: string;
  downloadedAt: string;
  cachedOffline: boolean;
  subtitle?: string;
}

export const AUDIO_DOWNLOADS_STORAGE_KEY = 'big_bazaar_audio_downloads_v1';
export const AUDIO_MUTED_STORAGE_KEY = 'big_bazaar_bg_music_muted_v1';
export const AUDIO_VOLUME_STORAGE_KEY = 'big_bazaar_bg_music_volume_v1';
export const AUDIO_CACHE_NAME = 'big-bazaar-audio-downloads-v1';

export const DEFAULT_UPLOADED_SONG_SRC =
  '/assets/aistudio/Diwanay_Dil_Coke_Studio_Nu.WAV_Young_Stunners_x_Sabaat_Batin_x_Jokhay_eeefa8ea.mp4';

export const AUDIO_PLAYLIST: AudioTrack[] = [
  {
    id: 'pk-01-ye-deewane',
    title: 'Ye Deewane',
    subtitle: 'Diwanay Dil — Coke Studio Nu.WAV',
    artist: 'Young Stunners x Sabaat Batin x Jokhay',
    region: 'Pakistan',
    src: DEFAULT_UPLOADED_SONG_SRC,
    downloadFilename: 'Ye-Deewane-Big-Bazaar.mp4',
    isDefault: true,
  },
  {
    id: 'pk-02-pasoori',
    title: 'Pasoori',
    artist: 'Ali Sethi x Shae Gill',
    region: 'Pakistan',
    src: '', // Add licensed URL or /audio/pasoori.mp3
    downloadFilename: 'Pasoori.mp3',
  },
  {
    id: 'pk-03-jhol',
    title: 'Jhol',
    artist: 'Maanu x Annural Khalid',
    region: 'Pakistan',
    src: '', // Add licensed URL or /audio/jhol.mp3
    downloadFilename: 'Jhol.mp3',
  },
  {
    id: 'pk-04-afreen-afreen',
    title: 'Afreen Afreen',
    artist: 'Rahat Fateh Ali Khan x Momina Mustehsan',
    region: 'Pakistan',
    src: '', // Add licensed URL or /audio/afreen-afreen.mp3
    downloadFilename: 'Afreen-Afreen.mp3',
  },
  {
    id: 'pk-05-kana-yaari',
    title: 'Kana Yaari',
    artist: 'Kaifi Khalil x Eva B x Abdul Wahab Bugti',
    region: 'Pakistan',
    src: '', // Add licensed URL or /audio/kana-yaari.mp3
    downloadFilename: 'Kana-Yaari.mp3',
  },
  {
    id: 'pk-06-iraaday',
    title: 'Iraaday',
    artist: 'Abdul Hannan x Rovalio',
    region: 'Pakistan',
    src: '', // Add licensed URL or /audio/iraaday.mp3
    downloadFilename: 'Iraaday.mp3',
  },
  {
    id: 'pk-07-tu-jhoom',
    title: 'Tu Jhoom',
    artist: 'Abida Parveen x Naseebo Lal',
    region: 'Pakistan',
    src: '', // Add licensed URL or /audio/tu-jhoom.mp3
    downloadFilename: 'Tu-Jhoom.mp3',
  },
  {
    id: 'pk-08-husn',
    title: 'Blockbuster',
    artist: 'Faris Shafi x Umair Butt x Gharwi Group',
    region: 'Pakistan',
    src: '', // Add licensed URL or /audio/blockbuster.mp3
    downloadFilename: 'Blockbuster.mp3',
  },
  {
    id: 'wd-09-blinding-lights',
    title: 'Blinding Lights',
    artist: 'The Weeknd',
    region: 'World',
    src: '', // Add licensed URL or /audio/blinding-lights.mp3
    downloadFilename: 'Blinding-Lights.mp3',
  },
  {
    id: 'wd-10-shape-of-you',
    title: 'Shape of You',
    artist: 'Ed Sheeran',
    region: 'World',
    src: '', // Add licensed URL or /audio/shape-of-you.mp3
    downloadFilename: 'Shape-of-You.mp3',
  },
  {
    id: 'wd-11-calm-down',
    title: 'Calm Down',
    artist: 'Rema & Selena Gomez',
    region: 'World',
    src: '', // Add licensed URL or /audio/calm-down.mp3
    downloadFilename: 'Calm-Down.mp3',
  },
  {
    id: 'wd-12-levitating',
    title: 'Levitating',
    artist: 'Dua Lipa',
    region: 'World',
    src: '', // Add licensed URL or /audio/levitating.mp3
    downloadFilename: 'Levitating.mp3',
  },
  {
    id: 'wd-13-as-it-was',
    title: 'As It Was',
    artist: 'Harry Styles',
    region: 'World',
    src: '', // Add licensed URL or /audio/as-it-was.mp3
    downloadFilename: 'As-It-Was.mp3',
  },
  {
    id: 'wd-14-starboy',
    title: 'Starboy',
    artist: 'The Weeknd ft. Daft Punk',
    region: 'World',
    src: '', // Add licensed URL or /audio/starboy.mp3
    downloadFilename: 'Starboy.mp3',
  },
  {
    id: 'wd-15-flowers',
    title: 'Flowers',
    artist: 'Miley Cyrus',
    region: 'World',
    src: '', // Add licensed URL or /audio/flowers.mp3
    downloadFilename: 'Flowers.mp3',
  },
];
