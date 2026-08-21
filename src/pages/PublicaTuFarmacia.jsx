import { Store, ShieldCheck, Clock, TrendingUp } from 'lucide-react';
import BrandHeader from '@/components/BrandHeader';
import PublicaForm from '@/components/pharmacy/PublicaForm';

const BENEFITS = [
  { icon: TrendingUp, title: 'Mas visibilidad', text: 'Llega a miles de clientes que buscan medicamentos cerca.' },
  { icon: Clock, title: 'Gestion simple', text: 'Administra tu inventario y perfil desde el movil, sin papeles.' },
  { icon: ShieldCheck, title: 'Verificacion oficial', text: 'Sello de farmacia verificada tras revisar tu permiso sanitario.' },
];

export default function PublicaTuFarmacia() {
  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <BrandHeader subtitle="Unete a la red de Farmaguinea" />

      <div className="rounded-2xl bg-gradient-to-br from-teal-500/15 to-emerald-500/10 border border-teal-500/20 p-5 mb-6">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-10 h-10 rounded-xl bg-teal-500/20 flex items-center justify-center">
            <Store className="h-5 w-5 text-teal-300" />
          </div>
          <h2 className="text-lg font-bold text-foreground">Publica tu farmacia</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Registra tu farmacia para aparecer en el buscador y gestionar tu inventario online. Es gratis.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 mb-6">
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

      <PublicaForm />
    </div>
  );
}