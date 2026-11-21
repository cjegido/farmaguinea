import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

const CATEGORIAS = [
  { to: '/medicamentos?categoria=antipaludico', label: 'Paludismo', detalle: 'Antipalúdicos y test' },
  { to: '/medicamentos?categoria=analgesico_fiebre', label: 'Fiebre y dolor', detalle: 'Analgésicos y antitérmicos' },
  { to: '/medicamentos?categoria=pediatria', label: 'Niños', detalle: 'Jarabes y pediatría' },
  { to: '/farmacias?guardia=1', label: 'Farmacias de guardia', detalle: 'Abiertas ahora mismo' },
];

const SERVICIOS = [
  { buscar: /paludismo/i, label: 'Test de paludismo', detalle: 'Dónde hacértelo' },
  { buscar: /tensi[oó]n/i, label: 'Toma de tensión', detalle: 'Dónde medirla' },
];

function Fila({ to, label, detalle }) {
  return (
    <Link to={to} className="fila group min-h-[48px] py-2">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] font-semibold leading-tight text-foreground">{label}</span>
        {detalle && <span className="mt-0.5 block truncate text-[15px] text-muted-foreground">{detalle}</span>}
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
    </Link>
  );
}

// Accesos rápidos: filas de texto con separador, sin cuadrícula de iconos.
export default function QuickAccess({ servicios = [] }) {
  const atajosServicio = SERVICIOS
    .map((a) => ({ ...a, servicio: servicios.find((s) => a.buscar.test(s.nombre)) }))
    .filter((a) => a.servicio);

  return (
    <section className="mt-6">
      <h2 className="rotulo mb-1">Accesos rápidos</h2>

      {CATEGORIAS.map((c) => <Fila key={c.to} {...c} />)}

      {atajosServicio.map(({ servicio, label, detalle }) => (
        <Fila key={servicio.id} to={`/farmacias?servicio=${servicio.id}`} label={label} detalle={detalle} />
      ))}

      <Link to="/explorar" className="mt-3 inline-flex h-11 items-center text-[15px] font-medium text-primary">
        Ver todo: categorías, servicios y dolencias
      </Link>
    </section>
  );
}