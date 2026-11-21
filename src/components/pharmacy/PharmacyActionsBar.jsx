import { Phone, MessageCircle, Navigation } from 'lucide-react';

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
            className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
          >
            <Phone className="h-4 w-4" /> Llamar
          </a>
        )}
        {whatsapp && (
          <a
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noreferrer"
            onClick={onWhatsApp}
            className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-lg border border-input text-sm font-semibold text-foreground"
          >
            <MessageCircle className="h-4 w-4 text-primary" /> WhatsApp
          </a>
        )}
        {routeUrl && (
          <a
            href={routeUrl}
            target="_blank"
            rel="noreferrer"
            onClick={onRoute}
            className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-lg border border-input text-sm font-semibold text-foreground"
          >
            <Navigation className="h-4 w-4 text-primary" /> Llegar
          </a>
        )}
      </div>
    </div>
  );
}