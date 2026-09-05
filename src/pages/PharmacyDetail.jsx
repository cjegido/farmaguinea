import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { store } from '@/lib/dataStore';
import { ArrowLeft, MapPin, Phone, Clock, BadgeCheck, Package, Navigation } from 'lucide-react';
import PharmacyMap from '@/components/pharmacy/PharmacyMap';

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

export default function PharmacyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [pharmacy, setPharmacy] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [medicines, setMedicines] = useState({});
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      store.Pharmacy.get(id).catch(() => null),
      store.StockItem.filter({ pharmacy_id: id }).catch(() => []),
    ]).then(async ([p, s]) => {
      setPharmacy(p);
      setStocks(s);
      const ids = [...new Set(s.map(x => x.medicine_id))];
      const meds = {};
      await Promise.all(ids.map(mid =>
        store.Medicine.get(mid).then(m => { meds[mid] = m; }).catch(() => {})
      ));
      setMedicines(meds);
      setLoading(false);
    });
  }, [id]);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
        () => {},
        { timeout: 8000, enableHighAccuracy: true }
      );
    }
  }, []);

  if (loading) return <div className="app-gradient-bg min-h-screen"><div className="max-w-lg mx-auto px-4 py-10 text-center text-muted-foreground">Cargando...</div></div>;
  if (!pharmacy) return <div className="app-gradient-bg min-h-screen"><div className="max-w-lg mx-auto px-4 py-10 text-center text-muted-foreground">Farmacia no encontrada.</div></div>;

  return (
    <div className="app-gradient-bg min-h-screen">
      <div className="max-w-lg mx-auto px-4 py-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-muted-foreground mb-4 text-sm hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Volver
        </button>

        <div className="glow-card rounded-2xl p-5 mb-4">
          <div className="flex items-start gap-3">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-400/20 to-emerald-400/10 border border-teal-400/25 flex items-center justify-center shrink-0">
              <span className="text-teal-300 font-bold text-2xl">{pharmacy.name?.[0]?.toUpperCase()}</span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-xl font-bold text-foreground">{pharmacy.name}</h1>
                {pharmacy.verified && <BadgeCheck className="h-5 w-5 text-teal-400" />}
              </div>
              <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1"><MapPin className="h-4 w-4 text-teal-400/70" /> {pharmacy.address}</p>
            </div>
          </div>
          <div className="mt-4 space-y-1.5 text-sm text-muted-foreground">
            {pharmacy.city && <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-teal-400/70" /> {pharmacy.city}</p>}
            {pharmacy.phone && <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-teal-400/70" /> {pharmacy.phone}</p>}
            {pharmacy.opening_hours && <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-teal-400/70" /> {pharmacy.opening_hours}</p>}
          </div>
        </div>

        <div className="mb-6">
          <PharmacyMap pharmacy={pharmacy} userLocation={userLocation} />
        </div>

        <h2 className="font-semibold text-foreground mb-3">Medicamentos disponibles</h2>
        {stocks.length === 0 ? (
          <p className="text-muted-foreground text-sm">Esta farmacia aún no ha publicado medicamentos.</p>
        ) : (
          <div className="space-y-2.5">
            {stocks.map(s => {
              const m = medicines[s.medicine_id];
              const available = s.quantity > 0;
              return (
                <div key={s.id} className="glow-card rounded-xl p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">{m?.name || 'Medicamento'}</p>
                      {m?.active_ingredient && <p className="text-xs text-muted-foreground">{m.active_ingredient} · {m.concentration}</p>}
                      {m?.requires_prescription && <span className="inline-block mt-1 text-[10px] bg-amber-500/15 text-amber-400 px-2 py-0.5 rounded-full">Receta</span>}
                      {s.ubicacion_interna && <p className="text-[11px] text-muted-foreground/70 mt-1">Ubicación: {s.ubicacion_interna}</p>}
                      {s.last_updated_by_pharmacy && (
                        <p className="text-[11px] text-muted-foreground/70 flex items-center gap-1 mt-1">
                          <Clock className="h-3 w-3" /> Actualizado {timeAgo(s.last_updated_by_pharmacy)}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-teal-300">{Number(s.price).toLocaleString()} XAF</p>
                      <p className={`text-xs flex items-center gap-1 justify-end ${available ? 'text-teal-400' : 'text-red-400'}`}>
                        <Package className="h-3 w-3" /> {available ? `${s.quantity} en stock` : 'Agotado'}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}