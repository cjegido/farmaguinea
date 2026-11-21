import { Boxes, PackageCheck, AlertTriangle, PackageX, CalendarClock } from '@/components/icons/IconosPanel';
import { alertCounts, stockStatus } from '@/lib/stockStatus';

export default function PharmacyKPIs({ items, onSelect }) {
  const counts = alertCounts(items);
  const ok = items.filter(i => stockStatus(i) === 'ok').length;

  const cards = [
    { key: 'total', label: 'Lotes en inventario', value: items.length, icon: Boxes, tone: 'neutral' },
    { key: 'ok', label: 'En buen estado', value: ok, icon: PackageCheck, tone: 'green' },
    { key: 'low', label: 'Stock bajo', value: counts.low, icon: AlertTriangle, tone: 'amber' },
    { key: 'expiring', label: 'Caducan en 30 días', value: counts.expiring, icon: CalendarClock, tone: 'amber' },
    { key: 'out', label: 'Agotados', value: counts.out, icon: PackageX, tone: 'red' },
    { key: 'expired', label: 'Caducados', value: counts.expired, icon: PackageX, tone: 'red' },
  ];

  const tone = {
    neutral: 'bg-slate-100 text-slate-700',
    green: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700',
  };

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {cards.map(c => {
        const Icon = c.icon;
        const attention = c.value > 0 && (c.tone === 'amber' || c.tone === 'red');
        return (
          <button
            key={c.key}
            type="button"
            onClick={() => onSelect?.(c.key)}
            className={`surface surface-hover p-4 text-left ${attention ? (c.tone === 'red' ? 'border-red-200' : 'border-amber-200') : ''}`}
          >
            <span className={`flex h-8 w-8 items-center justify-center rounded-md ${tone[c.tone]}`}>
              <Icon className="h-4 w-4" />
            </span>
            <p className="mt-3 text-2xl font-semibold tabular-nums text-foreground">{c.value}</p>
            <p className="text-xs text-muted-foreground">{c.label}</p>
          </button>
        );
      })}
    </div>
  );
}