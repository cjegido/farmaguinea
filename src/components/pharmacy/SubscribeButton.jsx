import { useState } from 'react';
import { Bell, BellRing, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';

// Boton de suscripcion. Recibe el estado de useSubscription para compartirlo con el resto de la ficha.
export default function SubscribeButton({ sub, pharmacyName }) {
  const { toast } = useToast();
  const [hover, setHover] = useState(false);

  const onClick = async () => {
    try {
      if (sub.isSubscribed) {
        await sub.unsubscribe();
        toast({ title: 'Suscripción cancelada', description: `Ya no recibirás avisos de ${pharmacyName}.` });
      } else {
        await sub.subscribe();
        if (sub.isAuthenticated) {
          toast({ title: 'Te has suscrito', description: `Te avisaremos cuando ${pharmacyName} tenga medicamentos nuevos.` });
        }
      }
    } catch {
      toast({ title: 'No se pudo completar', description: 'Comprueba tu conexión e inténtalo de nuevo.', variant: 'destructive' });
    }
  };

  if (sub.loading) return null;

  if (sub.isSubscribed) {
    return (
      <Button
        variant="outline"
        onClick={onClick}
        disabled={sub.saving}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        className={hover ? 'text-destructive' : 'border-primary text-primary'}
      >
        {sub.saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <BellRing className="h-4 w-4" />}
        {hover ? 'Cancelar suscripción' : 'Suscrito'}
      </Button>
    );
  }

  return (
    <Button variant="outline" onClick={onClick} disabled={sub.saving}>
      {sub.saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bell className="h-4 w-4" />}
      Suscribirme
    </Button>
  );
}