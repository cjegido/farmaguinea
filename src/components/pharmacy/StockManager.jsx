import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Plus, Pencil, Trash2, Package } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import StockForm from '@/components/pharmacy/StockForm';
import { useToast } from '@/components/ui/use-toast';

export default function StockManager({ pharmacyId }) {
  const [items, setItems] = useState([]);
  const [medicines, setMedicines] = useState({});
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const { toast } = useToast();

  const load = () => {
    setLoading(true);
    base44.entities.StockItem.filter({ pharmacy_id: pharmacyId })
      .then(async (list) => {
        setItems(list);
        const ids = [...new Set(list.map(x => x.medicine_id))];
        const meds = {};
        await Promise.all(ids.map(mid =>
          base44.entities.Medicine.get(mid).then(m => { meds[mid] = m; }).catch(() => {})
        ));
        setMedicines(meds);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [pharmacyId]);

  const handleDelete = async (item) => {
    if (!confirm('¿Eliminar este medicamento del inventario?')) return;
    try {
      await base44.entities.StockItem.delete(item.id);
      toast({ title: 'Eliminado' });
      load();
    } catch (e) {
      toast({ title: 'Error', description: 'No se pudo eliminar', variant: 'destructive' });
    }
  };

  const handleSaved = () => {
    setOpen(false);
    setEditing(null);
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-slate-500">{items.length} producto(s)</p>
        <Button size="sm" onClick={() => { setEditing(null); setOpen(true); }} className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="h-4 w-4 mr-1" /> Añadir
        </Button>
      </div>

      {loading ? (
        <p className="text-slate-500 text-sm text-center py-6">Cargando inventario...</p>
      ) : items.length === 0 ? (
        <div className="text-center py-10">
          <Package className="h-10 w-10 text-slate-300 mx-auto mb-2" />
          <p className="text-slate-500 text-sm">Tu inventario esta vacio.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map(item => {
            const m = medicines[item.medicine_id];
            return (
              <div key={item.id} className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 truncate">{m?.name || 'Medicamento'}</p>
                    <p className="text-xs text-slate-500">{Number(item.price).toLocaleString()} XAF · {item.quantity} uds</p>
                    <p className="text-xs text-slate-400 mt-0.5">Cad: {item.expiry_date}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button onClick={() => { setEditing({ ...item, medicine: m }); setOpen(true); }} className="p-2 text-slate-400 hover:text-emerald-600">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(item)} className="p-2 text-slate-400 hover:text-red-500">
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
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar producto' : 'Añadir producto'}</DialogTitle>
          </DialogHeader>
          <StockForm
            pharmacyId={pharmacyId}
            editing={editing}
            onSaved={handleSaved}
            onCancel={() => { setOpen(false); setEditing(null); }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}