import { useMemo, useState } from 'react';

// Ubicacion del visitante sin obligarle a compartir el GPS: ciudad + barrio, o boton opcional.
export function useZona(pharmacies) {
  const [gps, setGps] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('idle'); // idle | asking | denied
  const [zona, setZonaState] = useState({ city: '', barrio: '' });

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

  const setZona = (z) => {
    setGps(null);
    setZonaState(z);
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
        setZonaState({ city: '', barrio: '' });
      },
      () => setGpsStatus('denied'),
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  return { zona, setZona, location, source, gpsStatus, useMyLocation };
}