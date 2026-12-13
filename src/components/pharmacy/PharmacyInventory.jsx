import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, FileText, Pill } from '@/components/icons/IconosPanel';
import { Input } from '@/components/ui/input';
import { loadPharmacyStock, getPublicMedicine } from '@/lib/catalogo';
import { availabilityByPharmacy, formatXAF } from '@/lib/stockStatus';
import { medicineSubtitle } from '@/lib/medicineSanitize';

const norm = (v) => (v || '').toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Medicamentos disponibles en una farmacia (solo para suscriptores). Sin unidades: solo disponible y precio.
export default function PharmacyInventory({ pharmacyId }) {
  const [rows, setRows] = useState(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const lots = await loadPharmacyStock(pharmacyId).catch(() => []);
      const avail = availabilityByPharmacy(lots);
      const meds = await Promise.all(avail.map(a => getPublicMedicine(a.medicine_id).catch(() => null)));
      if (cancelled) return;
      setRows(avail
        .map((a, i) => ({ a, m: meds[i] }))
        .filter(r => r.m)
        .sort((x, y) => x.m.name.localeCompare(y.m.name)));
    })();
    return () => { cancelled = true; };
  }, [pharmacyId]);

  const filtered = useMemo(() => {
    const q = norm(query.trim());
    if (!rows) return [];
    if (!q) return rows;
    return rows.filter(({ m }) => [m.name, m.generic_name, m.active_ingredient].some(v => norm(v).includes(q)));
  }, [rows, query]);

  if (rows === null) {
    return <div className="mt-4 space-y-2">{[0, 1, 2].map(i => <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />)}</div>;
  }

  return (
    <div className="mt-4">
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Buscar entre ${rows.length} medicamentos disponibles…`}
          className="h-12 pl-10"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
          {rows.length === 0 ? 'Esta farmacia no tiene medicamentos disponibles ahora mismo.' : `No tienen «${query.trim()}» disponible ahora mismo.`}
        </p>
      ) : (
        <ul className="mt-3 max-h-[28rem] divide-y divide-border overflow-y-auto rounded-lg border border-border">
          {filtered.map(({ a, m }) => (
            <li key={m.id}>
              <Link to={`/medicamento/${m.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
                  <Pill className="h-4 w-4 text-primary" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">{m.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{medicineSubtitle(m)}</span>
                </span>
                {m.requires_prescription && (
                  <span className="hidden shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200 sm:inline-flex">
                    <FileText className="h-3 w-3" /> Receta
                  </span>
                )}
                <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">{formatXAF(a.price)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}