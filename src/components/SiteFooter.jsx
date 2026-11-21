import { Link } from 'react-router-dom';
import { Phone, MessageCircle } from 'lucide-react';
import Logo from '@/components/Logo';
import {
  enlaceWhatsAppFarmaGuinea, WHATSAPP_TEXTO, TELEFONO_FARMAGUINEA,
} from '@/lib/contacto';

export default function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border bg-muted/40">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-start md:justify-between lg:px-8">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Disponibilidad de medicamentos en las farmacias de Guinea Ecuatorial.
            Los precios son orientativos y los fija cada farmacia.
          </p>
        </div>
        <nav className="flex flex-wrap gap-10 text-sm">
          <div className="space-y-2">
            <p className="font-semibold text-foreground">Pacientes</p>
            <Link to="/" className="block text-muted-foreground hover:text-foreground">Buscar medicamento</Link>
            <Link to="/medicamentos" className="block text-muted-foreground hover:text-foreground">Catálogo</Link>
            <Link to="/dolencias" className="block text-muted-foreground hover:text-foreground">Dolencias</Link>
            <Link to="/como-funciona" className="block text-muted-foreground hover:text-foreground">Cómo funciona</Link>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-foreground">Farmacias</p>
            <Link to="/publica" className="block text-muted-foreground hover:text-foreground">Registrar farmacia</Link>
            <Link to="/mi-farmacia" className="block text-muted-foreground hover:text-foreground">Panel de farmacia</Link>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-foreground">Contacto</p>
            <a
              href={`tel:${TELEFONO_FARMAGUINEA}`}
              className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
            >
              <Phone className="h-4 w-4 shrink-0 text-primary" /> {WHATSAPP_TEXTO}
            </a>
            <a
              href={enlaceWhatsAppFarmaGuinea('Hola FarmaGuinea, tengo una consulta.')}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
            >
              <MessageCircle className="h-4 w-4 shrink-0 text-primary" /> WhatsApp
            </a>
          </div>
        </nav>
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-muted-foreground lg:px-8">
          © {new Date().getFullYear()} FarmaGuinea · Guinea Ecuatorial
        </p>
      </div>
    </footer>
  );
}