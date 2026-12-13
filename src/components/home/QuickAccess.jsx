import { Link } from 'react-router-dom';
import { IconoTile } from '@/components/icons/Icono';
import { iconoDeServicio } from '@/lib/servicios';

// Los cuatro servicios que más se buscan, enlazados al listado de farmacias
const ATAJOS_SERVICIO = [
  { buscar: /paludismo/i, label: 'Test paludismo' },
  { buscar: /tensi[oó]n/i, label: 'Tensión arterial' },
  { buscar: /embarazo/i, label: 'Test embarazo' },
  { buscar: /glucosa|az[uú]car/i, label: 'Glucosa' },
];

// Accesos directos grandes: icono + texto, pensados para el pulgar.
export default function QuickAccess({ servicios = [] }) {
  const atajosServicio = ATAJOS_SERVICIO
    .map((a) => ({ ...a, servicio: servicios.find((s) => a.buscar.test(s.nombre)) }))
    .filter((a) => a.servicio);

  return (
    <>
      <section className="mt-4">
        <Link
          to="/farmacias?guardia=1"
          aria-label="Farmacias de guardia"
          className="flex min-h-[64px] items-center justify-center gap-3 rounded-xl border border-border bg-card px-3"
        >
          <IconoTile grupo="guardia" nombre="moon" />
          <span className="text-sm font-semibold text-foreground">Farmacias de guardia</span>
        </Link>
      </section>

      {atajosServicio.length > 0 && (
        <section className="mt-4">
          <h2 className="mb-2 text-sm font-semibold text-foreground">Servicios</h2>
          <div className="grid grid-cols-4 gap-2">
            {atajosServicio.map(({ servicio, label }) => {
              const Icono = iconoDeServicio(servicio);
              return (
                <Link
                  key={servicio.id}
                  to={`/farmacias?servicio=${servicio.id}`}
                  aria-label={`Servicio ${label}`}
                  className="flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card p-2 text-center"
                >
                  <span className="icono-tile icono-servicio">
                    <Icono size={26} />
                  </span>
                  <span className="text-[11px] font-semibold leading-tight text-foreground">{label}</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}