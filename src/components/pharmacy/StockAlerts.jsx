import { AlertTriangle, CalendarClock, PackageX, CheckCircle2 } from '@/components/icons/IconosPanel';
import { stockStatus, daysUntilExpiry, LOW_STOCK_THRESHOLD, EXPIRY_WARNING_DAYS } from '@/lib/stockStatus';

const GROUPS = [
  { key: 'expired', title: 'Caducados', hint: 'Retíralos de la venta. No se muestran al público.', icon: PackageX, tone: 'red' },
  { key: 'out', title: 'Agotados', hint: 'Repón stock para volver a aparecer en las búsquedas.', icon: PackageX, tone: 'red' },
  { key: 'expiring', title: `Caducan en ${EXPIRY_WARNING_DAYS} días o menos`, hint: 'Dales salida primero.', icon: CalendarClock, tone: 'amber' },
  { key: 'low', title: `Stock bajo (menos de ${LOW_STOCK_THRESHOLD} uds)`, hint: 'Plantéate hacer pedido.', icon: AlertTriangle, tone: 'amber' },
];

const TONE = {
  red: { box: 'border-red-200', head: 'bg-red-50 text-red-800', icon: 'text-red-600' },
  amber: { box: 'border-amber-200', head: 'bg-amber-50 text-amber-900', icon: 'text-amber-700' },
};

function formatDate(iso) {
  return iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
}

export default function StockAlerts({ items, medicines }) {
  const byStatus = { expired: [], out: [], expiring: [], low: [] };
  items.forEach(i => {
    const s = stockStatus(i);
    if (byStatus[s]) byStatus[s].push({ ...i, med: medicines[i.medicine_id] });
  });
  byStatus.expiring.sort((a, b) => a.expiry_date.localeCompare(b.expiry_date));

  const total = Object.values(byStatus).reduce((n, l) => n + l.length, 0);
  if (total === 0) {
    return (
      <div className="surface flex items-center gap-3 p-5">
        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
        <p className="text-sm text-foreground">Sin avisos. Todo el inventario está en buen estado.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {GROUPS.filter(g => byStatus[g.key].length > 0).map(g => {
        const t = TONE[g.tone];
        return (
          <section key={g.key} className={`overflow-hidden rounded-xl border bg-card ${t.box}`}>
            <header className={`flex items-center gap-2 px-4 py-2.5 ${t.head}`}>
              <g.icon className={`h-4 w-4 ${t.icon}`} />
              <p className="text-sm font-semibold">{g.title}</p>
              <span className="ml-auto rounded-full bg-white/70 px-2 text-xs font-semibold tabular-nums">{byStatus[g.key].length}</span>
            </header>
            <p className="border-b border-border px-4 py-2 text-xs text-muted-foreground">{g.hint}</p>
            <ul className="divide-y divide-border">
              {byStatus[g.key].map(i => {
                const days = daysUntilExpiry(i);
                return (
                  <li key={i.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{i.med?.name || 'Medicamento'}</p>
                      <p className="text-xs text-muted-foreground">
                        {i.codigo_lote ? `Lote ${i.codigo_lote} · ` : ''}Caduca {formatDate(i.expiry_date)}
                      </p>
                    </div>
                    <p className="shrink-0 text-right text-xs font-medium text-foreground">
                      {g.key === 'expiring' ? `${days} día${days === 1 ? '' : 's'}` : `${i.quantity} uds`}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}