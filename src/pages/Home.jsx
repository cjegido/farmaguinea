import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { ArrowRight, Moon } from 'lucide-react';
import BrandHeader from '@/components/BrandHeader';
import MedicineSearch from '@/components/search/MedicineSearch';
import MedicineResults from '@/components/search/MedicineResults';
import GuardiaCard from '@/components/pharmacy/GuardiaCard';

export default function Home() {
  const [medicines, setMedicines] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      base44.entities.Medicine.list().catch(() => []),
      base44.entities.Pharmacy.list().catch(() => []),
    ]).then(([m, p]) => {
      setMedicines(m);
      setPharmacies(p);
      setLoading(false);
    });
  }, []);

  const guardia = pharmacies.filter(p => p.is_24h).slice(0, 3);

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <BrandHeader subtitle="Tu farmacia a un clic" />
      <MedicineSearch medicines={medicines} onSelect={setSelected} />
      <MedicineResults medicine={selected} pharmacies={pharmacies} />

      {!selected && (
        <div className="mt-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-foreground flex items-center gap-2">
              <Moon className="h-4 w-4 text-amber-400" /> Farmacias de guardia
            </h2>
            <Link to="/guardia" className="text-xs text-teal-400 flex items-center gap-1 hover:text-teal-300">
              Ver todas <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {loading ? (
            <p className="text-muted-foreground text-sm">Cargando...</p>
          ) : guardia.length === 0 ? (
            <div className="bg-card border border-border rounded-2xl p-5 text-center">
              <p className="text-sm text-muted-foreground">Aun no hay farmacias de guardia registradas.</p>
              <Link to="/guardia" className="text-xs text-teal-400 mt-1 inline-block">Ver seccion de guardia</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {guardia.map(p => <GuardiaCard key={p.id} pharmacy={p} />)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}