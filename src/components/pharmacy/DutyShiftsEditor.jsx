import { Plus, Trash2 } from '@/components/icons/IconosPanel';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { malaboNow } from '@/lib/openingHours';

// Turnos de guardia: durante esas fechas la farmacia figura como abierta 24 h
export default function DutyShiftsEditor({ value = [], onChange }) {
  const today = malaboNow().isoDate;
  const update = (i, field, v) => onChange(value.map((s, j) => (j === i ? { ...s, [field]: v } : s)));
  const remove = (i) => onChange(value.filter((_, j) => j !== i));
  const add = () => onChange([...value, { start: today, end: today, note: '' }]);

  return (
    <div className="space-y-2">
      {value.length === 0 && (
        <p className="rounded-lg border border-dashed border-border px-3 py-3 text-sm text-muted-foreground">
          No hay guardias programadas.
        </p>
      )}
      {value.map((s, i) => {
        const past = (s.end || s.start) < today;
        return (
          <div key={i} className={`grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-[1fr_1fr_1.4fr_auto] sm:items-end ${past ? 'opacity-60' : ''}`}>
            <label className="text-xs text-muted-foreground">
              Desde
              <Input type="date" value={s.start} onChange={(e) => update(i, 'start', e.target.value)} className="mt-1 h-9" />
            </label>
            <label className="text-xs text-muted-foreground">
              Hasta
              <Input type="date" value={s.end || ''} min={s.start} onChange={(e) => update(i, 'end', e.target.value)} className="mt-1 h-9" />
            </label>
            <label className="text-xs text-muted-foreground">
              Nota (opcional)
              <Input value={s.note || ''} onChange={(e) => update(i, 'note', e.target.value)} placeholder="Ej: guardia de fin de semana" className="mt-1 h-9" />
            </label>
            <button type="button" onClick={() => remove(i)} aria-label="Quitar guardia" className="justify-self-end rounded-md p-2 text-muted-foreground hover:bg-red-50 hover:text-red-600">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        );
      })}
      <Button type="button" variant="outline" size="sm" onClick={add}>
        <Plus className="h-4 w-4" /> Añadir guardia
      </Button>
    </div>
  );
}