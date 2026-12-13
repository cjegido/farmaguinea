import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AlertTriangle, Trash2, RefreshCw } from '@/components/icons/IconosPanel';
import { useToast } from '@/components/ui/use-toast';

const ENTIDADES = [
  { key: 'Pharmacy', label: 'Farmacias' },
  { key: 'Medicine', label: 'Medicamentos antiguos' },
  { key: 'StockItem', label: 'Stocks antiguos' },
  { key: 'CatalogoMaestro', label: 'Catálogo maestro' },
  { key: 'StockFarmacia', label: 'Stock de farmacias' },
];

export default function LimpiezaDatosPanel() {
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [paso, setPaso] = useState(0); // 0 cerrado, 1 aviso, 2 confirmacion
  const [texto, setTexto] = useState('');
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  const cargar = async () => {
    setLoading(true);
    const entradas = await Promise.all(ENTIDADES.map(async (e) => {
      const rows = await base44.entities[e.key].filter({ es_prueba: true }).catch(() => []);
      return [e.key, (rows || []).length];
    }));
    setCounts(Object.fromEntries(entradas));
    setLoading(false);
  };

  useEffect(() => { cargar(); }, []);

  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  const eliminar = async () => {
    setBusy(true);
    try {
      const res = await base44.functions.invoke('eliminarDatosPrueba', {});
      const data = res?.data || res;
      if (data?.error) throw new Error(data.error);
      const borrados = Object.values(data?.counts || {}).reduce((a, b) => a + b, 0);
      toast({ title: 'Datos de prueba eliminados', description: `${borrados} registros borrados.` });
      setPaso(0);
      setTexto('');
      await cargar();
    } catch {
      toast({ title: 'No se pudo completar la limpieza', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Datos de prueba</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Estos registros ya están ocultos en la parte pública. No se borra nada hasta que lo confirmes aquí.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={cargar}><RefreshCw className="h-4 w-4" /></Button>
      </div>

      <dl className="surface mt-4 divide-y divide-border">
        {ENTIDADES.map((e) => (
          <div key={e.key} className="flex items-center justify-between px-4 py-2.5">
            <dt className="text-sm text-foreground">{e.label}</dt>
            <dd className="text-sm font-semibold tabular-nums text-foreground">{loading ? '…' : (counts[e.key] || 0)}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 rounded-lg border border-red-200 bg-red-50/60 p-4">
        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-red-900">Eliminar todos los datos de prueba</p>
            <p className="mt-1 text-xs leading-relaxed text-red-900/80">
              Borra {total} registro{total === 1 ? '' : 's'} de prueba (farmacias, medicamentos y stocks). No se puede deshacer.
            </p>
            <Button
              variant="destructive"
              size="sm"
              className="mt-3"
              disabled={total === 0}
              onClick={() => { setTexto(''); setPaso(1); }}
            >
              <Trash2 className="h-4 w-4" /> Eliminar datos de prueba
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={paso === 1} onOpenChange={(v) => { if (!v) setPaso(0); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>¿Eliminar los datos de prueba?</DialogTitle>
            <DialogDescription>
              Se borrarán {total} registros marcados como prueba, junto con sus movimientos y suscripciones.
              Las farmacias reales y el catálogo maestro no se tocan.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setPaso(0)}>Cancelar</Button>
            <Button variant="destructive" onClick={() => setPaso(2)}>Continuar</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={paso === 2} onOpenChange={(v) => { if (!v) { setPaso(0); setTexto(''); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Confirmación final</DialogTitle>
            <DialogDescription>
              Escribe ELIMINAR para borrar definitivamente los datos de prueba.
            </DialogDescription>
          </DialogHeader>
          <Input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="ELIMINAR" className="h-11" />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => { setPaso(0); setTexto(''); }}>Cancelar</Button>
            <Button variant="destructive" disabled={texto.trim().toUpperCase() !== 'ELIMINAR' || busy} onClick={eliminar}>
              {busy ? 'Eliminando…' : 'Eliminar definitivamente'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}