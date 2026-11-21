import { Link } from 'react-router-dom';

// Aviso médico: bloque con borde izquierdo, sin iconos grandes ni fondos de color.
export default function TestPaludismoCard({ servicio, variante = 'fiebre' }) {
  const esPaludismo = variante === 'paludismo';
  return (
    <div className="aviso m-3">
      <p className="text-[15px] font-semibold leading-[1.4] text-foreground">
        {esPaludismo ? 'Farmacias con test rápido de paludismo' : '¿Puede ser paludismo?'}
      </p>
      <p className="mt-1 text-[15px] leading-[1.4] text-foreground">
        {esPaludismo
          ? 'El test confirma el paludismo en minutos. Hazlo antes de empezar el tratamiento.'
          : 'Hazte un test rápido antes de tomar un antipalúdico.'}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-4">
        {servicio && (
          <Link to={`/farmacias?servicio=${servicio.id}`} className="inline-flex h-11 items-center text-[15px] font-medium text-primary">
            Farmacias con test de paludismo ›
          </Link>
        )}
        <Link to="/medicamentos?categoria=antipaludico" className="inline-flex h-11 items-center text-[15px] font-medium text-primary">
          Ver categoría Paludismo ›
        </Link>
      </div>
    </div>
  );
}