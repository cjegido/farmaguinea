import { Link } from 'react-router-dom';
import { Store, TrendingUp, Clock, ShieldCheck, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

const BENEFITS = [
  { icon: TrendingUp, title: 'Mas clientes', text: 'Aparece ante quienes buscan tus medicamentos en tu ciudad.' },
  { icon: Clock, title: 'Inventario en minutos', text: 'Actualiza tu stock desde el movil, incluso sin conexion.' },
  { icon: ShieldCheck, title: 'Sello de verificacion', text: 'Tras validar tu permiso sanitario del Ministerio.' },
];

export default function PharmacyCTA() {
  return (
    <section className="rounded-3xl border border-teal-400/25 bg-gradient-to-br from-teal-500/12 via-card/40 to-emerald-500/10 p-5 lg:p-9 mb-4">
      <div className="grid lg:grid-cols-[1fr_1.15fr] gap-7 lg:gap-12 items-center">
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-10 h-10 rounded-xl bg-teal-400/20 border border-teal-400/30 flex items-center justify-center">
              <Store className="h-5 w-5 text-teal-300" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-teal-300">
              Para farmacias
            </span>
          </div>
          <h2 className="text-xl lg:text-3xl font-black tracking-tight text-foreground">
            Lleva tu farmacia a los ciudadanos
          </h2>
          <p className="text-sm text-muted-foreground mt-3 lg:max-w-md">
            Unete gratis a la red Farmaguinea, gestiona tu inventario y deja que tus
            clientes te encuentren antes de salir de casa.
          </p>
          <Button
            asChild
            size="lg"
            className="mt-6 bg-teal-400 hover:bg-teal-300 text-slate-900 font-bold rounded-xl glow-pill"
          >
            <Link to="/publica">
              Publicar mi farmacia
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 lg:gap-4">
          {BENEFITS.map((b) => (
            <div key={b.title} className="rounded-2xl border border-border bg-background/40 p-4">
              <b.icon className="h-5 w-5 text-teal-300" />
              <p className="font-semibold text-foreground text-sm mt-3">{b.title}</p>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{b.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}