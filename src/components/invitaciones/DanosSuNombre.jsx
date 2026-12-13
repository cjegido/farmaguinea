import { useState } from 'react';
import Icono from '@/components/icons/Icono';
import { base44 } from '@/api/base44Client';

// "Danos su nombre": el visitante prefiere que el equipo contacte la farmacia.
export default function DanosSuNombre({ ciudad, codigo = '', onDone }) {
  const [form, setForm] = useState({ nombre_farmacia: '', barrio: '', telefono: '' });
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState('');

  const enviar = async (e) => {
    e.preventDefault();
    if (!form.nombre_farmacia.trim() || !form.barrio.trim()) {
      setError('Indica el nombre de la farmacia y el barrio.');
      return;
    }
    setError('');
    setEnviando(true);
    try {
      await base44.entities.FarmaciaContacto.create({
        nombre_farmacia: form.nombre_farmacia.trim(),
        barrio: form.barrio.trim(),
        telefono: form.telefono.trim(),
        ciudad: ciudad || '',
        origen: codigo ? 'invitacion' : 'recomendacion',
        invitacion_codigo: codigo || '',
        estado: 'pendiente',
      });
      setEnviado(true);
      onDone?.();
    } catch {
      setError('No pudimos guardarlo. Inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  if (enviado) {
    return (
      <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
        <Icono nombre="check" size={18} className="shrink-0" /> Gracias. Nuestro equipo contactará con la farmacia.
      </p>
    );
  }

  return (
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
        {enviando && <Icono nombre="spinner" size={18} className="animate-spin" />} Enviar recomendación
      </button>
    </form>
  );
}