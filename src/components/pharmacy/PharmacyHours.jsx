import Icono from '@/components/icons/Icono';
import OpenStatusBadge from '@/components/pharmacy/OpenStatusBadge';
import { DAYS, effectiveSchedule, malaboNow, upcomingDuties, currentDuty, formatDutyRange } from '@/lib/openingHours';

// Horario semanal con el dia de hoy resaltado y las proximas guardias
export default function PharmacyHours({ pharmacy }) {
  const schedule = effectiveSchedule(pharmacy);
  const today = malaboNow().dayKey;
  const duties = upcomingDuties(pharmacy);
  const dutyNow = currentDuty(pharmacy);

  return (
    <div className="surface overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Icono nombre="clock" size={18} className="text-primary" /> Horario
        </p>
        <OpenStatusBadge pharmacy={pharmacy} showDetail={false} size="sm" />
      </div>

      <div className="px-4 py-3">
        {pharmacy.is_24h ? (
          <p className="text-sm font-medium text-foreground">Abierta las 24 horas, todos los días</p>
        ) : schedule ? (
          <dl className="space-y-1 text-sm">
            {DAYS.map(d => {
              const slots = schedule[d.key] || [];
              const isToday = d.key === today;
              return (
                <div
                  key={d.key}
                  className={`flex justify-between gap-4 rounded px-2 py-1 ${isToday ? 'bg-emerald-50 font-semibold text-foreground' : 'text-muted-foreground'}`}
                >
                  <dt>{d.label}{isToday ? ' (hoy)' : ''}</dt>
                  <dd className="tabular-nums">
                    {slots.length ? slots.map(s => `${s.open}–${s.close}`).join(', ') : 'Cerrado'}
                  </dd>
                </div>
              );
            })}
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">{pharmacy.opening_hours || 'La farmacia no ha indicado su horario.'}</p>
        )}
        <p className="mt-2 text-[11px] text-muted-foreground">Hora de Malabo</p>
      </div>

      {(duties.length > 0 || dutyNow) && (
        <div className="border-t border-border bg-sky-50/60 px-4 py-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-sky-900">
            <Icono nombre="moon" size={18} /> Guardias
          </p>
          <ul className="mt-2 space-y-1.5">
            {duties.map((d, i) => {
              const active = dutyNow && d.start === dutyNow.start && d.end === dutyNow.end;
              return (
                <li key={i} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className={active ? 'font-semibold text-sky-900' : 'text-foreground'}>
                    {formatDutyRange(d)}{active ? ' · ahora' : ''}
                  </span>
                  {d.note && <span className="truncate text-xs text-muted-foreground">{d.note}</span>}
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-[11px] text-muted-foreground">Durante la guardia atiende las 24 horas.</p>
        </div>
      )}
    </div>
  );
}