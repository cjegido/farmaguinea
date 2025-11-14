import { useState, useEffect, useCallback } from 'react';
import { PharmacyService } from '@/entities/PharmacyService';
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { motion } from "framer-motion";

export default function ServiceManager({ pharmacyId, allServices }) {
    const [pharmacyServices, setPharmacyServices] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadPharmacyServices = useCallback(async () => {
        setLoading(true);
        try {
            const data = await PharmacyService.filter({ pharmacy_id: pharmacyId });
            setPharmacyServices(data);
        } catch (error) {
            console.error("Error loading pharmacy services:", error);
        }
        setLoading(false);
    }, [pharmacyId]);

    useEffect(() => {
        loadPharmacyServices();
    }, [loadPharmacyServices]);

    const handleServiceToggle = async (service, isChecked) => {
        const existingService = pharmacyServices.find(ps => ps.service_id === service.id);

        try {
            if (isChecked) {
                if (!existingService) {
                    await PharmacyService.create({
                        pharmacy_id: pharmacyId,
                        service_id: service.id,
                        is_available: true
                    });
                } else if (!existingService.is_available) {
                    await PharmacyService.update(existingService.id, { is_available: true });
                }
            } else {
                if (existingService && existingService.is_available) {
                     await PharmacyService.update(existingService.id, { is_available: false });
                }
            }
            loadPharmacyServices(); // Recargar para reflejar el cambio
        } catch (error) {
            console.error("Error toggling service:", error);
        }
    };
    
    if (loading) return <p>Cargando servicios...</p>;

    return (
        <div className="space-y-4">
            {allServices.map((service, index) => {
                const pharmacyService = pharmacyServices.find(ps => ps.service_id === service.id);
                const isAvailable = pharmacyService ? pharmacyService.is_available : false;

                return (
                    <motion.div
                        key={service.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="flex items-center justify-between p-4 border rounded-lg"
                    >
                        <div>
                            <Label htmlFor={`service-${service.id}`} className="font-semibold">{service.name}</Label>
                            <p className="text-sm text-gray-500">{service.price.toLocaleString('es-ES')} XAF</p>
                        </div>
                        <Switch
                            id={`service-${service.id}`}
                            checked={isAvailable}
                            onCheckedChange={(isChecked) => handleServiceToggle(service, isChecked)}
                        />
                    </motion.div>
                );
            })}
        </div>
    );
}