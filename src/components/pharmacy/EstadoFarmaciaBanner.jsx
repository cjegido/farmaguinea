import { Button } from '@/components/ui/button';
import { Clock3, Ban, XCircle } from '@/components/icons/IconosPanel';
import { estadoDe } from '@/lib/pharmacyEstado';

// Aviso del estado de verificacion en el panel de la farmacia
export default function EstadoFarmaciaBanner({ pharmacy, onEdit }) {
  if (!pharmacy) return null;
  const estado = estadoDe(pharmacy);

  if (estado === 'pendiente') {
    return (
      <div className="mb-5 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
        <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <p className="text-sm text-amber-900">
          Tu farmacia está <span className="font-semibold">pendiente de verificación</span>. Ya puedes cargar tu
          stock, pero todavía no aparece en el buscador público.
        </p>
      </div>
    );
  }

  if (estado === 'rechazada') {
    return (
      <div className="mb-5 space-y-2 rounded-lg border border-red-200 bg-red-50 p-3">
        <p className="flex items-start gap-2 text-sm text-red-900">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <span className="font-semibold">Solicitud rechazada.</span>{' '}
            {pharmacy.rejection_reason || 'Revisa tus datos y documentos.'}
          </span>
        </p>
        {pharmacy.allow_resubmit === false ? (
          <p className="pl-6 text-xs text-red-800">
            Administración ha cerrado esta solicitud. Escríbenos si crees que es un error.
          </p>
        ) : (
          <div className="pl-6">
            <p className="text-xs text-red-800">
              Corrige tus datos o documentos y guarda: la solicitud se enviará de nuevo para revisión.
            </p>
            <Button size="sm" variant="outline" className="mt-2" onClick={onEdit}>
              Corregir mi solicitud
            </Button>
          </div>
        )}
      </div>
    );
  }

  if (estado === 'suspendida') {
    return (
      <div className="mb-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3">
        <Ban className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
        <p className="text-sm text-red-900">
          Tu farmacia está <span className="font-semibold">suspendida</span> y no aparece en el buscador público.
          Contacta con administración para reactivarla.
        </p>
      </div>
    );
  }

  return null;
}