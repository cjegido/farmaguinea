import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import Icono from '@/components/icons/Icono';
import { base44 } from '@/api/base44Client';
import { CATEGORIAS, etiqueta, loadPublicData } from '@/lib/catalogo';
import { medicineStats } from '@/lib/stockStatus';
import { useToast } from '@/components/ui/use-toast';
import MedicineSearch from '@/components/search/MedicineSearch';
import { cargarDolencias } from '@/lib/dolencias';
import MedicineChips from '@/components/search/MedicineChips';
import CategoryList from '@/components/search/CategoryList';
import SavedListsPanel from '@/components/search/SavedListsPanel';
import TopPharmacies from '@/components/search/TopPharmacies';
import OfflineBanner from '@/components/search/OfflineBanner';
import CityPicker from '@/components/search/CityPicker';
import ServicioResultados from '@/components/servicios/ServicioResultados';
import { cargarServicios, cargarServiciosFarmacias } from '@/lib/servicios';
import { useZona } from '@/hooks/useZona';
import { usePageMeta } from '@/lib/seo';

export default function Medicamentos() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoria = searchParams.get('categoria') || '';
  const [medicines, setMedicines] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [stockItems, setStockItems] = useState([]);
  const [sintomas, setSintomas] = useState(null);
  const [servicios, setServicios] = useState([]);
  const [serviciosFarmacias, setServiciosFarmacias] = useState([]);
  const [dolencias, setDolencias] = useState([]);
  const [textoBusqueda, setTextoBusqueda] = useState('');
  const [selectedMeds, setSelectedMeds] = useState([]);
  const [savedLists, setSavedLists] = useState([]);
  const [cargando, setCargando] = useState(true);
  const { toast } = useToast();
  const { zona, setZona, location, source, gpsStatus, useMyLocation } = useZona(pharmacies);

  useEffect(() => {
    cargarDolencias().then(setDolencias).catch(() => {});
  }, []);

  useEffect(() => {
    loadPublicData()
      .then(({ medicines: m, pharmacies: p, stockItems: s, sintomas: sx }) => {
        setMedicines(m);
        setPharmacies(p);
        setStockItems(s);
        setSintomas(sx || null);
      })
      .catch(() => {})
      .finally(() => setCargando(false));

    base44.auth.me()
      .then((user) => (user ? base44.entities.MedicineList.filter({ user_id: user.id }) : []))
      .then((lists) => setSavedLists(lists || []))
      .catch(() => setSavedLists([]));
  }, []);

  // Servicios de las farmacias (búsqueda por servicio y categorías Tensión/Diabetes)
  useEffect(() => {
    cargarServicios().then(setServicios).catch(() => {});
    cargarServiciosFarmacias().then(setServiciosFarmacias).catch(() => {});
  }, []);

  const ciudades = useMemo(
    () => [...new Set(pharmacies.map((p) => p.city).filter(Boolean))].sort(),
    [pharmacies]
  );

  const farmaciasZona = useMemo(
    () => pharmacies.filter((p) => !zona.city || p.city === zona.city),
    [pharmacies, zona.city]
  );

  const stockZona = useMemo(() => {
    const ids = new Set(farmaciasZona.map((p) => p.id));
    return stockItems.filter((s) => ids.has(s.pharmacy_id));
  }, [farmaciasZona, stockItems]);

  const stats = useMemo(() => medicineStats(stockZona), [stockZona]);

  // Acceso directo por categoria desde la portada (Paludismo, Niños...)
  const visibles = useMemo(
    () => (categoria ? medicines.filter((m) => m.category === categoria) : medicines),
    [medicines, categoria]
  );

  // Tensión y Diabetes muestran arriba las farmacias que hacen el servicio
  const servicioCategoria = useMemo(() => {
    if (categoria === 'hipertension') return servicios.find((s) => /tensi[oó]n/i.test(s.nombre)) || null;
    if (categoria === 'diabetes') return servicios.find((s) => /glucosa|az[uú]car/i.test(s.nombre)) || null;
    return null;
  }, [categoria, servicios]);

  usePageMeta({
    title: categoria
      ? `${etiqueta(CATEGORIAS, categoria)} – farmacias y precios | FarmaGuinea`
      : 'Medicamentos – busca y compara precios | FarmaGuinea',
    description: categoria
      ? `Encuentra ${etiqueta(CATEGORIAS, categoria).toLowerCase()} en farmacias verificadas de Guinea Ecuatorial. Compara precios en XAF y contacta por WhatsApp.`
      : undefined,
  });

  const addMed = (m) => setSelectedMeds((prev) => (prev.find((x) => x.id === m.id) ? prev : [...prev, m]));
  const removeMed = (id) => setSelectedMeds((prev) => prev.filter((x) => x.id !== id));

  const saveList = async (name) => {
    try {
      const user = await base44.auth.me();
      const created = await base44.entities.MedicineList.create({
        name,
        medicines: selectedMeds.map((m) => ({ medicine_id: m.id, medicine_name: m.name, quantity: 1 })),
        user_id: user?.id || '',
      });
      setSavedLists((prev) => [created, ...prev]);
      toast({ title: 'Lista guardada', description: name });
    } catch {
      toast({ title: 'No se pudo guardar la lista', variant: 'destructive' });
    }
  };

  const loadList = (list) => {
    const meds = (list.medicines || [])
      .map((entry) => medicines.find((m) => m.id === entry.medicine_id))
      .filter(Boolean);
    setSelectedMeds(meds);
    toast({ title: 'Lista cargada', description: list.name });
  };

  const deleteList = async (list) => {
    try {
      await base44.entities.MedicineList.delete(list.id);
      setSavedLists((prev) => prev.filter((l) => l.id !== list.id));
    } catch {
      toast({ title: 'No se pudo eliminar', variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-[60vh]">
      <section className="border-b border-border bg-gradient-to-b from-emerald-50/80 to-background">
        <div className="mx-auto max-w-4xl px-4 pb-3 pt-2 lg:px-8 lg:pb-6 lg:pt-6">
          <OfflineBanner />

          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-bold tracking-tight text-primary">Medicamentos</p>
            <CityPicker
              ciudades={ciudades}
              zona={zona}
              onSelect={setZona}
              onUseMyLocation={useMyLocation}
              gpsStatus={gpsStatus}
            />
          </div>

          <h1 className="mt-2 text-[1.35rem] font-bold leading-tight tracking-tight text-foreground lg:text-3xl">
            Busca y compara
          </h1>

          {categoria && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                {etiqueta(CATEGORIAS, categoria)}
                <button type="button" onClick={() => setSearchParams({})} aria-label="Quitar filtro">
                  <Icono nombre="close" size={14} />
                </button>
              </span>
              <span className="text-xs text-muted-foreground">{visibles.length} medicamentos</span>
            </div>
          )}

          <div className="mt-3">
            <MedicineSearch
              medicines={visibles}
              stats={stats}
              ciudad={zona.city}
              selectedIds={selectedMeds.map((m) => m.id)}
              onAdd={addMed}
              sintomas={sintomas}
              onQuery={setTextoBusqueda}
              servicios={servicios}
              dolencias={dolencias}
            />
          </div>

          <MedicineChips
            selectedMeds={selectedMeds}
            stats={stats}
            totalPharmacies={farmaciasZona.length}
            onRemove={removeMed}
          />

          <ServicioResultados
            texto={textoBusqueda}
            ciudad={zona.city}
            servicios={servicios}
            registros={serviciosFarmacias}
            farmacias={farmaciasZona}
            userLocation={location}
          />
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 pb-6 lg:px-8">
        {cargando && (
          <div className="mt-4 space-y-2" aria-hidden="true">
            {[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />)}
          </div>
        )}

        {servicioCategoria && !cargando && (
          <ServicioResultados
            servicio={servicioCategoria}
            titulo={categoria === 'hipertension' ? 'Farmacias que toman la tensión' : 'Farmacias que miden la glucosa'}
            ciudad={zona.city}
            servicios={servicios}
            registros={serviciosFarmacias}
            farmacias={farmaciasZona}
            userLocation={location}
          />
        )}

        {categoria && !cargando && (
          <CategoryList
            medicines={visibles}
            stats={stats}
            ciudad={zona.city}
            selectedIds={selectedMeds.map((m) => m.id)}
            onAdd={addMed}
          />
        )}

        {categoria && !cargando && visibles.length === 0 && (
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Todavía no hay medicamentos en esta categoría.
          </p>
        )}

        <SavedListsPanel
          savedLists={savedLists}
          canSave={selectedMeds.length > 0}
          onSave={saveList}
          onLoad={loadList}
          onDelete={deleteList}
        />

        <TopPharmacies
          selectedMeds={selectedMeds}
          stockItems={stockZona}
          pharmacies={farmaciasZona}
          userLocation={location}
          locationStatus={source ? 'active' : 'idle'}
          locationSource={source}
          ciudad={zona.city}
          barrio={zona.barrio}
        />

        {selectedMeds.length === 0 && (
          <p className="mt-8 text-center text-sm text-muted-foreground">
            Añade uno o varios medicamentos para ver las farmacias donde encontrarlos.
          </p>
        )}
      </div>
    </div>
  );
}