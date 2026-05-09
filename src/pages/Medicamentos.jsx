import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Medicine } from "@/entities/Medicine";
import { StockItem } from "@/entities/StockItem";
import { Pharmacy } from "@/entities/Pharmacy";
import {
  Search,
  Pill,
  Shield,
  MapPin,
  Package,
  AlertTriangle,
  Navigation,
  Plus,
  Trash2,
  Calculator,
  ShoppingCart,
  X,
  CheckCircle,
  ArrowRight,
  ChevronUp,
  ChevronDown,
  Info,
  Phone
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { debounce } from "lodash";

const categoryColors = {
  analgesico: "bg-red-100 text-red-700",
  antibiotico: "bg-blue-100 text-blue-700",
  antihistaminico: "bg-purple-100 text-purple-700",
  cardiovascular: "bg-pink-100 text-pink-700",
  digestivo: "bg-green-100 text-green-700",
  respiratorio: "bg-cyan-100 text-cyan-700",
  otros: "bg-gray-100 text-gray-700"
};

// Cesta de Medicamentos (antes RecipeView)
const CestaDeMedicamentos = ({ cesta, onUpdateQuantity, onRemove, onConsultarPrecios, onClear, onBackToSearch }) => {
  const totalItems = cesta.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center justify-between text-base">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-purple-600" />
              Cesta Médica ({totalItems})
            </div>
            <div className="flex gap-1">
              <Button onClick={onClear} size="sm" variant="ghost" className="text-red-600 hover:text-red-700 text-xs">
                <Trash2 className="w-3 h-3 mr-1"/>
                Vaciar
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {cesta.length === 0 ? (
            <div className="text-center py-6">
              <ShoppingCart className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-500 text-sm">Tu cesta está vacía</p>
              <Button onClick={onBackToSearch} className="mt-3 text-xs">
                Añadir medicamentos
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {cesta.map((item) => (
                <motion.div
                  key={item.medicine_id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center justify-between p-2 bg-gray-50 rounded-lg border"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 text-sm truncate">{item.medicine_name}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <div className="flex items-center gap-1">
                      <Button size="icon" variant="outline" onClick={() => onUpdateQuantity(item.medicine_id, item.quantity - 1)} disabled={item.quantity <= 1} className="w-6 h-6 p-0 text-xs"> - </Button>
                      <span className="w-6 text-center text-sm font-medium">{item.quantity}</span>
                      <Button size="icon" variant="outline" onClick={() => onUpdateQuantity(item.medicine_id, item.quantity + 1)} className="w-6 h-6 p-0 text-xs"> + </Button>
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => onRemove(item.medicine_id)} className="text-red-600 hover:text-red-700 hover:bg-red-50 w-6 h-6 p-0"> <Trash2 className="w-3 h-3" /> </Button>
                  </div>
                </motion.div>
              ))}
              <Button onClick={onConsultarPrecios} className="w-full mt-4 bg-blue-600 hover:bg-blue-700">
                <Calculator className="w-4 h-4 mr-2" />
                Consultar Precios y Disponibilidad
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
};

// Tarjeta de farmacia con desglose expandible
const FarmaciaResultCard = ({ pharmacy, totalCost, missingItems, itemsDesglose, index }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <Card className={`border-2 ${index === 0 ? 'border-emerald-500 bg-emerald-50' : 'bg-white'}`}>
      <CardContent className="p-4">
        <div className="flex justify-between items-start mb-2">
          <div className="flex-1">
            {index === 0 && <Badge className="bg-emerald-600 text-white text-xs mb-1">⭐ Mejor opción</Badge>}
            <h4 className="font-semibold text-gray-900">{pharmacy.name}</h4>
            <p className="text-xs text-gray-500 flex items-center gap-1"><MapPin className="w-3 h-3"/>{pharmacy.address || 'Malabo'}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">Total aprox.</p>
            <p className="text-lg font-bold text-emerald-600">{totalCost.toLocaleString('es-ES')} XAF</p>
          </div>
        </div>

        {missingItems.length > 0 && (
          <Badge variant="destructive" className="mb-2 w-full justify-center text-xs">
            <AlertTriangle className="w-3 h-3 mr-1" /> Faltan: {missingItems.join(', ')}
          </Badge>
        )}

        {/* Desglose de precios */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full flex items-center justify-between text-xs text-blue-600 font-medium py-1.5 px-2 rounded-lg bg-blue-50 hover:bg-blue-100 mb-2 transition-colors"
        >
          <span>Ver desglose de precios ({itemsDesglose.length} producto{itemsDesglose.length !== 1 ? 's' : ''})</span>
          {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-2"
            >
              <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
                {itemsDesglose.map((item) => (
                  <div key={item.medicine_id} className="flex items-center justify-between px-3 py-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-800 truncate">{item.medicine_name}</p>
                      <p className="text-xs text-gray-400">Cant: {item.quantity}</p>
                    </div>
                    <div className="text-right flex-shrink-0 ml-2">
                      <p className="text-xs text-gray-500">{item.unitPrice.toLocaleString('es-ES')} × {item.quantity}</p>
                      <p className="text-xs font-bold text-emerald-600">{item.subtotal.toLocaleString('es-ES')} XAF</p>
                    </div>
                  </div>
                ))}
                <div className="flex justify-between px-3 py-2 bg-gray-50">
                  <span className="text-xs font-bold text-gray-700">Total</span>
                  <span className="text-xs font-bold text-emerald-600">{totalCost.toLocaleString('es-ES')} XAF</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex gap-2">
          {pharmacy.phone && (
            <Button size="sm" variant="outline" className="flex-1 text-xs border-green-300 text-green-700 hover:bg-green-50" onClick={() => window.open(`tel:${pharmacy.phone}`, '_self')}>
              <Phone className="w-3 h-3 mr-1" />
              Llamar
            </Button>
          )}
          <Button size="sm" className={`text-xs ${pharmacy.phone ? 'flex-1' : 'w-full'}`} onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`, '_blank')}>
            <Navigation className="w-3 h-3 mr-1" />
            Cómo llegar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

// Resultados de la Consulta
const ResultadosConsulta = ({ farmacias, onBack }) => (
  <motion.div initial={{opacity:0}} animate={{opacity:1}} className="space-y-4">
    <div className="flex justify-between items-center">
      <h3 className="text-lg font-bold text-gray-900">Resultados</h3>
      <Button onClick={onBack} variant="outline" size="sm">
        <X className="w-4 h-4 mr-1" />
        Cerrar
      </Button>
    </div>

    {farmacias.length > 0 ? (
      farmacias.map((result, index) => (
        <FarmaciaResultCard key={result.pharmacy.id} {...result} index={index} />
      ))
    ) : (
      <Card className="text-center py-8">
        <CardContent>
          <Info className="w-10 h-10 text-gray-300 mx-auto mb-2"/>
          <p className="font-medium text-gray-600">No se encontraron farmacias</p>
          <p className="text-sm text-gray-500">Ninguna farmacia tiene los medicamentos de tu cesta.</p>
        </CardContent>
      </Card>
    )}
  </motion.div>
);


export default function MedicamentosPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [predictiveResults, setPredictiveResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [cesta, setCesta] = useState([]);
  const [showAddedMessage, setShowAddedMessage] = useState(false);
  const [lastAddedMedicine, setLastAddedMedicine] = useState(null);
  
  const [allPharmacies, setAllPharmacies] = useState([]);
  const [allStock, setAllStock] = useState([]);
  
  const [isConsulting, setIsConsulting] = useState(false);
  const [resultadosConsulta, setResultadosConsulta] = useState(null);


  // Cargar cesta del localStorage al inicio
  useEffect(() => {
    const savedCesta = localStorage.getItem('farmaguinea_recipe');
    if (savedCesta) {
      try {
        setCesta(JSON.parse(savedCesta));
      } catch (e) { setCesta([]); }
    }
    loadInitialData();
  }, []);
  
  const loadInitialData = async () => {
    try {
        const [pharmacies, stock] = await Promise.all([
            Pharmacy.list(),
            StockItem.list()
        ]);
        setAllPharmacies(pharmacies);
        setAllStock(stock);
    } catch (e) {
        console.error("Error loading initial data", e)
    }
  }

  // Guardar cesta en localStorage y notificar al layout
  useEffect(() => {
    localStorage.setItem('farmaguinea_recipe', JSON.stringify(cesta));
    window.dispatchEvent(new Event('recipe-updated'));
  }, [cesta]);


  const fetchPredictiveResults = async (term) => {
    if (term.length < 2) {
      setPredictiveResults([]);
      return;
    }
    setLoading(true);
    try {
      const medicines = await Medicine.filter({ name: { '$regex': `(?i)${term}` } }, null, 10);
      
      // Eliminar duplicados basándose en el nombre
      const uniqueMedicines = [];
      const seenNames = new Set();

      for (const med of medicines) {
        if (!seenNames.has(med.name.toLowerCase())) {
          uniqueMedicines.push(med);
          seenNames.add(med.name.toLowerCase());
        }
      }
      
      setPredictiveResults(uniqueMedicines.slice(0, 5));
    } catch (error) {
      console.error("Error fetching predictive results:", error);
    } finally {
      setLoading(false);
    }
  };

  const debouncedSearch = useMemo(() => debounce(fetchPredictiveResults, 300), []);

  useEffect(() => {
    debouncedSearch(searchTerm);
    return () => debouncedSearch.cancel();
  }, [searchTerm, debouncedSearch]);


  const addToCesta = (medicine) => {
    setSearchTerm("");
    setPredictiveResults([]);

    const existing = cesta.find(item => item.medicine_id === medicine.id);
    if (existing) {
      setCesta(prev => prev.map(item => item.medicine_id === medicine.id ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setCesta(prev => [...prev, { medicine_id: medicine.id, medicine_name: medicine.name, quantity: 1 }]);
    }
    
    setLastAddedMedicine(medicine);
    setShowAddedMessage(true);
  };
  
  const handleConsultPrices = () => {
    setShowAddedMessage(false);
    setLastAddedMedicine(null);
  };

  const updateQuantityInCesta = (medicineId, quantity) => {
    if (quantity <= 0) {
      removeFromCesta(medicineId);
      return;
    }
    setCesta(prev => prev.map(item => item.medicine_id === medicineId ? { ...item, quantity } : item));
  };

  const removeFromCesta = (medicineId) => {
    setCesta(prev => prev.filter(item => item.medicine_id !== medicineId));
  };

  const clearCesta = () => {
    setCesta([]);
    setResultadosConsulta(null);
  };
  
  const handleConsultarPrecios = useCallback(async () => {
    if (cesta.length === 0) return;
    
    setIsConsulting(true);
    
    const farmaciasConResultados = [];
    
    for (const pharmacy of allPharmacies) {
        let totalCost = 0;
        const foundItems = [];
        const missingItems = [];
        const itemsDesglose = [];

        for (const itemCesta of cesta) {
            const stockItem = allStock.find(s => s.pharmacy_id === pharmacy.id && s.medicine_id === itemCesta.medicine_id && s.quantity >= itemCesta.quantity);
            if (stockItem) {
                const subtotal = stockItem.price * itemCesta.quantity;
                totalCost += subtotal;
                foundItems.push(itemCesta.medicine_id);
                itemsDesglose.push({
                    medicine_id: itemCesta.medicine_id,
                    medicine_name: itemCesta.medicine_name,
                    quantity: itemCesta.quantity,
                    unitPrice: stockItem.price,
                    subtotal
                });
            } else {
                missingItems.push(itemCesta.medicine_name);
            }
        }
        
        if (foundItems.length > 0) {
            farmaciasConResultados.push({
                pharmacy,
                totalCost,
                missingItems,
                foundCount: foundItems.length,
                itemsDesglose
            });
        }
    }
    
    // Ordenar: primero las que tienen todo, luego por número de items, y finalmente por precio
    farmaciasConResultados.sort((a,b) => {
        if (a.missingItems.length !== b.missingItems.length) {
            return a.missingItems.length - b.missingItems.length;
        }
        if (a.foundCount !== b.foundCount) {
            return b.foundCount - a.foundCount;
        }
        return a.totalCost - b.totalCost;
    });

    setResultadosConsulta(farmaciasConResultados);
    setIsConsulting(false);

  }, [cesta, allPharmacies, allStock]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white overflow-x-hidden">
      <div className="px-3 py-4 max-w-md mx-auto">
        <div className="text-center mb-4">
          <h1 className="text-xl font-bold text-gray-900 mb-1">
            Cesta Médica Virtual
          </h1>
          <p className="text-sm text-gray-600">
            Añade medicamentos y consulta su precio
          </p>
        </div>

        <AnimatePresence>
          {showAddedMessage && lastAddedMedicine && (
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="mb-4">
              <Card className="border-green-200 bg-green-50">
                <CardContent className="p-3 text-center">
                  <CheckCircle className="w-6 h-6 text-green-600 mx-auto mb-1" />
                  <p className="text-xs text-green-700 mb-2">
                    <strong>{lastAddedMedicine.name}</strong> añadido a tu cesta.
                  </p>
                  <Button onClick={handleConsultPrices} size="sm" className="text-xs bg-green-600 hover:bg-green-700 text-white w-full">
                    Ver mi cesta
                    <ArrowRight className="w-3 h-3 ml-1" />
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Buscador y Cesta */}
        <div className="space-y-4">
            {/* Buscador predictivo */}
            <div className="relative z-20">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Buscar y añadir medicamentos..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-3 py-3 text-base border-0 bg-white shadow-md rounded-xl focus:ring-2 focus:ring-blue-500"
                />
                {loading && <div className="absolute right-3 top-1/2 transform -translate-y-1/2 animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>}
              </div>

              <AnimatePresence>
                {predictiveResults.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full w-full mt-1 bg-white shadow-xl rounded-xl border border-gray-100 overflow-hidden z-30"
                  >
                    <ul className="divide-y divide-gray-100">
                      {predictiveResults.map(med => (
                        <li key={med.id} className="p-3 hover:bg-gray-50 transition-colors">
                          <div className="flex items-center justify-between">
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-900 text-sm truncate">{med.name}</p>
                              <Badge variant="secondary" className={`${categoryColors[med.category] || categoryColors.otros} text-xs px-1.5 py-0.5 mt-1`}>
                                {med.category?.replace('_', ' ')}
                              </Badge>
                            </div>
                            <Button onClick={() => addToCesta(med)} size="sm" className="bg-blue-600 hover:bg-blue-700 text-xs h-8">
                              <Plus className="w-4 h-4 mr-1" />
                              Añadir
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
            {/* Vista de Cesta y Resultados */}
            {isConsulting ? (
                <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
                    <p className="mt-3 text-gray-600">Consultando precios...</p>
                </div>
            ) : resultadosConsulta ? (
                <ResultadosConsulta farmacias={resultadosConsulta} onBack={() => setResultadosConsulta(null)} />
            ) : (
                 <CestaDeMedicamentos 
                    cesta={cesta}
                    onUpdateQuantity={updateQuantityInCesta}
                    onRemove={removeFromCesta}
                    onConsultarPrecios={handleConsultarPrecios}
                    onClear={clearCesta}
                    onBackToSearch={() => setSearchTerm('')}
                />
            )}
        </div>
      </div>
    </div>
  );
}