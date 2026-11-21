import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Phone, MessageCircle, MapPin, ChevronRight } from 'lucide-react';
import { openStatus } from '@/lib/openingHours';
import { haversineKm, formatDistance } from '@/lib/geo';
import { enlaceWhatsAppFarmaGuinea } from '@/lib/contacto';
import {
  buscarServicio, xaf, numeroWhatsapp, mensajeServicio, registrarBusquedaServicio,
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

  const nombre = encontrado.nombre.toLowerCase();

  return (
    <section className="mt-6 border-t border-border pt-3">
      <div className="pb-1">
        <h2 className="text-[17px] font-semibold leading-tight text-foreground">
          {titulo || `Farmacias que hacen ${nombre}${ciudad ? ` en ${ciudad}` : ''}`}
        </h2>
        {lista.length > 0 && (
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            {lista.length} farmacia{lista.length === 1 ? '' : 's'}{ciudad ? ` en ${ciudad}` : ''} · abiertas primero
          </p>
        )}
      </div>

      {lista.length === 0 ? (
        <div className="py-2">
          <p className="text-[15px] leading-[1.4] text-foreground">
            Aún no tenemos farmacias con {nombre}{ciudad ? ` en ${ciudad}` : ''}.
          </p>
          <a
            href={enlaceWhatsAppFarmaGuinea(`Hola FarmaGuinea, busco ${encontrado.nombre}${ciudad ? ` en ${ciudad}` : ''}. ¿Me ayudáis?`)}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex h-11 items-center gap-2 text-[15px] font-medium text-primary"
          >
            <MessageCircle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /> Pregúntanos por WhatsApp
          </a>
        </div>
      ) : (
        <ul>
          {lista.slice(0, 5).map(({ p, oferta, km }) => {
            const wa = numeroWhatsapp(p.whatsapp || p.phone);
            const st = openStatus(p);
            const tipo = p.tipo_establecimiento === 'laboratorio'
              ? 'Laboratorio'
              : p.tipo_establecimiento === 'centro_salud' ? 'Centro de salud' : '';
            return (
              <li key={p.id} className="fila items-start">
                <div className="min-w-0 flex-1">
                  <Link to={`/pharmacy/${p.id}`} className="block truncate text-[17px] font-semibold text-foreground">
                    {p.name}
                  </Link>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[15px] text-muted-foreground">
                    <MapPin className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    {[p.street, p.city].filter(Boolean).join(', ') || p.address}
                    {tipo ? ` · ${tipo}` : ''}
                    {km != null ? ` · ${formatDistance(km)}` : ''}
                  </p>
                  <p className={`mt-1 inline-flex items-center gap-1.5 text-[13px] ${st.status === 'closed' ? 'text-muted-foreground' : 'text-primary'}`}>
                    <span className="punto" aria-hidden="true" />
                    {st.status === 'open' ? st.label : st.detail}
                  </p>
                </div>

                <span className="num shrink-0 pt-0.5 text-[15px] font-semibold text-foreground">
                  {oferta.precio_xaf ? `${xaf(oferta.precio_xaf)} XAF` : <span className="font-normal text-muted-foreground">A consultar</span>}
                </span>

                <span className="flex shrink-0 gap-1">
                  {p.phone && (
                    <a
                      href={`tel:${p.phone}`}
                      aria-label={`Llamar a ${p.name}`}
                      className="flex h-11 w-11 items-center justify-center text-muted-foreground"
                    >
                      <Phone className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    </a>
                  )}
                  {wa && (
                    <a
                      href={`https://wa.me/${wa}?text=${encodeURIComponent(mensajeServicio(encontrado))}`}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`WhatsApp de ${p.name}`}
                      className="flex h-11 w-11 items-center justify-center text-primary"
                    >
                      <MessageCircle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    </a>
                  )}
                  <Link to={`/pharmacy/${p.id}`} aria-label={`Ver ${p.name}`} className="flex h-11 w-9 items-center justify-center">
                    <ChevronRight className="h-5 w-5 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}