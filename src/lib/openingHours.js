// Horario de las farmacias y estado abierto/cerrado.
// La hora se calcula siempre en Guinea Ecuatorial (Africa/Malabo), no en la del visitante.

export const TIME_ZONE = 'Africa/Malabo';

export const DAYS = [
  { key: 'mon', short: 'L', label: 'Lunes' },
  { key: 'tue', short: 'M', label: 'Martes' },
  { key: 'wed', short: 'X', label: 'Miércoles' },
  { key: 'thu', short: 'J', label: 'Jueves' },
  { key: 'fri', short: 'V', label: 'Viernes' },
  { key: 'sat', short: 'S', label: 'Sábado' },
  { key: 'sun', short: 'D', label: 'Domingo' },
];

const WEEKDAY_TO_KEY = { Mon: 'mon', Tue: 'tue', Wed: 'wed', Thu: 'thu', Fri: 'fri', Sat: 'sat', Sun: 'sun' };

export function emptySchedule() {
  return Object.fromEntries(DAYS.map(d => [d.key, []]));
}

export function defaultSchedule() {
  const s = emptySchedule();
  ['mon', 'tue', 'wed', 'thu', 'fri'].forEach(k => { s[k] = [{ open: '08:00', close: '20:00' }]; });
  s.sat = [{ open: '09:00', close: '14:00' }];
  return s;
}

const toMinutes = (hhmm) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

// Fecha, dia y minuto actuales en Malabo
export function malaboNow(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: TIME_ZONE, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(date).map(p => [p.type, p.value])
  );
  return {
    dayKey: WEEKDAY_TO_KEY[parts.weekday],
    isoDate: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

// Guardia activa hoy (fechas inclusivas, en hora de Malabo)
export function currentDuty(pharmacy, date = new Date()) {
  const { isoDate } = malaboNow(date);
  return (pharmacy?.duty_shifts || []).find(s => s.start && s.start <= isoDate && isoDate <= (s.end || s.start)) || null;
}

export function upcomingDuties(pharmacy, date = new Date(), limit = 3) {
  const { isoDate } = malaboNow(date);
  return (pharmacy?.duty_shifts || [])
    .filter(s => s.start && (s.end || s.start) >= isoDate)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, limit);
}

// Horario antiguo en texto ("08:00 – 21:00", "8-20"): se interpreta como el mismo tramo todos los dias
function scheduleFromText(text) {
  // Solo un tramo simple; con dias o varios tramos no se adivina
  const m = /^\s*(\d{1,2})(?::(\d{2}))?\s*h?\s*(?:-|–|a)\s*(\d{1,2})(?::(\d{2}))?\s*h?\s*$/i.exec(text || '');
  if (!m) return null;
  const pad = (h, mm) => `${String(h).padStart(2, '0')}:${mm || '00'}`;
  const slot = { open: pad(m[1], m[2]), close: pad(m[3], m[4]) };
  return Object.fromEntries(DAYS.map(d => [d.key, [slot]]));
}

export function effectiveSchedule(pharmacy) {
  const s = pharmacy?.weekly_schedule;
  if (s && DAYS.some(d => (s[d.key] || []).length)) return s;
  return scheduleFromText(pharmacy?.opening_hours);
}

function inSlot(slot, minutes) {
  const o = toMinutes(slot.open);
  const c = toMinutes(slot.close);
  if (o === null || c === null) return false;
  return c > o ? minutes >= o && minutes < c : minutes >= o || minutes < c; // tramo que cruza medianoche
}

// Proxima apertura dentro de los proximos 7 dias
function nextOpening(schedule, now) {
  const start = DAYS.findIndex(d => d.key === now.dayKey);
  for (let i = 0; i < 7; i += 1) {
    const day = DAYS[(start + i) % 7];
    const slots = [...(schedule[day.key] || [])].sort((a, b) => a.open.localeCompare(b.open));
    const slot = slots.find(s => i > 0 || toMinutes(s.open) > now.minutes);
    if (slot) {
      const when = i === 0 ? 'hoy' : i === 1 ? 'mañana' : `el ${day.label.toLowerCase()}`;
      return { time: slot.open, when };
    }
  }
  return null;
}

/**
 * Estado actual de la farmacia.
 * { status: 'open' | 'closed' | 'unknown', label, detail, onDuty }
 */
export function openStatus(pharmacy, date = new Date()) {
  const duty = currentDuty(pharmacy, date);
  if (duty) return { status: 'open', label: 'Abierta', detail: 'De guardia hoy · 24 h', onDuty: true };
  if (pharmacy?.is_24h) return { status: 'open', label: 'Abierta', detail: 'Abierta 24 horas', onDuty: false };

  const schedule = effectiveSchedule(pharmacy);
  if (!schedule) return { status: 'unknown', label: 'Horario no indicado', detail: '', onDuty: false };

  const now = malaboNow(date);
  const open = (schedule[now.dayKey] || []).find(s => inSlot(s, now.minutes));
  if (open) return { status: 'open', label: 'Abierta', detail: `Cierra a las ${open.close}`, onDuty: false };

  const next = nextOpening(schedule, now);
  return {
    status: 'closed',
    label: 'Cerrada',
    detail: next ? `Abre ${next.when} a las ${next.time}` : 'Sin horario de apertura',
    onDuty: false,
  };
}

// Resumen en texto para el campo antiguo opening_hours ("L-V 08:00–20:00 · S 09:00–14:00")
export function scheduleSummary(schedule) {
  if (!schedule) return '';
  const fmt = (slots) => slots.map(s => `${s.open}–${s.close}`).join(', ');
  const groups = [];
  DAYS.forEach(d => {
    const text = fmt(schedule[d.key] || []);
    const last = groups[groups.length - 1];
    if (last && last.text === text) last.to = d.short;
    else groups.push({ from: d.short, to: d.short, text });
  });
  return groups
    .filter(g => g.text)
    .map(g => `${g.from === g.to ? g.from : `${g.from}-${g.to}`} ${g.text}`)
    .join(' · ');
}

export function formatDutyRange(shift) {
  const f = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  return !shift.end || shift.end === shift.start ? f(shift.start) : `${f(shift.start)} – ${f(shift.end)}`;
}
