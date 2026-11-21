import { Store, ShieldCheck, Clock, TrendingUp, Users, BadgeCheck, Check } from 'lucide-react';
import PublicaForm from '@/components/pharmacy/PublicaForm';
import { usePageMeta } from '@/lib/seo';

const BENEFITS = [
  { icon: TrendingUp, title: 'Más visibilidad', text: 'Llega a los clientes que buscan medicamentos cerca de ti.' },
  { icon: Clock, title: 'Gestión sencilla', text: 'Administra tu inventario y tu perfil desde el móvil, sin papeles.' },
  { icon: ShieldCheck, title: 'Verificación oficial', text: 'Sello de farmacia verificada tras revisar tu permiso sanitario.' },
];

const HIGHLIGHTS = [
  { icon: Users, text: 'Aparición en el buscador público de FarmaGuinea' },
  { icon: BadgeCheck, text: 'Sello de farmacia verificada' },
  { icon: Store, text: 'Panel de inventario con escáner de códigos' },
  { icon: ShieldCheck, text: 'Alertas de caducidad y de stock bajo' },
];

export default function PublicaTuFarmacia() {
  usePageMeta({
    title: 'Registra tu farmacia gratis en FarmaGuinea | Más clientes en Guinea Ecuatorial',
    description: 'Publica tu farmacia gratis en FarmaGuinea y aparece en el buscador de medicamentos de Guinea Ecuatorial. Sin comisiones, con panel de inventario y sello de farmacia verificada.',
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 lg:px-8 lg:py-14">
      <div className="grid items-start gap-10 lg:grid-cols-[1fr_460px] lg:gap-14">
        <div>
          <p className="eyebrow">Para farmacias · Gratis y sin comisiones</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground lg:text-4xl">
            Registra tu farmacia en FarmaGuinea
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
            Aparece en el buscador y gestiona tu inventario online. Tus clientes te
            encontrarán antes de salir de casa.
          </p>

          <div className="mt-8 grid gap-3 lg:grid-cols-3">
            {BENEFITS.map(b => (
              <div key={b.title} className="surface p-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10">
                  <b.icon className="h-4 w-4 text-primary" />
                </span>
                <p className="mt-3 text-sm font-semibold text-foreground">{b.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{b.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 hidden border-t border-border pt-6 lg:block">
            <p className="text-sm font-semibold text-foreground">Qué incluye tu cuenta</p>
            <ul className="mt-3 space-y-2.5">
              {HIGHLIGHTS.map(h => (
                <li key={h.text} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                  <Check className="h-4 w-4 shrink-0 text-primary" /> {h.text}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:sticky lg:top-24">
          <PublicaForm />
        </div>
      </div>
    </div>
  );
}