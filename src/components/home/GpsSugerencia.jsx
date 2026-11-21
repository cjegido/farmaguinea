import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { detectarZona } from '@/lib/zona';

const CLAVE = 'fg_gps_preguntado';

// Si el visitante aceptó el GPS, comprobamos su posición al abrir la app sin
// volver a pedir permiso: actualizamos en silencio y, si está en otra ciudad, preguntamos.
export default function GpsSugerencia({ zona, onCambiar }) {
  const [sugerida, setSugerida] = useState(null);
  const hecho = useRef(false);

  useEffect(() => {
    if (hecho.current) return undefined;
    if (!zona?.gps || typeof zona.lat !== 'number') return undefined;
    if (!('geolocation' in navigator)) return undefined;
    try { if (sessionStorage.getItem(CLAVE)) return undefined; } catch { /* modo privado */ }
    hecho.current = true;

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const detectada = detectarZona(latitude, longitude);
        if (!detectada.city) return;
        if (detectada.city === zona.city) {
          // Misma ciudad: solo refrescamos las coordenadas, sin molestar
          onCambiar({ ...detectada, gps: true, lat: latitude, lon: longitude });
        } else {
          setSugerida({ ...detectada, gps: true, lat: latitude, lon: longitude });
        }
      },
      () => {},
      { timeout: 8000, maximumAge: 600000 }
    );
    return undefined;
  }, [zona?.gps, zona?.lat, zona?.city, onCambiar]);

  const responder = (cambiar) => {
    try { sessionStorage.setItem(CLAVE, '1'); } catch { /* modo privado */ }
    if (cambiar && sugerida) onCambiar(sugerida);
    setSugerida(null);
  };

  if (!sugerida) return null;

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
      <MapPin className="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
      <p className="min-w-0 flex-1 text-[15px] text-foreground">¿Ahora estás en {sugerida.city}?</p>
      <button
        type="button"
        onClick={() => responder(true)}
        className="h-11 rounded-lg bg-primary px-3 text-[15px] font-semibold text-primary-foreground"
      >
        Sí, cambiar
      </button>
      <button
        type="button"
        onClick={() => responder(false)}
        className="h-11 rounded-lg border border-border px-3 text-[15px] font-medium text-foreground"
      >
        No
      </button>
    </div>
  );
}