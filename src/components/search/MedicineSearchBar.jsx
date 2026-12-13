import { useState, useEffect, useRef } from 'react';
import Icono from '@/components/icons/Icono';
import { Input } from '@/components/ui/input';

export default function MedicineSearchBar({ medicines, onSelect }) {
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
        <Icono nombre="search" size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder="Buscar medicamento..."
          className="pl-10 pr-10 h-12 text-base rounded-xl"
        />
        {query && (
          <button onClick={() => { setQuery(''); setOpen(false); }} className="absolute right-3 top-1/2 -translate-y-1/2">
            <Icono nombre="close" size={20} className="text-muted-foreground" />
          </button>
        )}
      </div>
      {open && results.length > 0 && (
        <div className="absolute z-30 mt-1 w-full bg-white rounded-xl border border-slate-200 shadow-lg max-h-72 overflow-y-auto">
          {results.map(m => (
            <button
              key={m.id}
              type="button"
              onClick={() => { onSelect(m); setQuery(m.name); setOpen(false); }}
              className="w-full text-left px-4 py-3 hover:bg-emerald-50 border-b border-slate-100 last:border-0"
            >
              <p className="font-medium text-slate-800">{m.name}</p>
              <p className="text-xs text-slate-500">
                {[m.active_ingredient, m.concentration].filter(Boolean).join(' · ')}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}