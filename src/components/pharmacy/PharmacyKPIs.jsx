import { Package, AlertTriangle, CalendarClock, Boxes } from 'lucide-react';

export default function PharmacyKPIs({ items }) {
  const totalRefs = items.length;
  const normalStock = items.filter(i => i.quantity >= 5).length;
  const critical = items.filter(i => i.quantity > 0 && i.quantity < 5).length;
  const agotados = items.filter(i => i.quantity <= 0).length;

  const today = new Date();
  const proximosVencer = items.filter(i => {
    if (!i.expiry_date) return false;
    const diff = (new Date(i.expiry_date) - today) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 30;
  }).length;

  const cards = [
    { label: 'Referencias', value: totalRefs, icon: Boxes, tone: 'teal' },
    { label: 'Stock normal', value: normalStock, icon: Package, tone: 'teal' },
    { label: 'Críticos', value: critical, icon: AlertTriangle, tone: 'amber' },
    { label: 'Agotados', value: agotados, icon: AlertTriangle, tone: 'red' },
    { label: 'Por vencer', value: proximosVencer, icon: CalendarClock, tone: 'amber' },
  ];

  const toneClass = {
    teal: 'text-teal-300 border-teal-400/30 bg-teal-400/5',
    amber: 'text-amber-300 border-amber-400/30 bg-amber-400/5',
    red: 'text-red-300 border-red-400/30 bg-red-400/5',
  };

  return (
    <div className="grid grid-cols-2 gap-2.5">
      {cards.map(c => {
        const Icon = c.icon;
        return (
          <div key={c.label} className={`rounded-xl border p-3 ${toneClass[c.tone]}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{c.label}</span>
              <Icon className="h-4 w-4 opacity-70" />
            </div>
            <p className="text-2xl font-bold mt-1">{c.value}</p>
          </div>
        );
      })}
    </div>
  );
}