import { DAYS, effectiveSchedule, malaboNow, upcomingDuties, currentDuty, formatDutyRange } from '@/lib/openingHours';

// Horario semanal en tabla simple, con el dia de hoy en negrita.
export default function PharmacyHours({ pharmacy }) {
  const schedule = effectiveSchedule(pharmacy);
  const today = malaboNow().dayKey;
  const duties = upcomingDuties(pharmacy);
  const dutyNow = currentDuty(pharmacy);

  return (
    <section className="surface">
      <h2 className="border-b border-border px-4 py-3 text-[17px] font-semibold text-foreground">Horario</h2>

      <div className="px-4 py-2">
        {pharmacy.is_24h ? (
          <p className="py-2 text-[15px] font-medium text-foreground">Abierta las 24 horas, todos los días</p>
        ) : schedule ? (
          <dl>
            {DAYS.map((d) => {
              const slots = schedule[d.key] || [];
              const isToday = d.key === today;
              return (
                <div
                  key={d.key}
                  className={`flex justify-between gap-4 border-b border-border/60 py-2 text-[15px] last:border-b-0 ${
                    isToday ? 'font-semibold text-foreground' : 'text-muted-foreground'
                  }`}
                >
                  <dt>{d.label}</dt>
                  <dd className="num">
                    {slots.length ? slots.map((s) => `${s.open}–${s.close}`).join(', ') : 'Cerrado'}
                  </dd>
                </div>
              );
            })}
          </dl>
        ) : (
          <p className="py-2 text-[15px] text-muted-foreground">
            {pharmacy.opening_hours || 'La farmacia no ha indicado su horario.'}
          </p>
        )}
        <p className="mt-2 text-[13px] text-muted-foreground">Hora de Malabo</p>
      </div>

      {(duties.length > 0 || dutyNow) && (
        <div className="border-t border-border px-4 py-3">
          <p className="text-[13px] font-semibold uppercase tracking-wide text-muted-foreground">Guardias</p>
          <ul className="mt-1">
            {duties.map((d, i) => {
              const active = dutyNow && d.start === dutyNow.start && d.end === dutyNow.end;
              return (
                <li key={i} className="flex items-baseline justify-between gap-3 border-b border-border/60 py-1.5 text-[15px] last:border-b-0">
                  <span className={active ? 'font-semibold text-foreground' : 'text-foreground'}>
                    {formatDutyRange(d)}{active ? ' · ahora' : ''}
                  </span>
                  {d.note && <span className="truncate text-[13px] text-muted-foreground">{d.note}</span>}
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-[13px] text-muted-foreground">Durante la guardia atiende las 24 horas.</p>
        </div>
      )}
    </section>
  );
}