import { useEffect, useMemo, useState } from 'react';
import { store } from '@/lib/dataStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Pencil, Trash2, Package, Minus, Search, MapPin } from '@/components/icons/IconosPanel';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import StockForm from '@/components/pharmacy/StockForm';
import { useToast } from '@/components/ui/use-toast';
import { stockStatus, STATUS_META, TONE_CLASS, formatXAF } from '@/lib/stockStatus';

const FILTERS = [
  { key: 'all', label: 'Todo' },
  { key: 'attention', label: 'Requiere atención' },
  { key: 'ok', label: 'En buen estado' },
];

const ATTENTION = new Set(['expired', 'out', 'expiring', 'low']);

function formatDate(iso) {
  return iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
}

export default function StockManager({ pharmacyId, items = [], medicines = {}, onMutated, initialFilter = 'all' }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(initialFilter);
  const [qty, setQty] = useState({}); // ajustes optimistas por lote
  const [busy, setBusy] = useState(null);
  const { toast } = useToast();

  useEffect(() => { setFilter(initialFilter); }, [initialFilter]);
  useEffect(() => { setQty({}); }, [items]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .map(item => {
        const quantity = qty[item.id] ?? item.quantity;
        const it = { ...item, quantity };
        return { item: it, med: medicines[item.medicine_id], status: stockStatus(it) };
      })
      .filter(r => !q || [r.med?.name, r.med?.active_ingredient, r.item.codigo_lote].some(v => v?.toLowerCase().includes(q)))
      .filter(r => filter === 'all' || (filter === 'attention' ? ATTENTION.has(r.status) : r.status === 'ok'))
      .sort((a, b) => (a.med?.name || '').localeCompare(b.med?.name || ''));
  }, [items, medicines, query, filter, qty]);

  const logMovement = (item, type, quantity) => store.StockMovement.create({
    pharmacy_id: pharmacyId,
    medicine_id: item.medicine_id,
    medicine_name: medicines[item.medicine_id]?.name || 'Medicamento',
    type, quantity, date: new Date().toISOString(),
  }).catch(() => {});

  // Venta (-1) o reposicion (+1) sin abrir el formulario completo
  const adjust = async (item, delta) => {
    const next = Math.max(0, Number(item.quantity) + delta);
    if (next === Number(item.quantity)) return;
    setBusy(item.id);
    setQty(prev => ({ ...prev, [item.id]: next }));
    try {
      await store.StockItem.update(item.id, { quantity: next, last_updated_by_pharmacy: new Date().toISOString() });
      await logMovement(item, delta > 0 ? 'entrada' : 'salida', Math.abs(delta));
    } catch {
      setQty(prev => ({ ...prev, [item.id]: item.quantity - delta }));
      toast({ title: 'No se pudo actualizar la cantidad', variant: 'destructive' });
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async (item) => {
    const name = medicines[item.medicine_id]?.name || 'este medicamento';
    if (!confirm(`¿Eliminar el lote de ${name} del inventario?`)) return;
    try {
      await store.StockItem.delete(item.id);
      if (Number(item.quantity) > 0) await logMovement(item, 'salida', Number(item.quantity));
      toast({ title: 'Lote eliminado' });
      onMutated?.();
    } catch {
      toast({ title: 'Error', description: 'No se pudo eliminar', variant: 'destructive' });
    }
  };

  const handleSaved = () => {
    setOpen(false);
    setEditing(null);
    onMutated?.();
  };

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar en el inventario…" className="pl-9" />
        </div>
        <Button onClick={() => { setEditing(null); setOpen(true); }}>
          <Plus className="h-4 w-4" /> Añadir producto
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {FILTERS.map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              filter === f.key ? 'bg-foreground text-background' : 'bg-muted text-muted-foreground hover:text-foreground'
            }`}
          >
            {f.label}
          </button>
        ))}
        <span className="ml-auto self-center text-xs text-muted-foreground">{rows.length} de {items.length} lotes</span>
      </div>

      {items.length === 0 ? (
        <div className="surface mt-4 px-6 py-10 text-center">
          <Package className="mx-auto h-8 w-8 text-muted-foreground/50" />
          <p className="mt-2 font-medium text-foreground">Tu inventario está vacío</p>
          <p className="mt-1 text-sm text-muted-foreground">Escanea el código de una caja o añade un producto a mano.</p>
        </div>
      ) : rows.length === 0 ? (
        <p className="mt-6 text-center text-sm text-muted-foreground">Ningún lote coincide con el filtro.</p>
      ) : (
        <ul className="surface mt-4 divide-y divide-border">
          {rows.map(({ item, med, status }) => {
            const meta = STATUS_META[status];
            return (
              <li key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-medium text-foreground">{med?.name || 'Medicamento'}</p>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ${TONE_CLASS[meta.tone]}`}>{meta.label}</span>
                  </div>
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{formatXAF(item.price)}</span>
                    <span>Caduca {formatDate(item.expiry_date)}</span>
                    {item.codigo_lote && <span>Lote {item.codigo_lote}</span>}
                    {item.ubicacion_interna && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {item.ubicacion_interna}</span>}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center rounded-lg border border-border" aria-label="Ajustar unidades">
                    <button
                      onClick={() => adjust(item, -1)}
                      disabled={busy === item.id || Number(item.quantity) <= 0}
                      title="Registrar venta de 1 unidad"
                      className="flex h-9 w-9 items-center justify-center rounded-l-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-12 text-center text-sm font-semibold tabular-nums text-foreground">{item.quantity}</span>
                    <button
                      onClick={() => adjust(item, 1)}
                      disabled={busy === item.id}
                      title="Registrar entrada de 1 unidad"
                      className="flex h-9 w-9 items-center justify-center rounded-r-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex">
                    <button
                      onClick={() => { setEditing({ ...item, medicine: med }); setOpen(true); }}
                      aria-label="Editar"
                      className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(item)}
                      aria-label="Eliminar"
                      className="rounded-md p-2 text-muted-foreground hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto" onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar lote' : 'Añadir producto'}</DialogTitle>
          </DialogHeader>
          <StockForm
            pharmacyId={pharmacyId}
            editing={editing}
            onSaved={handleSaved}
            onCancel={() => { setOpen(false); setEditing(null); }}
            medicines={Object.values(medicines)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}