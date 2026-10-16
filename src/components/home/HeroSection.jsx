import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, MapPin, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';

const POINTS = [
  { icon: MapPin, text: 'Farmacias cercanas con stock' },
  { icon: Wallet, text: 'Precios orientativos' },
  { icon: BadgeCheck, text: 'Farmacias verificadas' },
];

export default function HeroSection({ children }) {
  return (
    <section className="grid items-start gap-8 py-6 lg:grid-cols-[1fr_1fr] lg:gap-16 lg:py-16">
      <div className="order-2 lg:order-1 lg:pt-6">
        <p className="eyebrow">Red farmacéutica de Guinea Ecuatorial</p>

        <h1 className="mt-4 text-[2.1rem] font-bold leading-[1.1] tracking-tight text-foreground lg:text-5xl lg:leading-[1.08]">
          Encuentra tus medicamentos en la farmacia más cercana
        </h1>

        <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground">
          Consulta qué farmacias tienen lo que necesitas, compara precios y contacta
          directamente. Gratis y sin registro.
        </p>

        <ul className="mt-6 hidden flex-wrap gap-x-6 gap-y-2 sm:flex">
          {POINTS.map((p) => (
            <li key={p.text} className="flex items-center gap-2 text-sm text-foreground">
              <p.icon className="h-4 w-4 text-primary" /> {p.text}
            </li>
          ))}
        </ul>

        <div className="mt-8 hidden flex-wrap items-center gap-3 lg:flex">
          <Button asChild size="lg" variant="outline">
            <Link to="/medicamentos">Ver catálogo</Link>
          </Button>
          <Button asChild size="lg" variant="ghost" className="text-primary hover:text-primary">
            <Link to="/publica">
              Soy farmacia <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="order-1 lg:order-2">{children}</div>
    </section>
  );
}
