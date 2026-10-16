import { Link } from 'react-router-dom';
import { TrendingUp, Clock, ShieldCheck, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

const BENEFITS = [
  { icon: TrendingUp, title: 'Más clientes', text: 'Aparece ante quienes buscan tus medicamentos en tu ciudad.' },
  { icon: Clock, title: 'Inventario en minutos', text: 'Actualiza tu stock desde el móvil, incluso sin conexión.' },
  { icon: ShieldCheck, title: 'Sello de verificación', text: 'Tras validar tu permiso sanitario del Ministerio.' },
];

export default function PharmacyCTA() {
  return (
    <section className="rounded-xl border border-border bg-muted/40 p-6 lg:p-10">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <p className="eyebrow">Para farmacias</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground lg:text-3xl">
            Lleva tu farmacia a los ciudadanos
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground lg:text-base">
            Únete gratis a la red FarmaGuinea, gestiona tu inventario y deja que tus
            clientes te encuentren antes de salir de casa.
          </p>
          <Button asChild size="lg" className="mt-7">
            <Link to="/publica">
              Registrar mi farmacia <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <dl className="grid gap-3">
          {BENEFITS.map((b) => (
            <div key={b.title} className="flex gap-4 rounded-lg border border-border bg-card p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10">
                <b.icon className="h-4 w-4 text-primary" />
              </span>
              <div>
                <dt className="text-sm font-semibold text-foreground">{b.title}</dt>
                <dd className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{b.text}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
