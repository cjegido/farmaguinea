import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { store } from '@/lib/dataStore';
import BrandHeader from '@/components/BrandHeader';
import HeroSection from '@/components/home/HeroSection';
import TrustStats from '@/components/home/TrustStats';
import HowItWorks from '@/components/home/HowItWorks';
import PharmacyCTA from '@/components/home/PharmacyCTA';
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

  const cityCount = useMemo(
    () => new Set((pharmacies || []).map(p => p.city).filter(Boolean)).size,
    [pharmacies]
  );

  const addMed = (m) => setSelectedMeds(prev => prev.find(x => x.id === m.id) ? prev : [...prev, m]);
  const removeMed = (id) => setSelectedMeds(prev => prev.filter(x => x.id !== id));
  const openMed = (id) => navigate(`/medicamento/${id}`);

  return (
    <div className="app-gradient-bg min-h-screen">
      <div className="mx-auto max-w-lg px-4 py-6 lg:max-w-6xl lg:px-8 lg:py-10">
        <BrandHeader subtitle="Encuentra tus medicamentos" />
        <OfflineBanner />

        <HeroSection>
          <div className="panel p-5 lg:p-7">
            <p className="eyebrow">Buscar disponibilidad</p>
            <h2 className="font-display mt-2 text-lg font-medium tracking-[-0.01em] text-foreground">
              ¿Qué medicamento buscas?
            </h2>

            <div className="mt-4">
              <MedicineSearch
                medicines={medicines}
                stats={stats}
                totalPharmacies={pharmacies.length}
                selectedIds={selectedMeds.map(m => m.id)}
                onAdd={addMed}
              />
            </div>

            <MedicineChips
              selectedMeds={selectedMeds}
              stats={stats}
              totalPharmacies={pharmacies.length}
              onRemove={removeMed}
              onOpen={openMed}
            />

            {selectedMeds.length === 0 && (
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Anade uno o varios medicamentos para ver las farmacias donde encontrarlos.
              </p>
            )}
          </div>

          <TrustStats
            pharmacies={pharmacies.length}
            medicines={medicines.length}
            cities={cityCount}
          />
        </HeroSection>

        {selectedMeds.length > 0 && (
          <TopPharmacies
            selectedMeds={selectedMeds}
            stockItems={stockItems}
            pharmacies={pharmacies}
            userLocation={userLocation}
            locationStatus={locationStatus}
          />
        )}

        <HowItWorks />
        <PharmacyCTA />
      </div>
    </div>
  );
}