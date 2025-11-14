import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { motion } from "framer-motion";
import { Check, X } from "lucide-react";

export default function PharmacyForm({ pharmacy, onSubmit, onCancel }) {
    const [formData, setFormData] = useState({
        name: "",
        address: "",
        phone: "",
        latitude: "",
        longitude: "",
        opening_hours: "",
        is_open: false,
        is_24h: false
    });

    useEffect(() => {
        if (pharmacy) {
            setFormData({
                name: pharmacy.name || "",
                address: pharmacy.address || "",
                phone: pharmacy.phone || "",
                latitude: pharmacy.latitude || "",
                longitude: pharmacy.longitude || "",
                opening_hours: pharmacy.opening_hours || "",
                is_open: pharmacy.is_open || false,
                is_24h: pharmacy.is_24h || false,
            });
        }
    }, [pharmacy]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };
    
    const handleSwitchChange = (name, checked) => {
        setFormData(prev => ({ ...prev, [name]: checked }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSubmit({
            ...formData,
            latitude: parseFloat(formData.latitude) || 0,
            longitude: parseFloat(formData.longitude) || 0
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
                        <CardTitle>{pharmacy ? "Editar Farmacia" : "Nueva Farmacia"}</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="name">Nombre</Label>
                            <Input id="name" name="name" value={formData.name} onChange={handleChange} required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="address">Dirección</Label>
                            <Input id="address" name="address" value={formData.address} onChange={handleChange} required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="phone">Teléfono</Label>
                            <Input id="phone" name="phone" value={formData.phone} onChange={handleChange} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="opening_hours">Horario</Label>
                            <Input id="opening_hours" name="opening_hours" value={formData.opening_hours} onChange={handleChange} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="latitude">Latitud</Label>
                            <Input id="latitude" name="latitude" type="number" step="any" value={formData.latitude} onChange={handleChange} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="longitude">Longitud</Label>
                            <Input id="longitude" name="longitude" type="number" step="any" value={formData.longitude} onChange={handleChange} />
                        </div>
                        <div className="flex items-center space-x-2">
                            <Switch id="is_open" checked={formData.is_open} onCheckedChange={(checked) => handleSwitchChange("is_open", checked)} />
                            <Label htmlFor="is_open">Abierta ahora</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Switch id="is_24h" checked={formData.is_24h} onCheckedChange={(checked) => handleSwitchChange("is_24h", checked)} />
                            <Label htmlFor="is_24h">De guardia (24h)</Label>
                        </div>
                    </CardContent>
                    <CardFooter className="flex justify-end gap-3">
                        <Button type="button" variant="outline" onClick={onCancel}>
                            <X className="w-4 h-4 mr-2" />
                            Cancelar
                        </Button>
                        <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">
                            <Check className="w-4 h-4 mr-2" />
                            Guardar
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </motion.div>
    );
}