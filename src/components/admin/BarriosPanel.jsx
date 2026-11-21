import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { CIUDADES, BARRIOS } from '@/lib/zona';
import { invalidarBarrios } from '@/lib/barrios';
import { Plus, Trash2 } from '@/components/icons/IconosPanel';

export default function BarriosPanel() {
  const [ciudad, setCiudad] = useState(CIUDADES[0]);
  const [rows, setRows] = useState([]);
  const [nuevo, setNuevo] = useState('');
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const cargar = async () => {
    setLoading(true);
    const data = await base44.entities.Barrio.list().catch(() => []);
    setRows(data || []);
    invalidarBarrios();
    setLoading(false);
  };

  useEffect(() => { cargar(); }, []);

  const deCiudad = useMemo(
    () => rows.filter((b) => b.ciudad === ciudad),
    [rows, ciudad]
  );

  const anadir = async () => {
    const nombre = nuevo.trim();
    if (!nombre) return;
    const base = BARRIOS[ciudad] || [];
    const yaExiste = base.some((b) => b.toLowerCase() === nombre.toLowerCase())
      || deCiudad.some((b) => (b.nombre || '').toLowerCase() === nombre.toLowerCase());
    if (yaExiste) {
      toast({ title: 'Ese barrio ya está en la lista', variant: 'destructive' });
      return;
    }
    try {
      await base44.entities.Barrio.create({ ciudad, nombre, origen: 'admin', activo: true });
      setNuevo('');
      await cargar();
    } catch {
      toast({ title: 'No se pudo añadir', variant: 'destructive' });
    }
  };

  const borrar = async (row) => {
    try {
      await base44.entities.Barrio.delete(row.id);
      await cargar();
    } catch {
      toast({ title: 'No se pudo eliminar', variant: 'destructive' });
    }
  };

  return (
    <div>
      <h2 className="text-base font-semibold text-foreground">Barrios por ciudad</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Los barrios de la lista base van en el código; aquí puedes añadir los que falten.
        Los que escriben los visitantes con «Otro barrio» también aparecen aquí.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {CIUDADES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCiudad(c)}
            className={`h-9 rounded-full border px-3 text-xs font-medium ${
              ciudad === c ? 'border-primary bg-primary/5 text-primary' : 'border-border text-foreground'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mt-3 flex gap-2">
        <Input
          value={nuevo}
          onChange={(e) => setNuevo(e.target.value)}
          placeholder={`Añadir barrio en ${ciudad}`}
          aria-label={`Añadir barrio en ${ciudad}`}
          className="h-10"
        />
        <Button size="sm" onClick={anadir}><Plus className="h-4 w-4" /> Añadir</Button>
      </div>

      {loading ? (
        <div className="mt-3 h-24 animate-pulse rounded-lg bg-muted" />
      ) : (
        <div className="mt-4 space-y-1.5">
          {(BARRIOS[ciudad] || []).map((b) => (
            <div key={b} className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
              <span className="text-sm text-foreground">{b}</span>
              <span className="text-[11px] text-muted-foreground">lista base</span>
            </div>
          ))}
          {deCiudad.map((b) => (
            <div key={b.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
              <span className="text-sm text-foreground">{b.nombre}</span>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-muted-foreground">{b.origen || 'admin'}</span>
                <button
                  type="button"
                  onClick={() => borrar(b)}
                  aria-label={`Eliminar ${b.nombre}`}
                  className="rounded-md p-1 text-muted-foreground hover:bg-muted"
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}