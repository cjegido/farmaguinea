import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function HeroSection({ children }) {
  return (
    <section className="grid items-start gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16 mb-12 lg:mb-24">
      <div className="order-2 lg:order-1 lg:pt-8">
        <p className="eyebrow">La red farmaceutica de Guinea Ecuatorial</p>

        <h1 className="font-display mt-5 text-[2.35rem] leading-[1.06] font-medium tracking-[-0.02em] text-foreground lg:text-[3.7rem] lg:leading-[1.02]">
          Encuentra tus medicamentos{' '}
          <span className="text-primary">cerca de ti</span>
        </h1>

        <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted-foreground lg:text-base">
          Comprueba en segundos que farmacias tienen lo que necesitas, compara precios
          orientativos y contacta directamente. Sin registro y sin coste para buscar.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button asChild size="lg" className="font-semibold">
            <Link to="/publica">
              Registrar mi farmacia
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="border-border hover:bg-accent">
            <Link to="/medicamentos">Ver catalogo</Link>
          </Button>
        </div>
      </div>

      <div className="order-1 lg:order-2">{children}</div>
    </section>
  );
}