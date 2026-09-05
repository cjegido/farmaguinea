import { AlertTriangle, CalendarClock } from 'lucide-react';

export default function StockAlerts({ items, medicines }) {
  const today = new Date();

  const criticos = items
    .filter(i => i.quantity > 0 && i.quantity < 5)
    .map(i => ({ ...i, med: medicines[i.medicine_id] }));

  const agotados = items
    .filter(i => i.quantity <= 0)
    .map(i => ({ ...i, med: medicines[i.medicine_id] }));

  const porVencer = items
    .filter(i => {
      if (!i.expiry_date) return false;
      const diff = (new Date(i.expiry_date) - today) / (1000 * 60 * 60 * 24);
      return diff >= 0 && diff <= 30;
    })
    .map(i => ({ ...i, med: medicines[i.medicine_id] }))
    .sort((a, b) => new Date(a.expiry_date) - new Date(b.expiry_date));

  const total = criticos.length + agotados.length + porVencer.length;
  if (total === 0) {
    return (
      <div className="glow-card rounded-2xl p-4">
        <p className="text-sm text-muted-foreground text-center">Sin alertas. Todo el inventario en buen estado.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {agotados.map(i => (
        <div key={i.id} className="glow-card rounded-xl p-3 border-red-400/30 flex items-center gap-2.5">
          <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground truncate">{i.med?.name || 'Medicamento'}</p>
            <p className="text-xs text-red-400">Agotado</p>
          </div>
        </div>
      ))}
      {criticos.map(i => (
        <div key={i.id} className="glow-card rounded-xl p-3 border-amber-400/30 flex items-center gap-2.5">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-foreground truncate">{i.med?.name || 'Medicamento'}</p>
            <p className="text-xs text-amber-400">Stock crítico · {i.quantity} uds</p>
          </div>
        </div>
      ))}
      {porVencer.map(i => {
        const days = Math.round((new Date(i.expiry_date) - today) / (1000 * 60 * 60 * 24));
        return (
          <div key={i.id} className="glow-card rounded-xl p-3 border-amber-400/30 flex items-center gap-2.5">
            <CalendarClock className="h-4 w-4 text-amber-400 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground truncate">{i.med?.name || 'Medicamento'}</p>
              <p className="text-xs text-amber-400">Vence en {days} días · {i.expiry_date}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}