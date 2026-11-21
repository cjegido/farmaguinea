import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Search, Plus, Pencil, Trash2, Package, MessageCircleQuestion } from 'lucide-react';
import { formatXAF, timeAgo } from '@/lib/stockStatus';
import { DISPONIBILIDAD, etiqueta, normalizar, FORMAS } from '@/lib/catalogo';
import { useToast } from '@/components/ui/use-toast';
import StockFarmaciaForm from '@/components/pharmacy/StockFarmaciaForm';
import SolicitarMedicamentoDialog from '@/components/pharmacy/SolicitarMedicamentoDialog';

const tono = (valor) => DISPONIBILIDAD.find((d) => d.value === valor)?.tone || DISPONIBILIDAD[0].tone;

export default function CatalogoStockManager({ pharmacyId, onMutated }) {
  const [stock, setStock] = useState([]);
  const [catalogo, setCatalogo] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [solicitudOpen, setSolicitudOpen] = useState(false);
  const { toast } = useToast();

  const cargar = async () => {
    const [filas, cat] = await Promise.all([
      base44.entities.StockFarmacia.filter({ farmacia_id: pharmacyId }).catch(() => []),
      base44.entities.CatalogoMaestro.list().catch(() => []),
    ]);
    setStock(filas || []);
    setCatalogo((cat || []).filter((c) => c.activo !== false && c.es_prueba !== true));
    setLoading(false);
  };

  useEffect(() => { cargar(); }, [pharmacyId]);

  const porId = useMemo(() => {
    const map = {};
    catalogo.forEach((c) => { map[c.id] = c; });
    return map;
  }, [catalogo]);

  const filas = useMemo(() => {
    const q = normalizar(query);
    return stock
      .map((s) => ({ stock: s, med: porId[s.medicamento_id] }))
      .filter(({ med }) => !q || [med?.nombre_comercial, ...(med?.principio_activo || []), ...(med?.sinonimos || [])]
        .some((v) => normalizar(v).includes(q)))
      .sort((a, b) => (a.med?.nombre_comercial || '').localeCompare(b.med?.nombre_comercial || ''));
  }, [stock, porId, query]);

  const eliminar = async (fila) => {
    const nombre = porId[fila.medicamento_id]?.nombre_comercial || 'este medicamento';
    if (!confirm(`¿Quitar ${nombre} de tu inventario?`)) return;
    try {
      await base44.entities.StockFarmacia.delete(fila.id);
      toast({ title: 'Medicamento quitado del inventario' });
      cargar();
      onMutated?.();
    } catch {
      toast({ title: 'No se pudo quitar', variant: 'destructive' });
    }
  };

  const guardado = () => {
    setFormOpen(false);
    setEditing(null);
    cargar();
    onMutated?.();
  };

  if (loading) {
    return <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />)}</div>;
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar en mi inventario…" className="pl-9" />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setSolicitudOpen(true)}>
            <MessageCircleQuestion className="h-4 w-4" /> Solicitar alta
          </Button>
          <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus className="h-4 w-4" /> Añadir medicamento
          </Button>
        </div>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        {filas.length} de {stock.length} medicamentos en tu inventario · solo se eligen del catálogo maestro
      </p>

      {stock.length === 0 ? (
        <div className="surface mt-4 px-6 py-10 text-center">
          <Package className="mx-auto h-8 w-8 text-muted-foreground/50" />
          <p className="mt-2 font-medium text-foreground">Tu inventario está vacío</p>
          <p className="mt-1 text-sm text-muted-foreground">Añade medicamentos del catálogo para que los ciudadanos te encuentren.</p>
        </div>
      ) : filas.length === 0 ? (
        <p className="mt-6 text-center text-sm text-muted-foreground">Ningún medicamento coincide con la búsqueda.</p>
      ) : (
        <ul className="surface mt-4 divide-y divide-border">
          {filas.map(({ stock: fila, med }) => (
            <li key={fila.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-foreground">{med?.nombre_comercial || 'Medicamento del catálogo'}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className={`rounded-full px-2 py-0.5 font-medium ring-1 ${tono(fila.disponible)}`}>
                    {etiqueta(DISPONIBILIDAD, fila.disponible)}
                  </span>
                  <span className="font-medium text-foreground">{formatXAF(fila.precio_xaf)}</span>
                  <span>Actualizado {timeAgo(fila.fecha_actualizacion)}</span>
                  {med && <span className="truncate">{[(med.principio_activo || []).join(', '), med.concentracion, etiqueta(FORMAS, med.forma)].filter(Boolean).join(' · ')}</span>}
                </p>
              </div>
              <div className="flex">
                <button
                  onClick={() => { setEditing(fila); setFormOpen(true); }}
                  aria-label="Editar"
                  className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => eliminar(fila)}
                  aria-label="Quitar"
                  className="rounded-md p-2 text-muted-foreground hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={formOpen} onOpenChange={(v) => { setFormOpen(v); if (!v) setEditing(null); }}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto" onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar stock' : 'Añadir medicamento'}</DialogTitle>
          </DialogHeader>
          <StockFarmaciaForm
            key={editing?.id || 'nuevo'}
            pharmacyId={pharmacyId}
            catalogo={catalogo}
            editing={editing}
            onSaved={guardado}
            onCancel={() => { setFormOpen(false); setEditing(null); }}
          />
        </DialogContent>
      </Dialog>

      <SolicitarMedicamentoDialog
        open={solicitudOpen}
        onOpenChange={setSolicitudOpen}
        pharmacyId={pharmacyId}
      />
    </div>
  );
}