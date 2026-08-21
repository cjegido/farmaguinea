import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Moon, Clock } from 'lucide-react';
import BrandHeader from '@/components/BrandHeader';
import GuardiaCard from '@/components/pharmacy/GuardiaCard';

export default function Guardia() {
  const [pharmacies, setPharmacies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.entities.Pharmacy.list()
      .then(list => setPharmacies(list.filter(p => p.is_24h)))
      .catch(() => setPharmacies([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <BrandHeader subtitle="Farmacias abiertas ahora" />

      <div className="flex items-center gap-3 mb-5 bg-amber-500/10 border border-amber-500/20 rounded-2xl p-3.5">
        <div className="w-9 h-9 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0">
          <Moon className="h-5 w-5 text-amber-400" />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">Farmacias de guardia 24h</p>
          <p className="text-xs text-muted-foreground">Abiertas de noche, fines de semana y festivos</p>
        </div>
      </div>

      {loading ? (
        <p className="text-muted-foreground text-sm text-center py-8">Cargando farmacias...</p>
      ) : pharmacies.length === 0 ? (
        <div className="text-center py-12">
          <Clock className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">No hay farmacias de guardia registradas todavia.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {pharmacies.map(p => <GuardiaCard key={p.id} pharmacy={p} />)}
        </div>
      )}
    </div>
  );
}