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
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-teal-400" />
        <Input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder="Añadir medicamento a tu lista..."
          className="pl-11 pr-10 h-12 text-base rounded-2xl bg-card border-border"
        />
        {query && (
          <button onClick={() => { setQuery(''); setOpen(false); }} className="absolute right-3.5 top-1/2 -translate-y-1/2">
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        )}
      </div>
      {open && results.length > 0 && (
        <div className="absolute z-30 mt-2 w-full bg-popover border border-border rounded-2xl shadow-xl shadow-black/40 max-h-80 overflow-y-auto">
          {results.map(({ key, medicine: m, stats: st }) => {
            const hasStock = st && st.count > 0;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleAdd(m)}
                className="w-full text-left px-4 py-3 hover:bg-accent border-b border-border last:border-0 flex items-start gap-2"
              >
                <Plus className="h-4 w-4 text-teal-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{m.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {[m.active_ingredient, m.concentration].filter(Boolean).join(' · ')}
                  </p>
                  {hasStock ? (
                    <div className="flex items-center gap-3 mt-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] text-teal-400 font-medium">
                        <MapPin className="h-3 w-3" />
                        {st.count} de {totalPharmacies} farmacias
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {st.min === st.max
                          ? `${Number(st.min).toLocaleString()} XAF`
                          : `${Number(st.min).toLocaleString()} – ${Number(st.max).toLocaleString()} XAF`}
                      </span>
                    </div>
                  ) : (
                    <span className="text-[11px] text-red-400 mt-1.5 inline-block">No disponible ahora mismo</span>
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