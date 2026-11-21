import { Link } from 'react-router-dom';
import Icono from '@/components/icons/Icono';
import { Button } from '@/components/ui/button';

const POINTS = [
  { icon: 'pin', text: 'Farmacias cercanas con stock' },
  { icon: 'wallet', text: 'Precios orientativos' },
  { icon: 'verified', text: 'Farmacias verificadas' },
];

export default function HeroSection({ children }) {
  return (
    <section className="py-5 lg:py-14">
      <div className="mx-auto max-w-3xl text-center">
        <p className="eyebrow">Red farmacéutica de Guinea Ecuatorial</p>

        <h1 className="mx-auto mt-2 max-w-2xl text-[1.7rem] font-bold leading-[1.15] tracking-tight text-foreground lg:mt-3 lg:text-[2.9rem] lg:leading-[1.08]">
          Encuentra tus medicamentos en la farmacia más cercana
        </h1>

        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground lg:mt-4 lg:text-base">
          Consulta qué farmacias tienen lo que necesitas, compara precios y contacta
          directamente. Gratis y sin registro.
        </p>
      </div>

      <div className="mx-auto mt-5 max-w-3xl lg:mt-9">{children}</div>

      <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
        {POINTS.map((p) => (
          <li key={p.text} className="flex items-center gap-2 text-sm text-foreground">
            <Icono nombre={p.icon} size={18} className="text-primary" /> {p.text}
          </li>
        ))}
      </ul>

      <div className="mt-7 hidden flex-wrap items-center justify-center gap-3 lg:flex">
        <Button asChild size="lg" variant="outline">
          <Link to="/medicamentos">Ver catálogo</Link>
        </Button>
        <Button asChild size="lg" variant="ghost" className="text-primary hover:text-primary">
          <Link to="/publica">
            Soy farmacia <Icono nombre="right" size={16} />
          </Link>
        </Button>
      </div>
    </section>
  );
}