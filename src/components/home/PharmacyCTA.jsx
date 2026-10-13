import { Link } from 'react-router-dom';
import { TrendingUp, Clock, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';

const BENEFITS = [
  { icon: TrendingUp, title: 'Mas clientes', text: 'Aparece ante quienes buscan tus medicamentos en tu ciudad.' },
  { icon: Clock, title: 'Inventario en minutos', text: 'Actualiza tu stock desde el movil, incluso sin conexion.' },
  { icon: ShieldCheck, title: 'Sello de verificacion', text: 'Tras validar tu permiso sanitario del Ministerio.' },
];

export default function PharmacyCTA() {
  return (
    <section className="border-t border-border pt-10 pb-4 lg:pt-14">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <p className="eyebrow">Para farmacias</p>
          <h2 className="font-display mt-3 text-xl font-medium tracking-[-0.01em] text-foreground lg:text-[1.75rem]">
            Lleva tu farmacia a los ciudadanos
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground lg:text-[15px]">
            Unete gratis a la red Farmaguinea, gestiona tu inventario y deja que tus
            clientes te encuentren antes de salir de casa.
          </p>
          <Button asChild size="lg" className="mt-7 font-semibold">
            <Link to="/publica">Publicar mi farmacia</Link>
          </Button>
        </div>

        <dl className="border-t border-border lg:border-t-0 lg:border-l lg:pl-10">
          {BENEFITS.map((b) => (
            <div key={b.title} className="flex gap-4 border-b border-border py-4 last:border-b-0">
              <b.icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div>
                <dt className="text-sm font-medium text-foreground">{b.title}</dt>
                <dd className="mt-1 text-xs leading-relaxed text-muted-foreground">{b.text}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}