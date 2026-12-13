import { useState } from 'react';
import Icono from '@/components/icons/Icono';
import { base44 } from '@/api/base44Client';

// "Prefiero que me llaméis": la farmacia pide que el equipo la llame.
export default function PrefieroQueMeLlamen({ ciudad, codigo = '' }) {
  const [form, setForm] = useState({ nombre_farmacia: '', nombre_contacto: '', telefono: '', ciudad: ciudad || '' });
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState('');

  const enviar = async (e) => {
    e.preventDefault();
    if (!form.nombre_farmacia.trim() || !form.telefono.trim()) {
      setError('Indica el nombre de la farmacia y un teléfono.');
      return;
    }
    setError('');
    setEnviando(true);
    try {
      await base44.entities.FarmaciaContacto.create({
        nombre_farmacia: form.nombre_farmacia.trim(),
        nombre_contacto: form.nombre_contacto.trim(),
        telefono: form.telefono.trim(),
        ciudad: form.ciudad.trim(),
        origen: 'llamada',
        invitacion_codigo: codigo || '',
        estado: 'pendiente',
      });
      setEnviado(true);
    } catch {
      setError('No pudimos guardarlo. Inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  if (enviado) {
    return (
      <p className="mt-4 flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-sm font-medium text-emerald-900">
        <Icono nombre="check" size={18} className="mt-0.5 shrink-0" /> Anotado. Te llamamos en horario de oficina.
      </p>
    );
  }

  return (
    <form onSubmit={enviar} className="mt-4 space-y-2">
      <input
        value={form.nombre_farmacia}
        onChange={(e) => setForm((f) => ({ ...f, nombre_farmacia: e.target.value }))}
        placeholder="Nombre de la farmacia"
        aria-label="Nombre de la farmacia"
        className="h-12 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground"
      />
      <input
        value={form.nombre_contacto}
        onChange={(e) => setForm((f) => ({ ...f, nombre_contacto: e.target.value }))}
        placeholder="Tu nombre"
        aria-label="Nombre de contacto"
        className="h-12 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground"
      />
      <input
        value={form.telefono}
        onChange={(e) => setForm((f) => ({ ...f, telefono: e.target.value }))}
        type="tel"
        inputMode="tel"
        placeholder="Teléfono"
        aria-label="Teléfono"
        className="h-12 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground"
      />
      <input
        value={form.ciudad}
        onChange={(e) => setForm((f) => ({ ...f, ciudad: e.target.value }))}
        placeholder="Ciudad"
        aria-label="Ciudad"
        className="h-12 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground"
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
      <button
        type="submit"
        disabled={enviando}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-70"
      >
        {enviando && <Icono nombre="spinner" size={18} className="animate-spin" />} Pedir que me llamen
      </button>
    </form>
  );
}