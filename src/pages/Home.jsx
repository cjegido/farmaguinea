import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { store } from '@/lib/dataStore';
import { Search } from 'lucide-react';
import BrandHeader from '@/components/BrandHeader';
import MedicineSearch from '@/components/search/MedicineSearch';
import MedicineChips from '@/components/search/MedicineChips';
import TopPharmacies from '@/components/search/TopPharmacies';
import OfflineBanner from '@/components/search/OfflineBanner';

export default function Home() {
  const navigate = useNavigate();
  const [medicines, setMedicines] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [stockItems, setStockItems] = useState([]);
  const [selectedMeds, setSelectedMeds] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState('pending');

  useEffect(() => {
    Promise.all([
      store.Medicine.list().catch(() => []),
      store.Pharmacy.list().catch(() => []),
      store.StockItem.list().catch(() => []),
    ]).then(([m, p, s]) => {
      setMedicines(m);
      setPharmacies(p);
      setStockItems(s);
    });

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => { setUserLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude }); setLocationStatus('active'); },
        () => setLocationStatus('denied'),
        { timeout: 8000, enableHighAccuracy: true }
      );
    } else {
      setLocationStatus('denied');
    }
  }, []);

  const stats = useMemo(() => {
    const map = {};
    (stockItems || []).forEach((s) => {
      if (!map[s.medicine_id]) map[s.medicine_id] = { count: 0, min: Infinity, max: 0 };
      const entry = map[s.medicine_id];
      entry.count += 1;
      if (s.price < entry.min) entry.min = s.price;
      if (s.price > entry.max) entry.max = s.price;
    });
    Object.keys(map).forEach((k) => {
      if (!isFinite(map[k].min)) { map[k].min = 0; map[k].max = 0; }
    });
    return map;
  }, [stockItems]);

  const addMed = (m) => setSelectedMeds(prev => prev.find(x => x.id === m.id) ? prev : [...prev, m]);
  const removeMed = (id) => setSelectedMeds(prev => prev.filter(x => x.id !== id));
  const openMed = (id) => navigate(`/medicamento/${id}`);

  return (
    <div className="app-gradient-bg min-h-screen">
      <div className="max-w-lg mx-auto px-4 py-6">
        <BrandHeader subtitle="Encuentra tus medicamentos" />
        <OfflineBanner />

        <section className="glow-card rounded-3xl p-5 mb-5">
          <div className="flex items-center gap-2 mb-3">
            <Search className="h-5 w-5 text-teal-400" />
            <h2 className="font-semibold text-foreground">¿Qué medicamento buscas?</h2>
          </div>
          <MedicineSearch
            medicines={medicines}
            stats={stats}
            totalPharmacies={pharmacies.length}
            selectedIds={selectedMeds.map(m => m.id)}
            onAdd={addMed}
          />
          <MedicineChips
            selectedMeds={selectedMeds}
            stats={stats}
            totalPharmacies={pharmacies.length}
            onRemove={removeMed}
            onOpen={openMed}
          />
        </section>

        <TopPharmacies
          selectedMeds={selectedMeds}
          stockItems={stockItems}
          pharmacies={pharmacies}
          userLocation={userLocation}
          locationStatus={locationStatus}
        />

        {selectedMeds.length === 0 && (
          <div className="text-center py-10">
            <p className="text-muted-foreground text-sm">
              Busca uno o varios medicamentos para ver las farmacias donde encontrarlos.
            </p>
            <p className="text-muted-foreground/70 text-xs mt-2">
              Toca un medicamento añadido para ver todas las farmacias que lo tienen.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}