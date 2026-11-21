import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadPublicData } from '@/lib/catalogo';
import { medicineStats } from '@/lib/stockStatus';
import HeroSection from '@/components/home/HeroSection';
import TrustStats from '@/components/home/TrustStats';
import HowItWorks from '@/components/home/HowItWorks';
import PharmacyCTA from '@/components/home/PharmacyCTA';
import MedicineSearch from '@/components/search/MedicineSearch';
import MedicineChips from '@/components/search/MedicineChips';
import TopPharmacies from '@/components/search/TopPharmacies';
import OfflineBanner from '@/components/search/OfflineBanner';
import WhereAreYou from '@/components/search/WhereAreYou';
import CategoryShortcuts from '@/components/home/CategoryShortcuts';
import { useZona } from '@/hooks/useZona';
import { usePageMeta } from '@/lib/seo';

export default function Home() {
  const navigate = useNavigate();
  const [medicines, setMedicines] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [stockItems, setStockItems] = useState([]);
  const [selectedMeds, setSelectedMeds] = useState([]);
  const { zona, setZona, location, source, gpsStatus, useMyLocation } = useZona(pharmacies);
  usePageMeta();

  useEffect(() => {
    loadPublicData().then(({ medicines: m, pharmacies: p, stockItems: s }) => {
      setMedicines(m);
      setPharmacies(p);
      setStockItems(s);
    }).catch(() => {});
  }, []);

  const stats = useMemo(() => medicineStats(stockItems), [stockItems]);

  const cityCount = useMemo(
    () => new Set((pharmacies || []).map(p => p.city).filter(Boolean)).size,
    [pharmacies]
  );

  const addMed = (m) => setSelectedMeds(prev => prev.find(x => x.id === m.id) ? prev : [...prev, m]);
  const removeMed = (id) => setSelectedMeds(prev => prev.filter(x => x.id !== id));
  const openMed = (id) => navigate(`/medicamento/${id}`);

  return (
    <div className="min-h-[60vh]">
      <div className="border-b border-border bg-gradient-to-b from-emerald-50/80 via-emerald-50/30 to-background">
      <div className="mx-auto max-w-6xl px-4 pt-4 lg:px-8">
        <OfflineBanner />

        <HeroSection>
          <div className="panel rounded-2xl border-primary/15 p-4 shadow-xl shadow-emerald-900/10 lg:p-6">
            <h2 className="text-center text-lg font-semibold text-foreground lg:text-xl">
              ¿Qué medicamento buscas?
            </h2>
            <p className="mt-1 text-center text-sm text-muted-foreground">
              Puedes añadir varios y ver qué farmacia los tiene todos.
            </p>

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

          </div>

          <CategoryShortcuts />

          <TrustStats
            pharmacies={pharmacies.length}
            medicines={medicines.length}
            cities={cityCount}
          />
        </HeroSection>
      </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 lg:px-8">

        {selectedMeds.length > 0 && (
          <TopPharmacies
            selectedMeds={selectedMeds}
            stockItems={stockItems}
            pharmacies={pharmacies}
            userLocation={location}
            locationStatus={source ? 'active' : 'idle'}
            locationSource={source}
            locationControl={
              <WhereAreYou
                pharmacies={pharmacies}
                zona={zona}
                onChange={setZona}
                onUseMyLocation={useMyLocation}
                gpsStatus={gpsStatus}
                gpsActive={source === 'gps'}
              />
            }
          />
        )}

        <HowItWorks />
        <PharmacyCTA />
      </div>
    </div>
  );
}