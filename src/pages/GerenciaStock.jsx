
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { StockItem } from "@/entities/StockItem";
import { Pharmacy } from "@/entities/Pharmacy";
import { Medicine } from "@/entities/Medicine";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, ArrowLeft, Package, AlertTriangle, Filter } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

const StockForm = ({ stockItem, onSubmit, onCancel, pharmacies, medicines }) => {
  const [formData, setFormData] = useState({
    pharmacy_id: "",
    medicine_id: "",
    price: "",
    quantity: ""
  });

  useEffect(() => {
    if (stockItem) {
      setFormData({
        pharmacy_id: stockItem.pharmacy_id || "",
        medicine_id: stockItem.medicine_id || "",
        price: stockItem.price?.toString() || "",
        quantity: stockItem.quantity?.toString() || ""
      });
    }
  }, [stockItem]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      price: parseFloat(formData.price),
      quantity: parseInt(formData.quantity)
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
    >
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>{stockItem ? "Editar Stock" : "Nuevo Stock"}</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="pharmacy">Farmacia</Label>
              <Select value={formData.pharmacy_id} onValueChange={(value) => setFormData({...formData, pharmacy_id: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar farmacia" />
                </SelectTrigger>
                <SelectContent>
                  {pharmacies.map(pharmacy => (
                    <SelectItem key={pharmacy.id} value={pharmacy.id}>
                      {pharmacy.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="medicine">Medicamento</Label>
              <Select value={formData.medicine_id} onValueChange={(value) => setFormData({...formData, medicine_id: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar medicamento" />
                </SelectTrigger>
                <SelectContent>
                  {medicines.map(medicine => (
                    <SelectItem key={medicine.id} value={medicine.id}>
                      {medicine.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="price">Precio (XAF)</Label>
              <Input 
                id="price" 
                type="number"
                step="0.01"
                value={formData.price} 
                onChange={(e) => setFormData({...formData, price: e.target.value})}
                required 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="quantity">Cantidad</Label>
              <Input 
                id="quantity" 
                type="number"
                value={formData.quantity} 
                onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                required 
              />
            </div>
          </CardContent>
          <div className="flex justify-end gap-3 p-6">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancelar
            </Button>
            <Button type="submit" className="bg-purple-600 hover:bg-purple-700">
              Guardar
            </Button>
          </div>
        </Card>
      </form>
    </motion.div>
  );
};

export default function GerenciaStockPage() {
  const [stockItems, setStockItems] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingStock, setEditingStock] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterPharmacy, setFilterPharmacy] = useState("all");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [stockData, pharmacyData, medicineData] = await Promise.all([
        StockItem.list("-created_date"),
        Pharmacy.list(),
        Medicine.list()
      ]);
      
      setStockItems(stockData);
      setPharmacies(pharmacyData);
      setMedicines(medicineData);
    } catch (error) {
      console.error("Error loading data:", error);
    }
    setLoading(false);
  };

  const getPharmacyName = (pharmacyId) => {
    const pharmacy = pharmacies.find(p => p.id === pharmacyId);
    return pharmacy ? pharmacy.name : 'Farmacia desconocida';
  };

  const getMedicineName = (medicineId) => {
    const medicine = medicines.find(m => m.id === medicineId);
    return medicine ? medicine.name : 'Medicamento desconocido';
  };

  const filteredStockItems = filterPharmacy === "all" 
    ? stockItems 
    : stockItems.filter(item => item.pharmacy_id === filterPharmacy);

  const handleAddNew = () => {
    setEditingStock(null);
    setShowForm(true);
  };

  const handleEdit = (stock) => {
    setEditingStock(stock);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("¿Estás seguro de que quieres eliminar este stock?")) {
      try {
        await StockItem.delete(id);
        loadData();
      } catch (error) {
        console.error("Error deleting stock:", error);
      }
    }
  };

  const handleSubmit = async (formData) => {
    try {
      if (editingStock) {
        await StockItem.update(editingStock.id, formData);
      } else {
        await StockItem.create(formData);
      }
      setShowForm(false);
      setEditingStock(null);
      loadData();
    } catch (error) {
      console.error("Error saving stock:", error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to={createPageUrl("GerenciaDashboard")}>
              <Button variant="outline" size="icon">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Gestión de Stock</h1>
              <p className="text-gray-500">Administra inventario, precios y disponibilidad</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handleAddNew} className="bg-purple-600 hover:bg-purple-700">
              <Plus className="w-4 h-4 mr-2" />
              Añadir Stock Manual
            </Button>
          </div>
        </div>
      </div>

      <div className="p-6">
        {/* Filter */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-4 h-4 text-gray-500" />
            <Select value={filterPharmacy} onValueChange={setFilterPharmacy}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filtrar por farmacia" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las farmacias</SelectItem>
                {pharmacies.map(pharmacy => (
                  <SelectItem key={pharmacy.id} value={pharmacy.id}>
                    {pharmacy.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Form */}
        <AnimatePresence>
          {showForm && (
            <div className="mb-8">
              <StockForm
                stockItem={editingStock}
                onSubmit={handleSubmit}
                onCancel={() => {
                  setShowForm(false);
                  setEditingStock(null);
                }}
                pharmacies={pharmacies}
                medicines={medicines}
              />
            </div>
          )}
        </AnimatePresence>

        {/* Stock List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="w-5 h-5 text-purple-600" />
              Stock e Inventario ({filteredStockItems.length} items)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-20 bg-gray-200 rounded-lg"></div>
                  </div>
                ))}
              </div>
            ) : filteredStockItems.length === 0 ? (
              <div className="text-center py-12">
                <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 font-medium">No hay stock registrado</p>
                <p className="text-sm text-gray-400">Añade el primer item para comenzar</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredStockItems.map((stock, index) => (
                  <motion.div
                    key={stock.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.1 }}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-all duration-200"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h3 className="font-semibold text-lg text-gray-900">
                              {getMedicineName(stock.medicine_id)}
                            </h3>
                            <p className="text-gray-600">{getPharmacyName(stock.pharmacy_id)}</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-4">
                          <div className="text-lg font-bold text-emerald-600">
                            {stock.price?.toLocaleString('es-ES')} XAF
                          </div>
                          <Badge 
                            variant={stock.quantity > 10 ? "default" : "secondary"}
                            className={stock.quantity > 10 
                              ? "bg-emerald-100 text-emerald-700 border-emerald-200" 
                              : stock.quantity > 0 
                              ? "bg-yellow-100 text-yellow-700 border-yellow-200"
                              : "bg-red-100 text-red-700 border-red-200"
                            }
                          >
                            {stock.quantity > 0 ? (
                              <Package className="w-3 h-3 mr-1" />
                            ) : (
                              <AlertTriangle className="w-3 h-3 mr-1" />
                            )}
                            {stock.quantity > 0 ? `${stock.quantity} en stock` : 'Agotado'}
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="flex gap-2 ml-4">
                        <Button 
                          variant="outline" 
                          size="icon" 
                          onClick={() => handleEdit(stock)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="destructive" 
                          size="icon" 
                          onClick={() => handleDelete(stock.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
