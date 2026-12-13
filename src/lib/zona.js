// Ciudad, barrio y consentimiento de ubicacion del visitante.
// Todo se guarda SOLO en el dispositivo: nunca se envia al servidor.
import { haversineKm } from '@/lib/geo';
import { leerCachePublica } from '@/lib/catalogCache';

export const CIUDADES = ['Malabo', 'Bata', 'Ebebiyín', 'Mongomo', 'Luba', 'Evinayong'];

// Centro aproximado de cada ciudad (para ordenar por cercania sin GPS).
const CENTROS = {
  Malabo: { lat: 3.75, lon: 8.7833 },
  Bata: { lat: 1.8639, lon: 9.7658 },
  'Ebebiyín': { lat: 2.15, lon: 11.3167 },
  Mongomo: { lat: 1.6333, lon: 11.3167 },
  Luba: { lat: 3.45, lon: 8.55 },
  Evinayong: { lat: 1.45, lon: 10.5667 },
};

export const BARRIOS = {
  Malabo: ['Centro', 'Ela Nguema', 'Los Ángeles', 'Caracolas', 'Semu', 'Banapá', 'Sampaka', 'Campo Yaoundé', 'Lampert', 'Paraíso', 'Malabo II', 'Buena Esperanza', 'Alcaide'],
  Bata: ['Centro', 'Ncolombong', 'Comandachina', 'Mondoasi', 'Ikunde', 'Asonga', 'Ntobo', 'Lia', 'Ekuku', 'Bome', 'Mbangan'],
  'Ebebiyín': ['Centro', 'Bidjap', 'Eyang', 'Nsomo', 'Kié-Osí'],
  Mongomo: ['Centro', 'Nsangayong', 'Bisún', 'Mengomé', 'Abumnsok'],
  Luba: ['Centro', 'Batete', 'Boniche', 'Sampaka', 'Musola'],
  Evinayong: ['Centro', 'Bicurga', 'Nsang', 'Evinayong Viejo'],
};

const ZONA_KEY = 'farmaguinea_zona';
const ONB_KEY = 'farmaguinea_onboarding';

export const ZONA_VACIA = { city: '', barrio: '', gps: false, lat: null, lon: null };

export function leerZona() {
  try {
    const z = JSON.parse(localStorage.getItem(ZONA_KEY) || 'null');
    if (z && typeof z.city === 'string') {
      return {
        city: z.city,
        barrio: z.barrio || '',
        gps: !!z.gps,
        lat: typeof z.lat === 'number' ? z.lat : null,
        lon: typeof z.lon === 'number' ? z.lon : null,
      };
    }
  } catch { /* modo privado */ }
  return { ...ZONA_VACIA };
}

export function guardarZona(z) {
  const valor = {
    city: z?.city || '',
    barrio: z?.barrio || '',
    gps: !!z?.gps,
    lat: typeof z?.lat === 'number' ? z.lat : null,
    lon: typeof z?.lon === 'number' ? z.lon : null,
  };
  try { localStorage.setItem(ZONA_KEY, JSON.stringify(valor)); } catch { /* modo privado */ }
  // Avisa a las pantallas abiertas (p. ej. la portada tras la bienvenida)
  try { window.dispatchEvent(new Event('fg:zona-cambiada')); } catch { /* sin ventana */ }
  return valor;
}

export function hayUbicacion(z) {
  return !!(z && (z.city || (z.gps && typeof z.lat === 'number')));
}

// "Bata · Ncolombong" para la barra superior
export function etiquetaZona(z) {
  if (!z) return '';
  if (z.city && z.barrio) return `${z.city} · ${z.barrio}`;
  if (z.city) return z.city;
  return z.gps ? 'Mi ubicación' : '';
}

export function barriosDe(ciudad) {
  return BARRIOS[ciudad] || [];
}

export function centroDe(ciudad) {
  return CENTROS[ciudad] || null;
}

export function ciudadMasCercana(lat, lon) {
  let mejor = null;
  Object.entries(CENTROS).forEach(([ciudad, c]) => {
    const d = haversineKm(lat, lon, c.lat, c.lon);
    if (!mejor || d < mejor.d) mejor = { ciudad, d };
  });
  return mejor ? mejor.ciudad : '';
}

// Ciudad y barrio a partir de las coordenadas: usa las farmacias ya guardadas
// en el dispositivo (dan barrio real); si no hay, la ciudad mas cercana.
export function detectarZona(lat, lon) {
  const cache = leerCachePublica();
  let mejor = null;
  (cache?.datos?.pharmacies || []).forEach((p) => {
    if (typeof p.latitude !== 'number' || typeof p.longitude !== 'number') return;
    const d = haversineKm(lat, lon, p.latitude, p.longitude);
    if (!mejor || d < mejor.d) mejor = { d, city: p.city || '', barrio: p.street || '' };
  });
  if (mejor && mejor.d < 25) {
    return { city: mejor.city || ciudadMasCercana(lat, lon), barrio: mejor.barrio || '' };
  }
  return { city: ciudadMasCercana(lat, lon), barrio: '' };
}

export function onboardingHecho() {
  try {
    return !!JSON.parse(localStorage.getItem(ONB_KEY) || 'null')?.done;
  } catch {
    return false;
  }
}

export function marcarOnboardingHecho() {
  try { localStorage.setItem(ONB_KEY, JSON.stringify({ done: true, at: Date.now() })); } catch { /* modo privado */ }
}

// Enlaces compartidos (WhatsApp) a un medicamento o una farmacia: sin onboarding.
export function esEnlaceDirecto(pathname) {
  const ruta = pathname || '';
  // /unete lo abre un farmacéutico desde WhatsApp: nunca la bienvenida de 3 pasos
  if (ruta === '/unete') return true;
  return /^\/(medicamento|pharmacy)\//.test(ruta);
}