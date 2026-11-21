import { useState } from 'react';
import Icono from '@/components/icons/Icono';
import LocationSheet from '@/components/search/LocationSheet';
import { leerZona, guardarZona, hayUbicacion, detectarZona } from '@/lib/zona';

// Barra amable cuando el visitante no ha elegido zona (p. ej. llega desde WhatsApp).
export default function LocationBar({ onChange }) {
  const [zona, setZona] = useState(leerZona);
  const [open, setOpen] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('idle');

  if (hayUbicacion(zona)) return null;

  const aplicar = (z) => {
    const guardada = guardarZona({ ...z, gps: false });
    setZona(guardada);
    onChange?.(guardada);
    setOpen(false);
  };

  const usarGps = () => {
    if (!('geolocation' in navigator)) { setGpsStatus('denied'); return; }
    setGpsStatus('asking');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const guardada = guardarZona({ ...detectarZona(latitude, longitude), gps: true, lat: latitude, lon: longitude });
        setZona(guardada);
        onChange?.(guardada);
        setGpsStatus('idle');
        setOpen(false);
      },
      () => setGpsStatus('denied'),
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  return (
    <>
      <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
        <Icono nombre="pin" size={18} className="shrink-0 text-primary" />
        <p className="min-w-0 flex-1 text-xs leading-snug text-foreground">
          Elige tu ciudad para ver farmacias cercanas
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="shrink-0 rounded-md border border-input px-2.5 py-1.5 text-xs font-semibold text-foreground"
        >
          Elegir
        </button>
      </div>
      <LocationSheet
        open={open}
        onOpenChange={setOpen}
        zona={zona}
        onSelect={aplicar}
        onUseMyLocation={usarGps}
        gpsStatus={gpsStatus}
      />
    </>
  );
}