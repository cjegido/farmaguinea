import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Pill } from 'lucide-react';
import MedicineSearchBar from '@/components/search/MedicineSearchBar';
import SearchResults from '@/components/search/SearchResults';
import PharmacyCard from '@/components/pharmacy/PharmacyCard';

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

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <header className="flex items-center gap-2 mb-6">
        <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center">
          <Pill className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">FarmaGuinea</h1>
          <p className="text-xs text-slate-500">Tu farmacia a un clic</p>
        </div>
      </header>

      <MedicineSearchBar medicines={medicines} onSelect={setSelected} />
      <SearchResults medicine={selected} pharmacies={pharmacies} />

      {!selected && (
        <div className="mt-8">
          <h2 className="font-semibold text-slate-800 mb-3">Farmacias</h2>
          {loading ? (
            <p className="text-slate-500 text-sm">Cargando...</p>
          ) : pharmacies.length === 0 ? (
            <p className="text-slate-500 text-sm">No hay farmacias registradas todavia.</p>
          ) : (
            <div className="space-y-3">
              {pharmacies.map(p => <PharmacyCard key={p.id} pharmacy={p} />)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}