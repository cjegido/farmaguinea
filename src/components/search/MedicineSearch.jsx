import { useState, useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';

export default function MedicineSearch({ medicines, onSelect }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const q = query.trim().toLowerCase();
  const results = q
    ? (medicines || []).filter(m =>
        m.name?.toLowerCase().includes(q) ||
        m.generic_name?.toLowerCase().includes(q) ||
        m.active_ingredient?.toLowerCase().includes(q)
      ).slice(0, 8)
    : [];

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative w-full">
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-teal-400" />
        <Input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder="Buscar medicamento..."
          className="pl-11 pr-10 h-12 text-base rounded-2xl bg-card border-border"
        />
        {query && (
          <button onClick={() => { setQuery(''); setOpen(false); }} className="absolute right-3.5 top-1/2 -translate-y-1/2">
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        )}
      </div>
      {open && results.length > 0 && (
        <div className="absolute z-30 mt-2 w-full bg-popover border border-border rounded-2xl shadow-xl shadow-black/40 max-h-72 overflow-y-auto">
          {results.map(m => (
            <button
              key={m.id}
              type="button"
              onClick={() => { onSelect(m); setQuery(m.name); setOpen(false); }}
              className="w-full text-left px-4 py-3 hover:bg-accent border-b border-border last:border-0"
            >
              <p className="font-medium text-foreground">{m.name}</p>
              <p className="text-xs text-muted-foreground">
                {[m.active_ingredient, m.concentration].filter(Boolean).join(' · ')}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}