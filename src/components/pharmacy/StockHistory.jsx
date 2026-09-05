import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { ArrowDownToLine, ArrowUpFromLine, History } from 'lucide-react';

export default function StockHistory({ pharmacyId }) {
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!pharmacyId) return;
    setLoading(true);
    base44.entities.StockMovement.filter({ pharmacy_id: pharmacyId })
      .then(list => setMovements(list.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 20)))
      .catch(() => setMovements([]))
      .finally(() => setLoading(false));
  }, [pharmacyId]);

  if (loading) return <p className="text-sm text-muted-foreground text-center py-4">Cargando historial…</p>;
  if (movements.length === 0) {
    return (
      <div className="glow-card rounded-2xl p-4 text-center">
        <History className="h-6 w-6 text-muted-foreground/40 mx-auto mb-1" />
        <p className="text-sm text-muted-foreground">Sin movimientos registrados.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {movements.map(m => {
        const entrada = m.type === 'entrada';
        return (
          <div key={m.id} className="glow-card rounded-xl p-3 flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${entrada ? 'bg-teal-400/15' : 'bg-red-400/15'}`}>
              {entrada
                ? <ArrowDownToLine className="h-4 w-4 text-teal-300" />
                : <ArrowUpFromLine className="h-4 w-4 text-red-300" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground truncate">{m.medicine_name || 'Medicamento'}</p>
              <p className="text-xs text-muted-foreground">
                {entrada ? 'Entrada' : 'Salida'} · {m.quantity} uds
              </p>
            </div>
            <span className="text-[11px] text-muted-foreground shrink-0">
              {new Date(m.date).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        );
      })}
    </div>
  );
}