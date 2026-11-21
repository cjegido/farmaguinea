import { useEffect, useState } from 'react';
import { MessageCircle, Link2, Check, Share2 } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { leerZona } from '@/lib/zona';
import { obtenerCodigoInvitacion, mensajeInvitacion, waInvitacion, enlaceInvitacion } from '@/lib/invitaciones';
import DanosSuNombre from './DanosSuNombre';

// Invitación de un cliente a su farmacia de confianza.
export default function InvitaFarmacia({ ciudad, variante = 'completa', className = '' }) {
  const { user } = useAuth();
  const zona = leerZona();
  const lugar = ciudad || zona.city || '';
  const [codigo, setCodigo] = useState('');
  const [copiado, setCopiado] = useState(false);
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    obtenerCodigoInvitacion({ ciudad: lugar, barrio: zona.barrio, user })
      .then(setCodigo)
      .catch(() => {});
  }, [lugar, user]);

  const mensaje = mensajeInvitacion(codigo, lugar);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(mensaje);
    } catch {
      const el = document.createElement('textarea');
      el.value = mensaje;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      el.remove();
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  const compartir = () => {
    navigator.share({
      title: 'FarmaGuinea',
      text: mensaje,
      url: enlaceInvitacion(codigo),
    }).catch(() => {});
  };

  if (!codigo) return null;

  // Una sola fila de texto, sin tarjeta (portada)
  if (variante === 'fila') {
    return (
      <p className={`mt-8 border-t border-border pt-4 text-[15px] text-muted-foreground ${className}`}>
        ¿Tu farmacia no está?{' '}
        <a
          href={waInvitacion(codigo, lugar)}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-primary"
        >
          Invitar por WhatsApp
        </a>
      </p>
    );
  }

  if (variante === 'compacta') {
    return (
      <a
        href={waInvitacion(codigo, lugar)}
        target="_blank"
        rel="noreferrer"
        className={`flex items-center justify-center gap-2 text-xs font-medium text-primary underline underline-offset-4 ${className}`}
      >
        <MessageCircle className="h-3.5 w-3.5" /> ¿Falta tu farmacia? Invítala por WhatsApp
      </a>
    );
  }

  return (
    <section className={`surface mt-4 p-4 lg:p-5 ${className}`}>
      <h2 className="text-base font-bold leading-snug tracking-tight text-foreground">
        ¿Tu farmacia no está en FarmaGuinea?
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        Invítala. Es gratis para la farmacia y así podrás encontrar sus medicamentos desde el móvil.
      </p>

      <a
        href={waInvitacion(codigo, lugar)}
        target="_blank"
        rel="noreferrer"
        className="mt-3 flex h-12 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
      >
        <MessageCircle className="h-4 w-4" /> Invitar por WhatsApp
      </a>

      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={copiar}
          className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-input text-sm font-medium text-foreground"
        >
          {copiado ? <Check className="h-4 w-4 text-primary" /> : <Link2 className="h-4 w-4" />}
          {copiado ? 'Copiado' : 'Copiar enlace'}
        </button>
        {typeof navigator !== 'undefined' && navigator.share && (
          <button
            type="button"
            onClick={compartir}
            className="flex h-11 items-center justify-center gap-2 rounded-lg border border-input px-3 text-sm font-medium text-foreground"
          >
            <Share2 className="h-4 w-4" /> Compartir
          </button>
        )}
      </div>

      {!abierto && (
        <button
          type="button"
          onClick={() => setAbierto(true)}
          className="mt-2 h-10 w-full text-xs font-medium text-primary underline underline-offset-4"
        >
          ¿Prefieres que la contactemos nosotros? Danos su nombre
        </button>
      )}

      {abierto && <DanosSuNombre ciudad={lugar} codigo={codigo} />}
    </section>
  );
}