import { useEffect, useState } from 'react';
import { Check } from '@/components/icons/IconosPanel';
import { cargarServicios, iconoServicio } from '@/lib/servicios';

// Paso opcional del registro: casillas grandes (icono + nombre) y precio opcional.
export default function ServiciosStep({ seleccion = [], onChange }) {
  const [servicios, setServicios] = useState(null);

  useEffect(() => {
    cargarServicios().then(setServicios).catch(() => setServicios([]));
  }, []);

  const activo = (id) => seleccion.find((s) => s.servicio_id === id);

  const alternar = (servicio) => {
    if (activo(servicio.id)) {
      onChange(seleccion.filter((s) => s.servicio_id !== servicio.id));
      return;
    }
    onChange([...seleccion, { servicio_id: servicio.id, precio_xaf: '' }]);
  };

  const precio = (id, valor) => {
    onChange(seleccion.map((s) => (s.servicio_id === id ? { ...s, precio_xaf: valor } : s)));
  };

  return (
    <div>
      <h2 className="text-base font-semibold text-foreground">¿Qué servicios ofrece tu farmacia?</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Opcional. Los clientes podrán encontrarte buscando «test de paludismo», «tensión» o «azúcar».
        Podrás cambiarlo cuando quieras desde tu panel.
      </p>

      {servicios === null ? (
        <div className="mt-3 grid grid-cols-2 gap-2" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />)}
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {servicios.map((s) => {
            const Icono = iconoServicio(s.icono);
            const sel = activo(s.id);
            return (
              <div key={s.id}>
                <button
                  type="button"
                  onClick={() => alternar(s)}
                  aria-pressed={!!sel}
                  className={`flex min-h-[72px] w-full flex-col items-start justify-center gap-1.5 rounded-xl border p-2.5 text-left transition-colors ${
                    sel ? 'border-primary bg-primary/5' : 'border-border bg-background'
                  }`}
                >
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${sel ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>
                    {sel ? <Check className="h-4 w-4" /> : <Icono className="h-4 w-4" />}
                  </span>
                  <span className="text-[12px] font-semibold leading-tight text-foreground">{s.nombre}</span>
                </button>
                {sel && (
                  <input
                    value={sel.precio_xaf ?? ''}
                    onChange={(e) => precio(s.id, e.target.value.replace(/[^\d]/g, ''))}
                    type="number"
                    inputMode="numeric"
                    min="0"
                    placeholder="Precio XAF (opcional)"
                    aria-label={`Precio de ${s.nombre}`}
                    className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-2 text-sm text-foreground"
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}