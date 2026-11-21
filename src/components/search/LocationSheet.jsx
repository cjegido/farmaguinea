import { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import UbicacionSelector from '@/components/onboarding/UbicacionSelector';
import { CIUDADES } from '@/lib/zona';

// Hoja para cambiar ciudad y barrio en cualquier momento.
export default function LocationSheet({ open, onOpenChange, zona, onSelect, onUseMyLocation, gpsStatus, ciudades = CIUDADES }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[88vh] overflow-y-auto rounded-t-2xl pb-6">
        <SheetHeader>
          <SheetTitle>¿Dónde estás?</SheetTitle>
        </SheetHeader>
        <div className="mt-3">
          <UbicacionSelector
            zona={zona}
            onSelect={onSelect}
            onUseMyLocation={onUseMyLocation}
            gpsStatus={gpsStatus}
            ciudades={ciudades}
          />
        </div>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="mt-4 h-12 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
        >
          Listo
        </button>
      </SheetContent>
    </Sheet>
  );
}