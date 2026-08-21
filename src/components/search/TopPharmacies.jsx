import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, BadgeCheck, Check, X } from 'lucide-react';
import { haversineKm, formatDistance } from '@/lib/geo';

export default function TopPharmacies({ selectedMeds, stockItems, pharmacies, userLocation, locationStatus }) {
  const navigate = useNavigate();

  const top = useMemo(() => {
    if (!selectedMeds || selectedMeds.length === 0) return [];
    const medIds = new Set(selectedMeds.map(m => m.id));
    const pharmacyMap = {};
    (pharmacies || []).forEach(p => { pharmacyMap[p.id] = p; });

    // agrupar stock por farmacia, quedándonos con el mejor precio con stock para cada medicamento
    const byPharmacy = {};
    (stockItems || []).forEach(s => {
      if (!medIds.has(s.medicine_id)) return;
      const cur = byPharmacy[s.pharmacy_id]?.[s.medicine_id];
      const better = !cur || (s.quantity > 0 && (cur.quantity <= 0 || s.price < cur.price)) || (cur.quantity <= 0 && s.quantity > 0);
      if (better) {
        if (!byPharmacy[s.pharmacy_id]) byPharmacy[s.pharmacy_id] = {};
        byPharmacy[s.pharmacy_id][s.medicine_id] = s;
      }
    });

    const ranked = Object.entries(byPharmacy).map(([pharmacyId, meds]) => {
      const p = pharmacyMap[pharmacyId];
      if (!p) return null;
      const covered = [];
      const missing = [];
      let totalPrice = 0;
      selectedMeds.forEach(m => {
        const s = meds[m.id];
        if (s && s.quantity > 0) { covered.push(m); totalPrice += s.price; }
        else missing.push(m);
      });
      if (covered.length === 0) return null;
      let dist = Infinity;
      if (userLocation && p.latitude && p.longitude) {
        dist = haversineKm(userLocation.lat, userLocation.lon, p.latitude, p.longitude);
      }
      return { p, covered, missing, totalPrice, dist, coverage: covered.length };
    }).filter(Boolean);

    ranked.sort((a, b) => {
      if (b.coverage !== a.coverage) return b.coverage - a.coverage;
      if (userLocation && a.dist !== b.dist) return a.dist - b.dist;
      return a.totalPrice - b.totalPrice;
    });

    return ranked.slice(0, 3);
  }, [selectedMeds, stockItems, pharmacies, userLocation]);

  if (!selectedMeds || selectedMeds.length === 0) return null;

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-foreground">Top 3 farmacias</h2>
        <span className="text-[11px] flex items-center gap-1 text-muted-foreground">
          <MapPin className="h-3 w-3" />
          {locationStatus === 'active' ? 'Ubicación activa' : 'Sin ubicación'}
        </span>
      </div>
      {top.length === 0 && (
        <p className="text-center text-muted-foreground py-6 text-sm">
          Ninguna farmacia tiene estos medicamentos ahora mismo.
        </p>
      )}
      <div className="space-y-3">
        {top.map(({ p, covered, missing, totalPrice, dist, coverage }) => (
          <button
            key={p.id}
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
                <p className="font-bold text-teal-300">{Number(totalPrice).toLocaleString()} XAF</p>
                <p className="text-xs text-muted-foreground">{coverage} de {selectedMeds.length} meds.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-3">
              {covered.map(m => (
                <span key={m.id} className="inline-flex items-center gap-1 text-[11px] bg-teal-500/10 text-teal-300 rounded-full px-2 py-0.5">
                  <Check className="h-2.5 w-2.5" /> {m.name}
                </span>
              ))}
              {missing.map(m => (
                <span key={m.id} className="inline-flex items-center gap-1 text-[11px] bg-red-500/10 text-red-400 rounded-full px-2 py-0.5">
                  <X className="h-2.5 w-2.5" /> {m.name}
                </span>
              ))}
            </div>
          </button>
        ))}
      </div>
      {locationStatus !== 'active' && top.length > 0 && (
        <p className="text-center text-[11px] text-muted-foreground mt-3">
          Cercanía no activa — ordenando por cobertura y precio. Activa la ubicación para ordenar por distancia.
        </p>
      )}
    </div>
  );
}