import { X } from 'lucide-react';
import RecetaBadge from '@/components/search/RecetaBadge';

export default function MedicineChips({ selectedMeds, stats = {}, totalPharmacies = 0, onRemove, onOpen }) {
  if (!selectedMeds || selectedMeds.length === 0) return null;
  return (
    <div className="mt-4">
      <p className="rotulo mb-2">Tu lista ({selectedMeds.length})</p>
      <div className="flex flex-wrap gap-2">
        {selectedMeds.map(m => {
          const st = stats[m.id];
          const ok = st && st.count > 0;
          return (
            <div key={m.id} className="inline-flex items-center gap-2 rounded-lg border border-border bg-card py-2 pl-3 pr-1">
              <button onClick={() => onOpen?.(m.id)} className="text-left leading-tight">
                <span className="block text-[15px] font-semibold text-foreground">{m.name}</span>
                <span className={`mt-1 flex items-center gap-1.5 text-[13px] ${ok ? 'text-primary' : 'text-muted-foreground'}`}>
                  <span className="punto" aria-hidden="true" />
                  {ok ? `${st.count} de ${totalPharmacies} farmacias` : 'Sin stock ahora'}
                </span>
                {m.requires_prescription && <span className="mt-1 block"><RecetaBadge /></span>}
              </button>
              <button
                onClick={() => onRemove(m.id)}
                aria-label={`Quitar ${m.name}`}
                className="rounded-md p-2 text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}