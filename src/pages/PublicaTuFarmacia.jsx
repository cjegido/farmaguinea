import { Store, ShieldCheck, Clock, TrendingUp, Users, BadgeCheck } from 'lucide-react';
import BrandHeader from '@/components/BrandHeader';
import PublicaForm from '@/components/pharmacy/PublicaForm';

const BENEFITS = [
  { icon: TrendingUp, title: 'Mas visibilidad', text: 'Llega a miles de clientes que buscan medicamentos cerca de ti.' },
  { icon: Clock, title: 'Gestion simple', text: 'Administra tu inventario y perfil desde el movil, sin papeles.' },
  { icon: ShieldCheck, title: 'Verificacion oficial', text: 'Sello de farmacia verificada tras revisar tu permiso sanitario.' },
];

const HIGHLIGHTS = [
  { icon: Users, text: 'Aparece en el buscador publico de Farmaguinea' },
  { icon: BadgeCheck, text: 'Sello de farmacia verificada' },
  { icon: Store, text: 'Panel de inventario con escaner de codigos' },
  { icon: ShieldCheck, text: 'Alertas de caducidad y stock bajo' },
];

export default function PublicaTuFarmacia() {
  return (
    <div className="app-gradient-bg min-h-screen">
      <div className="mx-auto max-w-lg lg:max-w-6xl px-4 lg:px-8 py-6 lg:py-10">
        <BrandHeader subtitle="Unete a la red de Farmaguinea" />

        <div className="grid lg:grid-cols-[1fr_460px] gap-8 lg:gap-14 items-start">
          <div>
            <div className="rounded-2xl bg-gradient-to-br from-teal-500/15 to-emerald-500/10 border border-teal-500/20 p-5 lg:p-7">
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-11 h-11 rounded-xl bg-teal-500/20 flex items-center justify-center">
                  <Store className="h-5 w-5 text-teal-300" />
                </div>
                <div>
                  <h1 className="text-lg lg:text-2xl font-black tracking-tight text-foreground">
                    Publica tu farmacia
                  </h1>
                  <p className="text-[11px] lg:text-xs text-teal-300 font-medium">Gratis y sin comisiones</p>
                </div>
              </div>
              <p className="text-sm lg:text-base text-muted-foreground">
                Registra tu farmacia para aparecer en el buscador y gestionar tu inventario
                online. Tus clientes te encontraran antes de salir de casa.
              </p>
            </div>

            <div className="grid gap-3 mt-5 lg:grid-cols-3">
              {BENEFITS.map(b => (
                <div key={b.title} className="flex items-start gap-3 bg-card border border-border rounded-2xl p-4">
                  <div className="w-9 h-9 rounded-xl bg-teal-500/10 flex items-center justify-center shrink-0">
                    <b.icon className="h-5 w-5 text-teal-300" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground text-sm">{b.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{b.text}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden lg:block mt-6 rounded-2xl border border-border bg-card/50 p-5">
              <p className="text-sm font-semibold text-foreground mb-3">Que incluye tu cuenta</p>
              <div className="space-y-2.5">
                {HIGHLIGHTS.map(h => (
                  <div key={h.text} className="flex items-center gap-2.5">
                    <h.icon className="h-4 w-4 text-teal-300 shrink-0" />
                    <span className="text-sm text-muted-foreground">{h.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:sticky lg:top-6">
            <PublicaForm />
          </div>
        </div>
      </div>
    </div>
  );
}