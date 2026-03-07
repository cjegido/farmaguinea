import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Pharmacy } from "@/entities/Pharmacy";
import { Medicine } from "@/entities/Medicine";
import { StockItem } from "@/entities/StockItem";
import { Service } from "@/entities/Service";
import { 
  Building2, 
  Pill, 
  Package, 
  Settings, 
  ArrowLeft,
  AlertTriangle,
  Stethoscope
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

const gerenciaSections = [
  {
    title: "Farmacias y Leads",
    description: "Gestionar farmacias activas, leads y activaciones",
    icon: Building2,
    url: "GerenciaFarmacias",
    color: "from-emerald-400 to-emerald-600",
    bgColor: "bg-emerald-50"
  },
  {
    title: "Medicamentos",
    description: "Catálogo de medicamentos y especificaciones",
    icon: Pill,
    url: "GerenciaMedicamentos",
    color: "from-blue-400 to-blue-600",
    bgColor: "bg-blue-50"
  },
  {
    title: "Stock e Inventario",
    description: "Gestionar stock, precios y disponibilidad",
    icon: Package,
    url: "GerenciaStock",
    color: "from-purple-400 to-purple-600",
    bgColor: "bg-purple-50"
  },
  {
    title: "Servicios Adicionales",
    description: "Gestionar servicios extra como toma de tensión, etc.",
    icon: Stethoscope,
    url: "GerenciaServicios",
    color: "from-pink-400 to-pink-600",
    bgColor: "bg-pink-50"
  }
];

export default function GerenciaDashboardPage() {
  const [stats, setStats] = useState({
    pharmacies: 0,
    medicines: 0,
    stockItems: 0,
    lowStock: 0,
    services: 0
  });

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [pharmacies, medicines, stockItems, services] = await Promise.all([
        Pharmacy.list(),
        Medicine.list(),
        StockItem.list(),
        Service.list()
      ]);

      const lowStockCount = stockItems.filter(item => item.quantity <= 10).length;

      setStats({
        pharmacies: pharmacies.length,
        medicines: medicines.length,
        stockItems: stockItems.length,
        lowStock: lowStockCount,
        services: services.length
      });
    } catch (error) {
      console.error("Error loading stats:", error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to={createPageUrl("Farmacias")}>
              <Button variant="outline" size="icon">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Panel de Gerencia</h1>
              <p className="text-gray-500">Gestiona farmacias, medicamentos y servicios</p>
            </div>
          </div>
          <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
            <Settings className="w-6 h-6 text-white" />
          </div>
        </div>
      </div>

      <div className="p-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Farmacias</p>
                    <p className="text-2xl font-bold">{stats.pharmacies}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
          >
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Pill className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Medicamentos</p>
                    <p className="text-2xl font-bold">{stats.medicines}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Package className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Stock Total</p>
                    <p className="text-2xl font-bold">{stats.stockItems}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
          >
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Stock Bajo</p>
                    <p className="text-2xl font-bold text-red-600">{stats.lowStock}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.4 }}
          >
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-pink-100 rounded-lg flex items-center justify-center">
                    <Stethoscope className="w-5 h-5 text-pink-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Servicios</p>
                    <p className="text-2xl font-bold">{stats.services}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Gerencia Sections */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {gerenciaSections.map((section, index) => (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.5 + index * 0.1 }}
            >
              <Link to={createPageUrl(section.url)}>
                <Card className="hover:shadow-lg transition-all duration-200 cursor-pointer group">
                  <CardContent className="p-6">
                    <div className={`w-16 h-16 bg-gradient-to-r ${section.color} rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-200`}>
                      <section.icon className="w-8 h-8 text-white" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      {section.title}
                    </h3>
                    <p className="text-gray-600 text-sm">
                      {section.description}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}