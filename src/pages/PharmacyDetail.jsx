import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { getPublicPharmacy, loadPharmacyStock, getPublicMedicine } from '@/lib/catalogo';
import { base44 } from '@/api/base44Client';
import { cargarServicios, serviciosDeFarmacia } from '@/lib/servicios';
import ServiciosFarmacia from '@/components/pharmacy/ServiciosFarmacia';
import {
  ArrowLeft, BadgeCheck, MapPin, Phone, Navigation, Share2, MessageCircle, Check, Landmark, Lock, BellRing, UserRound,
} from 'lucide-react';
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
    { icon: MapPin, label: 'Dirección', value: fullAddress },
    { icon: Landmark, label: 'Referencia cercana', value: pharmacy.reference_point },
    { icon: Phone, label: 'Teléfono', value: pharmacy.phone, href: pharmacy.phone ? `tel:${pharmacy.phone}` : null },
    { icon: UserRound, label: 'Farmacéutico titular', value: pharmacy.owner_name },
  ].filter(f => f.value);

  return (
    <div>
      <div className="mx-auto max-w-6xl px-4 pt-3">
        <LocationBar onChange={setZona} />
      </div>

      {/* Cabecera de la farmacia: foto a ancho completo y nombre grande */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-[1100px] px-4 lg:px-6">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex h-11 items-center gap-1.5 text-[15px] text-muted-foreground"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /> Volver
          </button>
        </div>

        <FacadePhoto uri={pharmacy.facade_photo_url} name={pharmacy.name} />

        <div className="mx-auto max-w-[1100px] px-4 pb-6 pt-4 lg:px-6">
          <h1 className="text-[26px] font-bold leading-[1.2] tracking-tight text-foreground">{pharmacy.name}</h1>

          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <OpenStatusBadge pharmacy={pharmacy} />
            {estadoDe(pharmacy) === 'verificada' && (
              <span className="text-[13px] text-muted-foreground">
                Verificada{pharmacy.license_number ? ` · Licencia nº ${pharmacy.license_number}` : ''}
              </span>
            )}
          </div>

          <p className="mt-2 text-[15px] leading-[1.4] text-muted-foreground">
            {[pharmacy.street, pharmacy.city].filter(Boolean).join(', ')}
            {distance != null ? ` · a ${formatDistance(distance)}` : ''}
            {pharmacy.reference_point ? ` · ${pharmacy.reference_point}` : ''}
          </p>

          {/* En escritorio las acciones van aqui; en movil, en la barra fija */}
          <div className="mt-4 hidden flex-wrap gap-2 md:flex">
            {wa && (
              <Button asChild>
                <a
                  href={`https://wa.me/${wa}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => registrarEventos([{ farmacia_id: pharmacy.id, tipo: 'clic_whatsapp' }])}
                >
                  <MessageCircle className="h-5 w-5" strokeWidth={1.75} /> WhatsApp
                </a>
              </Button>
            )}
            {pharmacy.phone && (
              <Button asChild variant="outline">
                <a
                  href={`tel:${pharmacy.phone}`}
                  onClick={() => registrarEventos([{ farmacia_id: pharmacy.id, tipo: 'clic_llamar' }])}
                >
                  <Phone className="h-5 w-5" strokeWidth={1.75} /> Llamar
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
                  <Navigation className="h-5 w-5" strokeWidth={1.75} /> Cómo llegar
                </a>
              </Button>
            )}
            {sub.isSubscribed && <SubscribeButton sub={sub} pharmacyName={pharmacy.name} />}
            <Button variant="ghost" onClick={share}>
              <Share2 className="h-5 w-5" strokeWidth={1.75} /> {shared ? 'Enlace copiado' : 'Compartir'}
            </Button>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-28 pt-8 md:pb-10 lg:grid-cols-[1fr_400px] lg:gap-10 lg:px-8 lg:py-10">
        <div className="space-y-8">
          {/* Lo que el visitante busco en el buscador publico */}
          {requestedIds.length > 0 && (
            <section>
              <h2 className="text-[17px] font-semibold text-foreground">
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
            <section className="border-t border-border pt-4">
              <h2 className="text-[17px] font-semibold text-foreground">Servicios</h2>
              <p className="mt-1 text-[15px] text-muted-foreground">
                Lo que puedes hacer en {pharmacy.name}, con precio orientativo.
              </p>
              <ServiciosFarmacia items={serviciosFarmacia} />
            </section>
          )}

          {/* Inventario disponible: solo suscriptores (y la propia farmacia) */}
          {sub.hasAccess ? (
            <section className="border-t border-border pt-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-[17px] font-semibold text-foreground">Medicamentos disponibles</h2>
                  <p className="mt-1 text-[15px] text-muted-foreground">Lo que tiene ahora mismo {pharmacy.name}. Precios orientativos.</p>
                </div>
                {sub.isSubscribed && <span className="text-[13px] text-primary">Suscrito</span>}
              </div>
              <PharmacyInventory pharmacyId={pharmacy.id} />
            </section>
          ) : !sub.loading && (
            <section className="border-t border-border pt-4">
              <h2 className="text-[17px] font-semibold text-foreground">Consulta todo lo que tiene esta farmacia</h2>
              <p className="mt-1 text-[15px] leading-[1.4] text-muted-foreground">
                Suscríbete a {pharmacy.name} para buscar entre todos sus medicamentos disponibles y recibir
                un aviso cada vez que incorpore uno nuevo. Es gratis.
              </p>
              <ul className="mt-2 space-y-1 text-[15px] text-foreground">
                <li>· Buscador propio de la farmacia</li>
                <li>· Avisos de medicamentos nuevos</li>
              </ul>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <SubscribeButton sub={sub} pharmacyName={pharmacy.name} />
                <Link to="/" className="text-[15px] text-muted-foreground hover:text-foreground">o usa el buscador general</Link>
              </div>
              {!sub.isAuthenticated && (
                <p className="mt-2 text-[13px] text-muted-foreground">Necesitas iniciar sesión para suscribirte.</p>
              )}
            </section>
          )}

          {pharmacy.description && (
            <section className="border-t border-border pt-4">
              <h2 className="text-[17px] font-semibold text-foreground">Sobre la farmacia</h2>
              <p className="mt-2 max-w-2xl text-[15px] leading-[1.4] text-muted-foreground">{pharmacy.description}</p>
            </section>
          )}
        </div>

        <aside className="space-y-4">
          <div className="surface">
            {facts.map(f => (
              <div key={f.label} className="border-b border-border px-4 py-3 last:border-b-0">
                <p className="text-[13px] text-muted-foreground">{f.label}</p>
                {f.href
                  ? <a href={f.href} className="num text-[15px] font-medium text-foreground">{f.value}</a>
                  : <p className="text-[15px] font-medium text-foreground">{f.value}</p>}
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