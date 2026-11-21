import { Link } from 'react-router-dom';
import { Bug, Baby } from 'lucide-react';

const ATAJOS = [
  {
    to: '/medicamentos?categoria=antipaludico',
    label: 'Paludismo',
    hint: 'Antipalúdicos y tratamientos',
    icon: Bug,
    tone: 'border-amber-200 bg-amber-50 text-amber-900 hover:border-amber-300',
  },
  {
    to: '/medicamentos?categoria=pediatria',
    label: 'Niños',
    hint: 'Jarabes y dosis infantiles',
    icon: Baby,
    tone: 'border-sky-200 bg-sky-50 text-sky-900 hover:border-sky-300',
  },
];

export default function CategoryShortcuts() {
  return (
    <div className="mt-3 grid grid-cols-2 gap-3">
      {ATAJOS.map(({ to, label, hint, icon: Icon, tone }) => (
        <Link
          key={to}
          to={to}
          aria-label={`Categoría ${label}`}
          className={`group flex items-center gap-3 rounded-xl border p-3 transition-shadow hover:shadow-md ${tone}`}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/70">
            <Icon className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold leading-tight">{label}</span>
            <span className="mt-0.5 hidden truncate text-[11px] opacity-80 sm:block">{hint}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}