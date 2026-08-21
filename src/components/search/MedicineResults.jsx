import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Package, MapPin, BadgeCheck } from 'lucide-react';
import { haversineKm, formatDistance } from '@/lib/geo';

export default function MedicineResults({ medicine, pharmacies, userLocation }) {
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

  const pharmacyMap = useMemo(() => {
    const map = {};
    (pharmacies || []).forEach(p => { map[p.id] = p; });
    return map;
  }, [pharmacies]);

  // Orden: 1) disponibilidad (stock>0 primero), 2) cercanía (si hay ubicación), 3) precio asc
  const sorted = useMemo(() => {
    const withMeta = (stocks || []).map(s => {
      const p = pharmacyMap[s.pharmacy_id];
      let dist = Infinity;
      if (userLocation && p && p.latitude && p.longitude) {
        dist = haversineKm(userLocation.lat, userLocation.lon, p.latitude, p.longitude);
      }
      return { s, p, dist, available: s.quantity > 0 };
    }).filter(x => x.p);

    return withMeta.sort((a, b) => {
      if (a.available !== b.available) return a.available ? -1 : 1;
      if (userLocation && a.dist !== b.dist) return a.dist - b.dist;
      return a.s.price - b.s.price;
    });
  }, [stocks, pharmacyMap, userLocation]);

  if (!medicine) return null;

  return (
    <div className="mt-5">
      <h2 className="font-semibold text-foreground mb-3">
        Disponibilidad de "{medicine.name}"
      </h2>
      {loading && <p className="text-center text-muted-foreground py-6 text-sm">Buscando farmacias...</p>}
      {!loading && sorted.length === 0 && (
        <p className="text-center text-muted-foreground py-6 text-sm">
          Ninguna farmacia tiene este medicamento ahora mismo.
        </p>
      )}
      {!loading && sorted.length > 0 && (
        <div className="space-y-3">
          {sorted.map(({ s, p, dist, available }) => (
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
                      <MapPin className="h-3 w-3" />
                      {p.city || p.address}
                      {userLocation && dist !== Infinity && (
                        <span className="text-teal-400/80"> · {formatDistance(dist)}</span>
                      )}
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
          ))}
        </div>
      )}
    </div>
  );
}