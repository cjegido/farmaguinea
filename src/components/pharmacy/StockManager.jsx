import { useState } from 'react';
import { store } from '@/lib/dataStore';
import { Button } from '@/components/ui/button';
import { Plus, Pencil, Trash2, Package } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import StockForm from '@/components/pharmacy/StockForm';
import { useToast } from '@/components/ui/use-toast';

export default function StockManager({ pharmacyId, items = [], medicines = {}, onMutated }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const { toast } = useToast();

  const handleDelete = async (item) => {
    if (!confirm('¿Eliminar este medicamento del inventario?')) return;
    try {
      await store.StockItem.delete(item.id);
      toast({ title: 'Eliminado' });
      onMutated?.();
    } catch (e) {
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
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-muted-foreground">{items.length} producto(s)</p>
        <Button size="sm" onClick={() => { setEditing(null); setOpen(true); }} className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
          <Plus className="h-4 w-4 mr-1" /> Añadir
        </Button>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-10">
          <Package className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
          <p className="text-muted-foreground text-sm">Tu inventario está vacío.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map(item => {
            const m = medicines[item.medicine_id];
            return (
              <div key={item.id} className="surface rounded-xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground truncate">{m?.name || 'Medicamento'}</p>
                    <p className="text-xs text-muted-foreground">{Number(item.price).toLocaleString()} XAF · {item.quantity} uds</p>
                    <p className="text-xs text-muted-foreground/70 mt-0.5">Cad: {item.expiry_date}{item.ubicacion_interna ? ` · ${item.ubicacion_interna}` : ''}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button onClick={() => { setEditing({ ...item, medicine: m }); setOpen(true); }} className="p-2 text-muted-foreground hover:text-primary">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(item)} className="p-2 text-muted-foreground hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar producto' : 'Añadir producto'}</DialogTitle>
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