import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Pharmacy } from "@/entities/Pharmacy";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Store, MapPin, Phone, Clock, Shield, QrCode, Package, Save, CheckCircle } from "lucide-react";
import { motion } from "framer-motion";

export default function MiFarmaciaPage() {
  const [user, setUser] = useState(null);
  const [pharmacy, setPharmacy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    address: "",
    phone: "",
    description: "",
    opening_hours: "",
    latitude: "",
    longitude: "",
    is_open: false,
    is_24h: false
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      
      if (currentUser.pharmacy_id) {
        const pharmacyData = await Pharmacy.get(currentUser.pharmacy_id);
        setPharmacy(pharmacyData);
        setFormData({
          name: pharmacyData.name || "",
          address: pharmacyData.address || "",
          phone: pharmacyData.phone || "",
          description: pharmacyData.description || "",
          opening_hours: pharmacyData.opening_hours || "",
          latitude: pharmacyData.latitude || "",
          longitude: pharmacyData.longitude || "",
          is_open: pharmacyData.is_open || false,
          is_24h: pharmacyData.is_24h || false
        });
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      await Pharmacy.update(pharmacy.id, {
        ...formData,
        latitude: parseFloat(formData.latitude) || 0,
        longitude: parseFloat(formData.longitude) || 0
      });
      await loadData();
      setIsEditing(false);
      alert("Perfil actualizado correctamente");
    } catch (error) {
      console.error("Error updating pharmacy:", error);
      alert("Error al actualizar el perfil");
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
            <Store className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">No hay farmacia asociada</h2>
            <p className="text-gray-600 mb-4">
              Tu cuenta no está vinculada a ninguna farmacia. Contacta con un administrador para ser vinculado.
            </p>
            <Button asChild>
              <Link to={createPageUrl("Perfil")}>Volver a Mi Perfil</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      <div className="px-4 py-6 max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Store className="w-7 h-7 text-emerald-600" />
                Mi Farmacia
              </h1>
              <p className="text-gray-600">Gestiona el perfil de tu farmacia</p>
            </div>
            {pharmacy?.verified && (
              <Badge className="bg-blue-100 text-blue-700 border-blue-200 px-3 py-1">
                <Shield className="w-4 h-4 mr-1" />
                Verificada
              </Badge>
            )}
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-3">
            <Button asChild variant="outline" className="h-auto py-3">
              <Link to={createPageUrl("MiFarmaciaStock")}>
                <Package className="w-5 h-5 mr-2" />
                Gestionar Stock
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-auto py-3">
              <Link to={createPageUrl("MiFarmaciaQR")}>
                <QrCode className="w-5 h-5 mr-2" />
                Mi Código QR
              </Link>
            </Button>
          </div>
        </div>

        {/* Profile Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Información de la Farmacia</span>
              {!isEditing && (
                <Button size="sm" onClick={() => setIsEditing(true)}>
                  Editar
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  disabled={!isEditing}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Teléfono</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  disabled={!isEditing}
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="address">Dirección</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  disabled={!isEditing}
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="description">Descripción</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  disabled={!isEditing}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="opening_hours">Horario</Label>
                <Input
                  id="opening_hours"
                  value={formData.opening_hours}
                  onChange={(e) => setFormData({ ...formData, opening_hours: e.target.value })}
                  disabled={!isEditing}
                  placeholder="Ej: Lun-Vie 8:00-20:00"
                />
              </div>

              <div className="space-y-2">
                <Label>Estado</Label>
                <div className="flex items-center gap-4 pt-2">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={formData.is_open}
                      onCheckedChange={(checked) => setFormData({ ...formData, is_open: checked })}
                      disabled={!isEditing}
                    />
                    <Label>Abierta ahora</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={formData.is_24h}
                      onCheckedChange={(checked) => setFormData({ ...formData, is_24h: checked })}
                      disabled={!isEditing}
                    />
                    <Label>De guardia</Label>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="latitude">Latitud</Label>
                <Input
                  id="latitude"
                  type="number"
                  step="any"
                  value={formData.latitude}
                  onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                  disabled={!isEditing}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="longitude">Longitud</Label>
                <Input
                  id="longitude"
                  type="number"
                  step="any"
                  value={formData.longitude}
                  onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                  disabled={!isEditing}
                />
              </div>
            </div>

            {isEditing && (
              <div className="flex gap-2 pt-4">
                <Button onClick={handleSave} className="flex-1 bg-emerald-600 hover:bg-emerald-700">
                  <Save className="w-4 h-4 mr-2" />
                  Guardar Cambios
                </Button>
                <Button onClick={() => setIsEditing(false)} variant="outline" className="flex-1">
                  Cancelar
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}