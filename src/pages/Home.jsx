import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Store, Moon, Plus } from 'lucide-react';
import BrandHeader from '@/components/BrandHeader';
import PharmacyListItem from '@/components/pharmacy/PharmacyListItem';

export default function Home() {
  const [pharmacies, setPharmacies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [guardiaOnly, setGuardiaOnly] = useState(false);

  useEffect(() => {
    base44.entities.Pharmacy.list()
      .then(setPharmacies)
      .catch(() => setPharmacies([]))
      .finally(() => setLoading(false));
  }, []);

  const shown = guardiaOnly ? pharmacies.filter(p => p.is_24h) : pharmacies;

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <BrandHeader subtitle="Farmacias cerca de ti" />

      <Link
        to="/publica"
        className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-teal-500/15 to-emerald-500/10 border border-teal-500/20 p-4 mb-5 hover:border-teal-400/60 transition"
      >
        <div className="w-10 h-10 rounded-xl bg-teal-500/20 flex items-center justify-center shrink-0">
          <Plus className="h-5 w-5 text-teal-300" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-foreground text-sm">Publica tu farmacia</p>
          <p className="text-xs text-muted-foreground">Registra tu farmacia para aparecer en el buscador</p>
        </div>
        <span className="text-xs text-teal-400 font-medium shrink-0">Gratis</span>
      </Link>

      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-foreground">{guardiaOnly ? 'Farmacias de guardia' : 'Todas las farmacias'}</h2>
        <button
          onClick={() => setGuardiaOnly(v => !v)}
          className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border transition ${
            guardiaOnly
              ? 'bg-teal-400 text-slate-900 border-teal-400'
              : 'bg-card text-muted-foreground border-border hover:border-teal-400/60'
          }`}
        >
          <Moon className="h-3.5 w-3.5" /> Guardia 24h
        </button>
      </div>

      {loading ? (
        <p className="text-muted-foreground text-sm text-center py-8">Cargando farmacias...</p>
      ) : shown.length === 0 ? (
        <div className="text-center py-10">
          <Store className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
          <p className="text-muted-foreground text-sm">
            {guardiaOnly ? 'No hay farmacias de guardia ahora mismo.' : 'No hay farmacias registradas.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {shown.map(p => <PharmacyListItem key={p.id} pharmacy={p} />)}
        </div>
      )}
    </div>
  );
}