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

module.exports = { PAGE_LABELS, publicPageKey, clientEvent, countryCode, countryLabel };
