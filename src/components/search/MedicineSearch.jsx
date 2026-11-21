import { useState, useEffect, useRef, useMemo } from 'react';
import { Search, X, Plus, Pill } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { consolidateMedicines } from '@/lib/medicineDedupe';
import { medicineSubtitle } from '@/lib/medicineSanitize';

const norm = (v) => (v || '').toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function priceRange(st) {
  if (!st || !st.count) return null;
  return st.min === st.max
    ? `${Number(st.min).toLocaleString('es-ES', { useGrouping: 'always' })} XAF`
    : `${Number(st.min).toLocaleString('es-ES', { useGrouping: 'always' })}–${Number(st.max).toLocaleString('es-ES', { useGrouping: 'always' })} XAF`;
}

export default function MedicineSearch({ medicines, stats = {}, totalPharmacies = 0, selectedIds = [], onAdd }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const ref = useRef(null);

  const q = norm(query.trim());
  const results = useMemo(() => {
    if (!q) return [];
    const matches = (medicines || []).filter(m =>
      [m.name, m.generic_name, m.active_ingredient, ...(m.sinonimos || [])].some(v => norm(v).includes(q))
    );
    return consolidateMedicines(matches, stats, selectedIds).slice(0, 8);
  }, [q, medicines, stats, selectedIds]);

  // Sugerencias: los medicamentos disponibles en mas farmacias
  const popular = useMemo(() => (
    consolidateMedicines(medicines || [], stats, selectedIds)
      .filter(r => r.stats?.count > 0 && !selectedIds.includes(r.medicine.id))
      .sort((a, b) => b.stats.count - a.stats.count)
      .slice(0, 5)
  ), [medicines, stats, selectedIds]);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => { setActive(0); }, [q]);

  const handleAdd = (m) => { onAdd(m); setQuery(''); setOpen(false); };

  const onKeyDown = (e) => {
    if (!open || results.length === 0) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(i => Math.min(i + 1, results.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive(i => Math.max(i - 1, 0)); }
    if (e.key === 'Enter') { e.preventDefault(); handleAdd(results[active].medicine); }
    if (e.key === 'Escape') setOpen(false);
  };

  return (
    <div ref={ref} className="relative w-full">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-primary" />
        <Input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Ej.: paracetamol, amoxicilina…"
          aria-label="Buscar medicamento"
          className="h-16 rounded-xl border-2 border-input bg-background pl-12 pr-12 text-base shadow-sm focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25 lg:h-[4.5rem] lg:pl-14 lg:text-lg"
          role="combobox"
          aria-expanded={open && results.length > 0}
        />
        {query && (
          <button onClick={() => { setQuery(''); setOpen(false); }} aria-label="Borrar" className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded p-1 hover:bg-muted">
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        )}
      </div>

      {!query && popular.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Más disponibles:</span>
          {popular.map(({ key, medicine: m }) => (
            <button
              key={key}
              type="button"
              onClick={() => handleAdd(m)}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-emerald-50"
            >
              <Plus className="h-3 w-3 text-primary" /> {m.name}
            </button>
          ))}
        </div>
      )}

      {open && q && (
        <div className="absolute z-30 mt-2 max-h-96 w-full overflow-y-auto rounded-lg border border-border bg-popover shadow-xl shadow-slate-900/10">
          {results.length === 0 ? (
            <p className="px-4 py-4 text-sm text-muted-foreground">
              No encontramos «{query.trim()}». Prueba con el principio activo.
            </p>
          ) : (
            <>
              <p className="border-b border-border px-4 py-2 text-xs text-muted-foreground">
                {results.length} resultado{results.length === 1 ? '' : 's'} · pulsa para añadir a tu lista
              </p>
              {results.map(({ key, medicine: m, stats: st }, i) => {
                const hasStock = st && st.count > 0;
                const share = totalPharmacies ? Math.min(100, Math.round((st?.count || 0) / totalPharmacies * 100)) : 0;
                return (
                  <button
                    key={key}
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={() => handleAdd(m)}
                    className={`flex w-full items-center gap-3 border-b border-border px-4 py-3 text-left last:border-b-0 ${i === active ? 'bg-muted' : ''}`}
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${hasStock ? 'bg-primary/10' : 'bg-muted'}`}>
                      <Pill className={`h-4 w-4 ${hasStock ? 'text-primary' : 'text-muted-foreground'}`} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">{m.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {medicineSubtitle(m) || 'Sin datos adicionales'}
                      </span>
                      {hasStock && (
                        <span className="mt-1.5 flex items-center gap-2">
                          <span className="h-1 w-16 overflow-hidden rounded-full bg-muted">
                            <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.max(share, 8)}%` }} />
                          </span>
                          <span className="text-[11px] text-muted-foreground">{st.count} de {totalPharmacies} farmacias</span>
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-right">
                      {hasStock ? (
                        <span className="block text-sm font-semibold tabular-nums text-foreground">{priceRange(st)}</span>
                      ) : (
                        <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700 ring-1 ring-red-200">Sin stock</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
}