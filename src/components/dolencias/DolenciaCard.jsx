import { Link } from 'react-router-dom';
import { TestTube, AlertTriangle, ShieldCheck, MessageCircle, ChevronDown } from 'lucide-react';
import RecetaBadge from '@/components/search/RecetaBadge';
import { iconoDolencia, registrarEventoDolencia } from '@/lib/dolencias';
import { enlaceWhatsAppFarmaGuinea } from '@/lib/contacto';
import { medicineSubtitle } from '@/lib/medicineSanitize';

// Tarjeta de una dolencia: la misma en el buscador y en su ficha /dolencias/:id
export default function DolenciaCard({ dolencia, ciudad = '', servicio = null, tratamiento = [], className = '' }) {
  if (!dolencia) return null;
  const Icono = iconoDolencia(dolencia.icono);
  const mensaje = `Hola FarmaGuinea, tengo dudas sobre ${dolencia.nombre.toLowerCase()}${ciudad ? ` en ${ciudad}` : ''}. ¿Me ayudáis?`;

  return (
    <div className={className}>
      <div className="px-3 py-3">
        <div className="flex items-start gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
            <Icono className="h-5 w-5 text-primary" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold leading-tight text-foreground">{dolencia.nombre}</p>
            {dolencia.descripcion_corta && (
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{dolencia.descripcion_corta}</p>
            )}
          </div>
        </div>

        {(dolencia.sintomas_frecuentes || []).length > 0 && (
          <p className="mt-2 text-[11px] leading-snug text-muted-foreground">
            <span className="font-semibold text-foreground">Síntomas frecuentes: </span>
            {(dolencia.sintomas_frecuentes || []).join(', ')}
          </p>
        )}

        {dolencia.aviso_principal && (
          <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] leading-relaxed text-amber-900">
            {dolencia.aviso_principal}
          </p>
        )}

        {servicio && (
          <Link
            to={`/farmacias?servicio=${servicio.id}`}
            onClick={() => registrarEventoDolencia(dolencia, ciudad, 'clic_test')}
            className="mt-2.5 inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground"
          >
            <TestTube className="h-3.5 w-3.5" /> Dónde hacerse el test{ciudad ? ` en ${ciudad}` : ''}
          </Link>
        )}
      </div>

      {tratamiento.length > 0 && (
        <details className="group border-t border-border">
          <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2.5">
            <span className="text-xs font-semibold text-foreground">Tratamiento (requiere receta)</span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-3 pb-3">
            <p className="text-[11px] leading-snug text-muted-foreground">
              Solo con indicación de un profesional sanitario.
            </p>
            <ul className="mt-1.5 space-y-1.5">
              {tratamiento.map((m) => (
                <li key={m.id} className="flex items-start justify-between gap-2">
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-medium text-foreground">{m.name}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {[medicineSubtitle(m), m.forma_farmaceutica].filter(Boolean).join(' · ')}
                    </span>
                    {m.requires_prescription && <span className="mt-0.5 block"><RecetaBadge /></span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </details>
      )}

      {dolencia.aviso_urgencia && (
        <details className="group border-t border-border">
          <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <AlertTriangle className="h-3.5 w-3.5 text-destructive" /> Señales de alarma
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <p className="px-3 pb-3 text-[11px] leading-relaxed text-foreground">{dolencia.aviso_urgencia}</p>
        </details>
      )}

      {(dolencia.prevencion || []).length > 0 && (
        <details className="group border-t border-border">
          <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Cómo prevenirla
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <ul className="space-y-1 px-3 pb-3">
            {(dolencia.prevencion || []).map((p) => (
              <li key={p} className="flex gap-1.5 text-[11px] leading-relaxed text-foreground">
                <span className="text-primary">•</span> {p}
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="border-t border-border px-3 py-2.5">
        <a
          href={enlaceWhatsAppFarmaGuinea(mensaje)}
          target="_blank"
          rel="noreferrer"
          className="flex h-10 items-center justify-center gap-2 rounded-lg border border-input text-xs font-medium text-foreground"
        >
          <MessageCircle className="h-3.5 w-3.5 text-primary" /> Preguntar por WhatsApp a FarmaGuinea
        </a>
      </div>
    </div>
  );
}