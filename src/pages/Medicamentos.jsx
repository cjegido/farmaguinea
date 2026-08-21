import { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import BrandHeader from '@/components/BrandHeader';
import MedicineSearch from '@/components/search/MedicineSearch';
import MedicineResults from '@/components/search/MedicineResults';

export default function Medicamentos() {
  const [medicines, setMedicines] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [stockItems, setStockItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    Promise.all([
      base44.entities.Medicine.list().catch(() => []),
      base44.entities.Pharmacy.list().catch(() => []),
      base44.entities.StockItem.list().catch(() => []),
    ]).then(([m, p, s]) => {
      setMedicines(m);
      setPharmacies(p);
      setStockItems(s);
    });

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
        () => setUserLocation(null),
        { timeout: 8000 }
      );
    }
  }, []);

  // Estadísticas por medicamento: nº de farmacias y rango de precios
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

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <BrandHeader subtitle="Busca tu medicamento" />
      <MedicineSearch
        medicines={medicines}
        stats={stats}
        totalPharmacies={pharmacies.length}
        onSelect={setSelected}
      />
      <MedicineResults
        medicine={selected}
        pharmacies={pharmacies}
        userLocation={userLocation}
      />
      {!selected && (
        <p className="text-center text-muted-foreground text-sm mt-8">
          Escribe el nombre de un medicamento para ver en qué farmacias está disponible.
        </p>
      )}
    </div>
  );
}