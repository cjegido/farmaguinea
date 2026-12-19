// Lógica de horarios y guardia, portada del front-end original de FarmaGuinea.
// Zona horaria fija: Guinea Ecuatorial (Africa/Malabo, UTC+1).
'use strict';

const TZ = 'Africa/Malabo';
const SOON_THRESHOLD_MINUTES = 30;

const DAYS = [
  { key: 'mon', short: 'L', label: 'Lunes' },
  { key: 'tue', short: 'M', label: 'Martes' },
  { key: 'wed', short: 'X', label: 'Miércoles' },
  { key: 'thu', short: 'J', label: 'Jueves' },
  { key: 'fri', short: 'V', label: 'Viernes' },
  { key: 'sat', short: 'S', label: 'Sábado' },
  { key: 'sun', short: 'D', label: 'Domingo' },
];

const WEEKDAY_MAP = { Mon: 'mon', Tue: 'tue', Wed: 'wed', Thu: 'thu', Fri: 'fri', Sat: 'sat', Sun: 'sun' };

function toMinutes(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

// Fecha/hora actual en la zona de Guinea Ecuatorial.
function nowParts(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: TZ, weekday: 'short', year: 'numeric', month: '2-digit',
      day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(date).map((p) => [p.type, p.value])
  );
  return {
    dayKey: WEEKDAY_MAP[parts.weekday],
    isoDate: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

function dutyToday(ph, date = new Date()) {
  const { isoDate } = nowParts(date);
  return ((ph && ph.duty_shifts) || []).find(
    (s) => s.start && s.start <= isoDate && isoDate <= (s.end || s.start)
  ) || null;
}

function upcomingDutyShifts(ph, date = new Date(), limit = 3) {
  const { isoDate } = nowParts(date);
  return ((ph && ph.duty_shifts) || [])
    .filter((s) => s.start && (s.end || s.start) >= isoDate)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, limit);
}

// Convierte un texto libre "8-20h" en un horario semanal uniforme.
function parseOpeningHoursText(text) {
  const m = /^\s*(\d{1,2})(?::(\d{2}))?\s*h?\s*(?:-|–|a)\s*(\d{1,2})(?::(\d{2}))?\s*h?\s*$/i.exec(text || '');
  if (!m) return null;
  const pad = (h, mm) => `${String(h).padStart(2, '0')}:${mm || '00'}`;
  const range = { open: pad(m[1], m[2]), close: pad(m[3], m[4]) };
  return Object.fromEntries(DAYS.map((d) => [d.key, [range]]));
}

function resolveSchedule(ph) {
  if (ph && ph.demo_weekly_schedule) return ph.demo_weekly_schedule;
  const ws = ph && ph.weekly_schedule;
  if (ws && DAYS.some((d) => (ws[d.key] || []).length)) return ws;
  return parseOpeningHoursText(ph && ph.opening_hours);
}

function scheduleFromForm(body) {
  const weekly = {};
  for (const day of DAYS) {
    weekly[day.key] = ['', '2'].map((suffix) => ({
      open: (body[`open${suffix}_${day.key}`] || '').trim(),
      close: (body[`close${suffix}_${day.key}`] || '').trim(),
    })).filter((slot) => slot.open && slot.close);
  }
  return weekly;
}

function withinRange(range, minutes) {
  const o = toMinutes(range.open);
  const c = toMinutes(range.close);
  if (o === null || c === null) return false;
  return c > o ? (minutes >= o && minutes < c) : (minutes >= o || minutes < c);
}

function minutesUntilClose(range, nowMinutes) {
  const c = toMinutes(range.close);
  if (c === null) return null;
  return c >= nowMinutes ? (c - nowMinutes) : (1440 - nowMinutes + c);
}

function nextOpening(schedule, parts) {
  const startIdx = DAYS.findIndex((d) => d.key === parts.dayKey);
  for (let n = 0; n < 7; n += 1) {
    const day = DAYS[(startIdx + n) % 7];
    const slot = [...(schedule[day.key] || [])]
      .sort((a, b) => a.open.localeCompare(b.open))
      .find((s) => n > 0 || toMinutes(s.open) > parts.minutes);
    if (slot) {
      const when = n === 0 ? 'hoy' : n === 1 ? 'mañana' : `el ${day.label.toLowerCase()}`;
      const diffMinutes = (n * 1440) + (toMinutes(slot.open) - parts.minutes);
      return { time: slot.open, when, diffMinutes };
    }
  }
  return null;
}

// Estado actual de una farmacia: abierta / cierra pronto / abre pronto / cerrada / de guardia / desconocido.
function pharmacyStatus(ph, date = new Date()) {
  const simulated = Boolean(ph && ph.demo_weekly_schedule);
  if (simulated && Number(ph.demo_on_duty) === 1) {
    return { status: 'open', label: 'Guardia simulada · 24 h', detail: 'Guardia de prueba; no confirma disponibilidad real', onDuty: true, simulated: true };
  }
  if (!simulated && dutyToday(ph, date)) {
    return { status: 'open', label: 'Abierta', detail: 'De guardia hoy · 24 h', onDuty: true };
  }
  if (!simulated && ph && ph.is_24h) {
    return { status: 'open', label: 'Abierta', detail: 'Abierta 24 horas', onDuty: false };
  }
  const schedule = resolveSchedule(ph);
  if (!schedule) {
    return { status: 'unknown', label: 'Horario no indicado', detail: '', onDuty: false };
  }
  const parts = nowParts(date);
  const openNow = (schedule[parts.dayKey] || []).find((s) => withinRange(s, parts.minutes));
  if (openNow) {
    const minsLeft = minutesUntilClose(openNow, parts.minutes);
    const closingSoon = minsLeft !== null && minsLeft <= SOON_THRESHOLD_MINUTES;
    return {
      status: closingSoon ? 'closing_soon' : 'open',
      label: closingSoon
        ? (simulated ? `Cierra pronto (${openNow.close}) · simulado` : `Cierra pronto (${openNow.close})`)
        : (simulated ? 'Abierta · horario simulado' : 'Abierta'),
      detail: `Cierra a las ${openNow.close}`,
      onDuty: false,
      ...(simulated ? { simulated: true } : {}),
    };
  }
  const next = nextOpening(schedule, parts);
  const openingSoon = next && next.diffMinutes > 0 && next.diffMinutes <= SOON_THRESHOLD_MINUTES;
  return {
    status: openingSoon ? 'opening_soon' : 'closed',
    label: openingSoon
      ? (simulated ? `Abre pronto (${next.time}) · simulado` : `Abre pronto (${next.time})`)
      : (simulated ? 'Cerrada · horario simulado' : 'Cerrada'),
    detail: next ? `Abre ${next.when} a las ${next.time}` : 'Sin horario de apertura',
    onDuty: false,
    ...(simulated ? { simulated: true } : {}),
  };
}

// Resumen compacto del horario semanal, p.ej. "L-V 08:00–20:00 · S 09:00–14:00".
function formatWeekly(schedule) {
  if (!schedule) return '';
  const text = (slots) => slots.map((s) => `${s.open}–${s.close}`).join(', ');
  const groups = [];
  DAYS.forEach((d) => {
    const t = text(schedule[d.key] || []);
    const last = groups[groups.length - 1];
    if (last && last.text === t) last.to = d.short;
    else groups.push({ from: d.short, to: d.short, text: t });
  });
  return groups
    .filter((g) => g.text)
    .map((g) => `${g.from === g.to ? g.from : `${g.from}-${g.to}`} ${g.text}`)
    .join(' · ');
}

module.exports = {
  TZ, DAYS,
  pharmacyStatus, resolveSchedule, formatWeekly, scheduleFromForm,
  dutyToday, upcomingDutyShifts, nowParts,
};
