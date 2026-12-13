// GS1 DataMatrix parser — extracts GTIN, lot, and expiry from GS1-formatted codes.
// Reference: GS1 General Specifications, Application Identifiers (AIs).

const GS_CHAR = String.fromCharCode(29); // FNC1 / Group Separator

// Fixed-length AIs: value length is predetermined (no separator needed).
const FIXED_AIS = {
  '01': 14, // GTIN
  '02': 14, // GTIN of contained trade item
  '11': 6,  // Production date (YYMMDD)
  '12': 6,  // Due date (YYMMDD)
  '13': 6,  // Packaging date (YYMMDD)
  '15': 6,  // Best before (YYMMDD)
  '16': 6,  // Sell by (YYMMDD)
  '17': 6,  // Expiration date (YYMMDD)
  '20': 2,  // Variant
};

// Variable-length AIs: terminated by GS char (FNC1) or end of string.
const VARIABLE_AIS = new Set([
  '10', // Batch/lot
  '21', // Serial number
  '22', // Additional data
  '240', '241', '242', '243', // Additional item identification
  '300', '400', '7001', '7002', '7003', '7004', '7005', '7006', '7007', '7008',
  '7009', '7010', '7020', '7021', '7022', '7023',
  '710', '720', '724',
  '8001', '8002', '8003', '8004', '8005', '8006', '8007', '8008',
  '8010', '8011', '8012', '8017', '8018', '8019', '8020',
  '8110', '8111', '8112', '8201',
  '90', '91', '92', '93', '94', '95', '96', '97', '98', '99',
]);

/**
 * Parse a GS1-formatted string (from a DataMatrix or GS1-128 code).
 * Returns { isGS1, gtin, lot, expiry, productionDate, serial, raw }.
 */
export function parseGS1(text) {
  const result = { isGS1: false, gtin: null, lot: null, expiry: null, productionDate: null, serial: null, raw: text };
  if (!text || typeof text !== 'string') return result;

  // GS1 Digital Link (QR de envases nuevos): https://dominio/01/<GTIN>/10/<lote>?17=<caducidad>
  if (/^https?:\/\//i.test(text.trim())) return parseDigitalLink(text.trim(), result);

  // Normalize: replace common FNC1 representations with GS char
  let remaining = text.replace(/\]d2/gi, '').replace(/^\x1d/, '');
  remaining = remaining.replace(/\u001d/g, GS_CHAR);

  // Quick check: does this look like a GS1 code?
  const startsWithKnownAI = /^(01|02|10|11|17|21|20|240|241|242|243|255)/.test(remaining);
  const hasGSSeparator = remaining.includes(GS_CHAR);
  if (!startsWithKnownAI && !hasGSSeparator) return result;

  result.isGS1 = true;

  while (remaining.length > 0) {
    // Try 2-digit AI first
    const twoDigit = remaining.substring(0, 2);
    if (FIXED_AIS[twoDigit]) {
      const len = FIXED_AIS[twoDigit];
      const value = remaining.substring(2, 2 + len);
      assignAI(result, twoDigit, value);
      remaining = remaining.substring(2 + len);
      continue;
    }
    if (VARIABLE_AIS.has(twoDigit)) {
      remaining = remaining.substring(2);
      const idx = remaining.indexOf(GS_CHAR);
      let value;
      if (idx >= 0) {
        value = remaining.substring(0, idx);
        remaining = remaining.substring(idx + 1);
      } else {
        value = remaining;
        remaining = '';
      }
      assignAI(result, twoDigit, value);
      continue;
    }
    // Try 3-digit AI
    const threeDigit = remaining.substring(0, 3);
    if (VARIABLE_AIS.has(threeDigit)) {
      remaining = remaining.substring(3);
      const idx = remaining.indexOf(GS_CHAR);
      let value;
      if (idx >= 0) {
        value = remaining.substring(0, idx);
        remaining = remaining.substring(idx + 1);
      } else {
        value = remaining;
        remaining = '';
      }
      assignAI(result, threeDigit, value);
      continue;
    }
    // Unknown AI — stop parsing
    break;
  }

  return result;
}

function assignAI(result, ai, value) {
  switch (ai) {
    case '01':
    case '02':
      result.gtin = value;
      break;
    case '10':
      result.lot = value;
      break;
    case '11':
      result.productionDate = value;
      break;
    case '17':
      result.expiry = value;
      break;
    case '21':
      result.serial = value;
      break;
    default:
      break;
  }
}

/**
 * Convert a GS1 date (YYMMDD) to ISO format (YYYY-MM-DD).
 * Returns null if the input is invalid.
 * Day 00 means "last day of the month".
 */
export function gs1DateToISO(yyMMdd) {
  if (!yyMMdd || yyMMdd.length !== 6 || !/^\d{6}$/.test(yyMMdd)) return null;
  const yy = parseInt(yyMMdd.substring(0, 2), 10);
  const mm = parseInt(yyMMdd.substring(2, 4), 10);
  let dd = parseInt(yyMMdd.substring(4, 6), 10);
  if (mm < 1 || mm > 12) return null;
  // Year: 00-49 → 2000-2049, 50-99 → 1950-1999
  const year = yy < 50 ? 2000 + yy : 1900 + yy;
  if (dd === 0) {
    // Last day of the month
    dd = new Date(year, mm, 0).getDate();
  }
  return `${year}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
}

/**
 * Normalize a 14-digit GTIN to the 13-digit EAN-13 used in the catalog
 * by stripping leading zeros.
 */
export function normalizeGTIN(gtin) {
  if (!gtin) return null;
  return gtin.replace(/^0+/, '');
}
// Los identificadores pueden ir como segmentos de ruta (/01/xxx/10/yyy) o como parametros (?17=yymmdd).
function parseDigitalLink(text, result) {
  let url;
  try { url = new URL(text); } catch { return result; }
  const segments = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
  const start = segments.findIndex(seg => seg === '01' || seg === '02');
  if (start < 0) return result;
  result.isGS1 = true;
  for (let i = start; i + 1 < segments.length; i += 2) assignAI(result, segments[i], segments[i + 1]);
  url.searchParams.forEach((value, key) => assignAI(result, key, value));
  if (result.gtin) result.gtin = result.gtin.padStart(14, '0');
  return result;
}
