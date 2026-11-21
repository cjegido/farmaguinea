import { useState } from 'react';
import { MapPin, ChevronDown } from 'lucide-react';
import LocationSheet from '@/components/search/LocationSheet';
import { etiquetaZona } from '@/lib/zona';

// Ubicación elegida, siempre visible arriba: "Bata · Ncolombong ▾" como texto.
export default function CityPicker({ ciudades, zona, onSelect, onUseMyLocation, gpsStatus }) {
  const [open, setOpen] = useState(false);
  const texto = etiquetaZona(zona) || 'Elige tu ciudad';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Cambiar ubicación, ahora ${texto}`}
        className="inline-flex h-11 max-w-[60%] items-center gap-1 text-[15px] font-medium text-foreground"
      >
        <MapPin className="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
        <span className="truncate">{texto}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
      <LocationSheet
        open={open}
        onOpenChange={setOpen}
        zona={zona}
        onSelect={onSelect}
        onUseMyLocation={onUseMyLocation}
        gpsStatus={gpsStatus}
        ciudades={ciudades}
      />
    </>
  );
}