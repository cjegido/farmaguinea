import { useState, useEffect, useRef } from 'react';
import { Search, X, MapPin, Plus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { consolidateMedicines } from '@/lib/medicineDedupe';

export default function MedicineSearch({ medicines, stats = {}, totalPharmacies = 0, selectedIds = [], onAdd }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const q = query.trim().toLowerCase();
  const matches = q
    ? (medicines || []).filter(m =>
        m.name?.toLowerCase().includes(q) ||
        m.generic_name?.toLowerCase().includes(q) ||
        m.active_ingredient?.toLowerCase().includes(q)
      )
    : [];

  const results = consolidateMedicines(matches, stats, selectedIds).slice(0, 8);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleAdd = (m) => { onAdd(m); setQuery(''); setOpen(false); };

  return (
    <div ref={ref} className="relative w-full">
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder="Añadir medicamento a tu lista..."
          className="pl-10 pr-10 h-14 text-base rounded-lg border-border bg-background"
        />
        {query && (
          <button onClick={() => { setQuery(''); setOpen(false); }} className="absolute right-3.5 top-1/2 -translate-y-1/2">
            <X className="h-4 w-4 text-muted-foreground hover:text-foreground" />
          </button>
        )}
      </div>
      {open && results.length > 0 && (
        <div className="absolute z-30 mt-2 max-h-80 w-full overflow-y-auto rounded-lg border border-border bg-popover shadow-2xl shadow-black/60">
          {results.map(({ key, medicine: m, stats: st }) => {
            const hasStock = st && st.count > 0;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleAdd(m)}
                className="flex w-full items-start gap-3 border-b border-border px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-accent"
              >
                <Plus className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{m.name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {[m.active_ingredient, m.concentration].filter(Boolean).join(' · ')}
                  </p>
                  {hasStock ? (
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1 text-primary">
                        <MapPin className="h-3 w-3" />
                        {st.count} de {totalPharmacies} farmacias
                      </span>
                      <span className="tabular-nums">
                        {st.min === st.max
                          ? `${Number(st.min).toLocaleString()} XAF`
                          : `${Number(st.min).toLocaleString()} – ${Number(st.max).toLocaleString()} XAF`}
                      </span>
                    </p>
                  ) : (
                    <span className="mt-1.5 inline-block text-[11px] text-destructive">No disponible ahora mismo</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}