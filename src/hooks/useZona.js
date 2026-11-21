import { useMemo, useState } from 'react';

// Ubicacion del visitante sin obligarle a compartir el GPS: ciudad + barrio (se recuerdan), o boton opcional.
const KEY = 'farmaguinea_zona';

function leerZona() {
  try {
    const z = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (z && typeof z.city === 'string') return { city: z.city, barrio: z.barrio || '' };
  } catch { /* modo privado */ }
  return { city: '', barrio: '' };
}

export function useZona(pharmacies) {
  const [gps, setGps] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('idle'); // idle | asking | denied
  const [zona, setZonaState] = useState(leerZona);

  // Punto medio de las farmacias de esa ciudad/barrio: sirve para ordenar por cercania.
  const zonaLocation = useMemo(() => {
    if (!zona.city) return null;
    const lista = (pharmacies || []).filter(
      (p) => p.city === zona.city
        && (!zona.barrio || p.street === zona.barrio)
        && typeof p.latitude === 'number'
        && typeof p.longitude === 'number'
    );
    if (!lista.length) return null;
    const lat = lista.reduce((s, p) => s + p.latitude, 0) / lista.length;
    const lon = lista.reduce((s, p) => s + p.longitude, 0) / lista.length;
    return { lat, lon };
  }, [pharmacies, zona]);

  const location = gps || zonaLocation;
  const source = gps ? 'gps' : zonaLocation ? 'zona' : null;

  const guardarZona = (z) => {
    setZonaState(z);
    try { localStorage.setItem(KEY, JSON.stringify(z)); } catch { /* modo privado */ }
  };

  const setZona = (z) => {
    setGps(null);
    guardarZona(z);
  };

  const useMyLocation = () => {
    if (!('geolocation' in navigator)) {
      setGpsStatus('denied');
      return;
    }
    setGpsStatus('asking');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setGpsStatus('idle');
        guardarZona({ city: '', barrio: '' });
      },
      () => setGpsStatus('denied'),
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  return { zona, setZona, location, source, gpsStatus, useMyLocation };
}