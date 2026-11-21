import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { loadPublicData } from '@/lib/catalogo';
import { medicineStats } from '@/lib/stockStatus';
import { cargarServicios } from '@/lib/servicios';
import { medicamentosPorPrincipio } from '@/lib/dolencias';
import { leerZona } from '@/lib/zona';
import DolenciaCard from '@/components/dolencias/DolenciaCard';
import { usePageMeta } from '@/lib/seo';

export default function DolenciaDetalle() {
  const { id } = useParams();
  const ciudad = leerZona().city;
  const [dolencia, setDolencia] = useState(null);
  const [medicines, setMedicines] = useState([]);
  const [stats, setStats] = useState({});
  const [servicios, setServicios] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    Promise.all([
      base44.entities.Dolencia.get(id).catch(() => null),
      loadPublicData().catch(() => ({ medicines: [], stockItems: [] })),
      cargarServicios().catch(() => []),
    ])
      .then(([d, datos, serv]) => {
        setDolencia(d);
        setMedicines(datos.medicines || []);
        setStats(medicineStats(datos.stockItems || []));
        setServicios(serv || []);
      })
      .finally(() => setCargando(false));
  }, [id]);

  usePageMeta({
    title: dolencia
      ? `${dolencia.nombre}: test y farmacias${ciudad ? ` en ${ciudad}` : ''} | FarmaGuinea`
      : 'Dolencia | FarmaGuinea',
    description: dolencia?.descripcion_corta || undefined,
  });

  useEffect(() => {
    if (cargando || dolencia) return;
    const meta = document.createElement('meta');
    meta.name = 'prerender-status-code';
    meta.content = '404';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [cargando, dolencia]);

  const servicio = useMemo(() => {
    const ids = dolencia?.servicios_relacionados || [];
    return (servicios || []).find((s) => ids.includes(s.id)) || null;
  }, [dolencia, servicios]);

  const alivio = useMemo(
    () => (dolencia ? medicamentosPorPrincipio(medicines, dolencia.medicamentos_alivio, { soloVentaLibre: true, soloSimple: true }) : []),
    [dolencia, medicines]
  );

  const tratamiento = useMemo(
    () => (dolencia ? medicamentosPorPrincipio(medicines, dolencia.medicamentos_tratamiento, { soloVentaLibre: false }) : []),
    [dolencia, medicines]
  );

  if (cargando) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6">
        <div className="h-40 animate-pulse rounded-xl bg-muted" aria-hidden="true" />
      </div>
    );
  }

  if (!dolencia) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 text-center">
        <p className="text-sm font-semibold text-foreground">No encontramos esta dolencia.</p>
        <Link to="/dolencias" className="mt-2 inline-block text-sm text-primary underline underline-offset-4">
          Ver todas las dolencias
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pb-8 pt-3">
      <Link to="/dolencias" className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Dolencias
      </Link>

      <div className="surface mt-3 overflow-hidden">
        <DolenciaCard dolencia={dolencia} ciudad={ciudad} servicio={servicio} tratamiento={tratamiento} />
      </div>

      <div className="surface mt-3 p-4">
        <p className="text-sm font-semibold text-foreground">Para aliviar los síntomas</p>
        {alivio.length === 0 ? (
          <p className="mt-1 text-xs text-muted-foreground">No hay medicamentos de venta libre registrados.</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {alivio.map((m) => (
              <li key={m.id}>
                <Link to={`/medicamento/${m.id}`} className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-sm text-foreground">{m.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {stats[m.id]?.count > 0 ? `${stats[m.id].count} farmacia${stats[m.id].count === 1 ? '' : 's'}` : 'Sin stock ahora'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
          Información orientativa. Confirma siempre con tu farmacéutico o médico.
        </p>
      </div>
    </div>
  );
}