import { X, MapPin } from 'lucide-react';

export default function MedicineChips({ selectedMeds, stats = {}, totalPharmacies = 0, onRemove, onOpen }) {
  if (!selectedMeds || selectedMeds.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {selectedMeds.map(m => {
        const st = stats[m.id];
        return (
          <div key={m.id} className="inline-flex items-center gap-2 bg-teal-500/10 border border-teal-400/30 rounded-full pl-3 pr-1.5 py-1">
            <button
              onClick={() => onOpen?.(m.id)}
              className="leading-tight text-left hover:opacity-80"
            >
              <p className="text-sm font-medium text-foreground">{m.name}</p>
              {st && st.count > 0 && (
                <p className="text-[10px] text-teal-400 flex items-center gap-0.5">
                  <MapPin className="h-2.5 w-2.5" />
                  {st.count} de {totalPharmacies} · {st.min === st.max ? `${Number(st.min).toLocaleString()}` : `${Number(st.min).toLocaleString()}–${Number(st.max).toLocaleString()}`} XAF
                </p>
              )}
            </button>
            <button onClick={() => onRemove(m.id)} className="rounded-full p-0.5 hover:bg-teal-400/20">
              <X className="h-3.5 w-3.5 text-teal-300" />
            </button>
          </div>
        );
      })}
    </div>
  );
}