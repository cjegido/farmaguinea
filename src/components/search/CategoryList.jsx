import { useMemo } from 'react';
import { Plus, Check } from 'lucide-react';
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
    <ul className="mt-2">
      {filas.map(({ key, medicine: m, stats: st }) => {
        const hasStock = st && st.count > 0;
        return (
          <li key={key} className="fila items-start">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[17px] font-semibold leading-tight text-foreground">
                <span className="truncate">{m.name}</span>
              </p>
              <p className="mt-0.5 truncate text-[15px] text-muted-foreground">
                {medicineSubtitle(m) || 'Sin datos adicionales'}
              </p>
              {m.requires_prescription && <p className="mt-1"><RecetaBadge /></p>}
              <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[13px]">
                <span className={`inline-flex items-center gap-1.5 ${hasStock ? 'text-primary' : 'text-muted-foreground'}`}>
                  <span className="punto" aria-hidden="true" />
                  {hasStock ? `Disponible en ${st.count} farmacia${st.count === 1 ? '' : 's'}${ciudad ? ` de ${ciudad}` : ''}` : 'Sin stock ahora'}
                </span>
                {st?.last && <span className="text-muted-foreground">· actualizado {timeAgo(st.last)}</span>}
              </p>
              <button
                type="button"
                onClick={() => onAdd(m)}
                className="mt-2 inline-flex h-11 items-center gap-1.5 rounded-lg border border-border px-3 text-[13px] font-medium text-foreground"
              >
                {selectedIds.includes(m.id)
                  ? <><Check className="h-3.5 w-3.5" /> En mi lista</>
                  : <><Plus className="h-4 w-4" strokeWidth={1.75} /> Añadir a mi lista</>}
              </button>
            </div>
            <span className="num shrink-0 pt-1 text-right text-[15px] font-semibold text-foreground">
              {hasStock ? rango(st) : ''}
            </span>
          </li>
        );
      })}
    </ul>
  );
}