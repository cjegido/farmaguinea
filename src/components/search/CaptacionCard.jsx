import { useState } from 'react';
import { MessageCircle, Loader2, Check } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { waLink } from '@/lib/contacto';

// Aviso de captacion mientras una ciudad aun tiene pocas farmacias verificadas.
export default function CaptacionCard({ ciudad, total = 0 }) {
  const [abierto, setAbierto] = useState(false);
  const [form, setForm] = useState({ nombre_farmacia: '', barrio: '', telefono: '' });
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState('');

  const ciudadTexto = ciudad || 'tu ciudad';
  const mensaje = `Hola FarmaGuinea, busco un medicamento${ciudad ? ` en ${ciudad}` : ''}. ¿Me ayudáis a encontrarlo?`;

  const enviar = async (e) => {
    e.preventDefault();
    if (!form.nombre_farmacia.trim() || !form.barrio.trim()) {
      setError('Indica el nombre de la farmacia y el barrio.');
      return;
    }
    setError('');
    setEnviando(true);
    try {
      await base44.entities.RecomendacionFarmacia.create({
        nombre_farmacia: form.nombre_farmacia.trim(),
        barrio: form.barrio.trim(),
        telefono: form.telefono.trim(),
        ciudad: ciudad || '',
        estado: 'nuevo',
      });
      setEnviado(true);
    } catch {
      setError('No pudimos guardarlo. Inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="surface mt-4 p-4 lg:p-5">
      <p className="text-sm font-semibold leading-snug text-foreground">
        Estamos sumando farmacias en {ciudadTexto}. Mientras tanto, pregúntanos por WhatsApp y te ayudamos a encontrarlo.
      </p>

      {total > 0 && (
        <p className="mt-1 text-xs text-muted-foreground">
          {total} farmacia{total === 1 ? '' : 's'} verificada{total === 1 ? '' : 's'} en {ciudadTexto} por ahora.
        </p>
      )}

      <a
        href={waLink(mensaje)}
        target="_blank"
        rel="noreferrer"
        className="mt-3 flex h-12 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
      >
        <MessageCircle className="h-4 w-4" /> Preguntar por WhatsApp
      </a>

      {!abierto && !enviado && (
        <button
          type="button"
          onClick={() => setAbierto(true)}
          className="mt-2 h-10 w-full text-xs font-medium text-primary underline underline-offset-4"
        >
          ¿Tienes o conoces una farmacia? Recomiéndala
        </button>
      )}

      {abierto && !enviado && (
        <form onSubmit={enviar} className="mt-3 space-y-2">
          <input
            value={form.nombre_farmacia}
            onChange={(e) => setForm((f) => ({ ...f, nombre_farmacia: e.target.value }))}
            placeholder="Nombre de la farmacia"
            aria-label="Nombre de la farmacia"
            className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground"
          />
          <input
            value={form.barrio}
            onChange={(e) => setForm((f) => ({ ...f, barrio: e.target.value }))}
            placeholder="Barrio"
            aria-label="Barrio de la farmacia"
            className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground"
          />
          <input
            value={form.telefono}
            onChange={(e) => setForm((f) => ({ ...f, telefono: e.target.value }))}
            type="tel"
            inputMode="tel"
            placeholder="Teléfono (opcional)"
            aria-label="Teléfono de la farmacia"
            className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground"
          />
          {error && <p className="text-xs text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={enviando}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-70"
          >
            {enviando && <Loader2 className="h-4 w-4 animate-spin" />} Enviar recomendación
          </button>
        </form>
      )}

      {enviado && (
        <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
          <Check className="h-4 w-4 shrink-0" /> Gracias. Nuestro equipo contactará con la farmacia.
        </p>
      )}
    </section>
  );
}