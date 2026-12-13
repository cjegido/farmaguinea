// Reglas de stock compartidas por el panel de farmacia y la parte publica.
// Un lote (StockItem) solo cuenta como disponible si tiene unidades y no ha caducado.

export const LOW_STOCK_THRESHOLD = 5;
export const EXPIRY_WARNING_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

export function daysUntilExpiry(item, now = new Date()) {
  if (!item?.expiry_date) return null;
  const expiry = new Date(`${item.expiry_date}T23:59:59`);
  return Math.floor((expiry - now) / DAY_MS);
}

export function isExpired(item, now = new Date()) {
  const days = daysUntilExpiry(item, now);
  return days !== null && days < 0;
}

export function isAvailable(item, now = new Date()) {
  return Number(item?.quantity) > 0 && !isExpired(item, now);
}

// Estado de un lote, de mas a menos grave.
export function stockStatus(item, now = new Date()) {
  if (isExpired(item, now)) return 'expired';
  if (Number(item.quantity) <= 0) return 'out';
  const days = daysUntilExpiry(item, now);
  if (days !== null && days <= EXPIRY_WARNING_DAYS) return 'expiring';
  if (Number(item.quantity) < LOW_STOCK_THRESHOLD) return 'low';
  return 'ok';
}

export const STATUS_META = {
  expired: { label: 'Caducado', tone: 'red' },
  out: { label: 'Agotado', tone: 'red' },
  expiring: { label: 'Caduca pronto', tone: 'amber' },
  low: { label: 'Stock bajo', tone: 'amber' },
  ok: { label: 'En stock', tone: 'green' },
};

export const TONE_CLASS = {
  red: 'bg-red-50 text-red-700 ring-red-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  green: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
};

// Cuenta de alertas para el panel (lo que el farmaceutico tiene que atender).
export function alertCounts(items, now = new Date()) {
  const counts = { expired: 0, out: 0, expiring: 0, low: 0 };
  (items || []).forEach((i) => {
    const s = stockStatus(i, now);
    if (s !== 'ok') counts[s] += 1;
  });
  return { ...counts, total: counts.expired + counts.out + counts.expiring + counts.low };
}

// Agrupa los lotes por farmacia y medicamento: unidades sumadas, precio minimo
// de los lotes disponibles y ultima actualizacion. Solo lotes disponibles.
export function availabilityByPharmacy(stockItems, now = new Date()) {
  const map = {};
  (stockItems || []).forEach((s) => {
    if (!isAvailable(s, now)) return;
    const key = `${s.pharmacy_id}:${s.medicine_id}`;
    const cur = map[key];
    if (!cur) {
      map[key] = {
        pharmacy_id: s.pharmacy_id,
        medicine_id: s.medicine_id,
        quantity: Number(s.quantity),
        price: Number(s.price),
        last_updated_by_pharmacy: s.last_updated_by_pharmacy,
        ubicacion_interna: s.ubicacion_interna,
      };
      return;
    }
    cur.quantity += Number(s.quantity);
    cur.price = Math.min(cur.price, Number(s.price));
    if (s.last_updated_by_pharmacy && (!cur.last_updated_by_pharmacy || s.last_updated_by_pharmacy > cur.last_updated_by_pharmacy)) {
      cur.last_updated_by_pharmacy = s.last_updated_by_pharmacy;
    }
  });
  return Object.values(map);
}

// Estadisticas por medicamento para el buscador: farmacias distintas con stock y rango de precio.
export function medicineStats(stockItems, now = new Date()) {
  const stats = {};
  availabilityByPharmacy(stockItems, now).forEach((a) => {
    const e = stats[a.medicine_id] || (stats[a.medicine_id] = { count: 0, min: Infinity, max: 0, last: null });
    e.count += 1;
    e.min = Math.min(e.min, a.price);
    e.max = Math.max(e.max, a.price);
    if (a.last_updated_by_pharmacy && (!e.last || a.last_updated_by_pharmacy > e.last)) {
      e.last = a.last_updated_by_pharmacy;
    }
  });
  return stats;
}

export function timeAgo(iso) {
  if (!iso) return '—';
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'ahora';
  if (mins < 60) return `hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `hace ${hrs} h`;
  return `hace ${Math.floor(hrs / 24)} d`;
}

export function formatXAF(n) {
  return `${Number(n || 0).toLocaleString('es-ES', { useGrouping: 'always' })} XAF`;
}