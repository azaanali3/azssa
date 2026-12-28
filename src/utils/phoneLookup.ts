import type { Order } from '../types/marketplace';

export interface PhoneLookupResult {
  id: string;
  phoneRaw: string;
  phoneNormalized: string;
  country: string;
  region: string;
  cityEstimate: string;
  carrier: string;
  lineType: 'Mobile' | 'Landline' | 'International' | 'Unknown';
  matchedOrderId: string | null;
  matchedOrderNumber: string | null;
  matchedAddress: string | null;
  matchedCity: string | null;
  matchedName: string | null;
  addressMissing: boolean;
  disclaimer: string;
  lookedUpAt: string;
}

const PK_MOBILE_PREFIXES: Record<string, { carrier: string; note: string }> = {
  '0300': { carrier: 'Jazz (Mobilink)', note: 'Nationwide GSM · Major urban hub pool' },
  '0301': { carrier: 'Jazz (Mobilink)', note: 'Nationwide GSM · Punjab / Central pool' },
  '0302': { carrier: 'Jazz (Mobilink)', note: 'Nationwide GSM · Lahore / Sargodha / Faisalabad pool' },
  '0303': { carrier: 'Jazz (Mobilink)', note: 'Nationwide GSM · Punjab / North pool' },
  '0304': { carrier: 'Jazz (Mobilink)', note: 'Nationwide GSM · Sindh / South pool' },
  '0305': { carrier: 'Jazz (Mobilink)', note: 'Nationwide GSM · Punjab pool' },
  '0306': { carrier: 'Jazz (Mobilink)', note: 'Nationwide GSM · Nationwide pool' },
  '0307': { carrier: 'Jazz (Mobilink)', note: 'Nationwide GSM · Nationwide pool' },
  '0308': { carrier: 'Jazz (Mobilink)', note: 'Nationwide GSM · Nationwide pool' },
  '0309': { carrier: 'Jazz (Mobilink)', note: 'Nationwide GSM · Nationwide pool' },
  '0310': { carrier: 'Zong (CMPak)', note: 'Nationwide 4G · Major cities pool' },
  '0311': { carrier: 'Zong (CMPak)', note: 'Nationwide 4G · Punjab / Islamabad pool' },
  '0312': { carrier: 'Zong (CMPak)', note: 'Nationwide 4G · Karachi / Sindh pool' },
  '0313': { carrier: 'Zong (CMPak)', note: 'Nationwide 4G · Punjab / KP pool' },
  '0314': { carrier: 'Zong (CMPak)', note: 'Nationwide 4G · Nationwide pool' },
  '0315': { carrier: 'Zong (CMPak)', note: 'Nationwide 4G · Nationwide pool' },
  '0316': { carrier: 'Zong (CMPak)', note: 'Nationwide 4G · Nationwide pool' },
  '0317': { carrier: 'Zong (CMPak)', note: 'Nationwide 4G · Nationwide pool' },
  '0318': { carrier: 'Zong (CMPak)', note: 'Nationwide 4G · Nationwide pool' },
  '0320': { carrier: 'Jazz (Warid)', note: 'Nationwide 4G · Lahore / Central Punjab' },
  '0321': { carrier: 'Jazz (Warid)', note: 'Nationwide 4G · Lahore / Karachi' },
  '0322': { carrier: 'Jazz (Warid)', note: 'Nationwide 4G · Punjab / Sindh' },
  '0323': { carrier: 'Jazz (Warid)', note: 'Nationwide 4G · Nationwide pool' },
  '0324': { carrier: 'Jazz (Warid)', note: 'Nationwide 4G · Nationwide pool' },
  '0325': { carrier: 'Jazz (Warid)', note: 'Nationwide 4G · Nationwide pool' },
  '0330': { carrier: 'Ufone (PTML)', note: 'Nationwide 4G · Islamabad / Punjab' },
  '0331': { carrier: 'Ufone (PTML)', note: 'Nationwide 4G · Nationwide pool' },
  '0332': { carrier: 'Ufone (PTML)', note: 'Nationwide 4G · Punjab / Sindh' },
  '0333': { carrier: 'Ufone (PTML)', note: 'Nationwide 4G · Major cities' },
  '0334': { carrier: 'Ufone (PTML)', note: 'Nationwide 4G · Nationwide pool' },
  '0335': { carrier: 'Ufone (PTML)', note: 'Nationwide 4G · Nationwide pool' },
  '0336': { carrier: 'Ufone (PTML)', note: 'Nationwide 4G · Nationwide pool' },
  '0337': { carrier: 'Ufone (PTML)', note: 'Nationwide 4G · Nationwide pool' },
  '0340': { carrier: 'Telenor Pakistan', note: 'Nationwide 4G · Punjab / KP pool' },
  '0341': { carrier: 'Telenor Pakistan', note: 'Nationwide 4G · Punjab / Central pool' },
  '0342': { carrier: 'Telenor Pakistan', note: 'Nationwide 4G · Nationwide pool' },
  '0343': { carrier: 'Telenor Pakistan', note: 'Nationwide 4G · Nationwide pool' },
  '0344': { carrier: 'Telenor Pakistan', note: 'Nationwide 4G · Nationwide pool' },
  '0345': { carrier: 'Telenor Pakistan', note: 'Nationwide 4G · Major cities' },
  '0346': { carrier: 'Telenor Pakistan', note: 'Nationwide 4G · Nationwide pool' },
  '0347': { carrier: 'Telenor Pakistan', note: 'Nationwide 4G · Nationwide pool' },
  '0348': { carrier: 'Telenor Pakistan', note: 'Nationwide 4G · Nationwide pool' },
  '0349': { carrier: 'Telenor Pakistan', note: 'Nationwide 4G · Nationwide pool' },
  '0355': { carrier: 'SCOM', note: 'Gilgit-Baltistan & Azad Kashmir network' },
};

const PK_LANDLINE_CODES: { code: string; city: string; region: string }[] = [
  { code: '048', city: 'Sargodha', region: 'Punjab' },
  { code: '042', city: 'Lahore', region: 'Punjab' },
  { code: '021', city: 'Karachi', region: 'Sindh' },
  { code: '051', city: 'Islamabad / Rawalpindi', region: 'ICT / Punjab' },
  { code: '041', city: 'Faisalabad', region: 'Punjab' },
  { code: '061', city: 'Multan', region: 'Punjab' },
  { code: '055', city: 'Gujranwala', region: 'Punjab' },
  { code: '052', city: 'Sialkot', region: 'Punjab' },
  { code: '091', city: 'Peshawar', region: 'Khyber Pakhtunkhwa' },
  { code: '081', city: 'Quetta', region: 'Balochistan' },
  { code: '022', city: 'Hyderabad', region: 'Sindh' },
  { code: '062', city: 'Bahawalpur', region: 'Punjab' },
  { code: '040', city: 'Sahiwal', region: 'Punjab' },
  { code: '053', city: 'Gujrat', region: 'Punjab' },
  { code: '0544', city: 'Jhelum', region: 'Punjab' },
  { code: '0454', city: 'Bhakkar', region: 'Punjab' },
  { code: '0459', city: 'Mianwali', region: 'Punjab' },
];

const INTL_PREFIXES: { code: string; country: string; region: string }[] = [
  { code: '971', country: 'United Arab Emirates', region: 'Middle East' },
  { code: '966', country: 'Saudi Arabia', region: 'Middle East' },
  { code: '974', country: 'Qatar', region: 'Middle East' },
  { code: '968', country: 'Oman', region: 'Middle East' },
  { code: '44', country: 'United Kingdom', region: 'Europe' },
  { code: '49', country: 'Germany', region: 'Europe' },
  { code: '91', country: 'India', region: 'South Asia' },
  { code: '86', country: 'China', region: 'East Asia' },
  { code: '1', country: 'USA / Canada', region: 'North America' },
];

export function normalizePhoneDigits(raw: string): string {
  return (raw || '').replace(/[^\d]/g, '');
}

export function phonesMatch(a: string, b: string): boolean {
  const da = normalizePhoneDigits(a);
  const db = normalizePhoneDigits(b);
  if (da.length < 7 || db.length < 7) return false;
  return da.slice(-10) === db.slice(-10);
}

function toLocalPkDigits(digits: string): string | null {
  if (digits.startsWith('0092')) return `0${digits.slice(4)}`;
  if (digits.startsWith('92') && digits.length >= 11) return `0${digits.slice(2)}`;
  if (digits.startsWith('0') && digits.length >= 9) return digits;
  if (digits.startsWith('3') && digits.length === 10) return `0${digits}`;
  return null;
}

/**
 * Performs a simulated / reference prefix-based phone region & carrier lookup
 * combined with saved Big Bazaar order records. Clearly NOT real-time GPS tracking.
 */
export function lookupPhoneRegion(
  rawPhone: string,
  orders: Order[],
  preferredOrderId?: string | null
): PhoneLookupResult {
  const cleanRaw = rawPhone.trim();
  const digits = normalizePhoneDigits(cleanRaw);
  const pkLocal = toLocalPkDigits(digits);

  // Match against saved Big Bazaar order records
  const matchedOrder =
    (preferredOrderId ? orders.find((o) => o.id === preferredOrderId) : undefined) ||
    orders.find((o) => phonesMatch(o.shippingPhone, cleanRaw)) ||
    null;

  const matchedAddress = matchedOrder?.shippingAddress?.trim() || null;
  const matchedCity = matchedOrder?.shippingCity?.trim() || null;
  const addressMissing = !matchedAddress || matchedAddress.length < 5;

  let country = 'Unknown';
  let region = 'Unrecognized dialing prefix';
  let cityEstimate = matchedCity || 'Confirm city on call';
  let carrier = 'Unknown carrier';
  let lineType: PhoneLookupResult['lineType'] = 'Unknown';

  if (pkLocal) {
    country = 'Pakistan (+92)';
    const mobilePrefix = pkLocal.slice(0, 4);
    const mobileInfo = PK_MOBILE_PREFIXES[mobilePrefix];
    if (mobileInfo) {
      lineType = 'Mobile';
      carrier = `${mobileInfo.carrier} (${mobilePrefix})`;
      region = matchedCity
        ? `Pakistan · ${matchedCity} (Order record)`
        : 'Punjab / Pakistan (Mobile prefix reference)';
      cityEstimate = matchedCity
        ? matchedCity
        : mobilePrefix === '0302'
        ? 'Sargodha / Lahore / Faisalabad (est.)'
        : mobilePrefix === '0355'
        ? 'Gilgit-Baltistan / AJK'
        : 'Nationwide PK — confirm city on call';
    } else {
      const landline = PK_LANDLINE_CODES.find((c) => pkLocal.startsWith(c.code));
      if (landline) {
        lineType = 'Landline';
        carrier = `PTCL / Landline (${landline.code})`;
        region = `${landline.region}, Pakistan`;
        cityEstimate = matchedCity || landline.city;
      } else {
        lineType = 'Mobile';
        carrier = `Pakistan Prefix (${mobilePrefix})`;
        region = 'Pakistan (Reference dialing prefix)';
        cityEstimate = matchedCity || 'Confirm city on call';
      }
    }
  } else if (digits.length >= 7) {
    const intlDigits = digits.startsWith('00') ? digits.slice(2) : digits;
    const intl = INTL_PREFIXES.find((p) => intlDigits.startsWith(p.code));
    if (intl) {
      lineType = 'International';
      country = `${intl.country} (+${intl.code})`;
      region = intl.region;
      cityEstimate = matchedCity || 'Confirm city on call';
      carrier = `International carrier (+${intl.code})`;
    }
  }

  return {
    id: `pl_${Date.now()}`,
    phoneRaw: cleanRaw || 'Not provided',
    phoneNormalized: pkLocal || (digits ? `+${digits}` : ''),
    country,
    region,
    cityEstimate,
    carrier,
    lineType,
    matchedOrderId: matchedOrder?.id ?? null,
    matchedOrderNumber: matchedOrder?.orderNumber ?? null,
    matchedAddress,
    matchedCity,
    matchedName: matchedOrder?.buyerName ?? null,
    addressMissing,
    disclaimer:
      'Demo / prefix-based reference lookup from dialing prefixes and saved Big Bazaar orders (NOT real-time private GPS tracking).',
    lookedUpAt: new Date().toISOString(),
  };
}
