import { X } from 'lucide-react';

export default function MedicineChips({ selectedMeds, stats = {}, totalPharmacies = 0, onRemove, onOpen }) {
  if (!selectedMeds || selectedMeds.length === 0) return null;
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {selectedMeds.map(m => {
        const st = stats[m.id];
        return (
          <div key={m.id} className="inline-flex items-center gap-2 rounded-lg border border-border bg-background pl-3 pr-1 py-1">
            <button
              onClick={() => onOpen?.(m.id)}
              className="text-left leading-tight"
            >
              <span className="block text-sm font-medium text-foreground">{m.name}</span>
              {st && st.count > 0 && (
                <span className="mt-0.5 block text-[10px] tabular-nums text-muted-foreground">
                  {st.count} de {totalPharmacies} · {st.min === st.max ? `${Number(st.min).toLocaleString()}` : `${Number(st.min).toLocaleString()}–${Number(st.max).toLocaleString()}`} XAF
                </span>
              )}
            </button>
            <button
              onClick={() => onRemove(m.id)}
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}