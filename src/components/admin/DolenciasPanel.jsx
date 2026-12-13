import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Plus, Pencil, Trash2, RefreshCw } from '@/components/icons/IconosPanel';
import { iconoDolencia } from '@/lib/dolencias';
import { cargarServicios } from '@/lib/servicios';
import DolenciaForm from './DolenciaForm';

// Dolencias comunes: crear, editar y activar sin tocar código.
export default function DolenciasPanel() {
  const [dolencias, setDolencias] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editando, setEditando] = useState(null);
  const [creando, setCreando] = useState(false);
  const { toast } = useToast();

  const cargar = async () => {
    setLoading(true);
    const [lista, serv] = await Promise.all([
      base44.entities.Dolencia.list().catch(() => []),
      cargarServicios().catch(() => []),
    ]);
    setDolencias((lista || []).sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99)));
    setServicios(serv || []);
    setLoading(false);
  };

  useEffect(() => { cargar(); }, []);

  const guardar = async (datos) => {
    try {
      if (editando) await base44.entities.Dolencia.update(editando.id, datos);
      else await base44.entities.Dolencia.create(datos);
      toast({ title: 'Dolencia guardada' });
      setEditando(null);
      setCreando(false);
      await cargar();
    } catch {
      toast({ title: 'No se pudo guardar', variant: 'destructive' });
    }
  };

  const borrar = async (d) => {
    if (!confirm(`¿Eliminar «${d.nombre}»?`)) return;
    try {
      await base44.entities.Dolencia.delete(d.id);
      await cargar();
    } catch {
      toast({ title: 'No se pudo eliminar', variant: 'destructive' });
    }
  };

  const activar = async (d, valor) => {
    setDolencias((prev) => prev.map((x) => (x.id === d.id ? { ...x, activo: valor } : x)));
    await base44.entities.Dolencia.update(d.id, { activo: valor }).catch(() => {});
  };

  if (loading) {
    return <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />)}</div>;
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Dolencias</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tarjeta en el buscador, test en farmacias y laboratorios, medicamentos de alivio y tratamiento, avisos y prevención.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={cargar} aria-label="Recargar"><RefreshCw className="h-4 w-4" /></Button>
      </div>

      <div className="mt-4 space-y-2">
        {dolencias.map((d) => {
          const Icono = iconoDolencia(d.icono);
          if (editando?.id === d.id) {
            return (
              <div key={d.id} className="surface p-3">
                <DolenciaForm
                  inicial={d}
                  servicios={servicios}
                  onSave={guardar}
                  onCancel={() => setEditando(null)}
                />
              </div>
            );
          }
          return (
            <div key={d.id} className="surface flex items-start gap-3 p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <Icono className="h-4 w-4 text-primary" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground">
                  {d.nombre}
                  {d.activo === false && <span className="ml-2 text-[11px] font-normal text-muted-foreground">(desactivada)</span>}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {(d.sinonimos || []).join(', ') || 'Sin sinónimos'}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => activar(d, d.activo === false)}
                  aria-label={d.activo === false ? `Activar ${d.nombre}` : `Desactivar ${d.nombre}`}
                >
                  {d.activo === false ? 'Activar' : 'Desactivar'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setEditando(d)} aria-label={`Editar ${d.nombre}`}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => borrar(d)} aria-label={`Eliminar ${d.nombre}`}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="surface mt-4 p-3">
        {creando ? (
          <DolenciaForm servicios={servicios} onSave={guardar} onCancel={() => setCreando(false)} />
        ) : (
          <Button size="sm" onClick={() => setCreando(true)}>
            <Plus className="h-4 w-4" /> Nueva dolencia
          </Button>
        )}
      </div>
    </div>
  );
}