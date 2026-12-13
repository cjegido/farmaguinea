import Icono from '@/components/icons/Icono';

// Acciones fijas abajo en la ficha de farmacia (solo movil), siempre visibles.
export default function PharmacyActionsBar({ phone, whatsapp, routeUrl, onCall, onWhatsApp, onRoute }) {
  if (!phone && !whatsapp && !routeUrl) return null;

  return (
    <div className="fixed inset-x-0 bottom-16 z-40 border-t border-border bg-background/95 p-2 backdrop-blur md:hidden">
      <div className="mx-auto flex max-w-lg gap-2">
        {phone && (
          <a
            href={`tel:${phone}`}
            onClick={onCall}
            aria-label="Llamar a la farmacia"
            className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
          >
            <Icono nombre="phone-call" size={18} /> Llamar
          </a>
        )}
        {whatsapp && (
          <a
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noreferrer"
            onClick={onWhatsApp}
            aria-label="Escribir por WhatsApp a la farmacia"
            className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#25D366] text-sm font-semibold text-white"
          >
            <Icono nombre="whatsapp" size={20} /> WhatsApp
          </a>
        )}
        {routeUrl && (
          <a
            href={routeUrl}
            target="_blank"
            rel="noreferrer"
            onClick={onRoute}
            aria-label="Cómo llegar a la farmacia"
            className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-lg border border-input text-sm font-semibold text-foreground"
          >
            <Icono nombre="route" size={18} className="text-primary" /> Llegar
          </a>
        )}
      </div>
    </div>
  );
}