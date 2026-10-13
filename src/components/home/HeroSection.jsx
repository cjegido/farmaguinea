import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function HeroSection({ children }) {
  return (
    <section className="grid lg:grid-cols-[1.02fr_1fr] gap-8 lg:gap-14 items-center mb-10 lg:mb-20">
      <div className="order-2 lg:order-1 text-center lg:text-left">
        <span className="inline-flex items-center gap-1.5 text-[10px] lg:text-[11px] font-semibold uppercase tracking-[0.14em] text-teal-300 bg-teal-400/10 border border-teal-400/20 rounded-full px-3.5 py-1.5">
          <Sparkles className="h-3 w-3" />
          La red farmaceutica de Guinea Ecuatorial
        </span>

        <h1 className="mt-5 text-[2rem] leading-[1.1] lg:text-5xl lg:leading-[1.06] font-black tracking-tight text-foreground">
          Encuentra tus medicamentos{' '}
          <span className="text-gradient-teal">cerca de ti</span>
        </h1>

        <p className="mt-4 text-sm lg:text-base text-muted-foreground max-w-xl mx-auto lg:mx-0">
          Comprueba en segundos que farmacias tienen lo que necesitas, compara precios
          orientativos y contacta directamente. Sin registro y sin coste para buscar.
        </p>

        <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 mt-7">
          <Button
            asChild
            size="lg"
            className="bg-teal-400 hover:bg-teal-300 text-slate-900 font-bold rounded-xl glow-pill"
          >
            <Link to="/publica">
              Registrar mi farmacia
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="rounded-xl border-border bg-transparent"
          >
            <Link to="/medicamentos">
              <BookOpen className="h-4 w-4" />
              Ver catalogo
            </Link>
          </Button>
        </div>
      </div>

      <div className="order-1 lg:order-2">{children}</div>
    </section>
  );
}