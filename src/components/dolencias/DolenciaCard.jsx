import { Link } from 'react-router-dom';
import { MessageCircle, ChevronDown } from 'lucide-react';
import RecetaBadge from '@/components/search/RecetaBadge';
import { registrarEventoDolencia } from '@/lib/dolencias';
import { enlaceWhatsAppFarmaGuinea } from '@/lib/contacto';
import { medicineSubtitle } from '@/lib/medicineSanitize';

// Ficha de una dolencia: la misma en el buscador y en su página /dolencias/:id.
// Sin fondos de color: título, aviso con borde izquierdo y secciones plegables.
export default function DolenciaCard({ dolencia, ciudad = '', servicio = null, tratamiento = [], className = '' }) {
  if (!dolencia) return null;
  const mensaje = `Hola FarmaGuinea, tengo dudas sobre ${dolencia.nombre.toLowerCase()}${ciudad ? ` en ${ciudad}` : ''}. ¿Me ayudáis?`;

  return (
    <div className={className}>
      <div className="px-3 py-4">
        <p className="text-[20px] font-semibold leading-[1.2] text-foreground">{dolencia.nombre}</p>
        {dolencia.descripcion_corta && (
          <p className="mt-1 text-[15px] leading-[1.4] text-muted-foreground">{dolencia.descripcion_corta}</p>
        )}

        {(dolencia.sintomas_frecuentes || []).length > 0 && (
          <p className="mt-2 text-[13px] leading-[1.4] text-muted-foreground">
            <span className="font-semibold text-foreground">Síntomas frecuentes: </span>
            {(dolencia.sintomas_frecuentes || []).join(', ')}
          </p>
        )}

        {dolencia.aviso_principal && (
          <p className="aviso mt-3">{dolencia.aviso_principal}</p>
        )}

        {servicio && (
          <Link
            to={`/farmacias?servicio=${servicio.id}`}
            onClick={() => registrarEventoDolencia(dolencia, ciudad, 'clic_test')}
            className="mt-3 inline-flex h-11 items-center text-[15px] font-medium text-primary"
          >
            Dónde hacerse el test{ciudad ? ` en ${ciudad}` : ''} ›
          </Link>
        )}
      </div>

      {tratamiento.length > 0 && (
        <details className="group border-t border-border">
          <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-3">
            <span className="text-[15px] font-semibold text-foreground">Tratamiento (requiere receta)</span>
            <ChevronDown className="h-5 w-5 text-muted-foreground transition-transform duration-150 group-open:rotate-180" strokeWidth={1.75} aria-hidden="true" />
          </summary>
          <div className="px-3 pb-3">
            <p className="text-[13px] leading-[1.4] text-muted-foreground">
              Solo con indicación de un profesional sanitario.
            </p>
            <ul className="mt-1">
              {tratamiento.map((m) => (
                <li key={m.id} className="flex items-start justify-between gap-2 border-b border-border py-2 last:border-b-0">
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-semibold text-foreground">{m.name}</span>
                    <span className="block truncate text-[13px] text-muted-foreground">
                      {[medicineSubtitle(m), m.forma_farmaceutica].filter(Boolean).join(' · ')}
                    </span>
                    {m.requires_prescription && <span className="mt-1 block"><RecetaBadge /></span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </details>
      )}

      {dolencia.aviso_urgencia && (
        <details className="group border-t border-border">
          <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-3">
            <span className="text-[15px] font-semibold text-destructive">Señales de alarma</span>
            <ChevronDown className="h-5 w-5 text-muted-foreground transition-transform duration-150 group-open:rotate-180" strokeWidth={1.75} aria-hidden="true" />
          </summary>
          <p className="px-3 pb-3 text-[15px] leading-[1.4] text-foreground">{dolencia.aviso_urgencia}</p>
        </details>
      )}

      {(dolencia.prevencion || []).length > 0 && (
        <details className="group border-t border-border">
          <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-3">
            <span className="text-[15px] font-semibold text-foreground">Cómo prevenirla</span>
            <ChevronDown className="h-5 w-5 text-muted-foreground transition-transform duration-150 group-open:rotate-180" strokeWidth={1.75} aria-hidden="true" />
          </summary>
          <ul className="space-y-1 px-3 pb-3">
            {(dolencia.prevencion || []).map((p) => (
              <li key={p} className="text-[15px] leading-[1.4] text-foreground">{p}</li>
            ))}
          </ul>
        </details>
      )}

      <div className="border-t border-border px-3 py-3">
        <a
          href={enlaceWhatsAppFarmaGuinea(mensaje)}
          target="_blank"
          rel="noreferrer"
          className="flex h-12 items-center justify-center gap-2 rounded-lg border border-border text-[15px] font-medium text-foreground"
        >
          <MessageCircle className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden="true" /> Preguntar por WhatsApp a FarmaGuinea
        </a>
      </div>
    </div>
  );
}