import { Package, Clock } from 'lucide-react';

function timeAgo(iso) {
  if (!iso) return '—';
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'ahora';
  if (mins < 60) return `hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `hace ${hrs} h`;
  return `hace ${Math.floor(hrs / 24)} d`;
}

// Solo se muestra el medicamento que el visitante ha solicitado; nunca el inventario completo.
export default function RequestedMedicines({ requestedIds = [], stocks = [], medicines = {} }) {
  if (requestedIds.length === 0) return null;

  const ordered = [...stocks].sort(
    (a, b) => requestedIds.indexOf(a.medicine_id) - requestedIds.indexOf(b.medicine_id)
  );

  return (
    <section>
      <p className="eyebrow">Disponibilidad</p>
      <h2 className="font-display mt-2 text-lg font-medium tracking-[-0.01em] text-foreground lg:text-xl">
        {requestedIds.length > 1 ? 'Medicamentos solicitados' : 'Medicamento solicitado'}
      </h2>

      {ordered.length === 0 ? (
        <p className="mt-5 border-t border-border pt-5 text-sm text-muted-foreground">
          Esta farmacia no tiene registrado el medicamento que has solicitado.
        </p>
      ) : (
        <div className="mt-5 border-t border-border">
          {ordered.map(s => {
            const m = medicines[s.medicine_id];
            const available = s.quantity > 0;
            const detail = [m?.active_ingredient, m?.concentration].filter(Boolean).join(' · ');
            return (
              <div key={s.id} className="flex items-start justify-between gap-6 border-b border-border py-4">
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{m?.name || 'Medicamento'}</p>
                  {detail && <p className="mt-1 text-xs text-muted-foreground">{detail}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                    {m?.requires_prescription && (
                      <span className="rounded border border-amber-400/40 px-1.5 py-0.5 text-[10px] uppercase tracking-[0.12em] text-amber-400">
                        Receta
                      </span>
                    )}
                    {s.ubicacion_interna && (
                      <span className="text-[11px] text-muted-foreground">Ubicación: {s.ubicacion_interna}</span>
                    )}
                    {s.last_updated_by_pharmacy && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Clock className="h-3 w-3" /> Actualizado {timeAgo(s.last_updated_by_pharmacy)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-medium tabular-nums text-foreground">{Number(s.price).toLocaleString()} XAF</p>
                  <p className={`mt-1 inline-flex items-center gap-1 text-xs ${available ? 'text-primary' : 'text-destructive'}`}>
                    <Package className="h-3 w-3" /> {available ? `${s.quantity} en stock` : 'Agotado'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}