import { useEffect, useMemo, useState } from 'react';
import { Link2, Eye, Store, BadgeCheck } from '@/components/icons/IconosPanel';
import { base44 } from '@/api/base44Client';

const ESTADOS_CON_FARMACIA = ['registrada', 'verificada'];

// Resumen de la captación por invitación: enlaces, aperturas y farmacias traídas.
export default function InvitacionesPanel() {
  const [invitaciones, setInvitaciones] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    base44.entities.Invitacion
      .filter({}, { sort: '-created_date', limit: 500 })
      .then((page) => setInvitaciones(page?.items || []))
      .catch(() => {})
      .finally(() => setCargando(false));
  }, []);

  const resumen = useMemo(() => {
    const generados = invitaciones.length;
    const abiertos = invitaciones.filter((i) => (i.aperturas || 0) > 0 || i.estado !== 'enviada').length;
    const registradas = invitaciones.filter((i) => ESTADOS_CON_FARMACIA.includes(i.estado)).length;
    const verificadas = invitaciones.filter((i) => i.estado === 'verificada').length;

    const porCiudad = {};
    invitaciones.forEach((i) => {
      const ciudad = i.ciudad || 'Sin ciudad';
      porCiudad[ciudad] = porCiudad[ciudad] || { enlaces: 0, registradas: 0, verificadas: 0 };
      porCiudad[ciudad].enlaces += 1;
      if (ESTADOS_CON_FARMACIA.includes(i.estado)) porCiudad[ciudad].registradas += 1;
      if (i.estado === 'verificada') porCiudad[ciudad].verificadas += 1;
    });

    const porPersona = {};
    invitaciones.forEach((i) => {
      const quien = i.usuario_email || i.usuario_nombre || 'Visitante sin cuenta';
      porPersona[quien] = porPersona[quien] || { enlaces: 0, registradas: 0 };
      porPersona[quien].enlaces += 1;
      if (ESTADOS_CON_FARMACIA.includes(i.estado)) porPersona[quien].registradas += 1;
    });
    const top = Object.entries(porPersona)
      .map(([quien, datos]) => ({ quien, ...datos }))
      .sort((a, b) => b.registradas - a.registradas || b.enlaces - a.enlaces)
      .slice(0, 6);

    return { generados, abiertos, registradas, verificadas, porCiudad: Object.entries(porCiudad), top };
  }, [invitaciones]);

  const cifras = [
    { icon: Link2, label: 'Enlaces generados', valor: resumen.generados },
    { icon: Eye, label: 'Abiertos', valor: resumen.abiertos },
    { icon: Store, label: 'Farmacias registradas', valor: resumen.registradas },
    { icon: BadgeCheck, label: 'Verificadas', valor: resumen.verificadas },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {cifras.map(({ icon: Icon, label, valor }) => (
          <div key={label} className="surface p-3">
            <Icon className="h-4 w-4 text-primary" />
            <p className="mt-2 text-xl font-bold tabular-nums text-foreground">{cargando ? '—' : valor}</p>
            <p className="text-[11px] leading-tight text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <div className="surface p-4">
        <p className="text-sm font-semibold text-foreground">Por ciudad</p>
        {resumen.porCiudad.length === 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">Todavía no hay enlaces generados.</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {resumen.porCiudad.map(([ciudad, datos]) => (
              <li key={ciudad} className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="truncate font-medium text-foreground">{ciudad}</span>
                <span className="shrink-0 tabular-nums">
                  {datos.enlaces} enlaces · {datos.registradas} reg. · {datos.verificadas} verif.
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="surface p-4">
        <p className="text-sm font-semibold text-foreground">Quienes más farmacias han traído</p>
        {resumen.top.length === 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">Sin datos todavía.</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {resumen.top.map((p) => (
              <li key={p.quien} className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="truncate">{p.quien}</span>
                <span className="shrink-0 tabular-nums">
                  {p.registradas} de {p.enlaces}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}