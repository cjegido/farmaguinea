
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Medicine } from "@/entities/Medicine";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea"; // Added Textarea import
import { Plus, Pencil, Trash2, ArrowLeft, Pill, Shield } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

const categoryColors = {
  analgesico: "bg-red-100 text-red-700 border-red-200",
  antibiotico: "bg-blue-100 text-blue-700 border-blue-200",
  antihistaminico: "bg-purple-100 text-purple-700 border-purple-200",
  cardiovascular: "bg-pink-100 text-pink-700 border-pink-200",
  digestivo: "bg-green-100 text-green-700 border-green-200",
  respiratorio: "bg-cyan-100 text-cyan-700 border-cyan-200",
  otros: "bg-gray-100 text-gray-700 border-gray-200"
};

const MedicineForm = ({ medicine, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    name: "",
    generic_name: "",
    description: "",
    requires_prescription: false,
    category: "otros"
  });

  useEffect(() => {
    if (medicine) {
      setFormData({
        name: medicine.name || "",
        generic_name: medicine.generic_name || "",
        description: medicine.description || "",
        requires_prescription: medicine.requires_prescription || false,
        category: medicine.category || "otros"
      });
    }
  }, [medicine]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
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
            <CardTitle>{medicine ? "Editar Medicamento" : "Nuevo Medicamento"}</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="name">Nombre</Label>
              <Input 
                id="name" 
                value={formData.name} 
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                required 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="generic_name">Nombre Genérico</Label>
              <Input 
                id="generic_name" 
                value={formData.generic_name} 
                onChange={(e) => setFormData({...formData, generic_name: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Categoría</Label>
              <Select value={formData.category} onValueChange={(value) => setFormData({...formData, category: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar categoría" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="analgesico">Analgésico</SelectItem>
                  <SelectItem value="antibiotico">Antibiótico</SelectItem>
                  <SelectItem value="antihistaminico">Antihistamínico</SelectItem>
                  <SelectItem value="cardiovascular">Cardiovascular</SelectItem>
                  <SelectItem value="digestivo">Digestivo</SelectItem>
                  <SelectItem value="respiratorio">Respiratorio</SelectItem>
                  <SelectItem value="otros">Otros</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="description">Descripción</Label>
              <Textarea 
                id="description" 
                value={formData.description} 
                onChange={(e) => setFormData({...formData, description: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="requires_prescription">Requiere Receta</Label>
              <Select 
                value={formData.requires_prescription.toString()} 
                onValueChange={(value) => setFormData({...formData, requires_prescription: value === 'true'})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="false">No</SelectItem>
                  <SelectItem value="true">Sí</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
          <div className="flex justify-end gap-3 p-6">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancelar
            </Button>
            <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
              Guardar
            </Button>
          </div>
        </Card>
      </form>
    </motion.div>
  );
};

export default function GerenciaMedicamentosPage() {
  const [medicines, setMedicines] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMedicines();
  }, []);

  const loadMedicines = async () => {
    setLoading(true);
    try {
      const data = await Medicine.list("-created_date");
      setMedicines(data);
    } catch (error) {
      console.error("Error loading medicines:", error);
    }
    setLoading(false);
  };

  const handleAddNew = () => {
    setEditingMedicine(null);
    setShowForm(true);
  };

  const handleEdit = (medicine) => {
    setEditingMedicine(medicine);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("¿Estás seguro de que quieres eliminar este medicamento?")) {
      try {
        await Medicine.delete(id);
        loadMedicines();
      } catch (error) {
        console.error("Error deleting medicine:", error);
      }
    }
  };

  const handleSubmit = async (formData) => {
    try {
      if (editingMedicine) {
        await Medicine.update(editingMedicine.id, formData);
      } else {
        await Medicine.create(formData);
      }
      setShowForm(false);
      setEditingMedicine(null);
      loadMedicines();
    } catch (error) {
      console.error("Error saving medicine:", error);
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
              <h1 className="text-2xl font-bold text-gray-900">Gestión de Medicamentos</h1>
              <p className="text-gray-500">Administra el catálogo de medicamentos</p>
            </div>
          </div>
          <Button onClick={handleAddNew} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            Añadir Medicamento
          </Button>
        </div>
      </div>

      <div className="p-6">
        {/* Form */}
        <AnimatePresence>
          {showForm && (
            <div className="mb-8">
              <MedicineForm
                medicine={editingMedicine}
                onSubmit={handleSubmit}
                onCancel={() => {
                  setShowForm(false);
                  setEditingMedicine(null);
                }}
              />
            </div>
          )}
        </AnimatePresence>

        {/* Medicines List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Pill className="w-5 h-5 text-blue-600" />
              Medicamentos Registrados ({medicines.length})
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
            ) : medicines.length === 0 ? (
              <div className="text-center py-12">
                <Pill className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 font-medium">No hay medicamentos registrados</p>
                <p className="text-sm text-gray-400">Añade el primer medicamento para comenzar</p>
              </div>
            ) : (
              <div className="space-y-4">
                {medicines.map((medicine, index) => (
                  <motion.div
                    key={medicine.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.1 }}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-all duration-200"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="mb-3">
                          <h3 className="font-semibold text-lg text-gray-900">
                            {medicine.name}
                          </h3>
                          {medicine.generic_name && (
                            <p className="text-gray-600">{medicine.generic_name}</p>
                          )}
                        </div>
                        
                        <div className="flex gap-2 mb-3">
                          <Badge 
                            variant="secondary"
                            className={categoryColors[medicine.category] || categoryColors.otros}
                          >
                            {medicine.category?.replace('_', ' ')}
                          </Badge>
                          {medicine.requires_prescription && (
                            <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
                              <Shield className="w-3 h-3 mr-1" />
                              Receta
                            </Badge>
                          )}
                        </div>
                        
                        {medicine.description && (
                          <p className="text-sm text-gray-600">{medicine.description}</p>
                        )}
                      </div>
                      
                      <div className="flex gap-2 ml-4">
                        <Button 
                          variant="outline" 
                          size="icon" 
                          onClick={() => handleEdit(medicine)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="destructive" 
                          size="icon" 
                          onClick={() => handleDelete(medicine.id)}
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
