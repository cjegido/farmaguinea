import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PharmacyLocator from '@/components/search/PharmacyLocator';
import {
  Search,
  MapPin,
  Clock,
  Pill,
  Phone,
  AlertCircle,
  Store,
} from 'lucide-react';

export default function MedicineSearch() {
  const [activeTab, setActiveTab] = useState('medicines');

  // Medicine search state
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [allMedicines, setAllMedicines] = useState([]);
  const [allPharmaciesMap, setAllPharmaciesMap] = useState({});
  const [pharmacies, setPharmacies] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    loadBaseData();
  }, []);

  const loadBaseData = async () => {
    try {
      const [meds, pharms] = await Promise.all([
        base44.entities.Medicine.list('-created_date', 500),
        base44.entities.Pharmacy.list('-created_date', 200),
      ]);
      setAllMedicines(meds);
      const map = {};
      pharms.forEach((p) => { map[p.id] = p; });
      setAllPharmaciesMap(map);
      setPharmacies(pharms);
    } catch (err) {
      console.error('Error cargando datos:', err);
    }
    setLoadingData(false);
  };

  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;

    setSearching(true);
    setSearched(true);

    try {
      const q = query.toLowerCase().trim();

      const matches = allMedicines.filter((m) =>
        (m.name && m.name.toLowerCase().includes(q)) ||
        (m.generic_name && m.generic_name.toLowerCase().includes(q)) ||
        (m.active_ingredient && m.active_ingredient.toLowerCase().includes(q)) ||
        (m.barcode && m.barcode.includes(q))
      );

      if (matches.length === 0) {
        setResults([]);
        setSearching(false);
        return;
      }

      const medicineIds = matches.map((m) => m.id);
      const pharmacyIds = Object.keys(allPharmaciesMap);
      if (pharmacyIds.length === 0) {
        setResults(matches.map((med) => ({ ...med, pharmacies: [] })));
        setSearching(false);
        return;
      }

      const stockItems = await base44.entities.StockItem.filter({
        medicine_id: { $in: medicineIds },
      }, '-created_date', 300);

      const pharmacyStock = stockItems.filter((s) => allPharmaciesMap[s.pharmacy_id]);

      const enriched = matches.map((med) => ({
        ...med,
        pharmacies: pharmacyStock
          .filter((s) => s.medicine_id === med.id)
          .map((s) => ({
            ...s,
            pharmacy: allPharmaciesMap[s.pharmacy_id],
          }))
          .filter((s) => s.pharmacy),
      }));

      enriched.sort((a, b) => b.pharmacies.length - a.pharmacies.length);
      setResults(enriched);
    } catch (err) {
      console.error('Error buscando:', err);
    }
    setSearching(false);
  };

  const categoryColors = {
    analgesico: 'bg-blue-100 text-blue-700',
    antibiotico: 'bg-red-100 text-red-700',
    antihistaminico: 'bg-purple-100 text-purple-700',
    cardiovascular: 'bg-pink-100 text-pink-700',
    digestivo: 'bg-orange-100 text-orange-700',
    respiratorio: 'bg-cyan-100 text-cyan-700',
    dermatologico: 'bg-yellow-100 text-yellow-700',
    antiparasitario: 'bg-lime-100 text-lime-700',
    antimalarico: 'bg-teal-100 text-teal-700',
    vacuna: 'bg-indigo-100 text-indigo-700',
    otros: 'bg-slate-100 text-slate-700',
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white">
      {/* Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center">
              <Pill className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">Farmaguinea</h1>
              <p className="text-xs text-slate-500">Encuentra medicamentos y farmacias cercanas</p>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full grid grid-cols-2">
              <TabsTrigger value="medicines" className="text-sm">
                <Pill className="h-4 w-4 mr-1.5" />
                Medicamentos
              </TabsTrigger>
              <TabsTrigger value="pharmacies" className="text-sm">
                <Store className="h-4 w-4 mr-1.5" />
                Farmacias
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {activeTab === 'medicines' && (
            <form onSubmit={handleSearch} className="mt-3">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Buscar medicamento por nombre, generico o codigo..."
                    className="pl-10 h-11 text-sm border-emerald-200 focus-visible:ring-emerald-500"
                  />
                </div>
                <Button
                  type="submit"
                  size="lg"
                  disabled={searching || !query.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700 h-11 px-5 text-sm"
                >
                  {searching ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    'Buscar'
                  )}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-4 py-6">
        {activeTab === 'medicines' && (
          <>
            {loadingData && (
              <div className="text-center py-12">
                <div className="w-8 h-8 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mx-auto mb-3" />
                <p className="text-sm text-slate-500">Cargando catalogo...</p>
              </div>
            )}

            {!loadingData && !searched && (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="h-8 w-8 text-emerald-500" />
                </div>
                <h2 className="text-lg font-semibold text-slate-700 mb-2">
                  Encuentra tu medicamento
                </h2>
                <p className="text-sm text-slate-500 max-w-sm mx-auto">
                  Busca por nombre comercial, principio activo o codigo de barras.
                </p>
                <div className="mt-5 flex flex-wrap gap-2 justify-center max-w-md mx-auto">
                  {['Paracetamol', 'Ibuprofeno', 'Amoxicilina', 'Omeprazol', 'Metformina'].map((s) => (
                    <button
                      key={s}
                      onClick={() => { setQuery(s); setActiveTab('medicines'); }}
                      className="px-3 py-1.5 text-xs bg-emerald-50 text-emerald-700 rounded-full hover:bg-emerald-100 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searched && results.length === 0 && !searching && (
              <div className="text-center py-12">
                <AlertCircle className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-600 font-medium">No se encontraron resultados</p>
                <p className="text-sm text-slate-500 mt-1">
                  Intenta con otro nombre o principio activo
                </p>
              </div>
            )}

            {results.length > 0 && (
              <div>
                <p className="text-sm text-slate-500 mb-4">
                  {results.length} medicamento{results.length !== 1 ? 's' : ''} encontrado{results.length !== 1 ? 's' : ''}
                </p>

                <div className="space-y-4">
                  {results.map((med) => (
                    <Card key={med.id} className="overflow-hidden border-slate-200">
                      <CardContent className="p-0">
                        <div className="p-4 bg-slate-50/50 border-b border-slate-100">
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="font-semibold text-slate-800">{med.name}</h3>
                              <div className="flex flex-wrap gap-1.5 mt-1.5">
                                {med.dosage && (
                                  <span className="text-xs text-slate-500 bg-white px-2 py-0.5 rounded border">
                                    {med.dosage}
                                  </span>
                                )}
                                {med.active_ingredient && (
                                  <span className="text-xs text-slate-500 bg-white px-2 py-0.5 rounded border">
                                    {med.active_ingredient}
                                  </span>
                                )}
                                {med.category && (
                                  <Badge className={`text-[10px] ${categoryColors[med.category] || 'bg-slate-100 text-slate-700'}`}>
                                    {med.category}
                                  </Badge>
                                )}
                              </div>
                              {med.manufacturer && (
                                <p className="text-xs text-slate-400 mt-1.5">{med.manufacturer}</p>
                              )}
                            </div>
                          </div>
                        </div>

                        {med.pharmacies.length > 0 ? (
                          <div className="divide-y divide-slate-100">
                            {med.pharmacies.map((stock) => (
                              <div
                                key={stock.id}
                                className="flex items-center justify-between px-4 py-3 hover:bg-slate-50 transition-colors"
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="font-medium text-sm text-slate-700 truncate">
                                    {stock.pharmacy.name}
                                  </p>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    {stock.pharmacy.city && (
                                      <span className="flex items-center gap-1 text-xs text-slate-500">
                                        <MapPin className="h-3 w-3" />
                                        {stock.pharmacy.city}
                                      </span>
                                    )}
                                    {stock.pharmacy.phone && (
                                      <span className="flex items-center gap-1 text-xs text-slate-400">
                                        <Phone className="h-3 w-3" />
                                        {stock.pharmacy.phone}
                                      </span>
                                    )}
                                  </div>
                                  {stock.pharmacy.is_24h && (
                                    <div className="flex items-center gap-1 mt-1">
                                      <Clock className="h-3 w-3 text-emerald-600" />
                                      <span className="text-[10px] text-emerald-600 font-medium">24 horas</span>
                                    </div>
                                  )}
                                </div>
                                <div className="text-right ml-3">
                                  <p className="font-bold text-sm text-emerald-700">
                                    {stock.price.toLocaleString()} XAF
                                  </p>
                                  <p className={`text-xs ${stock.quantity > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                                    {stock.quantity > 0 ? `${stock.quantity} en stock` : 'Agotado'}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="px-4 py-4 text-center">
                            <p className="text-sm text-slate-400">Sin stock disponible en este momento</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Pharmacy Locator Tab */}
        {activeTab === 'pharmacies' && (
          <PharmacyLocator pharmacies={pharmacies} loading={loadingData} />
        )}
      </div>
    </div>
  );
}