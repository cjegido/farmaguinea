import { Link } from 'react-router-dom';
import { IconoTile } from '@/components/icons/Icono';

const ATAJOS = [
  {
    to: '/medicamentos?categoria=antipaludico',
    label: 'Paludismo',
    hint: 'Antipalúdicos y tratamientos',
    icono: 'mosquito',
  },
  {
    to: '/medicamentos?categoria=pediatria',
    label: 'Niños',
    hint: 'Jarabes y dosis infantiles',
    icono: 'baby',
  },
];

export default function CategoryShortcuts() {
  return (
    <div className="mt-3 grid grid-cols-2 gap-3">
      {ATAJOS.map(({ to, label, hint, icono }) => (
        <Link
          key={to}
          to={to}
          aria-label={`Categoría ${label}`}
          className="surface surface-hover flex items-center gap-3 p-3"
        >
          <IconoTile grupo="categoria" nombre={icono} />
          <span className="min-w-0">
            <span className="block text-sm font-semibold leading-tight text-foreground">{label}</span>
            <span className="mt-0.5 hidden truncate text-[11px] text-muted-foreground sm:block">{hint}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}