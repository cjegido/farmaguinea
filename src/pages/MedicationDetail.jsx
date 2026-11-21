import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { store } from '@/lib/dataStore';
import { getPublicMedicine, loadStockForMedicine } from '@/lib/catalogo';
import { esFarmaciaPublica } from '@/lib/pharmacyEstado';
import { ArrowLeft, MapPin, BadgeCheck, Navigation, Clock, Pill, FileText, ChevronRight, Store } from 'lucide-react';
import { haversineKm, formatDistance } from '@/lib/geo';
import { availabilityByPharmacy, formatXAF, timeAgo } from '@/lib/stockStatus';
import { medicineSubtitle, looksLikeComposition } from '@/lib/medicineSanitize';
import OpenStatusBadge from '@/components/pharmacy/OpenStatusBadge';
import RecetaBadge from '@/components/search/RecetaBadge';
import LocationBar from '@/components/search/LocationBar';
import { leerZona, centroDe } from '@/lib/zona';
import { usePageMeta } from '@/lib/seo';

const FORMA_LABEL = {
  comprimidos: 'Comprimidos', capsulas: 'Cápsulas', jarabe: 'Jarabe',
  crema: 'Crema', inyectable: 'Inyectable', otros: 'Otros',
};

const CATEGORY_LABEL = {
  analgesico: 'Analgésico', antibiotico: 'Antibiótico', antihistaminico: 'Antihistamínico',
  cardiovascular: 'Cardiovascular', digestivo: 'Digestivo', respiratorio: 'Respiratorio',
  dermatologico: 'Dermatológico', antiparasitario: 'Antiparasitario', antimalarico: 'Antimalárico',
  vacuna: 'Vacuna', otros: 'Otros',
};

export default function MedicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [medicine, setMedicine] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [pharmacies, setPharmacies] = useState({});
  const [loading, setLoading] = useState(true);
  const [zona, setZona] = useState(leerZona);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      getPublicMedicine(id),
      loadStockForMedicine(id),
      store.Pharmacy.list().catch(() => []),
    ]).then(([med, list, pharms]) => {
      setMedicine(med);
      setStocks(list);
      const map = {};
      pharms.filter(esFarmaciaPublica).forEach(p => { map[p.id] = p; });
      setPharmacies(map);
      setLoading(false);
    });
  }, [id]);

  // Ubicacion ya elegida en el dispositivo (nunca se pide el GPS aqui)
  const userLocation = useMemo(
    () => (zona.gps && typeof zona.lat === 'number' ? { lat: zona.lat, lon: zona.lon } : centroDe(zona.city)),
    [zona]
  );

  // Una fila por farmacia (lotes sumados); las que solo tienen lotes agotados o caducados van aparte.
  const { rows, withoutStock } = useMemo(() => {
    const avail = availabilityByPharmacy(stocks)
      .map(a => {
        const p = pharmacies[a.pharmacy_id];
        if (!p) return null;
        const dist = userLocation && p.latitude && p.longitude
          ? haversineKm(userLocation.lat, userLocation.lon, p.latitude, p.longitude)
          : null;
        return { a, p, dist };
      })
      .filter(Boolean)
      .sort((x, y) => (x.dist != null && y.dist != null ? x.dist - y.dist : x.a.price - y.a.price));
    const withStock = new Set(avail.map(r => r.p.id));
    const others = [...new Set(stocks.map(s => s.pharmacy_id))]
      .filter(pid => !withStock.has(pid) && pharmacies[pid])
      .map(pid => pharmacies[pid]);
    return { rows: avail, withoutStock: others };
  }, [stocks, pharmacies, userLocation]);

  // Titulo propio: "Coartem – farmacias y precios en Bata | FarmaGuinea"
  const ciudad = rows.find((r) => r.p.city)?.p.city || 'Guinea Ecuatorial';
  usePageMeta({
    title: medicine ? `${medicine.name} – farmacias y precios en ${ciudad} | FarmaGuinea` : undefined,
    description: medicine
      ? `${medicine.name}: precio y farmacias con stock en ${ciudad}. Compara en XAF y contacta por WhatsApp.`
      : undefined,
  });

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 lg:px-8">
        <div className="h-36 animate-pulse rounded-xl bg-muted" />
        <div className="mt-6 space-y-3">{[0, 1, 2].map(i => <div key={i} className="h-20 animate-pulse rounded-xl bg-muted" />)}</div>
      </div>
    );
  }
  if (!medicine) {
    return <div className="mx-auto max-w-4xl px-4 py-16 text-center text-muted-foreground">Medicamento no encontrado.</div>;
  }

  // Registros antiguos guardaron la composicion en el principio activo
  const composition = looksLikeComposition(medicine.active_ingredient)
    ? medicine.active_ingredient
    : (medicine.description || '').match(/Composición:\s*([\s\S]+)/)?.[1];
  const prices = rows.map(r => r.a.price);
  const minPrice = prices.length ? Math.min(...prices) : null;
  const maxPrice = prices.length ? Math.max(...prices) : null;

  return (
    <div>
      <div className="mx-auto max-w-4xl px-4 pt-3">
        <LocationBar onChange={setZona} />
      </div>

      <section className="border-b border-border">
        <div className="mx-auto max-w-[720px] px-4 pb-6 pt-2 lg:px-0">
          <button onClick={() => navigate(-1)} className="inline-flex h-11 items-center gap-1.5 text-[15px] text-muted-foreground">
            <ArrowLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /> Volver
          </button>

          <div className="mt-1 min-w-0">
            <h1 className="text-[26px] font-bold leading-[1.2] tracking-tight text-foreground">{medicine.name}</h1>
            {medicine.active_ingredient && (
              <p className="mt-1 text-[15px] text-muted-foreground">
                {medicineSubtitle(medicine)}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
              {medicine.forma_farmaceutica && (
                <span>{FORMA_LABEL[medicine.forma_farmaceutica] || medicine.forma_farmaceutica}</span>
              )}
              {medicine.category && medicine.category !== 'otros' && (
                <span>{CATEGORY_LABEL[medicine.category] || medicine.category}</span>
              )}
              {medicine.requires_prescription && <RecetaBadge />}
            </div>
          </div>

          {medicine.nota_ficha && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="text-sm leading-relaxed text-amber-900">{medicine.nota_ficha}</p>
            </div>
          )}

          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-border bg-white px-4 py-3">
              <dt className="text-xs text-muted-foreground">Farmacias con stock</dt>
              <dd className="mt-0.5 text-xl font-semibold tabular-nums text-foreground">{rows.length}</dd>
            </div>
            <div className="rounded-lg border border-border bg-white px-4 py-3">
              <dt className="text-xs text-muted-foreground">Precio orientativo</dt>
              <dd className="mt-0.5 text-xl font-semibold tabular-nums text-foreground">
                {minPrice == null ? '—' : minPrice === maxPrice ? formatXAF(minPrice) : `${minPrice.toLocaleString('es-ES', { useGrouping: 'always' })}–${formatXAF(maxPrice)}`}
              </dd>
            </div>
            {medicine.manufacturer && (
              <div className="col-span-2 rounded-lg border border-border bg-white px-4 py-3 sm:col-span-1">
                <dt className="text-xs text-muted-foreground">Laboratorio</dt>
                <dd className="mt-0.5 truncate text-sm font-semibold text-foreground">
                  {medicine.manufacturer}{medicine.pais_fabricacion ? ` · ${medicine.pais_fabricacion}` : ''}
                </dd>
              </div>
            )}
          </dl>

          {composition && (
            <details className="mt-4 rounded-lg border border-border bg-white px-4 py-3">
              <summary className="cursor-pointer text-sm font-medium text-foreground">Composición</summary>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{composition}</p>
            </details>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 py-8 lg:px-8">
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground">Dónde comprarlo</h2>
          <span className="text-xs text-muted-foreground">{userLocation ? 'Ordenado por distancia' : 'Ordenado por precio'}</span>
        </div>

        {rows.length === 0 ? (
          <div className="surface px-6 py-10 text-center">
            <Store className="mx-auto h-8 w-8 text-muted-foreground/50" />
            <p className="mt-2 font-medium text-foreground">Ahora mismo ninguna farmacia lo tiene disponible</p>
            <p className="mt-1 text-sm text-muted-foreground">Vuelve a consultarlo más tarde o busca un medicamento equivalente.</p>
          </div>
        ) : (
          <div>
            {rows.map(({ a, p, dist }, i) => {
              const routeUrl = p.latitude && p.longitude
                ? `https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`
                : null;
              return (
                <Link
                  key={p.id}
                  to={`/pharmacy/${p.id}?med=${medicine.id}`}
                  className="fila group"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <p className="truncate text-[17px] font-semibold text-foreground">{p.name}</p>
                      <OpenStatusBadge pharmacy={p} showDetail={false} size="sm" />
                      {i === 0 && rows.length > 1 && (
                        <span className="text-[13px] text-muted-foreground">{dist != null ? 'Más cercana' : 'Mejor precio'}</span>
                      )}
                    </div>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[15px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" strokeWidth={1.75} /> {p.city || p.address}</span>
                      {dist != null && <span className="num font-medium text-foreground">{formatDistance(dist)}</span>}
                      {a.last_updated_by_pharmacy && (
                        <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4" strokeWidth={1.75} /> {timeAgo(a.last_updated_by_pharmacy)}</span>
                      )}
                      {routeUrl && (
                        <span
                          role="link"
                          onClick={(e) => { e.preventDefault(); window.open(routeUrl, '_blank'); }}
                          className="inline-flex items-center gap-1 font-medium text-primary"
                        >
                          <Navigation className="h-4 w-4" strokeWidth={1.75} /> Cómo llegar
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="num text-[17px] font-semibold text-foreground">{formatXAF(a.price)}</p>
                    <p className="mt-0.5 flex items-center justify-end gap-1.5 text-[13px] text-primary">
                      <span className="punto" aria-hidden="true" /> Disponible
                    </p>
                  </div>
                  <ChevronRight className="hidden h-5 w-5 shrink-0 text-muted-foreground sm:block" strokeWidth={1.75} />
                </Link>
              );
            })}
          </div>
        )}

        {withoutStock.length > 0 && (
          <p className="mt-5 text-xs text-muted-foreground">
            También lo trabajan, pero sin unidades disponibles ahora: {withoutStock.map(p => p.name).join(', ')}.
          </p>
        )}
      </div>
    </div>
  );
}