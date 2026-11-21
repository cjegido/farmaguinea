import { Phone, MessageCircle, Navigation } from 'lucide-react';

// Acciones fijas abajo en la ficha de farmacia (solo movil).
// Tres acciones iguales; la principal (WhatsApp) en verde.
export default function PharmacyActionsBar({ phone, whatsapp, routeUrl, onCall, onWhatsApp, onRoute }) {
  if (!phone && !whatsapp && !routeUrl) return null;

  const secundario = 'flex h-12 flex-1 items-center justify-center gap-2 rounded-lg border border-border text-[15px] font-semibold text-foreground';

  return (
    <div className="fixed inset-x-0 bottom-14 z-40 border-t border-border bg-background p-2 md:hidden">
      <div className="mx-auto flex max-w-lg gap-2">
        {phone && (
          <a href={`tel:${phone}`} onClick={onCall} className={secundario}>
            <Phone className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /> Llamar
          </a>
        )}
        {whatsapp && (
          <a
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noreferrer"
            onClick={onWhatsApp}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-primary text-[15px] font-semibold text-primary-foreground"
          >
            <MessageCircle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /> WhatsApp
          </a>
        )}
        {routeUrl && (
          <a href={routeUrl} target="_blank" rel="noreferrer" onClick={onRoute} className={secundario}>
            <Navigation className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /> Llegar
          </a>
        )}
      </div>
    </div>
  );
}