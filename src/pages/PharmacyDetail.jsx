import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { getPublicPharmacy, loadPharmacyStock, getPublicMedicine } from '@/lib/catalogo';
import { base44 } from '@/api/base44Client';
import { cargarServicios, serviciosDeFarmacia } from '@/lib/servicios';
import ServiciosFarmacia from '@/components/pharmacy/ServiciosFarmacia';
import Icono from '@/components/icons/Icono';
import { Button } from '@/components/ui/button';
import PharmacyMap from '@/components/pharmacy/PharmacyMap';
import RequestedMedicines from '@/components/pharmacy/RequestedMedicines';
import PharmacyInventory from '@/components/pharmacy/PharmacyInventory';
import SubscribeButton from '@/components/pharmacy/SubscribeButton';
import { useSubscription } from '@/lib/subscriptions';
import PharmacyHours from '@/components/pharmacy/PharmacyHours';
import FacadePhoto from '@/components/pharmacy/FacadePhoto';
import { estadoDe } from '@/lib/pharmacyEstado';
import OpenStatusBadge from '@/components/pharmacy/OpenStatusBadge';
import { haversineKm, formatDistance } from '@/lib/geo';
import { registrarEventos } from '@/lib/eventos';
import LocationBar from '@/components/search/LocationBar';
import { leerZona, centroDe } from '@/lib/zona';
import { usePageMeta } from '@/lib/seo';
import PharmacyActionsBar from '@/components/pharmacy/PharmacyActionsBar';

function initials(name = '') {
  return name.replace(/^farmacia\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'F';
}

function whatsappNumber(phone = '') {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  return digits.startsWith('240') ? digits : `240${digits}`;
}

export default function PharmacyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // Medicamento(s) solicitados por el visitante; sin solicitud no se muestra ningun inventario.
  const requestedKey = searchParams.get('meds') || searchParams.get('med') || '';
  const requestedIds = useMemo(
    () => requestedKey.split(',').map(v => v.trim()).filter(Boolean),
    [requestedKey]
  );
  const [pharmacy, setPharmacy] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [medicines, setMedicines] = useState({});
  const [serviciosFarmacia, setServiciosFarmacia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [zona, setZona] = useState(leerZona);
  const [shared, setShared] = useState(false);
  const sub = useSubscription(id);

  // Titulo propio: "Farmacia Isabel 2 – Bata | FarmaGuinea"
  usePageMeta({
    title: pharmacy
      ? `${pharmacy.name}${pharmacy.city ? ` – ${pharmacy.city}` : ''} | FarmaGuinea`
      : undefined,
    description: pharmacy
      ? `${pharmacy.name}${pharmacy.city ? ` en ${pharmacy.city}` : ''}: horario, teléfono, WhatsApp y medicamentos disponibles.`
      : undefined,
  });

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      getPublicPharmacy(id),
      loadPharmacyStock(id),
      cargarServicios(),
      base44.entities.ServicioFarmacia.filter({ farmacia_id: id }).catch(() => []),
    ]).then(async ([p, all, catalogoServicios, registrosServicios]) => {
      setPharmacy(p);
      setServiciosFarmacia(serviciosDeFarmacia(registrosServicios, catalogoServicios, id));
      setStocks(requestedIds.length ? all.filter(x => requestedIds.includes(x.medicine_id)) : []);
      const meds = {};
      await Promise.all(requestedIds.map(async (mid) => {
        const m = await getPublicMedicine(mid).catch(() => null);
        if (m) meds[mid] = m;
      }));
      setMedicines(meds);
      setLoading(false);
    });
  }, [id, requestedIds]);

  // Ubicacion ya elegida en el dispositivo (nunca se pide el GPS aqui)
  const userLocation = useMemo(
    () => (zona.gps && typeof zona.lat === 'number' ? { lat: zona.lat, lon: zona.lon } : centroDe(zona.city)),
    [zona]
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 lg:px-8">
        <div className="h-40 animate-pulse rounded-xl bg-muted" />
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map(i => <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />)}
        </div>
      </div>
    );
  }
  if (!pharmacy) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center lg:px-8">
        <p className="font-semibold text-foreground">Farmacia no encontrada</p>
        <p className="mt-1 text-sm text-muted-foreground">Puede que el enlace no sea correcto o que la farmacia ya no esté publicada.</p>
        <Button variant="outline" className="mt-5" onClick={() => navigate('/')}>Ir al inicio</Button>
      </div>
    );
  }

  const hasCoords = typeof pharmacy.latitude === 'number' && typeof pharmacy.longitude === 'number';
  const distance = hasCoords && userLocation
    ? haversineKm(userLocation.lat, userLocation.lon, pharmacy.latitude, pharmacy.longitude)
    : null;
  const routeUrl = hasCoords
    ? `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`
    : null;
  const wa = whatsappNumber(pharmacy.phone);
  const fullAddress = [pharmacy.address, pharmacy.street, pharmacy.city].filter(Boolean).join(', ');

  const share = async () => {
    const url = `${window.location.origin}/pharmacy/${pharmacy.id}`;
    try {
      if (navigator.share) await navigator.share({ title: pharmacy.name, url });
      else {
        await navigator.clipboard.writeText(url);
        setShared(true);
        setTimeout(() => setShared(false), 1800);
      }
    } catch { /* cancelado */ }
  };

  const removeRequested = (medId) => {
    const ids = requestedIds.filter(x => x !== medId);
    setSearchParams(ids.length ? { meds: ids.join(',') } : {}, { replace: true });
  };

  const facts = [
    { icon: 'pin', label: 'Dirección', value: fullAddress },
    { icon: 'route', label: 'Referencia cercana', value: pharmacy.reference_point },
    { icon: 'phone-call', label: 'Teléfono', value: pharmacy.phone, href: pharmacy.phone ? `tel:${pharmacy.phone}` : null },
    { icon: 'user', label: 'Farmacéutico titular', value: pharmacy.owner_name },
  ].filter(f => f.value);

  return (
    <div>
      <div className="mx-auto max-w-6xl px-4 pt-3">
        <LocationBar onChange={setZona} />
      </div>

      {/* Cabecera de la farmacia */}
      <section className="border-b border-border bg-gradient-to-b from-emerald-50/70 to-background">
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-6 lg:px-8 lg:pb-10">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <Icono nombre="left" size={18} /> Volver
          </button>

          <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-primary text-xl font-bold text-primary-foreground shadow-sm lg:h-20 lg:w-20 lg:text-2xl">
                {initials(pharmacy.name)}
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight text-foreground lg:text-4xl">{pharmacy.name}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {estadoDe(pharmacy) === 'verificada' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                      <Icono nombre="verified" size={16} />
                      Verificada{pharmacy.license_number ? ` · Licencia nº ${pharmacy.license_number}` : ''}
                    </span>
                  )}
                  <OpenStatusBadge pharmacy={pharmacy} />
                  {pharmacy.city && (
                    <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                      <Icono nombre="pin" size={16} /> {pharmacy.city}
                      {distance != null && <span className="font-medium text-foreground"> · a {formatDistance(distance)}</span>}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {pharmacy.phone && (
                <Button asChild>
                  <a
                    href={`tel:${pharmacy.phone}`}
                    onClick={() => registrarEventos([{ farmacia_id: pharmacy.id, tipo: 'clic_llamar' }])}
                  >
                    <Icono nombre="phone-call" size={18} /> Llamar
                  </a>
                </Button>
              )}
              {wa && (
                <Button asChild className="bg-[#25D366] text-white hover:bg-[#1EBE5A]">
                  <a
                    href={`https://wa.me/${wa}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Escribir por WhatsApp a ${pharmacy.name}`}
                    onClick={() => registrarEventos([{ farmacia_id: pharmacy.id, tipo: 'clic_whatsapp' }])}
                  >
                    <Icono nombre="whatsapp" size={20} /> WhatsApp
                  </a>
                </Button>
              )}
              {routeUrl && (
                <Button asChild variant="outline">
                  <a
                    href={routeUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => registrarEventos([{ farmacia_id: pharmacy.id, tipo: 'clic_como_llegar' }])}
                  >
                    <Icono nombre="route" size={18} /> Cómo llegar
                  </a>
                </Button>
              )}
              {sub.isSubscribed && <SubscribeButton sub={sub} pharmacyName={pharmacy.name} />}
              <Button variant="ghost" onClick={share}>
                {shared ? <Icono nombre="check" size={18} className="text-primary" /> : <Icono nombre="share" size={18} />} {shared ? 'Enlace copiado' : 'Compartir'}
              </Button>
            </div>
          </div>

          <FacadePhoto uri={pharmacy.facade_photo_url} name={pharmacy.name} />
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-28 pt-8 md:pb-10 lg:grid-cols-[1fr_400px] lg:gap-10 lg:px-8 lg:py-10">
        <div className="space-y-8">
          {/* Lo que el visitante busco: solo para suscriptores y para la propia farmacia */}
          {requestedIds.length > 0 && sub.hasAccess && (
            <section className="surface p-5 lg:p-6">
              <h2 className="text-lg font-semibold text-foreground">
                {requestedIds.length > 1 ? 'Los medicamentos que buscas' : 'El medicamento que buscas'}
              </h2>
              <RequestedMedicines
                requestedIds={requestedIds}
                stocks={stocks}
                medicines={medicines}
                onRemove={removeRequested}
              />
            </section>
          )}

          {serviciosFarmacia.length > 0 && (
            <section className="surface p-5 lg:p-6">
              <h2 className="text-lg font-semibold text-foreground">Servicios</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Lo que puedes hacer en {pharmacy.name}, con precio orientativo.
              </p>
              <ServiciosFarmacia items={serviciosFarmacia} />
            </section>
          )}

          {/* Inventario disponible: solo suscriptores (y la propia farmacia) */}
          {sub.hasAccess ? (
            <section className="surface p-5 lg:p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Medicamentos disponibles</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Lo que tiene ahora mismo {pharmacy.name}. Precios orientativos.</p>
                </div>
                {sub.isSubscribed && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
                    <Icono nombre="bell-ring" size={14} /> Suscrito
                  </span>
                )}
              </div>
              <PharmacyInventory pharmacyId={pharmacy.id} />
            </section>
          ) : !sub.loading && (
            <section className="overflow-hidden rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5 lg:p-6">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Icono nombre="lock" size={20} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-foreground">Consulta todo lo que tiene esta farmacia</h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Suscríbete a {pharmacy.name} para buscar entre todos sus medicamentos disponibles y recibir
                    un aviso cada vez que incorpore uno nuevo. Es gratis.
                  </p>
                  <ul className="mt-3 space-y-1.5 text-sm text-foreground">
                    <li className="flex items-center gap-2"><Icono nombre="check" size={18} className="text-primary" /> Buscador propio de la farmacia</li>
                    <li className="flex items-center gap-2"><Icono nombre="check" size={18} className="text-primary" /> Avisos de medicamentos nuevos</li>
                  </ul>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <SubscribeButton sub={sub} pharmacyName={pharmacy.name} />
                    <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">o usa el buscador general</Link>
                  </div>
                  {!sub.isAuthenticated && (
                    <p className="mt-2 text-xs text-muted-foreground">Necesitas iniciar sesión para suscribirte.</p>
                  )}
                </div>
              </div>
            </section>
          )}

          {pharmacy.description && (
            <section>
              <h2 className="text-lg font-semibold text-foreground">Sobre la farmacia</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{pharmacy.description}</p>
            </section>
          )}
        </div>

        <aside className="space-y-4">
          <div className="surface divide-y divide-border">
            {facts.map(f => (
              <div key={f.label} className="flex gap-3 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10">
                  <Icono nombre={f.icon} size={18} className="text-primary" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{f.label}</p>
                  {f.href
                    ? <a href={f.href} className="text-sm font-medium text-foreground hover:text-primary">{f.value}</a>
                    : <p className="text-sm font-medium text-foreground">{f.value}</p>}
                </div>
              </div>
            ))}
          </div>
          <PharmacyHours pharmacy={pharmacy} />
          <PharmacyMap pharmacy={pharmacy} userLocation={userLocation} />
        </aside>
      </div>

      {/* Acciones fijas abajo en movil: siempre visibles al hacer scroll */}
      <PharmacyActionsBar
        phone={pharmacy.phone}
        whatsapp={wa}
        routeUrl={routeUrl}
        onCall={() => registrarEventos([{ farmacia_id: pharmacy.id, tipo: 'clic_llamar' }])}
        onWhatsApp={() => registrarEventos([{ farmacia_id: pharmacy.id, tipo: 'clic_whatsapp' }])}
        onRoute={() => registrarEventos([{ farmacia_id: pharmacy.id, tipo: 'clic_como_llegar' }])}
      />
    </div>
  );
}