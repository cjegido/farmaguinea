import { useState, useEffect, useMemo } from "react";
import { Pharmacy } from "@/entities/Pharmacy";
import { MapPin, Phone, Navigation, Search, Moon, Sun } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";

export default function FarmaciasPage() {
  const [pharmacies, setPharmacies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState("all"); // 'all', 'on_duty', 'open_now'

  useEffect(() => {
    loadPharmacies();
  }, []);

  const loadPharmacies = async () => {
    setLoading(true);
    try {
        const data = await Pharmacy.list("-is_open");
        setPharmacies(data);
    } catch(e) {
        console.error("Failed to load pharmacies", e);
    }
    setLoading(false);
  };

  const openDirections = (pharmacy) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`;
    window.open(url, '_blank');
  };

  const filteredPharmacies = useMemo(() => {
    let results = [...pharmacies];

    if (filter === 'on_duty') {
      results = results.filter(p => p.is_24h);
    } else if (filter === 'open_now') {
      results = results.filter(p => p.is_open && !p.is_24h);
    }

    if (searchTerm) {
      const lowercasedTerm = searchTerm.toLowerCase();
      results = results.filter(p =>
        p.name.toLowerCase().includes(lowercasedTerm) ||
        p.address.toLowerCase().includes(lowercasedTerm)
      );
    }

    return results;
  }, [pharmacies, searchTerm, filter]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white overflow-x-hidden">
      <div className="px-3 py-4 max-w-md mx-auto">
        {/* Header */}
        <div className="text-center mb-4">
          <h1 className="text-xl font-bold text-gray-900 mb-1">
            Encuentra tu Farmacia
          </h1>
          <p className="text-sm text-gray-600">
            Busca farmacias por nombre o dirección
          </p>
        </div>
        
        {/* Search and Filters */}
        <div className="space-y-3 mb-6 sticky top-[60px] bg-white/90 backdrop-blur-md py-3 z-10">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Buscar farmacia..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-3 py-3 text-base border-gray-200 bg-white shadow-sm rounded-xl focus:ring-2 focus:ring-blue-500"
                />
            </div>
            <div className="grid grid-cols-3 gap-2">
                <Button onClick={() => setFilter('all')} variant={filter === 'all' ? 'default' : 'outline'} className="text-xs h-9">Todas</Button>
                <Button onClick={() => setFilter('on_duty')} variant={filter === 'on_duty' ? 'default' : 'outline'} className="text-xs h-9"><Moon className="w-3 h-3 mr-1"/> De Guardia</Button>
                <Button onClick={() => setFilter('open_now')} variant={filter === 'open_now' ? 'default' : 'outline'} className="text-xs h-9"><Sun className="w-3 h-3 mr-1"/> Abiertas</Button>
            </div>
        </div>

        {/* Pharmacies List */}
        <div className="space-y-4">
          {loading ? (
            Array.from({length: 4}).map((_, i) => (
                <div key={i} className="bg-gray-200 h-24 rounded-lg animate-pulse"></div>
            ))
          ) : (
            <AnimatePresence>
              {filteredPharmacies.length > 0 ? (
                filteredPharmacies.map((pharmacy, index) => (
                  <motion.div
                    key={pharmacy.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                  >
                    <Card className="overflow-hidden hover:shadow-lg transition-all duration-200 border-0 shadow-sm">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900 pr-2">
                              {pharmacy.name}
                            </h3>
                            <p className="text-gray-600 text-sm flex items-center gap-1.5 mt-1">
                              <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                              <span>{pharmacy.address}</span>
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            {pharmacy.is_24h ? (
                                <Badge className="bg-blue-100 text-blue-700 border-blue-200"><Moon className="w-3 h-3 mr-1"/> De Guardia</Badge>
                            ) : (
                                <Badge 
                                  className={pharmacy.is_open 
                                    ? "bg-emerald-100 text-emerald-700 border-emerald-200" 
                                    : "bg-red-100 text-red-700 border-red-200"
                                  }
                                >
                                  {pharmacy.is_open ? "Abierta" : "Cerrada"}
                                </Badge>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-gray-100 mt-2">
                           <div className="flex items-center gap-3 text-sm text-gray-600">
                             {pharmacy.phone && (
                              <span className="flex items-center gap-1">
                                <Phone className="w-3 h-3" />
                                {pharmacy.phone}
                              </span>
                            )}
                           </div>
                          <Button
                            size="sm"
                            onClick={() => openDirections(pharmacy)}
                            className="bg-blue-500 hover:bg-blue-600 text-white text-xs h-7"
                          >
                            <Navigation className="w-3 h-3 mr-1" />
                            Cómo llegar
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))
              ) : (
                <motion.div initial={{opacity:0}} animate={{opacity:1}} className="text-center py-12">
                    <Search className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 font-medium">No se encontraron farmacias</p>
                    <p className="text-sm text-gray-400">Prueba con otros filtros o términos de búsqueda</p>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </div>
    </div>
  );
}