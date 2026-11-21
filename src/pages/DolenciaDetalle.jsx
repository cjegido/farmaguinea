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
    <div className="mx-auto max-w-[720px] px-4 pb-8 pt-3 lg:px-0">
      <Link to="/dolencias" className="inline-flex h-11 items-center gap-1 text-[15px] font-medium text-muted-foreground">
        <ArrowLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /> Dolencias
      </Link>

      <div className="mt-2">
        <DolenciaCard dolencia={dolencia} ciudad={ciudad} servicio={servicio} tratamiento={tratamiento} />
      </div>

      <div className="mt-6 border-t border-border pt-4">
        <h2 className="rotulo">Para aliviar los síntomas</h2>
        {alivio.length === 0 ? (
          <p className="mt-2 text-[15px] text-muted-foreground">No hay medicamentos de venta libre registrados.</p>
        ) : (
          <ul className="mt-1">
            {alivio.map((m) => (
              <li key={m.id}>
                <Link to={`/medicamento/${m.id}`} className="fila">
                  <span className="min-w-0 flex-1 truncate text-[17px] font-semibold text-foreground">{m.name}</span>
                  <span className={`flex shrink-0 items-center gap-1.5 text-[13px] ${stats[m.id]?.count > 0 ? 'text-primary' : 'text-muted-foreground'}`}>
                    <span className="punto" aria-hidden="true" />
                    {stats[m.id]?.count > 0 ? `En ${stats[m.id].count} farmacia${stats[m.id].count === 1 ? '' : 's'}` : 'Sin stock'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-[13px] leading-[1.4] text-muted-foreground">
          Información orientativa. Confirma siempre con tu farmacéutico o médico.
        </p>
      </div>
    </div>
  );
}