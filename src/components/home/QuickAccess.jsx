import { Link } from 'react-router-dom';
import { Bug, Thermometer, Baby, ShieldPlus, Droplet, HeartPulse, Moon } from 'lucide-react';

const ATAJOS = [
  { to: '/medicamentos?categoria=antipaludico', label: 'Paludismo', icon: Bug, tone: 'bg-amber-50 text-amber-700' },
  { to: '/medicamentos?categoria=analgesico_fiebre', label: 'Fiebre y dolor', icon: Thermometer, tone: 'bg-rose-50 text-rose-700' },
  { to: '/medicamentos?categoria=pediatria', label: 'Niños', icon: Baby, tone: 'bg-sky-50 text-sky-700' },
  { to: '/medicamentos?categoria=antibiotico', label: 'Antibióticos', icon: ShieldPlus, tone: 'bg-violet-50 text-violet-700' },
  { to: '/medicamentos?categoria=diabetes', label: 'Diabetes', icon: Droplet, tone: 'bg-teal-50 text-teal-700' },
  { to: '/medicamentos?categoria=hipertension', label: 'Tensión', icon: HeartPulse, tone: 'bg-red-50 text-red-700' },
];

// Accesos directos grandes: icono + texto, pensados para el pulgar.
export default function QuickAccess() {
  return (
    <section className="mt-4">
      <h2 className="mb-2 text-sm font-semibold text-foreground">Busca por categoría</h2>
      <div className="grid grid-cols-3 gap-2">
        {ATAJOS.map(({ to, label, icon: Icon, tone }) => (
          <Link
            key={to}
            to={to}
            className="flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-card p-2 text-center"
          >
            <span className={`flex h-9 w-9 items-center justify-center rounded-full ${tone}`}>
              <Icon className="h-5 w-5" />
            </span>
            <span className="text-[12px] font-semibold leading-tight text-foreground">{label}</span>
          </Link>
        ))}
        <Link
          to="/farmacias?guardia=1"
          className="col-span-3 flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 text-amber-900"
        >
          <Moon className="h-5 w-5" />
          <span className="text-sm font-semibold">Farmacias de guardia</span>
        </Link>
      </div>
    </section>
  );
}