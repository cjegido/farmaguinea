import { useEffect, useRef, useState } from 'react';
import { Search, Plus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { medicineSubtitle } from '@/lib/medicineSanitize';

const norm = (v) => (v || '').toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Buscador del catalogo para preguntar a una farmacia concreta por un medicamento.
export default function PharmacyMedicineLookup({ catalog = [], selectedIds = [], onAdd }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const q = norm(query.trim());
  const results = q
    ? catalog
        .filter(m => !selectedIds.includes(m.id))
        .filter(m => [m.name, m.generic_name, m.active_ingredient].some(v => norm(v).includes(q)))
        .slice(0, 6)
    : [];

  const pick = (m) => { onAdd(m.id); setQuery(''); setOpen(false); };

  return (
    <div ref={ref} className="relative">
      <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder="Nombre comercial o principio activo…"
        className="h-12 pl-10"
      />
      {open && results.length > 0 && (
        <div className="absolute z-30 mt-1.5 w-full overflow-hidden rounded-lg border border-border bg-popover shadow-lg">
          {results.map(m => (
            <button
              key={m.id}
              type="button"
              onClick={() => pick(m)}
              className="flex w-full items-center gap-3 border-b border-border px-4 py-2.5 text-left last:border-b-0 hover:bg-muted"
            >
              <Plus className="h-4 w-4 shrink-0 text-primary" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-foreground">{m.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {medicineSubtitle(m)}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
      {open && q && results.length === 0 && (
        <div className="absolute z-30 mt-1.5 w-full rounded-lg border border-border bg-popover px-4 py-3 text-sm text-muted-foreground shadow-lg">
          No encontramos «{query.trim()}» en el catálogo.
        </div>
      )}
    </div>
  );
}
