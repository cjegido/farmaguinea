import { useMemo } from 'react';
import { MapPin, LocateFixed } from 'lucide-react';

// Selector de zona: ciudad y barrio, con boton opcional para usar el GPS.
export default function WhereAreYou({ pharmacies = [], zona, onChange, onUseMyLocation, gpsStatus, gpsActive }) {
  const ciudades = useMemo(
    () => [...new Set((pharmacies || []).map((p) => p.city).filter(Boolean))].sort(),
    [pharmacies]
  );

  const barrios = useMemo(() => {
    if (!zona?.city) return [];
    return [...new Set(
      (pharmacies || []).filter((p) => p.city === zona.city).map((p) => p.street).filter(Boolean)
    )].sort();
  }, [pharmacies, zona?.city]);

  const selectClass = 'h-9 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

  return (
    <div className="rounded-lg border border-border bg-muted/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <MapPin className="h-3.5 w-3.5 text-primary" /> ¿Dónde estás?
        </p>
        {gpsActive ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
            <LocateFixed className="h-3.5 w-3.5" /> Usando tu ubicación
          </span>
        ) : onUseMyLocation && (
          <button
            type="button"
            onClick={onUseMyLocation}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            {gpsStatus === 'asking' ? 'Localizando…' : 'Usar mi ubicación'}
          </button>
        )}
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2">
        <select
          aria-label="Ciudad"
          className={selectClass}
          value={zona?.city || ''}
          onChange={(e) => onChange({ city: e.target.value, barrio: '' })}
        >
          <option value="">Ciudad</option>
          {ciudades.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        <select
          aria-label="Barrio"
          className={selectClass}
          value={zona?.barrio || ''}
          disabled={!zona?.city || barrios.length === 0}
          onChange={(e) => onChange({ city: zona?.city || '', barrio: e.target.value })}
        >
          <option value="">Barrio</option>
          {barrios.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
      </div>

      {gpsStatus === 'denied' && (
        <p className="mt-2 text-[11px] text-muted-foreground">
          No pudimos usar tu ubicación. Elige tu ciudad y barrio para ordenar por cercanía.
        </p>
      )}
    </div>
  );
}