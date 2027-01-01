/**
 * Big Bazaar — Clean, Family-Friendly "Top 50 Pakistan" Playlist
 *
 * Track #1 ("Ye Deewane") uses the exact uploaded audio/video file so it
 * preloads and starts playing automatically when Big Bazaar opens.
 *
 * To activate any of the remaining 49 Pakistani song slots, paste your own
 * licensed MP3/M4A/MP4 audio URL into its `audioUrl` field below (or place
 * files inside `public/audio/` and reference them like `/audio/pasoori.mp3`).
 */

export interface AudioTrack {
  id: string;
  title: string;
  artist: string;
  /** Always 'Pakistan' — family-friendly Pakistani playlist. */
  region: 'Pakistan';
  /** Editable audio file URL. Leave empty until you add your licensed MP3/audio link. */
  audioUrl: string;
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
  region: 'Pakistan';
  audioUrl: string;
  downloadFilename: string;
  downloadedAt: string;
  cachedOffline: boolean;
  subtitle?: string;
}

export const AUDIO_DOWNLOADS_STORAGE_KEY = 'big_bazaar_audio_downloads_v1';
export const AUDIO_MUTED_STORAGE_KEY = 'big_bazaar_bg_music_muted_v1';
export const AUDIO_VOLUME_STORAGE_KEY = 'big_bazaar_bg_music_volume_v1';
export const AUDIO_CACHE_NAME = 'big-bazaar-audio-downloads-v1';

export const DEFAULT_UPLOADED_SONG_URL =
  '/assets/aistudio/Diwanay_Dil_Coke_Studio_Nu.WAV_Young_Stunners_x_Sabaat_Batin_x_Jokhay_eeefa8ea.mp4';

export const AUDIO_PLAYLIST: AudioTrack[] = [
  {
    id: 'pk-01-ye-deewane',
    title: 'Ye Deewane',
    subtitle: 'Diwanay Dil — Coke Studio Nu.WAV',
    artist: 'Young Stunners x Sabaat Batin x Jokhay',
    region: 'Pakistan',
    audioUrl: DEFAULT_UPLOADED_SONG_URL,
    downloadFilename: 'Ye-Deewane-Big-Bazaar.mp4',
    isDefault: true,
  },
  {
    id: 'pk-02-pasoori',
    title: 'Pasoori',
    artist: 'Ali Sethi x Shae Gill',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Pasoori.mp3',
  },
  {
    id: 'pk-03-afreen-afreen',
    title: 'Afreen Afreen',
    artist: 'Rahat Fateh Ali Khan x Momina Mustehsan',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Afreen-Afreen.mp3',
  },
  {
    id: 'pk-04-tajdar-e-haram',
    title: 'Tajdar-e-Haram',
    artist: 'Atif Aslam',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Tajdar-e-Haram.mp3',
  },
  {
    id: 'pk-05-tu-jhoom',
    title: 'Tu Jhoom',
    artist: 'Abida Parveen x Naseebo Lal',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Tu-Jhoom.mp3',
  },
  {
    id: 'pk-06-kana-yaari',
    title: 'Kana Yaari',
    artist: 'Kaifi Khalil x Eva B x Abdul Wahab Bugti',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Kana-Yaari.mp3',
  },
  {
    id: 'pk-07-jhol',
    title: 'Jhol',
    artist: 'Maanu x Annural Khalid',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Jhol.mp3',
  },
  {
    id: 'pk-08-iraaday',
    title: 'Iraaday',
    artist: 'Abdul Hannan x Rovalio',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Iraaday.mp3',
  },
  {
    id: 'pk-09-dil-dil-pakistan',
    title: 'Dil Dil Pakistan',
    artist: 'Vital Signs',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Dil-Dil-Pakistan.mp3',
  },
  {
    id: 'pk-10-jazba-e-junoon',
    title: 'Jazba-e-Junoon',
    artist: 'Junoon',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Jazba-e-Junoon.mp3',
  },
  {
    id: 'pk-11-alif-allah-jugni',
    title: 'Alif Allah (Jugni)',
    artist: 'Arif Lohar x Meesha Shafi',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Alif-Allah-Jugni.mp3',
  },
  {
    id: 'pk-12-wohi-khuda-hai',
    title: 'Wohi Khuda Hai',
    artist: 'Atif Aslam',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Wohi-Khuda-Hai.mp3',
  },
  {
    id: 'pk-13-chaap-tilak',
    title: 'Chaap Tilak',
    artist: 'Abida Parveen x Rahat Fateh Ali Khan',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Chaap-Tilak.mp3',
  },
  {
    id: 'pk-14-tera-woh-pyar',
    title: 'Tera Woh Pyar',
    artist: 'Momina Mustehsan x Asim Azhar',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Tera-Woh-Pyar.mp3',
  },
  {
    id: 'pk-15-sammi-meri-waar',
    title: 'Sammi Meri Waar',
    artist: 'Umair Jaswal x Quratulain Balouch',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Sammi-Meri-Waar.mp3',
  },
  {
    id: 'pk-16-paar-chanaa-de',
    title: 'Paar Chanaa De',
    artist: 'Noori x Shilpa Rao',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Paar-Chanaa-De.mp3',
  },
  {
    id: 'pk-17-kahani-suno',
    title: 'Kahani Suno 2.0',
    artist: 'Kaifi Khalil',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Kahani-Suno-2.0.mp3',
  },
  {
    id: 'pk-18-bikhra',
    title: 'Bikhra',
    artist: 'Abdul Hannan x Rovalio',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Bikhra.mp3',
  },
  {
    id: 'pk-19-sayonee',
    title: 'Sayonee',
    artist: 'Junoon',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Sayonee.mp3',
  },
  {
    id: 'pk-20-aadat',
    title: 'Aadat',
    artist: 'Jal',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Aadat.mp3',
  },
  {
    id: 'pk-21-sajni',
    title: 'Sajni',
    artist: 'Jal',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Sajni.mp3',
  },
  {
    id: 'pk-22-aitebar',
    title: 'Aitebar',
    artist: 'Vital Signs',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Aitebar.mp3',
  },
  {
    id: 'pk-23-woh-humsafar-tha',
    title: 'Woh Humsafar Tha',
    artist: 'Quratulain Balouch',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Woh-Humsafar-Tha.mp3',
  },
  {
    id: 'pk-24-channo',
    title: 'Channo',
    artist: 'Ali Zafar',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Channo.mp3',
  },
  {
    id: 'pk-25-maand',
    title: 'Maand',
    artist: 'Bayaan x Hasan Raheem x Rovalio',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Maand.mp3',
  },
  {
    id: 'pk-26-nahi-milta',
    title: 'Nahi Milta',
    artist: 'Bayaan',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Nahi-Milta.mp3',
  },
  {
    id: 'pk-27-ghalat-fehmi',
    title: 'Ghalat Fehmi',
    artist: 'Asim Azhar x Zenab Fatimah Sultan',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Ghalat-Fehmi.mp3',
  },
  {
    id: 'pk-28-jo-tu-na-mila',
    title: 'Jo Tu Na Mila',
    artist: 'Asim Azhar',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Jo-Tu-Na-Mila.mp3',
  },
  {
    id: 'pk-29-larsha-pekhawar',
    title: 'Larsha Pekhawar',
    artist: 'Ali Zafar x Gul Panra x Fortitude Pukhtoon Core',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Larsha-Pekhawar.mp3',
  },
  {
    id: 'pk-30-latthay-di-chaadar',
    title: 'Latthay Di Chaadar',
    artist: 'Quratulain Balouch x Farhan Saeed',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Latthay-Di-Chaadar.mp3',
  },
  {
    id: 'pk-31-kadi-te-hans-bol',
    title: 'Kadi Te Hans Bol',
    artist: 'Atif Aslam',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Kadi-Te-Hans-Bol.mp3',
  },
  {
    id: 'pk-32-baazi',
    title: 'Baazi',
    artist: 'Sahir Ali Bagga x Aima Baig',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Baazi.mp3',
  },
  {
    id: 'pk-33-malang',
    title: 'Malang',
    artist: 'Sahir Ali Bagga x Aima Baig',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Malang.mp3',
  },
  {
    id: 'pk-34-charkha-nolakha',
    title: 'Charkha Nolakha',
    artist: 'Atif Aslam x Qayaas',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Charkha-Nolakha.mp3',
  },
  {
    id: 'pk-35-dama-dam-mast-qalandar',
    title: 'Dama Dam Mast Qalandar',
    artist: 'Nusrat Fateh Ali Khan',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Dama-Dam-Mast-Qalandar.mp3',
  },
  {
    id: 'pk-36-allah-hoo',
    title: 'Allah Hoo',
    artist: 'Nusrat Fateh Ali Khan',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Allah-Hoo.mp3',
  },
  {
    id: 'pk-37-sanson-ki-mala-pe',
    title: 'Sanson Ki Mala Pe',
    artist: 'Nusrat Fateh Ali Khan',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Sanson-Ki-Mala-Pe.mp3',
  },
  {
    id: 'pk-38-halka-halka-suroor',
    title: 'Ye Jo Halka Halka Suroor',
    artist: 'Nusrat Fateh Ali Khan',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Ye-Jo-Halka-Halka-Suroor.mp3',
  },
  {
    id: 'pk-39-mere-rashk-e-qamar',
    title: 'Mere Rashk-e-Qamar',
    artist: 'Rahat Fateh Ali Khan',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Mere-Rashk-e-Qamar.mp3',
  },
  {
    id: 'pk-40-zaroori-tha',
    title: 'Zaroori Tha',
    artist: 'Rahat Fateh Ali Khan',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Zaroori-Tha.mp3',
  },
  {
    id: 'pk-41-sanwali-saloni',
    title: 'Sanwali Saloni',
    artist: 'Vital Signs',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Sanwali-Saloni.mp3',
  },
  {
    id: 'pk-42-goriyan',
    title: 'Goriyan',
    artist: 'Vital Signs',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Goriyan.mp3',
  },
  {
    id: 'pk-43-dekha-na-tha',
    title: 'Dekha Na Tha',
    artist: 'Alamgir',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Dekha-Na-Tha.mp3',
  },
  {
    id: 'pk-44-keh-dena',
    title: 'Keh Dena',
    artist: 'Alamgir',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Keh-Dena.mp3',
  },
  {
    id: 'pk-45-tera-mera-hai-pyar-amar',
    title: 'Tera Mera Hai Pyar Amar',
    artist: 'Ahmed Jahanzeb',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Tera-Mera-Hai-Pyar-Amar.mp3',
  },
  {
    id: 'pk-46-faasle',
    title: 'Faasle',
    artist: 'Kaavish x Quratulain Balouch',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Faasle.mp3',
  },
  {
    id: 'pk-47-bachpan',
    title: 'Bachpan',
    artist: 'Kaavish',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Bachpan.mp3',
  },
  {
    id: 'pk-48-halka-halka',
    title: 'Halka Halka',
    artist: 'Farhan Saeed',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Halka-Halka.mp3',
  },
  {
    id: 'pk-49-piya-re',
    title: 'Piya Re',
    artist: 'Hasan Jahangir',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Piya-Re.mp3',
  },
  {
    id: 'pk-50-hawa-hawa',
    title: 'Hawa Hawa',
    artist: 'Hasan Jahangir',
    region: 'Pakistan',
    audioUrl: '',
    downloadFilename: 'Hawa-Hawa.mp3',
  },
];
