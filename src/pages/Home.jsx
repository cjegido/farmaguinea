import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loadPublicData } from '@/lib/catalogo';
import { medicineStats } from '@/lib/stockStatus';
import QuickAccess from '@/components/home/QuickAccess';
import HeroSection from '@/components/home/HeroSection';
import MedicineSearch from '@/components/search/MedicineSearch';
import MedicineChips from '@/components/search/MedicineChips';
import TopPharmacies from '@/components/search/TopPharmacies';
import OfflineBanner from '@/components/search/OfflineBanner';
import CityPicker from '@/components/search/CityPicker';
import LocationBar from '@/components/search/LocationBar';
import InvitaFarmacia from '@/components/invitaciones/InvitaFarmacia';
import GpsSugerencia from '@/components/home/GpsSugerencia';
import ServicioResultados from '@/components/servicios/ServicioResultados';
import DolenciasFrecuentes from '@/components/dolencias/DolenciasFrecuentes';
import { cargarServicios, cargarServiciosFarmacias } from '@/lib/servicios';
import { cargarDolencias } from '@/lib/dolencias';
import { useZona } from '@/hooks/useZona';
import { usePageMeta } from '@/lib/seo';

export default function Home() {
  const navigate = useNavigate();
  const [medicines, setMedicines] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [stockItems, setStockItems] = useState([]);
  const [sintomas, setSintomas] = useState(null);
  const [servicios, setServicios] = useState([]);
  const [serviciosFarmacias, setServiciosFarmacias] = useState([]);
  const [dolencias, setDolencias] = useState([]);
  const [textoBusqueda, setTextoBusqueda] = useState('');
  const [selectedMeds, setSelectedMeds] = useState([]);
  const [cargando, setCargando] = useState(true);
  const { zona, setZona, location, source, gpsStatus, useMyLocation } = useZona(pharmacies);
  usePageMeta();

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
  }, []);

  // Servicios de las farmacias: búsqueda por servicio y accesos directos
  useEffect(() => {
    cargarServicios().then(setServicios).catch(() => {});
    cargarServiciosFarmacias().then(setServiciosFarmacias).catch(() => {});
    cargarDolencias().then(setDolencias).catch(() => {});
  }, []);

  const ciudades = useMemo(
    () => [...new Set(pharmacies.map((p) => p.city).filter(Boolean))].sort(),
    [pharmacies]
  );

  // Farmacias de la ciudad elegida: el barrio se usa para ordenar, no para excluir
  const farmaciasZona = useMemo(
    () => pharmacies.filter((p) => !zona.city || p.city === zona.city),
    [pharmacies, zona.city]
  );

  const stockZona = useMemo(() => {
    const ids = new Set(farmaciasZona.map((p) => p.id));
    return stockItems.filter((s) => ids.has(s.pharmacy_id));
  }, [farmaciasZona, stockItems]);

  const stats = useMemo(() => medicineStats(stockZona), [stockZona]);

  const addMed = (m) => setSelectedMeds((prev) => (prev.find((x) => x.id === m.id) ? prev : [...prev, m]));
  const removeMed = (id) => setSelectedMeds((prev) => prev.filter((x) => x.id !== id));
  const openMed = (id) => navigate(`/medicamento/${id}`);

  return (
    <div className="mx-auto w-full max-w-[720px] px-4 pb-6 lg:px-0">
      <OfflineBanner />

      {/* Ubicación como texto, arriba a la derecha */}
      <div className="flex h-11 items-center justify-end">
        <CityPicker
          ciudades={ciudades}
          zona={zona}
          onSelect={setZona}
          onUseMyLocation={useMyLocation}
          gpsStatus={gpsStatus}
        />
      </div>

      <GpsSugerencia zona={zona} onCambiar={setZona} />

      <HeroSection>
        <MedicineSearch
          medicines={medicines}
          stats={stats}
          ciudad={zona.city}
          selectedIds={selectedMeds.map((m) => m.id)}
          onAdd={addMed}
          sintomas={sintomas}
          onQuery={setTextoBusqueda}
          servicios={servicios}
          dolencias={dolencias}
        />

        <MedicineChips
          selectedMeds={selectedMeds}
          stats={stats}
          totalPharmacies={farmaciasZona.length}
          onRemove={removeMed}
          onOpen={openMed}
        />

        <ServicioResultados
          texto={textoBusqueda}
          ciudad={zona.city}
          servicios={servicios}
          registros={serviciosFarmacias}
          farmacias={farmaciasZona}
          userLocation={location}
        />
      </HeroSection>

      <QuickAccess servicios={servicios} />
      <DolenciasFrecuentes dolencias={dolencias} />

      {!cargando && farmaciasZona.length < 3 && (
        <InvitaFarmacia ciudad={zona.city} variante="fila" />
      )}

      {cargando && (
        <div className="mt-6 space-y-3" aria-hidden="true">
          {[0, 1, 2].map((i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />)}
        </div>
      )}

      {selectedMeds.length > 0 && (
        <div className="mt-6">
          <LocationBar onChange={setZona} />
        </div>
      )}

      {selectedMeds.length > 0 && (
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
      )}

      {/* Una línea, sin tarjeta, encima del pie */}
      <p className="mt-10 border-t border-border pt-4 text-[15px]">
        <Link to="/publica" className="text-primary">
          ¿Tienes una farmacia? Regístrala gratis ›
        </Link>
      </p>
    </div>
  );
}