import Icono from '@/components/icons/Icono';
import PublicaForm from '@/components/pharmacy/PublicaForm';
import { usePageMeta } from '@/lib/seo';

const BENEFITS = [
  { icon: 'trend', title: 'Más visibilidad', text: 'Llega a los clientes que buscan medicamentos a nivel nacional.' },
  { icon: 'clock', title: 'Gestión sencilla', text: 'Administra tu inventario y tu perfil desde el móvil, sin papeles.' },
  { icon: 'verified', title: 'Verificación oficial', text: 'Sello de farmacia verificada tras revisar tu permiso sanitario.' },
];

const HIGHLIGHTS = [
  { text: 'Aparición en el buscador público de FarmaGuinea' },
  { text: 'Sello de farmacia verificada' },
  { text: 'Panel de inventario con escáner de códigos' },
  { text: 'Alertas de caducidad y de stock bajo' },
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
                  <Icono nombre={b.icon} size={18} className="text-primary" />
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
                  <Icono nombre="check" size={18} className="shrink-0 text-primary" /> {h.text}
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