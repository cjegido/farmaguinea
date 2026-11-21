import { useMemo } from 'react';
import { Pill, Plus, Check } from 'lucide-react';
import { consolidateMedicines } from '@/lib/medicineDedupe';
import { medicineSubtitle } from '@/lib/medicineSanitize';
import { timeAgo } from '@/lib/stockStatus';
import { normalizar } from '@/lib/catalogo';
import RecetaBadge from '@/components/search/RecetaBadge';

const xaf = (n) => Number(n || 0).toLocaleString('es-ES', { useGrouping: 'always' });

function rango(st) {
  if (!st || !st.count) return null;
  return st.min === st.max ? `${xaf(st.min)} XAF` : `${xaf(st.min)}–${xaf(st.max)} XAF`;
}

// Lista de los medicamentos de una categoria, con el mismo formato que el buscador.
export default function CategoryList({ medicines, stats = {}, ciudad = '', selectedIds = [], onAdd }) {
  const filas = useMemo(() => {
    const consolidadas = consolidateMedicines(medicines || [], stats, selectedIds);
    return consolidadas.sort((a, b) => {
      // Los que necesitan receta van despues de los de venta libre
      const recetaA = a.medicine.requires_prescription ? 1 : 0;
      const recetaB = b.medicine.requires_prescription ? 1 : 0;
      if (recetaA !== recetaB) return recetaA - recetaB;
      const stockA = stats[a.medicine.id]?.count > 0 ? 0 : 1;
      const stockB = stats[b.medicine.id]?.count > 0 ? 0 : 1;
      if (stockA !== stockB) return stockA - stockB;
      return normalizar(a.medicine.name).localeCompare(normalizar(b.medicine.name));
    });
  }, [medicines, stats, selectedIds]);

  if (!filas.length) return null;

  return (
    <ul className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {filas.map(({ key, medicine: m, stats: st }) => {
        const hasStock = st && st.count > 0;
        return (
          <li key={key} className="flex items-start gap-3 p-3.5">
            <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${hasStock ? 'bg-primary/10' : 'bg-muted'}`}>
              <Pill className={`h-4 w-4 ${hasStock ? 'text-primary' : 'text-muted-foreground'}`} />
            </span>

            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[15px] font-semibold leading-tight text-foreground">
                <span className="truncate">{m.name}</span>
                {m.requires_prescription && <RecetaBadge />}
              </p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {medicineSubtitle(m) || 'Sin datos adicionales'}
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[11px] text-muted-foreground">
                {hasStock ? (
                  <>
                    <span className="font-medium text-foreground">
                      {st.count} farmacia{st.count === 1 ? '' : 's'}{ciudad ? ` en ${ciudad}` : ''}
                    </span>
                    <span>· {rango(st)}</span>
                  </>
                ) : (
                  <span>Sin stock ahora</span>
                )}
                {st?.last && <span>· actualizado {timeAgo(st.last)}</span>}
              </p>
              <button
                type="button"
                onClick={() => onAdd(m)}
                className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/5 px-3 text-xs font-semibold text-primary"
              >
                {selectedIds.includes(m.id)
                  ? <><Check className="h-3.5 w-3.5" /> En mi lista</>
                  : <><Plus className="h-3.5 w-3.5" /> Añadir a mi lista</>}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}