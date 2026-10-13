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
    <div>
      <h2 className="font-semibold text-foreground mb-3">
        {requestedIds.length > 1 ? 'Medicamentos solicitados' : 'Medicamento solicitado'}
      </h2>
      {ordered.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          Esta farmacia no tiene registrado el medicamento que has solicitado.
        </p>
      ) : (
        <div className="space-y-2.5">
          {ordered.map(s => {
            const m = medicines[s.medicine_id];
            const available = s.quantity > 0;
            return (
              <div key={s.id} className="glow-card rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">{m?.name || 'Medicamento'}</p>
                    {m?.active_ingredient && <p className="text-xs text-muted-foreground">{m.active_ingredient} · {m.concentration}</p>}
                    {m?.requires_prescription && <span className="inline-block mt-1 text-[10px] bg-amber-500/15 text-amber-400 px-2 py-0.5 rounded-full">Receta</span>}
                    {s.ubicacion_interna && <p className="text-[11px] text-muted-foreground/70 mt-1">Ubicación: {s.ubicacion_interna}</p>}
                    {s.last_updated_by_pharmacy && (
                      <p className="text-[11px] text-muted-foreground/70 flex items-center gap-1 mt-1">
                        <Clock className="h-3 w-3" /> Actualizado {timeAgo(s.last_updated_by_pharmacy)}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-teal-300">{Number(s.price).toLocaleString()} XAF</p>
                    <p className={`text-xs flex items-center gap-1 justify-end ${available ? 'text-teal-400' : 'text-red-400'}`}>
                      <Package className="h-3 w-3" /> {available ? `${s.quantity} en stock` : 'Agotado'}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}