import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import BrandHeader from '@/components/BrandHeader';
import MedicineSearch from '@/components/search/MedicineSearch';
import MedicineResults from '@/components/search/MedicineResults';

export default function Medicamentos() {
  const [medicines, setMedicines] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    Promise.all([
      base44.entities.Medicine.list().catch(() => []),
      base44.entities.Pharmacy.list().catch(() => []),
    ]).then(([m, p]) => {
      setMedicines(m);
      setPharmacies(p);
    });
  }, []);

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <BrandHeader subtitle="Busca tu medicamento" />
      <MedicineSearch medicines={medicines} onSelect={setSelected} />
      <MedicineResults medicine={selected} pharmacies={pharmacies} />
      {!selected && (
        <p className="text-center text-muted-foreground text-sm mt-8">
          Escribe el nombre de un medicamento para ver en qué farmacias está disponible.
        </p>
      )}
    </div>
  );
}