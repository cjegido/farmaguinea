import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { store } from '@/lib/dataStore';
import { ArrowLeft, BadgeCheck } from 'lucide-react';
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

  if (loading) {
    return (
      <div className="app-gradient-bg min-h-screen">
        <div className="mx-auto max-w-lg px-4 py-12 text-sm text-muted-foreground lg:max-w-5xl lg:px-8">Cargando...</div>
      </div>
    );
  }
  if (!pharmacy) {
    return (
      <div className="app-gradient-bg min-h-screen">
        <div className="mx-auto max-w-lg px-4 py-12 text-sm text-muted-foreground lg:max-w-5xl lg:px-8">Farmacia no encontrada.</div>
      </div>
    );
  }

  const rows = [
    ['Calle / barrio', pharmacy.street],
    ['Ciudad', pharmacy.city],
    ['Telefono', pharmacy.phone],
    ['Horario', pharmacy.opening_hours],
  ].filter(([, value]) => Boolean(value));

  return (
    <div className="app-gradient-bg min-h-screen">
      <div className="mx-auto max-w-lg px-4 py-6 lg:max-w-5xl lg:px-8 lg:py-10">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Volver
        </button>

        <div className="mt-7 grid gap-10 lg:mt-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
          <div>
            <p className="eyebrow">{pharmacy.city || 'Ficha de farmacia'}</p>
            <div className="mt-3 flex items-start gap-2">
              <h1 className="font-display text-[2rem] font-medium leading-[1.08] tracking-[-0.02em] text-foreground lg:text-[2.5rem]">
                {pharmacy.name}
              </h1>
              {pharmacy.verified && <BadgeCheck className="mt-1.5 h-5 w-5 shrink-0 text-primary" />}
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">{pharmacy.address}</p>

            {rows.length > 0 && (
              <dl className="mt-8 border-t border-border">
                {rows.map(([label, value]) => (
                  <div key={label} className="flex items-baseline justify-between gap-6 border-b border-border py-3.5">
                    <dt className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{label}</dt>
                    <dd className="text-right text-sm text-foreground">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          <div>
            <PharmacyMap pharmacy={pharmacy} userLocation={userLocation} />
          </div>
        </div>

        <div className="mt-10 lg:mt-16">
          <RequestedMedicines requestedIds={requestedIds} stocks={stocks} medicines={medicines} />
        </div>
      </div>
    </div>
  );
}