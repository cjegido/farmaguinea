import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { CATEGORIAS, etiqueta, loadPublicData } from '@/lib/catalogo';
import { medicineStats } from '@/lib/stockStatus';
import { useToast } from '@/components/ui/use-toast';
import MedicineSearch from '@/components/search/MedicineSearch';
import MedicineChips from '@/components/search/MedicineChips';
import SavedListsPanel from '@/components/search/SavedListsPanel';
import TopPharmacies from '@/components/search/TopPharmacies';
import OfflineBanner from '@/components/search/OfflineBanner';
import WhereAreYou from '@/components/search/WhereAreYou';
import { useZona } from '@/hooks/useZona';
import { usePageMeta } from '@/lib/seo';

export default function Medicamentos() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoria = searchParams.get('categoria') || '';
  const [medicines, setMedicines] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [stockItems, setStockItems] = useState([]);
  const [selectedMeds, setSelectedMeds] = useState([]);
  const [savedLists, setSavedLists] = useState([]);
  const { toast } = useToast();
  const { zona, setZona, location, source, gpsStatus, useMyLocation } = useZona(pharmacies);

  useEffect(() => {
    loadPublicData().then(({ medicines: m, pharmacies: p, stockItems: s }) => {
      setMedicines(m);
      setPharmacies(p);
      setStockItems(s);
    }).catch(() => {});

    base44.auth.me()
      .then(user => user ? base44.entities.MedicineList.filter({ user_id: user.id }) : [])
      .then(lists => setSavedLists(lists || []))
      .catch(() => setSavedLists([]));
  }, []);

  const stats = useMemo(() => medicineStats(stockItems), [stockItems]);

  // Acceso directo por categoria desde la portada (Paludismo, Niños...)
  const visibles = useMemo(
    () => (categoria ? medicines.filter((m) => m.category === categoria) : medicines),
    [medicines, categoria]
  );

  usePageMeta({
    title: categoria
      ? `${etiqueta(CATEGORIAS, categoria)} – farmacias y precios | FarmaGuinea`
      : 'Medicamentos – busca y compara precios | FarmaGuinea',
    description: categoria
      ? `Encuentra ${etiqueta(CATEGORIAS, categoria).toLowerCase()} en farmacias verificadas de Guinea Ecuatorial. Compara precios en XAF y contacta por WhatsApp.`
      : undefined,
  });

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
    <div className="min-h-[60vh]">
      <div className="mx-auto max-w-lg px-4 py-6 lg:max-w-4xl lg:px-8 lg:py-10">
      <OfflineBanner />

      <p className="eyebrow">Catálogo</p>
      <h1 className="mt-2 mb-6 text-2xl font-bold tracking-tight lg:text-3xl">
        Busca y compara medicamentos
      </h1>

      {categoria && (
        <div className="-mt-3 mb-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            {etiqueta(CATEGORIAS, categoria)}
            <button type="button" onClick={() => setSearchParams({})} aria-label="Quitar filtro">
              <X className="h-3 w-3" />
            </button>
          </span>
          <span className="text-xs text-muted-foreground">{visibles.length} medicamentos en esta categoría</span>
        </div>
      )}

      <div className="panel p-5 lg:p-6">
      <MedicineSearch
        medicines={visibles}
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
      {selectedMeds.length === 0 && (
        <p className="text-center text-muted-foreground text-sm mt-8">
          Añade uno o varios medicamentos para ver las top 3 farmacias donde encontrarlos.
        </p>
      )}
      </div>
    </div>
  );
}