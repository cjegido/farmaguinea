import { Link } from 'react-router-dom';
import Icono from '@/components/icons/Icono';

// Tarjeta que manda al test rapido de paludismo antes de tratar (servicio de las farmacias).
export default function TestPaludismoCard({ servicio, variante = 'fiebre' }) {
  const esPaludismo = variante === 'paludismo';
  return (
    <div className="border-b border-amber-200 bg-amber-50 px-3 py-3">
      <p className="text-sm font-semibold leading-snug text-amber-900">
        {esPaludismo ? 'Farmacias con test rápido de paludismo' : '¿Puede ser paludismo?'}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-amber-900/80">
        {esPaludismo
          ? 'El test confirma el paludismo en minutos. Hazlo antes de empezar el tratamiento.'
          : 'Hazte un test rápido antes de tomar un antipalúdico.'}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
        {servicio && (
          <Link
            to={`/farmacias?servicio=${servicio.id}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground"
          >
            <Icono nombre="testtube" size={16} /> Farmacias con test de paludismo
          </Link>
        )}
        <Link
          to="/medicamentos?categoria=antipaludico"
          className="inline-flex items-center gap-1 text-xs font-medium text-primary underline underline-offset-2"
        >
          Ver categoría Paludismo
        </Link>
      </div>
    </div>
  );
}