import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Clock, MoonStar } from '@/components/icons/IconosPanel';
import ScheduleEditor from '@/components/pharmacy/ScheduleEditor';
import DutyShiftsEditor from '@/components/pharmacy/DutyShiftsEditor';
import { malaboNow } from '@/lib/openingHours';

export default function ScheduleStep({ form, schedule, duties, onChange, onSchedule, onDuties }) {
  const onDuty = duties.length > 0;

  const toggleDuty = (value) => {
    onDuties(value ? [{ start: malaboNow().isoDate, end: malaboNow().isoDate, note: '' }] : []);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-border px-3 py-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Label className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" /> Abierta 24 horas
            </Label>
            <p className="mt-0.5 text-xs text-muted-foreground">Todos los días, a cualquier hora.</p>
          </div>
          <Switch checked={!!form.is_24h} onCheckedChange={(v) => onChange('is_24h', v)} />
        </div>
      </div>

      {!form.is_24h && (
        <div>
          <p className="mb-2 text-sm font-semibold text-foreground">Horario por día</p>
          <ScheduleEditor value={schedule} onChange={onSchedule} />
        </div>
      )}

      <div className="rounded-lg border border-border px-3 py-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Label className="flex items-center gap-1.5">
              <MoonStar className="h-3.5 w-3.5 text-primary" /> Farmacia de guardia
            </Label>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Durante esas fechas apareces como abierta 24 h.
            </p>
          </div>
          <Switch checked={onDuty} onCheckedChange={toggleDuty} />
        </div>
      </div>

      {onDuty && (
        <div>
          <p className="mb-2 text-sm font-semibold text-foreground">Fechas de guardia</p>
          <DutyShiftsEditor value={duties} onChange={onDuties} />
        </div>
      )}
    </div>
  );
}