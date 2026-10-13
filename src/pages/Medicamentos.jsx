import { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { store } from '@/lib/dataStore';
import { useToast } from '@/components/ui/use-toast';
import BrandHeader from '@/components/BrandHeader';
import MedicineSearch from '@/components/search/MedicineSearch';
import MedicineChips from '@/components/search/MedicineChips';
import SavedListsPanel from '@/components/search/SavedListsPanel';
import TopPharmacies from '@/components/search/TopPharmacies';
import OfflineBanner from '@/components/search/OfflineBanner';

export default function Medicamentos() {
  const [medicines, setMedicines] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [stockItems, setStockItems] = useState([]);
  const [selectedMeds, setSelectedMeds] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState('pending');
  const [savedLists, setSavedLists] = useState([]);
  const { toast } = useToast();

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

    base44.auth.me()
      .then(user => user ? base44.entities.MedicineList.filter({ user_id: user.id }) : [])
      .then(lists => setSavedLists(lists || []))
      .catch(() => setSavedLists([]));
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

  const saveList = async (name) => {
    try {
      const user = await base44.auth.me();
      const created = await base44.entities.MedicineList.create({
        name,
        medicines: selectedMeds.map(m => ({ medicine_id: m.id, medicine_name: m.name, quantity: 1 })),
        user_id: user?.id || '',
      });
      setSavedLists(prev => [created, ...prev]);
      toast({ title: 'Lista guardada', description: name });
    } catch {
      toast({ title: 'No se pudo guardar la lista', variant: 'destructive' });
    }
  };

  const loadList = (list) => {
    const meds = (list.medicines || [])
      .map(entry => medicines.find(m => m.id === entry.medicine_id))
      .filter(Boolean);
    setSelectedMeds(meds);
    toast({ title: 'Lista cargada', description: list.name });
  };

  const deleteList = async (list) => {
    try {
      await base44.entities.MedicineList.delete(list.id);
      setSavedLists(prev => prev.filter(l => l.id !== list.id));
    } catch {
      toast({ title: 'No se pudo eliminar', variant: 'destructive' });
    }
  };

  return (
    <div className="app-gradient-bg min-h-screen">
      <div className="mx-auto max-w-lg px-4 py-6 lg:max-w-4xl lg:px-8 lg:py-10">
      <BrandHeader subtitle="Busca tus medicamentos" />
      <OfflineBanner />

      <p className="eyebrow">Catalogo</p>
      <h1 className="font-display mt-3 mb-6 text-2xl font-medium tracking-[-0.02em] lg:text-3xl">
        Busca y compara medicamentos
      </h1>

      <div className="panel p-5 lg:p-6">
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
      />
      </div>
      <SavedListsPanel
        savedLists={savedLists}
        canSave={selectedMeds.length > 0}
        onSave={saveList}
        onLoad={loadList}
        onDelete={deleteList}
      />
      <TopPharmacies
        selectedMeds={selectedMeds}
        stockItems={stockItems}
        pharmacies={pharmacies}
        userLocation={userLocation}
        locationStatus={locationStatus}
      />
      {selectedMeds.length === 0 && (
        <p className="text-center text-muted-foreground text-sm mt-8">
          Añade uno o varios medicamentos para ver las top 3 farmacias donde encontrarlos.
        </p>
      )}
      </div>
    </div>
  );
}