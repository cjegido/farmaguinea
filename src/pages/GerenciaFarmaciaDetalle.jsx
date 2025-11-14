import { useState, useEffect, useCallback } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Pharmacy } from "@/entities/Pharmacy";
import { Medicine } from "@/entities/Medicine";
import { Service } from "@/entities/Service";
import PharmacyForm from "../components/pharmacies/PharmacyForm";
import StockManager from "../components/gerencia/StockManager";
import ServiceManager from "../components/gerencia/ServiceManager";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Pill, Stethoscope } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function GerenciaFarmaciaDetallePage() {
    const [pharmacy, setPharmacy] = useState(null);
    const [allMedicines, setAllMedicines] = useState([]);
    const [allServices, setAllServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const location = useLocation();

    const getPharmacyId = () => {
        const params = new URLSearchParams(location.search);
        return params.get("id");
    };
    
    const pharmacyId = getPharmacyId();

    const loadData = useCallback(async () => {
        if (!pharmacyId) return;
        setLoading(true);
        try {
            const [pharmacyData, medicinesData, servicesData] = await Promise.all([
                Pharmacy.get(pharmacyId),
                Medicine.list(),
                Service.list(),
            ]);
            setPharmacy(pharmacyData);
            setAllMedicines(medicinesData);
            setAllServices(servicesData);
        } catch (error) {
            console.error("Error loading pharmacy details:", error);
        }
        setLoading(false);
    }, [pharmacyId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handlePharmacyUpdate = async (formData) => {
        if (!pharmacy) return;
        try {
            await Pharmacy.update(pharmacy.id, formData);
            loadData(); // Recargar datos
        } catch (error) {
            console.error("Error updating pharmacy:", error);
        }
    };

    if (loading) {
        return <div className="p-6">Cargando datos de la farmacia...</div>;
    }

    if (!pharmacy) {
        return <div className="p-6">No se encontró la farmacia.</div>;
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
            {/* Header */}
            <div className="bg-white border-b border-gray-200 px-6 py-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link to={createPageUrl("GerenciaFarmacias")}>
                            <Button variant="outline" size="icon">
                                <ArrowLeft className="w-4 h-4" />
                            </Button>
                        </Link>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">{pharmacy.name}</h1>
                            <p className="text-gray-500">Gestión detallada de la farmacia</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="p-6 space-y-8">
                {/* Pharmacy Info Form */}
                <Card>
                    <CardHeader>
                        <CardTitle>Información General</CardTitle>
                    </CardHeader>
                    <CardContent>
                         <PharmacyForm
                            pharmacy={pharmacy}
                            onSubmit={handlePharmacyUpdate}
                            onCancel={() => {}} // No cancel button needed here
                        />
                    </CardContent>
                </Card>

                {/* Stock Manager */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Pill className="w-5 h-5 text-blue-600" />
                            Gestión de Stock
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <StockManager 
                            pharmacyId={pharmacy.id}
                            allMedicines={allMedicines} 
                        />
                    </CardContent>
                </Card>

                {/* Service Manager */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                           <Stethoscope className="w-5 h-5 text-pink-600" />
                            Servicios Adicionales
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ServiceManager
                            pharmacyId={pharmacy.id}
                            allServices={allServices}
                        />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}