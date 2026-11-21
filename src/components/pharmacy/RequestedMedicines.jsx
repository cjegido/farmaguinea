import { X } from 'lucide-react';
import { availabilityByPharmacy, formatXAF, timeAgo } from '@/lib/stockStatus';
import { medicineSubtitle } from '@/lib/medicineSanitize';
import RecetaBadge from '@/components/search/RecetaBadge';

// Solo se muestra lo que el visitante ha preguntado; nunca el inventario completo.
// Los lotes caducados o sin unidades no cuentan como disponibles.
export default function RequestedMedicines({ requestedIds = [], stocks = [], medicines = {}, onRemove }) {
  if (requestedIds.length === 0) return null;

  const available = {};
  availabilityByPharmacy(stocks).forEach(a => { available[a.medicine_id] = a; });

  return (
    <ul className="mt-2">
      {requestedIds.map(mid => {
        const m = medicines[mid];
        const a = available[mid];
        const detail = medicineSubtitle(m);
        return (
          <li key={mid} className="fila items-start">
            <div className="min-w-0 flex-1">
              <p className="text-[17px] font-semibold leading-tight text-foreground">{m?.name || 'Medicamento'}</p>
              {detail && <p className="mt-0.5 text-[15px] text-muted-foreground">{detail}</p>}
              <p className={`mt-1 flex items-center gap-1.5 text-[13px] ${a ? 'text-primary' : 'text-muted-foreground'}`}>
                <span className="punto" aria-hidden="true" />
                {a ? 'Disponible' : 'No disponible ahora mismo'}
                {a?.last_updated_by_pharmacy && (
                  <span className="text-muted-foreground">· actualizado {timeAgo(a.last_updated_by_pharmacy)}</span>
                )}
              </p>
              {m?.requires_prescription && <p className="mt-1"><RecetaBadge /></p>}
            </div>

            <div className="flex shrink-0 items-start gap-1">
              {a && <p className="num pt-0.5 text-[17px] font-semibold text-foreground">{formatXAF(a.price)}</p>}
              {onRemove && (
                <button
                  onClick={() => onRemove(mid)}
                  aria-label="Quitar"
                  className="rounded-md p-2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}