import { useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Check } from '@/components/icons/IconosPanel';
import { normalizar, etiqueta, FORMAS } from '@/lib/catalogo';
import { useToast } from '@/components/ui/use-toast';

export default function AddMedicamentosDialog({ open, onOpenChange, catalogo, enStock, onSaved }) {
  const [query, setQuery] = useState('');
  const [seleccion, setSeleccion] = useState([]);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const resultados = useMemo(() => {
    const q = normalizar(query);
    return (catalogo || [])
      .filter((c) => !enStock.has(c.id))
      .filter((c) => !q || [c.nombre_comercial, ...(c.principio_activo || []), ...(c.sinonimos || [])]
        .some((v) => normalizar(v).includes(q)))
      .slice(0, 40);
  }, [catalogo, enStock, query]);

  const alternar = (id) => {
    setSeleccion((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const añadir = async () => {
    if (!seleccion.length) return;
    setSaving(true);
    try {
      await base44.functions.invoke('importarStock', {
        origen: 'panel',
        filas: seleccion.map((id) => ({ medicamento_id: id, disponible: 'si', precio_xaf: 0 })),
      });
      toast({ title: `${seleccion.length} medicamento${seleccion.length === 1 ? '' : 's'} añadido${seleccion.length === 1 ? '' : 's'}` });
      setSeleccion([]);
      setQuery('');
      onSaved?.();
      onOpenChange(false);
    } catch {
      toast({ title: 'No se pudieron añadir', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setSeleccion([]); }}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Añadir medicamentos</DialogTitle>
          <DialogDescription>Busca en el catálogo maestro y marca todo lo que tengas en la farmacia.</DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nombre, principio activo o nombre popular…"
            className="h-11 pl-9"
            autoFocus
          />
        </div>

        <ul className="max-h-80 divide-y divide-border overflow-y-auto rounded-lg border border-border">
          {resultados.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-muted-foreground">
              No hay más medicamentos con ese nombre. Usa «Solicitar alta».
            </li>
          ) : resultados.map((c) => {
            const marcado = seleccion.includes(c.id);
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => alternar(c.id)}
                  className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors ${marcado ? 'bg-primary/5' : 'hover:bg-muted/60'}`}
                >
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${marcado ? 'border-primary bg-primary text-primary-foreground' : 'border-input'}`}>
                    {marcado && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">{c.nombre_comercial}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {[(c.principio_activo || []).join(', '), c.concentracion, etiqueta(FORMAS, c.forma)].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">{seleccion.length} seleccionado{seleccion.length === 1 ? '' : 's'}</p>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button onClick={añadir} disabled={saving || !seleccion.length}>
              {saving ? 'Añadiendo…' : 'Añadir a mi stock'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}