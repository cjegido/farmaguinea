import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Package, MapPin, BadgeCheck } from 'lucide-react';

export default function MedicineResults({ medicine, pharmacies }) {
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!medicine) { setStocks([]); return; }
    setLoading(true);
    base44.entities.StockItem.filter({ medicine_id: medicine.id })
      .then(items => setStocks(items))
      .catch(() => setStocks([]))
      .finally(() => setLoading(false));
  }, [medicine]);

  if (!medicine) return null;

  const pharmacyMap = {};
  (pharmacies || []).forEach(p => { pharmacyMap[p.id] = p; });

  return (
    <div className="mt-5">
      <h2 className="font-semibold text-foreground mb-3">
        Disponibilidad de "{medicine.name}"
      </h2>
      {loading && <p className="text-center text-muted-foreground py-6 text-sm">Buscando farmacias...</p>}
      {!loading && stocks.length === 0 && (
        <p className="text-center text-muted-foreground py-6 text-sm">
          Ninguna farmacia tiene este medicamento ahora mismo.
        </p>
      )}
      {!loading && stocks.length > 0 && (
        <div className="space-y-3">
          {stocks.map(s => {
            const p = pharmacyMap[s.pharmacy_id];
            if (!p) return null;
            const available = s.quantity > 0;
            return (
              <button
                key={s.id}
                onClick={() => navigate(`/pharmacy/${p.id}`)}
                className="w-full text-left bg-card rounded-2xl border border-border p-4 hover:border-teal-400/60 transition"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-teal-500/10 flex items-center justify-center shrink-0">
                      <span className="text-teal-300 font-bold">{p.name?.[0]?.toUpperCase()}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <p className="font-semibold text-foreground truncate">{p.name}</p>
                        {p.verified && <BadgeCheck className="h-4 w-4 text-teal-400 shrink-0" />}
                      </div>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {p.city || p.address}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-teal-300">{Number(s.price).toLocaleString()} XAF</p>
                    <p className={`text-xs flex items-center gap-1 justify-end ${available ? 'text-teal-400' : 'text-red-400'}`}>
                      <Package className="h-3 w-3" /> {available ? `${s.quantity} en stock` : 'Agotado'}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}