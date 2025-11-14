import React, { useState, useEffect } from "react";
import { Pharmacy } from "@/entities/Pharmacy";
import { StockItem } from "@/entities/StockItem";
import { Medicine } from "@/entities/Medicine";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Phone, Clock, Shield, Package, Navigation, CheckCircle } from "lucide-react";
import { motion } from "framer-motion";

export default function FarmaciaPublicaPage() {
  const [pharmacy, setPharmacy] = useState(null);
  const [stock, setStock] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const code = urlParams.get('code');
      
      if (!code) {
        setLoading(false);
        return;
      }

      const pharmacies = await Pharmacy.filter({ qr_code: code });
      if (pharmacies.length > 0) {
        const pharmacyData = pharmacies[0];
        setPharmacy(pharmacyData);

        const [stockData, medicinesData] = await Promise.all([
          StockItem.filter({ pharmacy_id: pharmacyData.id }),
          Medicine.list()
        ]);

        setStock(stockData);
        setMedicines(medicinesData);
      }
    } catch (error) {
      console.error("Error loading pharmacy:", error);
    } finally {
      setLoading(false);
    }
  };

  const getMedicineName = (medicineId) => {
    const med = medicines.find(m => m.id === medicineId);
    return med ? med.name : "Desconocido";
  };

  const openDirections = () => {
    if (pharmacy?.latitude && pharmacy?.longitude) {
      const url = `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`;
      window.open(url, '_blank');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  if (!pharmacy) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white flex items-center justify-center p-6">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Farmacia no encontrada</h2>
            <p className="text-gray-600">El código QR no es válido o la farmacia no existe.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      <div className="px-4 py-6 max-w-4xl mx-auto">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 mb-1">{pharmacy.name}</h1>
                  <p className="text-gray-600 flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    {pharmacy.address}
                  </p>
                </div>
                {pharmacy.verified && (
                  <Badge className="bg-blue-100 text-blue-700 border-blue-200">
                    <Shield className="w-4 h-4 mr-1" />
                    Verificada
                  </Badge>
                )}
              </div>

              {pharmacy.description && (
                <p className="text-gray-600 mb-4">{pharmacy.description}</p>
              )}

              <div className="flex flex-wrap gap-3 mb-4">
                {pharmacy.phone && (
                  <Badge variant="secondary" className="text-sm">
                    <Phone className="w-3 h-3 mr-1" />
                    {pharmacy.phone}
                  </Badge>
                )}
                {pharmacy.opening_hours && (
                  <Badge variant="secondary" className="text-sm">
                    <Clock className="w-3 h-3 mr-1" />
                    {pharmacy.opening_hours}
                  </Badge>
                )}
                {pharmacy.is_24h && (
                  <Badge className="bg-blue-100 text-blue-700 text-sm">
                    De guardia 24h
                  </Badge>
                )}
                {!pharmacy.is_24h && (
                  <Badge className={pharmacy.is_open ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}>
                    {pharmacy.is_open ? "Abierta ahora" : "Cerrada"}
                  </Badge>
                )}
              </div>

              <Button onClick={openDirections} className="w-full bg-blue-600 hover:bg-blue-700">
                <Navigation className="w-4 h-4 mr-2" />
                Cómo llegar
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        {/* Stock */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="w-5 h-5" />
              Medicamentos Disponibles ({stock.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stock.length === 0 ? (
              <div className="text-center py-8">
                <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No hay stock registrado</p>
              </div>
            ) : (
              <div className="grid gap-3">
                {stock.map((item, index) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card className="border">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900">{getMedicineName(item.medicine_id)}</h3>
                            <div className="flex items-center gap-2 mt-2">
                              <Badge className="bg-emerald-100 text-emerald-700">
                                {item.price.toLocaleString('es-ES')} XAF
                              </Badge>
                              {item.quantity > 0 ? (
                                <Badge className="bg-blue-100 text-blue-700">
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  Disponible
                                </Badge>
                              ) : (
                                <Badge variant="destructive">Agotado</Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Verificación Footer */}
        <Card className="mt-6 bg-blue-50 border-blue-200">
          <CardContent className="p-4 text-center">
            <Shield className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <p className="text-sm text-blue-900 font-medium">
              Farmacia Verificada por Farmaguinea
            </p>
            <p className="text-xs text-blue-600 mt-1">
              Esta información es proporcionada directamente por la farmacia
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}