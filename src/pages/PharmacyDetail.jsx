import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { store } from '@/lib/dataStore';
import { ArrowLeft, MapPin, Phone, Clock, BadgeCheck, Navigation } from 'lucide-react';
import PharmacyMap from '@/components/pharmacy/PharmacyMap';
import RequestedMedicines from '@/components/pharmacy/RequestedMedicines';

export default function PharmacyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Medicamento(s) solicitados por el visitante; sin solicitud no se muestra ningun inventario.
  const requestedKey = searchParams.get('meds') || searchParams.get('med') || '';
  const requestedIds = useMemo(
    () => requestedKey.split(',').map(v => v.trim()).filter(Boolean),
    [requestedKey]
  );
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
      requestedIds.length
        ? store.StockItem.filter({ pharmacy_id: id, medicine_id: { $in: requestedIds } }).catch(() => [])
        : Promise.resolve([]),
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
  }, [id, requestedIds]);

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
            {pharmacy.street && <p className="flex items-center gap-2"><Navigation className="h-4 w-4 text-teal-400/70" /> {pharmacy.street}</p>}
            {pharmacy.city && <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-teal-400/70" /> {pharmacy.city}</p>}
            {pharmacy.phone && <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-teal-400/70" /> {pharmacy.phone}</p>}
            {pharmacy.opening_hours && <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-teal-400/70" /> {pharmacy.opening_hours}</p>}
          </div>
        </div>

        <div className="mb-6">
          <PharmacyMap pharmacy={pharmacy} userLocation={userLocation} />
        </div>

        <RequestedMedicines requestedIds={requestedIds} stocks={stocks} medicines={medicines} />
      </div>
    </div>
  );
}