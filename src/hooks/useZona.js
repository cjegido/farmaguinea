import { useEffect, useMemo, useState } from 'react';
import { leerZona, guardarZona, centroDe, detectarZona } from '@/lib/zona';

// Ubicacion del visitante sin pedir el GPS: ciudad + barrio (se recuerdan) o,
// solo si el visitante lo pulsa, su posicion real.
export function useZona(pharmacies) {
  const [zona, setZonaState] = useState(leerZona);
  const [gpsStatus, setGpsStatus] = useState('idle'); // idle | asking | denied

  // La zona puede cambiar desde otra pantalla (bienvenida, barra de ubicacion)
  useEffect(() => {
    const recargar = () => setZonaState(leerZona());
    window.addEventListener('fg:zona-cambiada', recargar);
    return () => window.removeEventListener('fg:zona-cambiada', recargar);
  }, []);

  // Punto de referencia de la zona: centro de las farmacias de esa ciudad/barrio.
  const zonaLocation = useMemo(() => {
    if (!zona.city) return null;
    const enCiudad = (pharmacies || []).filter(
      (p) => p.city === zona.city && typeof p.latitude === 'number' && typeof p.longitude === 'number'
    );
    const enBarrio = zona.barrio ? enCiudad.filter((p) => p.street === zona.barrio) : [];
    const lista = enBarrio.length ? enBarrio : enCiudad;
    if (!lista.length) return centroDe(zona.city);
    return {
      lat: lista.reduce((s, p) => s + p.latitude, 0) / lista.length,
      lon: lista.reduce((s, p) => s + p.longitude, 0) / lista.length,
    };
  }, [pharmacies, zona.city, zona.barrio]);

  const gpsPoint = zona.gps && typeof zona.lat === 'number' ? { lat: zona.lat, lon: zona.lon } : null;
  const location = gpsPoint || zonaLocation;
  const source = gpsPoint ? 'gps' : zonaLocation ? 'zona' : null;

  const aplicar = (z) => {
    const valor = guardarZona(z);
    setZonaState(valor);
    return valor;
  };

  const setZona = (z) => aplicar({
    city: z?.city || '',
    barrio: z?.barrio || '',
    gps: !!z?.gps,
    lat: z?.lat,
    lon: z?.lon,
  });

  const setBarrio = (barrio) => aplicar({ ...zona, barrio: barrio || '' });

  const setZonaGps = (lat, lon, city = '', barrio = '') =>
    aplicar({ city, barrio, gps: true, lat, lon });

  const useMyLocation = () => {
    if (!('geolocation' in navigator)) {
      setGpsStatus('denied');
      return;
    }
    setGpsStatus('asking');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const detectada = detectarZona(latitude, longitude);
        aplicar({ ...detectada, gps: true, lat: latitude, lon: longitude });
        setGpsStatus('idle');
      },
      () => setGpsStatus('denied'),
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  return { zona, setZona, setBarrio, setZonaGps, location, source, gpsStatus, useMyLocation };
}