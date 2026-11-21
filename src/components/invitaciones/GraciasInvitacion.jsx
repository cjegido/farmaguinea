import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PartyPopper } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cargarMisInvitaciones, invitacionPorAgradecer, marcarAgradecida } from '@/lib/invitaciones';

// "¡Gracias! [Farmacia] ya está en FarmaGuinea gracias a ti."
export default function GraciasInvitacion() {
  const navigate = useNavigate();
  const [invitacion, setInvitacion] = useState(null);

  useEffect(() => {
    let activo = true;
    cargarMisInvitaciones()
      .then((lista) => {
        if (!activo) return;
        const pendiente = invitacionPorAgradecer(lista);
        if (pendiente) setInvitacion(pendiente);
      })
      .catch(() => {});
    return () => { activo = false; };
  }, []);

  const cerrar = () => {
    if (invitacion) marcarAgradecida(invitacion.codigo);
    setInvitacion(null);
  };

  if (!invitacion) return null;

  return (
    <Dialog open onOpenChange={(v) => { if (!v) cerrar(); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-center text-[20px] font-semibold">¡Gracias!</DialogTitle>
          <DialogDescription className="text-center text-sm leading-relaxed">
            <strong className="font-semibold text-foreground">{invitacion.farmacia_nombre}</strong> ya está en
            FarmaGuinea gracias a ti.
          </DialogDescription>
        </DialogHeader>
        <Button
          className="mt-2 h-11 w-full font-semibold"
          onClick={() => {
            cerrar();
            if (invitacion.farmacia_registrada_id) navigate(`/pharmacy/${invitacion.farmacia_registrada_id}`);
          }}
        >
          Ver la farmacia
        </Button>
      </DialogContent>
    </Dialog>
  );
}