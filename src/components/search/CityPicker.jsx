import { useState } from 'react';
import { MapPin, ChevronDown, LocateFixed, Check } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

// Cambio de ciudad en un toque, siempre visible arriba del buscador.
export default function CityPicker({ ciudades = [], ciudad, onChange, onUseMyLocation, gpsActive }) {
  const [open, setOpen] = useState(false);

  const elegir = (c) => {
    onChange(c);
    setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="inline-flex h-10 max-w-[60%] items-center gap-1.5 rounded-full border border-border bg-background px-3 text-[13px] font-medium text-foreground"
        >
          <MapPin className="h-4 w-4 shrink-0 text-primary" />
          <span className="truncate">{ciudad || 'Toda Guinea'}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        </button>
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[70vh] overflow-y-auto rounded-t-2xl pb-8">
        <SheetHeader>
          <SheetTitle>¿En qué ciudad estás?</SheetTitle>
        </SheetHeader>
        <div className="mt-2 space-y-1">
          <button
            type="button"
            onClick={() => elegir('')}
            className="flex h-12 w-full items-center justify-between rounded-lg px-3 text-left text-base text-foreground hover:bg-muted"
          >
            Toda Guinea {!ciudad && <Check className="h-4 w-4 text-primary" />}
          </button>
          {ciudades.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => elegir(c)}
              className="flex h-12 w-full items-center justify-between rounded-lg px-3 text-left text-base text-foreground hover:bg-muted"
            >
              {c} {ciudad === c && <Check className="h-4 w-4 text-primary" />}
            </button>
          ))}
        </div>

        {onUseMyLocation && (
          <button
            type="button"
            onClick={() => { onUseMyLocation(); setOpen(false); }}
            className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-input text-sm font-medium text-foreground"
          >
            <LocateFixed className="h-4 w-4 text-primary" />
            {gpsActive ? 'Usando tu ubicación' : 'Usar mi ubicación'}
          </button>
        )}
      </SheetContent>
    </Sheet>
  );
}