/**
 * Direct client-side downloader for the Big Bazaar Luxury Shopping Logo PNG.
 * Note: Browsers cannot auto-save images into the phone's Photos/Gallery during
 * PWA install, so this triggers a clean one-tap PNG download instead.
 */

export const BIG_BAZAAR_LOGO_URL = '/assets/aistudio/Big_Bazaar_Luxury_Shopping_Logo_14c29abe.png';
export const BIG_BAZAAR_LOGO_FILENAME = 'Big-Bazaar-Luxury-Shopping-Logo.png';

export async function downloadBigBazaarLogo(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    const response = await fetch(BIG_BAZAAR_LOGO_URL, { cache: 'force-cache' });
    if (response.ok) {
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = BIG_BAZAAR_LOGO_FILENAME;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      return true;
    }
  } catch {
    // Fall through to direct anchor download
  }

  try {
    const link = document.createElement('a');
    link.href = BIG_BAZAAR_LOGO_URL;
    link.download = BIG_BAZAAR_LOGO_FILENAME;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch {
    return false;
  }
}
