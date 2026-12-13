import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import Icono from '@/components/icons/Icono';

export default function SearchResults({ medicine, pharmacies }) {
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
    <div className="mt-4">
      <h2 className="font-semibold text-slate-800 mb-2">
        Disponibilidad de "{medicine.name}"
      </h2>
      {loading && <p className="text-center text-slate-500 py-6 text-sm">Buscando farmacias...</p>}
      {!loading && stocks.length === 0 && (
        <p className="text-center text-slate-500 py-6 text-sm">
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
                className="w-full text-left bg-white rounded-xl border border-slate-200 p-4 hover:border-emerald-400 transition"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0 overflow-hidden">
                      {p.logo_url ? (
                        <img src={p.logo_url} alt={p.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-emerald-700 font-bold">{p.name?.[0]?.toUpperCase()}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <p className="font-semibold text-slate-800 truncate">{p.name}</p>
                        {p.is_verified && <Icono nombre="verified" size={18} className="shrink-0 text-primary" />}
                      </div>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <Icono nombre="pin" size={14} /> {p.city || p.address}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-emerald-700">{Number(s.price).toLocaleString()} XAF</p>
                    <p className={`text-xs flex items-center gap-1 justify-end ${available ? 'text-emerald-600' : 'text-red-500'}`}>
                      <Icono nombre="package" size={14} /> {available ? `${s.quantity} en stock` : 'Agotado'}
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