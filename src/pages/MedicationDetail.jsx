import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { store } from '@/lib/dataStore';
import { ArrowLeft, MapPin, Package, BadgeCheck, Navigation, Clock, Pill } from 'lucide-react';
import { haversineKm, formatDistance } from '@/lib/geo';

function timeAgo(iso) {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'ahora';
  if (mins < 60) return `hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `hace ${hrs} h`;
  return `hace ${Math.floor(hrs / 24)} d`;
}

const FORMA_LABEL = {
  comprimidos: 'Comprimidos', capsulas: 'Cápsulas', jarabe: 'Jarabe',
  crema: 'Crema', inyectable: 'Inyectable', otros: 'Otros',
};

export default function MedicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [medicine, setMedicine] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [pharmacies, setPharmacies] = useState({});
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      store.Medicine.get(id).catch(() => null),
      store.StockItem.filter({ medicine_id: id }).catch(() => []),
      store.Pharmacy.list().catch(() => []),
    ]).then(([med, list, pharms]) => {
      setMedicine(med);
      setStocks(list);
      const map = {};
      pharms.forEach(p => { map[p.id] = p; });
      setPharmacies(map);
      setLoading(false);
    });

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
        () => {},
        { timeout: 8000, enableHighAccuracy: true }
      );
    }
  }, [id]);

  if (loading) return <div className="app-gradient-bg min-h-screen"><div className="max-w-lg mx-auto px-4 py-10 text-center text-muted-foreground">Cargando...</div></div>;
  if (!medicine) return <div className="app-gradient-bg min-h-screen"><div className="max-w-lg mx-auto px-4 py-10 text-center text-muted-foreground">Medicamento no encontrado.</div></div>;

  const rows = stocks
    .map(s => {
      const p = pharmacies[s.pharmacy_id];
      if (!p) return null;
      const dist = userLocation && p.latitude && p.longitude
        ? haversineKm(userLocation.lat, userLocation.lon, p.latitude, p.longitude)
        : null;
      return { s, p, dist };
    })
    .filter(Boolean)
    .sort((a, b) => {
      const aAv = a.s.quantity > 0 ? 0 : 1;
      const bAv = b.s.quantity > 0 ? 0 : 1;
      if (aAv !== bAv) return aAv - bAv;
      if (a.dist != null && b.dist != null) return a.dist - b.dist;
      return a.s.price - b.s.price;
    });

  const availableCount = rows.filter(r => r.s.quantity > 0).length;

  return (
    <div className="app-gradient-bg min-h-screen">
      <div className="max-w-lg mx-auto px-4 py-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-muted-foreground mb-4 text-sm hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Volver
        </button>

        <div className="glow-card rounded-2xl p-5 mb-5">
          <div className="flex items-start gap-3">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-400/20 to-emerald-400/10 border border-teal-400/25 flex items-center justify-center shrink-0">
              <Pill className="h-7 w-7 text-teal-300" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-foreground">{medicine.name}</h1>
              {medicine.active_ingredient && (
                <p className="text-sm text-muted-foreground">{medicine.active_ingredient}{medicine.concentration ? ` · ${medicine.concentration}` : ''}</p>
              )}
              <div className="flex flex-wrap gap-1.5 mt-2">
                {medicine.forma_farmaceutica && (
                  <span className="text-[11px] bg-teal-400/10 text-teal-300 rounded-full px-2 py-0.5">
                    {FORMA_LABEL[medicine.forma_farmaceutica] || medicine.forma_farmaceutica}
                  </span>
                )}
                {medicine.category && (
                  <span className="text-[11px] bg-card border border-border text-muted-foreground rounded-full px-2 py-0.5">{medicine.category}</span>
                )}
                {medicine.requires_prescription && (
                  <span className="text-[11px] bg-amber-500/15 text-amber-400 rounded-full px-2 py-0.5">Receta médica</span>
                )}
              </div>
            </div>
          </div>
          {medicine.manufacturer && (
            <p className="text-xs text-muted-foreground/70 mt-3">Laboratorio: {medicine.manufacturer}{medicine.pais_fabricacion ? ` · ${medicine.pais_fabricacion}` : ''}</p>
          )}
        </div>

        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-foreground">Dónde comprarlo</h2>
          <span className="text-xs text-muted-foreground">{availableCount} farmacia(s) con stock</span>
        </div>

        {rows.length === 0 ? (
          <div className="text-center py-10">
            <Package className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-muted-foreground text-sm">Ninguna farmacia tiene este medicamento registrado.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {rows.map(({ s, p, dist }) => {
              const available = s.quantity > 0;
              const routeUrl = p.latitude && p.longitude
                ? `https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`
                : null;
              return (
                <Link key={s.id} to={`/pharmacy/${p.id}?med=${medicine.id}`} className="block rounded-2xl p-4 glow-card glow-card-hover">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400/20 to-emerald-400/10 border border-teal-400/25 flex items-center justify-center shrink-0">
                        <span className="text-teal-300 font-bold">{p.name?.[0]?.toUpperCase()}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <p className="font-semibold text-foreground truncate">{p.name}</p>
                          {p.verified && <BadgeCheck className="h-4 w-4 text-teal-400 shrink-0" />}
                        </div>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-teal-400/70" />
                          {p.city || p.address}
                          {dist != null && <span className="text-teal-400/80"> · {formatDistance(dist)}</span>}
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
                  <div className="flex items-center justify-between mt-3">
                    {s.last_updated_by_pharmacy && (
                      <p className="text-[11px] text-muted-foreground/70 flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Actualizado {timeAgo(s.last_updated_by_pharmacy)}
                      </p>
                    )}
                    {routeUrl && (
                      <span
                        onClick={(e) => { e.preventDefault(); window.open(routeUrl, '_blank'); }}
                        className="text-[11px] text-teal-300 flex items-center gap-1 hover:underline"
                      >
                        <Navigation className="h-3 w-3" /> Cómo llegar
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}