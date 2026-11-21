import { useState } from 'react';
import { MapPin, ChevronDown } from 'lucide-react';
import LocationSheet from '@/components/search/LocationSheet';
import { etiquetaZona } from '@/lib/zona';

// Ubicación elegida, siempre visible arriba: "📍 Bata · Ncolombong ▾"
export default function CityPicker({ ciudades, zona, onSelect, onUseMyLocation, gpsStatus }) {
  const [open, setOpen] = useState(false);
  const texto = etiquetaZona(zona) || 'Elige tu ciudad';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Cambiar ubicación, ahora ${texto}`}
        className="inline-flex h-10 max-w-[70%] items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[13px] font-medium text-foreground"
      >
        <MapPin className="h-4 w-4 shrink-0 text-primary" />
        <span className="truncate">{texto}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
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