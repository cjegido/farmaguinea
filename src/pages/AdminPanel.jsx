import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { Shield, BadgeCheck, Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/use-toast';
import PharmacyCard from '@/components/pharmacy/PharmacyCard';

export default function AdminPanel() {
  const { user } = useAuth();
  const [pharmacies, setPharmacies] = useState([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const load = () => {
    setLoading(true);
    base44.entities.Pharmacy.list()
      .then(setPharmacies)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const toggleVerify = async (p) => {
    try {
      await base44.entities.Pharmacy.update(p.id, { is_verified: !p.is_verified });
      toast({ title: p.is_verified ? 'Verificacion retirada' : 'Farmacia verificada' });
      load();
    } catch (err) {
      toast({ title: 'Error', variant: 'destructive' });
    }
  };

  const handleDelete = async (p) => {
    if (!confirm(`¿Eliminar la farmacia ${p.name}?`)) return;
    try {
      await base44.entities.Pharmacy.delete(p.id);
      toast({ title: 'Farmacia eliminada' });
      load();
    } catch (err) {
      toast({ title: 'Error', variant: 'destructive' });
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto px-4 py-10 text-center">
        <Shield className="h-10 w-10 text-slate-300 mx-auto mb-2" />
        <p className="text-slate-600 font-medium">Acceso restringido</p>
        <p className="text-sm text-slate-400">Solo administradores.</p>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <header className="flex items-center gap-3 mb-6">
        <div className="w-11 h-11 bg-emerald-600 rounded-xl flex items-center justify-center">
          <Shield className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">Administracion</h1>
          <p className="text-xs text-slate-500">Gestion de farmacias</p>
        </div>
      </header>

      {loading ? (
        <p className="text-slate-500 text-sm text-center py-6">Cargando...</p>
      ) : pharmacies.length === 0 ? (
        <div className="text-center py-10">
          <Store className="h-10 w-10 text-slate-300 mx-auto mb-2" />
          <p className="text-slate-500 text-sm">No hay farmacias registradas.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {pharmacies.map(p => (
            <div key={p.id} className="bg-white rounded-xl border border-slate-200 p-4">
              <PharmacyCard pharmacy={p} />
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <Switch checked={!!p.is_verified} onCheckedChange={() => toggleVerify(p)} />
                  <span className="text-sm text-slate-600 flex items-center gap-1">
                    <BadgeCheck className="h-4 w-4 text-emerald-600" /> Verificada
                  </span>
                </div>
                <Button variant="ghost" size="sm" className="text-red-500" onClick={() => handleDelete(p)}>
                  Eliminar
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}