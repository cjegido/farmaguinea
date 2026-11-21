import { Link } from 'react-router-dom';
import { IconoTile } from '@/components/icons/Icono';
import { iconoDeServicio } from '@/lib/servicios';

// Cada acceso con un icono que se entiende sin leer: mosquito, termometro,
// bebe, capsula, gota y corazon con pulso. Todos en verde de la marca.
const ATAJOS = [
  { to: '/medicamentos?categoria=antipaludico', label: 'Paludismo', icono: 'mosquito' },
  { to: '/medicamentos?categoria=analgesico_fiebre', label: 'Fiebre y dolor', icono: 'thermometer' },
  { to: '/medicamentos?categoria=pediatria', label: 'Niños', icono: 'baby' },
  { to: '/medicamentos?categoria=antibiotico', label: 'Antibióticos', icono: 'pill' },
  { to: '/medicamentos?categoria=diabetes', label: 'Diabetes', icono: 'drop' },
  { to: '/medicamentos?categoria=hipertension', label: 'Tensión', icono: 'heartbeat' },
];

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
        <h2 className="mb-2 text-sm font-semibold text-foreground">Busca por categoría</h2>
        <div className="grid grid-cols-3 gap-2">
          {ATAJOS.map(({ to, label, icono }) => (
            <Link
              key={to}
              to={to}
              aria-label={`Categoría ${label}`}
              className="flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card p-2 text-center"
            >
              <IconoTile grupo="categoria" nombre={icono} />
              <span className="text-[12px] font-semibold leading-tight text-foreground">{label}</span>
            </Link>
          ))}
          <Link
            to="/farmacias?guardia=1"
            aria-label="Farmacias de guardia"
            className="col-span-3 flex min-h-[64px] items-center justify-center gap-3 rounded-xl border border-border bg-card px-3"
          >
            <IconoTile grupo="guardia" nombre="moon" />
            <span className="text-sm font-semibold text-foreground">Farmacias de guardia</span>
          </Link>
        </div>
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