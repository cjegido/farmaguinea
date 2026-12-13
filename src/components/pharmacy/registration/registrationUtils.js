export const CITIES = [
  { name: 'Malabo', lat: 3.75, lon: 8.78 },
  { name: 'Bata', lat: 1.87, lon: 9.77 },
  { name: 'Ebebiyín', lat: 2.15, lon: 11.32 },
  { name: 'Mongomo', lat: 1.63, lon: 11.32 },
  { name: 'Luba', lat: 3.47, lon: 8.55 },
  { name: 'Evinayong', lat: 1.45, lon: 10.55 },
  { name: 'Annobón', lat: -1.41, lon: 5.63 },
];

export const CITY_NAMES = [...CITIES.map(c => c.name), 'Otra'];

export const cityCoords = (name) => CITIES.find(c => c.name === name) || null;

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((value || '').trim());

export const phoneDigits = (value) => (value || '').replace(/\D/g, '');

export const isPhone = (value) => {
  const digits = phoneDigits(value);
  return digits.length >= 7 && digits.length <= 15;
};

// Numero local sin el prefijo del pais, para mostrarlo junto al "+240" fijo
export function localPhone(value) {
  const digits = phoneDigits(value);
  if (digits.startsWith('240')) return digits.slice(3);
  return digits;
}

// Guarda siempre el numero con prefijo internacional de Guinea Ecuatorial.
export function normalizePhone(value) {
  const raw = (value || '').trim();
  if (!raw) return '';
  const digits = phoneDigits(raw);
  if (!digits) return '';
  if (raw.startsWith('+')) return `+${digits}`;
  if (digits.startsWith('240')) return `+${digits}`;
  return `+240${digits}`;
}

export const normalizeName = (value) => (value || '')
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]/g, '');

export function nearestCity(lat, lon) {
  let best = null;
  let bestDistance = Infinity;
  for (const city of CITIES) {
    const distance = (city.lat - lat) ** 2 + (city.lon - lon) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = city;
    }
  }
  return best?.name || null;
}