import { useState, useEffect, useRef } from 'react';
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
  Plus,
  ShoppingBasket,
  X,
  ChevronDown,
} from 'lucide-react';

export default function MedicineSearch() {
  const [activeTab, setActiveTab] = useState('medicines');
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [allMedicines, setAllMedicines] = useState([]);
  const [allPharmaciesMap, setAllPharmaciesMap] = useState({});
  const [pharmacies, setPharmacies] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  // Lista de medicamentos
  const [medicineList, setMedicineList] = useState([]);
  const [listPrices, setListPrices] = useState(null);
  const [loadingListPrices, setLoadingListPrices] = useState(false);
  const [showListPanel, setShowListPanel] = useState(false);

  const suggestionsRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    loadBaseData();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target) &&
          inputRef.current && !inputRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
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

  // Escritura predictiva
  const handleQueryChange = (e) => {
    const val = e.target.value;
    setQuery(val);

    if (val.trim().length >= 2) {
      const q = val.toLowerCase().trim();
      const matches = allMedicines.filter((m) =>
        (m.name && m.name.toLowerCase().includes(q)) ||
        (m.active_ingredient && m.active_ingredient.toLowerCase().includes(q)) ||
        (m.barcode && m.barcode.includes(q))
      ).slice(0, 8);
      setSuggestions(matches);
      setShowSuggestions(matches.length > 0);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const selectSuggestion = (med) => {
    setQuery(med.name);
    setShowSuggestions(false);
    handleSearch(med.name);
  };

  const handleSearch = async (searchQuery) => {
    const q = (searchQuery || query).toLowerCase().trim();
    if (!q) return;

    setShowSuggestions(false);
    setSearching(true);
    setSearched(true);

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
    setSearching(false);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    handleSearch();
  };

  // Manejar lista de medicamentos
  const addToList = async (med) => {
    if (medicineList.find((m) => m.id === med.id)) return;
    setMedicineList([...medicineList, med]);
    setShowListPanel(true);
  };

  const removeFromList = (medId) => {
    setMedicineList(medicineList.filter((m) => m.id !== medId));
    if (medicineList.length <= 1) {
      setListPrices(null);
      setShowListPanel(false);
    }
  };

  const clearList = () => {
    setMedicineList([]);
    setListPrices(null);
    setShowListPanel(false);
  };

  const calculateListPrices = async () => {
    if (medicineList.length === 0) return;
    setLoadingListPrices(true);

    const medicineIds = medicineList.map((m) => m.id);
    try {
      const stockItems = await base44.entities.StockItem.filter({
        medicine_id: { $in: medicineIds },
      }, '-created_date', 500);

      // Agrupar por farmacia
      const byPharmacy = {};
      stockItems.forEach((s) => {
        if (!allPharmaciesMap[s.pharmacy_id]) return;
        const phId = s.pharmacy_id;
        if (!byPharmacy[phId]) {
          byPharmacy[phId] = {
            pharmacy: allPharmaciesMap[phId],
            items: [],
            hasAll: true,
            total: 0,
          };
        }
        // Buscar el medicine_id correspondiente
        const medInList = medicineList.find((m) => m.id === s.medicine_id);
        if (medInList) {
          byPharmacy[phId].items.push({
            medicine: medInList,
            price: s.price,
            quantity: s.quantity,
            pharmacy_name: allPharmaciesMap[phId].name,
          });
          byPharmacy[phId].total += s.price;
        }
      });

      // Verificar cuales tienen todos los medicamentos
      const pharmacyResults = Object.values(byPharmacy).map((p) => {
        const foundIds = new Set(p.items.map((i) => i.medicine.id));
        p.hasAll = medicineList.every((m) => foundIds.has(m.id));
        return p;
      });

      pharmacyResults.sort((a, b) => {
        if (a.hasAll && !b.hasAll) return -1;
        if (!a.hasAll && b.hasAll) return 1;
        return a.total - b.total;
      });

      setListPrices(pharmacyResults);
    } catch (err) {
      console.error('Error calculando precios:', err);
    }
    setLoadingListPrices(false);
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
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-lg mx-auto px-4 py-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center">
              <Pill className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-800">Buscar</h1>
              <p className="text-xs text-slate-500">Medicamentos y farmacias cercanas</p>
            </div>
            {medicineList.length > 0 && (
              <button
                onClick={() => setShowListPanel(!showListPanel)}
                className="ml-auto relative flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-xl text-sm font-medium hover:bg-emerald-100 transition-colors"
              >
                <ShoppingBasket className="h-4 w-4" />
                Mi Lista
                <span className="bg-emerald-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                  {medicineList.length}
                </span>
              </button>
            )}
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
            <form onSubmit={handleFormSubmit} className="mt-4">
              <div className="flex gap-2 relative">
                <div className="relative flex-1" ref={inputRef}>
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    value={query}
                    onChange={handleQueryChange}
                    onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
                    placeholder="Nombre, principio activo o codigo..."
                    className="pl-10 h-11 text-sm border-slate-200 focus-visible:ring-emerald-500 rounded-xl"
                    autoComplete="off"
                  />
                  {/* Dropdown de sugerencias */}
                  {showSuggestions && (
                    <div
                      ref={suggestionsRef}
                      className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-30 overflow-hidden"
                    >
                      {suggestions.map((med) => (
                        <button
                          key={med.id}
                          type="button"
                          onClick={() => selectSuggestion(med)}
                          className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-emerald-50 transition-colors text-left border-b border-slate-50 last:border-0"
                        >
                          <Pill className="h-4 w-4 text-emerald-500 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-700 truncate">{med.name}</p>
                            {med.dosage && (
                              <p className="text-xs text-slate-400 truncate">
                                {med.dosage}{med.active_ingredient ? ` · ${med.active_ingredient}` : ''}
                              </p>
                            )}
                          </div>
                          <ChevronDown className="h-4 w-4 text-slate-300 ml-auto shrink-0 -rotate-90" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <Button
                  type="submit"
                  size="lg"
                  disabled={searching || !query.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700 h-11 px-5 text-sm rounded-xl"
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
      <div className="max-w-lg mx-auto px-4 py-5">
        {activeTab === 'medicines' && (
          <>
            {/* Panel de lista de medicamentos */}
            {showListPanel && medicineList.length > 0 && (
              <div className="mb-5">
                <Card className="border-emerald-200 bg-emerald-50/40 shadow-sm">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <ShoppingBasket className="h-5 w-5 text-emerald-600" />
                        <h2 className="font-bold text-slate-800">Mi Lista ({medicineList.length})</h2>
                      </div>
                      <button
                        onClick={clearList}
                        className="text-xs text-slate-400 hover:text-red-500 transition-colors"
                      >
                        Vaciar
                      </button>
                    </div>

                    <div className="space-y-2 mb-3">
                      {medicineList.map((med) => (
                        <div key={med.id} className="flex items-center justify-between bg-white rounded-lg px-3 py-2 border border-slate-100">
                          <div className="flex items-center gap-2 min-w-0">
                            <Pill className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-700 truncate">{med.name}</p>
                              {med.dosage && <p className="text-xs text-slate-400">{med.dosage}</p>}
                            </div>
                          </div>
                          <button
                            onClick={() => removeFromList(med.id)}
                            className="text-slate-300 hover:text-red-500 transition-colors ml-2 shrink-0"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    {!listPrices && (
                      <Button
                        onClick={calculateListPrices}
                        disabled={loadingListPrices}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 h-10 text-sm rounded-xl"
                      >
                        {loadingListPrices ? (
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                        ) : (
                          <Search className="h-4 w-4 mr-2" />
                        )}
                        Consultar precios de todos
                      </Button>
                    )}

                    {listPrices && (
                      <div>
                        <p className="text-xs text-slate-500 mb-2 font-medium">Precios por farmacia:</p>
                        <div className="space-y-2 max-h-72 overflow-y-auto">
                          {listPrices.length === 0 ? (
                            <p className="text-sm text-slate-400 text-center py-3">Ninguna farmacia tiene stock de estos medicamentos</p>
                          ) : (
                            listPrices.map((ph, idx) => (
                              <div
                                key={idx}
                                className={`bg-white rounded-lg border p-3 ${
                                  ph.hasAll ? 'border-emerald-200' : 'border-amber-200'
                                }`}
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <div>
                                    <p className="font-semibold text-sm text-slate-800">{ph.pharmacy.name}</p>
                                    {ph.pharmacy.city && (
                                      <p className="text-xs text-slate-500 flex items-center gap-1">
                                        <MapPin className="h-3 w-3" /> {ph.pharmacy.city}
                                      </p>
                                    )}
                                  </div>
                                  <div className="text-right">
                                    <p className="font-bold text-emerald-700">{ph.total.toLocaleString()} XAF</p>
                                    <p className="text-xs text-slate-400">Total</p>
                                  </div>
                                </div>
                                {ph.hasAll ? (
                                  <Badge className="bg-emerald-100 text-emerald-700 text-[10px]">Todos disponibles</Badge>
                                ) : (
                                  <Badge className="bg-amber-100 text-amber-700 text-[10px]">
                                    {ph.items.length} de {medicineList.length} disponibles
                                  </Badge>
                                )}
                                <div className="mt-2 space-y-1">
                                  {ph.items.map((item, i) => (
                                    <div key={i} className="flex justify-between text-xs">
                                      <span className="text-slate-600 truncate mr-2">{item.medicine.name}</span>
                                      <span className="text-slate-500 font-medium shrink-0">{item.price.toLocaleString()} XAF</span>
                                    </div>
                                  ))}
                                </div>
                                {ph.pharmacy.phone && (
                                  <div className="mt-2 pt-2 border-t border-slate-100 flex items-center gap-1 text-xs text-slate-500">
                                    <Phone className="h-3 w-3" />
                                    <a href={`tel:${ph.pharmacy.phone}`} className="text-emerald-600 hover:underline">{ph.pharmacy.phone}</a>
                                  </div>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                        <Button
                          variant="outline"
                          onClick={() => setListPrices(null)}
                          className="w-full mt-2 h-9 text-sm rounded-xl"
                        >
                          Actualizar precios
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {loadingData && (
              <div className="text-center py-12">
                <div className="w-8 h-8 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mx-auto mb-3" />
                <p className="text-sm text-slate-500">Cargando catalogo...</p>
              </div>
            )}

            {!loadingData && !searched && (
              <div className="text-center py-10">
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
                      onClick={() => { setQuery(s); handleSearch(s); }}
                      className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full hover:bg-emerald-100 transition-colors font-medium text-sm"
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
                    <Card key={med.id} className="overflow-hidden border-slate-200 shadow-sm">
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
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => addToList(med)}
                              disabled={medicineList.find((m) => m.id === med.id)}
                              className="h-8 text-xs rounded-lg shrink-0 ml-2 border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                            >
                              <Plus className="h-3.5 w-3.5 mr-1" />
                              {medicineList.find((m) => m.id === med.id) ? 'Agregado' : 'Mi Lista'}
                            </Button>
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

        {activeTab === 'pharmacies' && (
          <PharmacyLocator pharmacies={pharmacies} loading={loadingData} />
        )}
      </div>
    </div>
  );
}