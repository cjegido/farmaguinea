import { Plus, X, Copy } from '@/components/icons/IconosPanel';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { DAYS } from '@/lib/openingHours';

// Editor del horario semanal: por dia, abierto/cerrado y hasta dos tramos (p. ej. cierre a mediodia)
export default function ScheduleEditor({ value, onChange }) {
  const set = (dayKey, slots) => onChange({ ...value, [dayKey]: slots });

  const toggleDay = (dayKey, open) => set(dayKey, open ? [{ open: '08:00', close: '20:00' }] : []);
  const updateSlot = (dayKey, i, field, v) =>
    set(dayKey, value[dayKey].map((s, j) => (j === i ? { ...s, [field]: v } : s)));
  const addSlot = (dayKey) => set(dayKey, [...value[dayKey], { open: '16:00', close: '20:00' }]);
  const removeSlot = (dayKey, i) => set(dayKey, value[dayKey].filter((_, j) => j !== i));

  // Copiar el horario del lunes al resto de dias laborables
  const copyMonday = () => {
    const mon = value.mon || [];
    onChange({ ...value, tue: mon, wed: mon, thu: mon, fri: mon });
  };

  return (
    <div className="rounded-lg border border-border">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <p className="text-xs text-muted-foreground">Hora de Malabo</p>
        <button type="button" onClick={copyMonday} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
          <Copy className="h-3 w-3" /> Copiar lunes a L-V
        </button>
      </div>
      <ul className="divide-y divide-border">
        {DAYS.map(d => {
          const slots = value[d.key] || [];
          const open = slots.length > 0;
          return (
            <li key={d.key} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
              <div className="flex w-32 items-center gap-2">
                <Switch checked={open} onCheckedChange={(v) => toggleDay(d.key, v)} aria-label={`${d.label} abierto`} />
                <span className="text-sm font-medium text-foreground">{d.label}</span>
              </div>
              {!open ? (
                <span className="text-sm text-muted-foreground">Cerrado</span>
              ) : (
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  {slots.map((s, i) => (
                    <div key={i} className="flex items-center gap-1">
                      <Input type="time" value={s.open} onChange={(e) => updateSlot(d.key, i, 'open', e.target.value)} className="h-8 w-[6.5rem]" />
                      <span className="text-muted-foreground">–</span>
                      <Input type="time" value={s.close} onChange={(e) => updateSlot(d.key, i, 'close', e.target.value)} className="h-8 w-[6.5rem]" />
                      {slots.length > 1 && (
                        <button type="button" onClick={() => removeSlot(d.key, i)} aria-label="Quitar tramo" className="rounded p-1 text-muted-foreground hover:bg-muted">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  {slots.length < 2 && (
                    <button type="button" onClick={() => addSlot(d.key)} className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                      <Plus className="h-3 w-3" /> Tramo de tarde
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}