'use strict';

const PAGE_LABELS = Object.freeze({
  home: 'Inicio',
  medicine_search: 'Búsqueda de medicamentos',
  medicine_detail: 'Ficha de medicamento',
  pharmacy_directory: 'Directorio de farmacias',
  pharmacy_profile: 'Ficha de farmacia',
  services: 'Servicios',
  ailments: 'Dolencias',
  pharmacy_portal: 'Portal de farmacias',
  pharmacy_registration: 'Registro de farmacias',
});

const CLIENT_EVENTS = new Set([
  'search_submitted',
  'pwa_install_prompt',
  'pwa_install_accepted',
  'pwa_install_dismissed',
  'pwa_install_banner_closed',
  'pwa_installed',
  'pwa_opened',
  'search_outcome_found',
  'search_outcome_not_found',
  'app_share_started',
]);

function publicPageKey(pathname) {
  if (pathname === '/') return 'home';
  if (pathname === '/medicamentos') return 'medicine_search';
  if (/^\/medicamentos\/[^/]+$/.test(pathname)) return 'medicine_detail';
  if (pathname === '/farmacias') return 'pharmacy_directory';
  if (/^\/farmacias\/[^/]+$/.test(pathname)) return 'pharmacy_profile';
  if (pathname === '/servicios') return 'services';
  if (pathname === '/dolencias' || /^\/dolencias\/[^/]+$/.test(pathname)) return 'ailments';
  if (pathname === '/publica') return 'pharmacy_portal';
  if (pathname === '/registro') return 'pharmacy_registration';
  return null;
}

function clientEvent(value) {
  return typeof value === 'string' && CLIENT_EVENTS.has(value) ? value : null;
}

function countryCode(value) {
  if (typeof value !== 'string') return null;
  const code = value.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code) || ['XX', 'T1', 'A1', 'A2', 'O1'].includes(code)) return null;
  return code;
}

const regionNames = new Intl.DisplayNames(['es'], { type: 'region' });
function countryLabel(code) {
  const validCode = countryCode(code);
  if (!validCode) return '';
  try { return regionNames.of(validCode) || validCode; }
  catch (error) { return validCode; }
}

function deviceCategory(userAgent, mobileHint, platformHint) {
  const ua = String(userAgent || '');
  const platform = String(platformHint || '').replace(/^"|"$/g, '').toLowerCase();
  if (/ipad|tablet|playbook|silk/i.test(ua) || (/(android|linux)/i.test(platform) && !/mobile/i.test(ua))) return 'tablet';
  if (platform === 'ios' && /macintosh/i.test(ua)) return 'tablet';
  if (mobileHint === '?1' || mobileHint === '1' || /iphone|ipod|android.*mobile|windows phone|mobile/i.test(ua)) return 'mobile';
  if (/windows nt|macintosh|x11|cros|linux x86_64|ubuntu/i.test(ua)) return 'desktop';
  return 'unknown';
}

function platformName(platformHint, userAgent) {
  const source = `${String(platformHint || '').replace(/^"|"$/g, '')} ${String(userAgent || '')}`.toLowerCase();
  if (/android/.test(source)) return 'android';
  if (/iphone|ipad|ipod|ios/.test(source)) return 'ios';
  if (/windows/.test(source)) return 'windows';
  if (/macintosh|mac os|macos/.test(source)) return 'macos';
  if (/cros/.test(source)) return 'chromeos';
  if (/linux/.test(source)) return 'linux';
  return 'unknown';
}

function browserName(userAgent) {
  const ua = String(userAgent || '');
  if (/edg(e|a|ios)?\//i.test(ua)) return 'edge';
  if (/opr\//i.test(ua) || /opera/i.test(ua)) return 'opera';
  if (/samsungbrowser\//i.test(ua)) return 'samsung';
  if (/firefox|fxios/i.test(ua)) return 'firefox';
  if (/chrome|crios|chromium/i.test(ua)) return 'chrome';
  if (/safari/i.test(ua)) return 'safari';
  return 'unknown';
}

module.exports = { PAGE_LABELS, publicPageKey, clientEvent, countryCode, countryLabel, deviceCategory, platformName, browserName };
