import { useEffect, useMemo, useState } from 'react';
import { MessageCircle, Phone } from '@/components/icons/IconosPanel';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';

const ESTADOS = [
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'contactada', label: 'Contactada' },
  { value: 'registrada', label: 'Registrada' },
  { value: 'no_interesada', label: 'No interesada' },
];

const waTelefono = (telefono) => {
  const digitos = (telefono || '').replace(/[^\d]/g, '');
  return digitos ? `https://wa.me/${digitos}` : '';
};

// "Farmacias por contactar": las que llegan por recomendación o por un enlace.
export default function ContactosPanel() {
  const [contactos, setContactos] = useState([]);
  const [filtro, setFiltro] = useState('pendiente');
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    base44.entities.FarmaciaContacto
      .filter({}, { sort: '-created_date', limit: 200 })
      .then((page) => setContactos(page?.items || []))
      .catch(() => {})
      .finally(() => setCargando(false));
  }, []);

  const lista = useMemo(
    () => (filtro === 'todos' ? contactos : contactos.filter((c) => (c.estado || 'pendiente') === filtro)),
    [contactos, filtro]
  );

  const cambiar = async (contacto, cambios) => {
    setContactos((prev) => prev.map((c) => (c.id === contacto.id ? { ...c, ...cambios } : c)));
    try {
      await base44.entities.FarmaciaContacto.update(contacto.id, cambios);
    } catch {
      toast.error('No se pudo guardar el cambio');
    }
  };

  return (
    <div className="space-y-3">
      <div className="surface p-4">
        <p className="text-sm font-semibold text-foreground">Farmacias por contactar</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Llegan desde «Danos su nombre» y desde «Prefiero que me llaméis».
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[...ESTADOS, { value: 'todos', label: 'Todas' }].map((e) => (
            <button
              key={e.value}
              type="button"
              onClick={() => setFiltro(e.value)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                filtro === e.value
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border text-muted-foreground'
              }`}
            >
              {e.label}
            </button>
          ))}
        </div>
      </div>

      {cargando ? (
        <div className="space-y-2" aria-hidden="true">
          {[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-muted" />)}
        </div>
      ) : lista.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Ninguna farmacia en esta lista.</p>
      ) : (
        lista.map((c) => (
          <div key={c.id} className="surface p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{c.nombre_farmacia}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {[c.barrio, c.ciudad].filter(Boolean).join(' · ') || 'Sin ubicación'}
                  {c.nombre_contacto ? ` · ${c.nombre_contacto}` : ''}
                </p>
                {c.telefono && (
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <Phone className="h-3 w-3" /> {c.telefono}
                  </p>
                )}
              </div>
              <select
                value={c.estado || 'pendiente'}
                onChange={(e) => cambiar(c, { estado: e.target.value })}
                aria-label={`Estado de ${c.nombre_farmacia}`}
                className="h-9 shrink-0 rounded-lg border border-input bg-background px-2 text-xs text-foreground"
              >
                {ESTADOS.map((e) => (
                  <option key={e.value} value={e.value}>{e.label}</option>
                ))}
              </select>
            </div>

            <input
              defaultValue={c.notas || ''}
              onBlur={(e) => {
                if (e.target.value !== (c.notas || '')) cambiar(c, { notas: e.target.value });
              }}
              placeholder="Notas internas"
              aria-label={`Notas de ${c.nombre_farmacia}`}
              className="mt-2 h-9 w-full rounded-lg border border-input bg-background px-2 text-xs text-foreground"
            />

            {waTelefono(c.telefono) && (
              <a
                href={waTelefono(c.telefono)}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
            )}
          </div>
        ))
      )}
    </div>
  );
}