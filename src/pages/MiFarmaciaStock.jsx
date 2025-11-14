import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { StockItem } from "@/entities/StockItem";
import { Medicine } from "@/entities/Medicine";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Package, Plus, Pencil, Trash2, ArrowLeft, AlertTriangle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const StockForm = ({ stockItem, onSubmit, onCancel, medicines }) => {
  const [formData, setFormData] = useState({
    medicine_id: "",
    price: 0,
    quantity: 0
  });

  useEffect(() => {
    if (stockItem) {
      setFormData({
        medicine_id: stockItem.medicine_id || "",
        price: stockItem.price || 0,
        quantity: stockItem.quantity || 0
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
    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>{stockItem ? "Editar Stock" : "Añadir Stock"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="medicine_id">Medicamento</Label>
              <Select value={formData.medicine_id} onValueChange={(value) => setFormData({ ...formData, medicine_id: value })} disabled={!!stockItem}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar medicamento" />
                </SelectTrigger>
                <SelectContent>
                  {medicines.map(med => (
                    <SelectItem key={med.id} value={med.id}>{med.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price">Precio (XAF)</Label>
                <Input
                  id="price"
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity">Cantidad</Label>
                <Input
                  id="quantity"
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700">
                Guardar
              </Button>
              <Button type="button" onClick={onCancel} variant="outline" className="flex-1">
                Cancelar
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </motion.div>
  );
};

export default function MiFarmaciaStockPage() {
  const [user, setUser] = useState(null);
  const [stockItems, setStockItems] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingStock, setEditingStock] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      
      if (currentUser.pharmacy_id) {
        const [stock, meds] = await Promise.all([
          StockItem.filter({ pharmacy_id: currentUser.pharmacy_id }),
          Medicine.list()
        ]);
        setStockItems(stock);
        setMedicines(meds);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getMedicineName = (medicineId) => {
    const med = medicines.find(m => m.id === medicineId);
    return med ? med.name : "Desconocido";
  };

  const handleAddNew = () => {
    setEditingStock(null);
    setShowForm(true);
  };

  const handleEdit = (stock) => {
    setEditingStock(stock);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("¿Eliminar este item del stock?")) {
      await StockItem.delete(id);
      loadData();
    }
  };

  const handleSubmit = async (formData) => {
    try {
      if (editingStock) {
        await StockItem.update(editingStock.id, formData);
      } else {
        await StockItem.create({
          ...formData,
          pharmacy_id: user.pharmacy_id
        });
      }
      setShowForm(false);
      setEditingStock(null);
      loadData();
    } catch (error) {
      console.error("Error saving stock:", error);
      alert("Error al guardar el stock");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  if (!user?.pharmacy_id) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white flex items-center justify-center p-6">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">No hay farmacia asociada</h2>
            <p className="text-gray-600">Tu cuenta no está vinculada a ninguna farmacia.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      <div className="bg-white border-b border-gray-200 px-4 py-4">
        <div className="flex items-center justify-between max-w-4xl mx-auto">
          <div className="flex items-center gap-3">
            <Link to={createPageUrl("MiFarmacia")}>
              <Button variant="outline" size="icon">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Gestión de Stock</h1>
              <p className="text-sm text-gray-500">Administra tu inventario</p>
            </div>
          </div>
          <Button onClick={handleAddNew} className="bg-emerald-600 hover:bg-emerald-700">
            <Plus className="w-4 h-4 mr-2" />
            Añadir
          </Button>
        </div>
      </div>

      <div className="p-4 max-w-4xl mx-auto">
        <AnimatePresence>
          {showForm && (
            <div className="mb-6">
              <StockForm
                stockItem={editingStock}
                onSubmit={handleSubmit}
                onCancel={() => {
                  setShowForm(false);
                  setEditingStock(null);
                }}
                medicines={medicines}
              />
            </div>
          )}
        </AnimatePresence>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500 mx-auto"></div>
          </div>
        ) : stockItems.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 font-medium mb-2">No hay stock registrado</p>
              <p className="text-sm text-gray-400 mb-4">Añade medicamentos a tu inventario</p>
              <Button onClick={handleAddNew}>Añadir primer medicamento</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3">
            {stockItems.map((item) => (
              <motion.div key={item.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <Card>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900">{getMedicineName(item.medicine_id)}</h3>
                        <div className="flex items-center gap-3 mt-2">
                          <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
                            {item.price.toLocaleString('es-ES')} XAF
                          </Badge>
                          <Badge variant="secondary" className={item.quantity < 10 ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"}>
                            {item.quantity} unidades
                          </Badge>
                          {item.quantity < 10 && (
                            <Badge variant="destructive" className="text-xs">
                              <AlertTriangle className="w-3 h-3 mr-1" />
                              Stock bajo
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="icon" variant="outline" onClick={() => handleEdit(item)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button size="icon" variant="destructive" onClick={() => handleDelete(item.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}