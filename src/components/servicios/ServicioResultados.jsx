import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Phone, MessageCircle, MapPin } from 'lucide-react';
import { openStatus } from '@/lib/openingHours';
import { haversineKm, formatDistance } from '@/lib/geo';
import { enlaceWhatsAppFarmaGuinea } from '@/lib/contacto';
import {
  buscarServicio, iconoServicio, xaf, numeroWhatsapp, mensajeServicio, registrarBusquedaServicio,
} from '@/lib/servicios';

// "Farmacias que hacen [servicio] en [ciudad]": se muestra al buscar un servicio
// o al entrar en una categoría relacionada (Tensión, Diabetes).
export default function ServicioResultados({
  texto = '', servicio = null, titulo = '', ciudad = '',
  farmacias = [], registros = [], servicios = [], userLocation = null,
}) {
  const encontrado = servicio || buscarServicio(servicios, texto);

  const lista = useMemo(() => {
    if (!encontrado) return [];
    const ofertas = registros.filter((r) => r.servicio_id === encontrado.id && r.disponible !== 'no');
    return farmacias
      .filter((p) => !ciudad || p.city === ciudad)
      .map((p) => ({ p, oferta: ofertas.find((o) => o.farmacia_id === p.id) }))
      .filter((x) => x.oferta)
      .map((x) => {
        const coords = typeof x.p.latitude === 'number' && typeof x.p.longitude === 'number';
        const km = coords && userLocation ? haversineKm(userLocation.lat, userLocation.lon, x.p.latitude, x.p.longitude) : null;
        return { ...x, km, abierta: openStatus(x.p).status === 'open' ? 0 : 1 };
      })
      .sort((a, b) => (a.abierta - b.abierta) || ((a.km ?? 999) - (b.km ?? 999)) || ((a.oferta.precio_xaf || 1e9) - (b.oferta.precio_xaf || 1e9)));
  }, [encontrado, farmacias, registros, ciudad, userLocation]);

  useEffect(() => {
    if (encontrado) registrarBusquedaServicio(encontrado, ciudad);
  }, [encontrado?.id, ciudad]);

  if (!encontrado) return null;

  const Icono = iconoServicio(encontrado.icono);
  const nombre = encontrado.nombre.toLowerCase();

  return (
    <section className="mt-3 overflow-hidden rounded-xl border border-primary/25 bg-card">
      <div className="flex items-center gap-2.5 border-b border-border bg-primary/5 px-3 py-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
          <Icono className="h-5 w-5 text-primary" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-tight text-foreground">
            {titulo || `Farmacias que hacen ${nombre}${ciudad ? ` en ${ciudad}` : ''}`}
          </p>
          {lista.length > 0 && (
            <p className="text-[11px] text-muted-foreground">
              {lista.length} farmacia{lista.length === 1 ? '' : 's'}{ciudad ? ` en ${ciudad}` : ''} · abiertas primero
            </p>
          )}
        </div>
      </div>

      {lista.length === 0 ? (
        <div className="p-3">
          <p className="text-xs leading-snug text-foreground">
            Aún no tenemos farmacias con {nombre}{ciudad ? ` en ${ciudad}` : ''}.
          </p>
          <a
            href={enlaceWhatsAppFarmaGuinea(`Hola FarmaGuinea, busco ${encontrado.nombre}${ciudad ? ` en ${ciudad}` : ''}. ¿Me ayudáis?`)}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground"
          >
            <MessageCircle className="h-4 w-4" /> Pregúntanos por WhatsApp
          </a>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {lista.slice(0, 5).map(({ p, oferta, km }) => {
            const wa = numeroWhatsapp(p.whatsapp || p.phone);
            return (
              <li key={p.id} className="flex items-start gap-2 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <Link to={`/pharmacy/${p.id}`} className="min-w-0 truncate text-sm font-semibold text-foreground">
                      {p.name}
                    </Link>
                    {p.tipo_establecimiento === 'laboratorio' && (
                      <span className="shrink-0 rounded-full bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">Laboratorio</span>
                    )}
                    {p.tipo_establecimiento === 'centro_salud' && (
                      <span className="shrink-0 rounded-full bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium text-purple-700">Centro de salud</span>
                    )}
                  </div>
                  <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                    <MapPin className="h-3 w-3 shrink-0" />
                    {[p.street, p.city].filter(Boolean).join(', ') || p.address}
                    {km != null && <span className="font-medium text-foreground"> · {formatDistance(km)}</span>}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {oferta.precio_xaf ? (
                      <span className="font-semibold text-foreground">{xaf(oferta.precio_xaf)} XAF</span>
                    ) : 'Precio a consultar'}
                    {oferta.horario ? ` · ${oferta.horario}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  {p.phone && (
                    <a
                      href={`tel:${p.phone}`}
                      aria-label={`Llamar a ${p.name}`}
                      className="flex h-10 w-10 items-center justify-center rounded-lg border border-input text-primary"
                    >
                      <Phone className="h-4 w-4" />
                    </a>
                  )}
                  {wa && (
                    <a
                      href={`https://wa.me/${wa}?text=${encodeURIComponent(mensajeServicio(encontrado))}`}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`WhatsApp de ${p.name}`}
                      className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}