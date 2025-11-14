
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Pharmacy } from "@/entities/Pharmacy";
// Keeping this import as it was not explicitly removed in the outline, though no longer used in handleSubmit
// Keeping this import as it was not explicitly removed in the outline, though no longer used in handleSubmit
import PharmacyForm from "../components/pharmacies/PharmacyForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, ArrowLeft, MapPin, Clock, Phone } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

export default function GerenciaFarmaciasPage() {
    const [pharmacies, setPharmacies] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [editingPharmacy, setEditingPharmacy] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        loadPharmacies();
    }, []);

    const loadPharmacies = async () => {
        setLoading(true);
        try {
            const data = await Pharmacy.list("-created_date");
            setPharmacies(data);
        } catch (error) {
            console.error("Error loading pharmacies:", error);
        }
        setLoading(false);
    };

    const handleAddNew = () => {
        setEditingPharmacy(null);
        setShowForm(true);
    };

    const handleEdit = (pharmacy) => {
        navigate(createPageUrl(`GerenciaFarmaciaDetalle?id=${pharmacy.id}`));
    };

    const handleDelete = async (id) => {
        if (window.confirm("¿Estás seguro de que quieres eliminar esta farmacia?")) {
            try {
                await Pharmacy.delete(id);
                loadPharmacies();
            } catch (error) {
                console.error("Error deleting pharmacy:", error);
            }
        }
    };

    const handleSubmit = async (formData) => {
        try {
            if (editingPharmacy) {
                await Pharmacy.update(editingPharmacy.id, formData);
            } else {
                await Pharmacy.create(formData);
            }
            setShowForm(false);
            setEditingPharmacy(null);
            loadPharmacies();
        } catch (error) {
            console.error("Error saving pharmacy:", error);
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
                            <h1 className="text-2xl font-bold text-gray-900">Gestión de Farmacias</h1>
                            <p className="text-gray-500">Administra farmacias y sus ubicaciones</p>
                        </div>
                    </div>
                    <Button onClick={handleAddNew} className="bg-emerald-600 hover:bg-emerald-700">
                        <Plus className="w-4 h-4 mr-2" />
                        Añadir Farmacia
                    </Button>
                </div>
            </div>

            <div className="p-6">
                {/* Form */}
                <AnimatePresence>
                    {showForm && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.3 }}
                            className="mb-8 overflow-hidden"
                        >
                            <PharmacyForm
                                // For "Add New", editingPharmacy will be null
                                pharmacy={editingPharmacy} 
                                onSubmit={handleSubmit}
                                onCancel={() => {
                                    setShowForm(false);
                                    setEditingPharmacy(null);
                                }}
                            />
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Pharmacies List */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <MapPin className="w-5 h-5 text-emerald-600" />
                            Farmacias Registradas ({pharmacies.length})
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
                        ) : pharmacies.length === 0 ? (
                            <div className="text-center py-12">
                                <MapPin className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                                <p className="text-gray-500 font-medium">No hay farmacias registradas</p>
                                <p className="text-sm text-gray-400">Añade la primera farmacia para comenzar</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {pharmacies.map((pharmacy, index) => (
                                    <motion.div
                                        key={pharmacy.id}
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
                                                            {pharmacy.name}
                                                        </h3>
                                                        <Badge 
                                                            variant={pharmacy.is_open ? "default" : "secondary"}
                                                            className={pharmacy.is_open 
                                                                ? "bg-emerald-100 text-emerald-700 border-emerald-200" 
                                                                : "bg-red-100 text-red-700 border-red-200"
                                                            }
                                                        >
                                                            <Clock className="w-3 h-3 mr-1" />
                                                            {pharmacy.is_open ? "Abierta" : "Cerrada"}
                                                        </Badge>
                                                    </div>
                                                </div>
                                                <div className="space-y-2 text-sm text-gray-600">
                                                    <div className="flex items-center gap-2">
                                                        <MapPin className="w-4 h-4" />
                                                        <span>{pharmacy.address}</span>
                                                    </div>
                                                    {pharmacy.phone && (
                                                        <div className="flex items-center gap-2">
                                                            <Phone className="w-4 h-4" />
                                                            <span>{pharmacy.phone}</span>
                                                        </div>
                                                    )}
                                                    {pharmacy.opening_hours && (
                                                        <div className="flex items-center gap-2">
                                                            <Clock className="w-4 h-4" />
                                                            <span>{pharmacy.opening_hours}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            
                                            <div className="flex gap-2 ml-4">
                                                <Button 
                                                    variant="outline" 
                                                    size="icon" 
                                                    onClick={() => handleEdit(pharmacy)}
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </Button>
                                                <Button 
                                                    variant="destructive" 
                                                    size="icon" 
                                                    onClick={() => handleDelete(pharmacy.id)}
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
