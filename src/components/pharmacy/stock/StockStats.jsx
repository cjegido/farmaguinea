import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Search, Phone, MessageCircle, Navigation, PackageX } from '@/components/icons/IconosPanel';

const ICONOS = {
  aparicion_busqueda: Search,
  clic_llamar: Phone,
  clic_whatsapp: MessageCircle,
  clic_como_llegar: Navigation,
};

const TARJETAS = [
  { tipo: 'aparicion_busqueda', label: 'Veces que apareciste en búsquedas' },
  { tipo: 'clic_llamar', label: 'Clics en Llamar' },
  { tipo: 'clic_whatsapp', label: 'Clics en WhatsApp' },
  { tipo: 'clic_como_llegar', label: 'Clics en Cómo llegar' },
];

function aArray(res) {
  if (Array.isArray(res)) return res;
  return res?.items || [];
}

export default function StockStats({ pharmacyId }) {
  const [eventos, setEventos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let vivo = true;
    const desde = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    base44.entities.EventoFarmacia.filter({ farmacia_id: pharmacyId, dia: { $gte: desde } })
      .then((lista) => { if (vivo) setEventos(aArray(lista)); })
      .catch(() => {})
      .finally(() => { if (vivo) setLoading(false); });
    return () => { vivo = false; };
  }, [pharmacyId]);

  const totales = useMemo(() => {
    const mapa = {};
    eventos.forEach((e) => { mapa[e.tipo] = (mapa[e.tipo] || 0) + Number(e.veces || 0); });
    return mapa;
  }, [eventos]);

  const sinStock = useMemo(() => {
    const mapa = {};
    eventos.filter((e) => e.tipo === 'busqueda_sin_stock').forEach((e) => {
      const clave = e.medicamento_nombre || e.medicamento_id || 'Sin identificar';
      mapa[clave] = (mapa[clave] || 0) + Number(e.veces || 0);
    });
    return Object.entries(mapa).sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [eventos]);

  if (loading) {
    return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-lg bg-muted" />)}</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-foreground">Últimos 30 días</h2>
        <p className="mt-1 text-sm text-muted-foreground">Así te encuentran los ciudadanos en FarmaGuinea.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TARJETAS.map(({ tipo, label }) => {
          const Icono = ICONOS[tipo];
          return (
            <div key={tipo} className="surface p-4">
              <Icono className="h-4 w-4 text-primary" />
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">{totales[tipo] || 0}</p>
              <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{label}</p>
            </div>
          );
        })}
      </div>

      <div className="surface p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <PackageX className="h-4 w-4 text-amber-600" /> Medicamentos que te buscaron y no tenías
        </p>
        {sinStock.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Todavía no hay búsquedas sin stock registradas.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {sinStock.map(([nombre, veces]) => (
              <li key={nombre} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0 truncate text-foreground">{nombre}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">{veces} búsqueda{veces === 1 ? '' : 's'}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Añádelos a tu stock para aparecer cuando alguien los busque.
        </p>
      </div>
    </div>
  );
}