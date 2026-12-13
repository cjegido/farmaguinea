import Icono from '@/components/icons/Icono';
import { availabilityByPharmacy, formatXAF, timeAgo } from '@/lib/stockStatus';
import { medicineSubtitle } from '@/lib/medicineSanitize';

// Solo se muestra lo que el visitante ha preguntado; nunca el inventario completo.
// Los lotes caducados o sin unidades no cuentan como disponibles.
export default function RequestedMedicines({ requestedIds = [], stocks = [], medicines = {}, onRemove }) {
  if (requestedIds.length === 0) return null;

  const available = {};
  availabilityByPharmacy(stocks).forEach(a => { available[a.medicine_id] = a; });

  return (
    <ul className="mt-5 divide-y divide-border rounded-lg border border-border">
      {requestedIds.map(mid => {
        const m = medicines[mid];
        const a = available[mid];
        const detail = medicineSubtitle(m);
        return (
          <li key={mid} className="flex items-start gap-3 p-4">
            {a
              ? <Icono nombre="check-circle" size={22} className="mt-0.5 shrink-0 text-primary" />
              : <Icono nombre="x-circle" size={22} className="mt-0.5 shrink-0 text-destructive" />}
            <div className="min-w-0 flex-1">
              <p className="font-medium text-foreground">{m?.name || 'Medicamento'}</p>
              {detail && <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                {a
                  ? <span className="font-medium text-emerald-700">Disponible</span>
                  : <span className="font-medium text-red-600">No disponible ahora mismo</span>}
                {m?.requires_prescription && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-800 ring-1 ring-amber-200">
                    <Icono nombre="prescription" size={14} /> Requiere receta
                  </span>
                )}
                {a?.last_updated_by_pharmacy && (
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <Icono nombre="clock" size={14} /> Actualizado {timeAgo(a.last_updated_by_pharmacy)}
                  </span>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-start gap-2">
              {a && <p className="text-base font-semibold tabular-nums text-foreground">{formatXAF(a.price)}</p>}
              {onRemove && (
                <button
                  onClick={() => onRemove(mid)}
                  aria-label="Quitar"
                  className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Icono nombre="close" size={18} />
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}