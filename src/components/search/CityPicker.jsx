import { useState } from 'react';
import Icono from '@/components/icons/Icono';
import LocationSheet from '@/components/search/LocationSheet';
import { etiquetaZona } from '@/lib/zona';

// Ubicación elegida, siempre visible arriba: "Bata · Ncolombong"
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
        <Icono nombre="pin" size={18} className="shrink-0 text-primary" />
        <span className="truncate">{texto}</span>
        <Icono nombre="caret" size={16} className="shrink-0 text-muted-foreground" />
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