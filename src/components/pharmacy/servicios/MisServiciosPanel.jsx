import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from '@/components/icons/IconosPanel';
import { Switch } from '@/components/ui/switch';
import { base44 } from '@/api/base44Client';
import { cargarServicios, iconoServicio } from '@/lib/servicios';
import { toast } from 'sonner';

// "Mis servicios": activar/desactivar con un toque y editar el precio.
export default function MisServiciosPanel({ pharmacyId }) {
  const [servicios, setServicios] = useState(null);
  const [registros, setRegistros] = useState([]);
  const [precios, setPrecios] = useState({});
  const [guardando, setGuardando] = useState(null);

  useEffect(() => {
    if (!pharmacyId) return;
    Promise.all([
      cargarServicios(),
      base44.entities.ServicioFarmacia.filter({ farmacia_id: pharmacyId }).catch(() => []),
    ]).then(([cat, regs]) => {
      setServicios(cat);
      setRegistros(regs || []);
      const p = {};
      for (const r of regs || []) p[r.servicio_id] = r.precio_xaf ?? '';
      setPrecios(p);
    });
  }, [pharmacyId]);

  const porServicio = useMemo(() => {
    const map = {};
    for (const r of registros) map[r.servicio_id] = r;
    return map;
  }, [registros]);

  const guardar = async (servicio, cambios) => {
    const actual = porServicio[servicio.id];
    setGuardando(servicio.id);
    try {
      const datos = { ...cambios, fecha_actualizacion: new Date().toISOString() };
      if (actual) {
        const updated = await base44.entities.ServicioFarmacia.update(actual.id, datos);
        setRegistros((prev) => prev.map((r) => (r.id === actual.id ? { ...r, ...datos, ...updated } : r)));
      } else {
        const creado = await base44.entities.ServicioFarmacia.create({
          farmacia_id: pharmacyId,
          servicio_id: servicio.id,
          disponible: 'si',
          ...datos,
        });
        setRegistros((prev) => [...prev, creado]);
      }
    } catch {
      toast.error('No se pudo guardar el servicio');
    } finally {
      setGuardando(null);
    }
  };

  const alternar = (servicio) => {
    const actual = porServicio[servicio.id];
    const ofrece = actual && actual.disponible !== 'no';
    guardar(servicio, { disponible: ofrece ? 'no' : 'si' });
  };

  if (servicios === null) {
    return <div className="h-40 animate-pulse rounded-xl bg-muted" aria-hidden="true" />;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="border-b border-border bg-muted/50 px-4 py-3">
        <h2 className="text-sm font-semibold text-foreground">Mis servicios</h2>
        <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
          Activa lo que ofreces para que te encuentren buscando el servicio. El precio es opcional.
        </p>
      </div>
      <ul className="divide-y divide-border">
        {servicios.map((s) => {
          const Icono = iconoServicio(s.icono);
          const actual = porServicio[s.id];
          const ofrece = !!actual && actual.disponible !== 'no';
          return (
            <li key={s.id} className="flex items-center gap-3 px-4 py-3">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${ofrece ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                <Icono className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium leading-tight text-foreground">{s.nombre}</p>
                {ofrece ? (
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      value={precios[s.id] ?? ''}
                      onChange={(e) => setPrecios((prev) => ({ ...prev, [s.id]: e.target.value.replace(/[^\d]/g, '') }))}
                      onBlur={() => {
                        const valor = precios[s.id];
                        if (String(actual?.precio_xaf ?? '') === String(valor ?? '')) return;
                        guardar(s, { disponible: 'si', precio_xaf: Number(valor) || 0 });
                      }}
                      type="number"
                      inputMode="numeric"
                      min="0"
                      placeholder="Precio XAF"
                      aria-label={`Precio de ${s.nombre}`}
                      className="h-9 w-28 rounded-lg border border-input bg-background px-2 text-sm text-foreground"
                    />
                    {guardando === s.id && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
                  </div>
                ) : (
                  <p className="mt-0.5 text-[11px] text-muted-foreground">No lo ofreces</p>
                )}
              </div>
              <Switch checked={ofrece} onCheckedChange={() => alternar(s)} aria-label={`Ofrecer ${s.nombre}`} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}