import Icono from '@/components/icons/Icono';

export default function MedicineChips({ selectedMeds, stats = {}, totalPharmacies = 0, onRemove, onOpen }) {
  if (!selectedMeds || selectedMeds.length === 0) return null;
  return (
    <div className="mt-4">
      <p className="mb-2 text-xs font-medium text-muted-foreground">Tu lista ({selectedMeds.length})</p>
      <div className="flex flex-wrap gap-2">
        {selectedMeds.map(m => {
          const st = stats[m.id];
          const ok = st && st.count > 0;
          return (
            <div key={m.id} className="inline-flex items-center gap-2 rounded-lg border border-border bg-background py-1.5 pl-2 pr-1 shadow-sm">
              <span className={`flex h-7 w-7 items-center justify-center rounded-md ${ok ? 'bg-primary/10' : 'bg-red-50'}`}>
                <Icono nombre="pill" size={16} className={ok ? 'text-primary' : 'text-destructive'} />
              </span>
              <button onClick={() => onOpen?.(m.id)} className="text-left leading-tight">
                <span className="block text-sm font-medium text-foreground">{m.name}</span>
                <span className={`mt-0.5 block text-[11px] tabular-nums ${ok ? 'text-muted-foreground' : 'text-red-600'}`}>
                  {ok ? `${st.count} de ${totalPharmacies} farmacias` : 'Sin stock ahora'}
                </span>
                {m.requires_prescription && (
                  <span className="mt-0.5 block text-[10px] font-semibold text-amber-700">Requiere receta</span>
                )}
              </button>
              <button
                onClick={() => onRemove(m.id)}
                aria-label={`Quitar ${m.name}`}
                className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Icono nombre="close" size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}