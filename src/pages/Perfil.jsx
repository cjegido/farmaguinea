import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, Mail, Phone, Bell, ShoppingCart, History, Save, LogOut, Trash2, Store, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function PerfilPage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    full_name: "",
    phone: ""
  });
  const [savedCestas, setSavedCestas] = useState([]);
  const [preferences, setPreferences] = useState({
    notificaciones_precio: true,
    notificaciones_stock: true,
    notificaciones_promociones: false
  });

  useEffect(() => {
    loadUserData();
    loadSavedCestas();
  }, []);

  const loadUserData = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      setFormData({
        full_name: currentUser.full_name || "",
        phone: currentUser.phone || ""
      });
      setPreferences({
        notificaciones_precio: currentUser.notificaciones_precio ?? true,
        notificaciones_stock: currentUser.notificaciones_stock ?? true,
        notificaciones_promociones: currentUser.notificaciones_promociones ?? false
      });
    } catch (error) {
      console.error("Error loading user data:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadSavedCestas = () => {
    const historial = localStorage.getItem('farmaguinea_historial');
    if (historial) {
      try {
        setSavedCestas(JSON.parse(historial));
      } catch (e) {
        setSavedCestas([]);
      }
    }
  };

  const handleSaveProfile = async () => {
    try {
      await base44.auth.updateMe({
        full_name: formData.full_name,
        phone: formData.phone,
        ...preferences
      });
      await loadUserData();
      setIsEditing(false);
    } catch (error) {
      console.error("Error updating profile:", error);
      alert("Error al actualizar el perfil");
    }
  };

  const handleSavePreferences = async () => {
    try {
      await base44.auth.updateMe(preferences);
      alert("Preferencias guardadas correctamente");
    } catch (error) {
      console.error("Error saving preferences:", error);
      alert("Error al guardar preferencias");
    }
  };

  const handleSaveCesta = () => {
    const currentCesta = localStorage.getItem('farmaguinea_recipe');
    if (currentCesta) {
      try {
        const cesta = JSON.parse(currentCesta);
        if (cesta.length > 0) {
          const newHistorial = [
            {
              id: Date.now(),
              fecha: new Date().toISOString(),
              medicamentos: cesta,
              total: cesta.length
            },
            ...savedCestas
          ].slice(0, 10); // Guardar solo las últimas 10
          
          localStorage.setItem('farmaguinea_historial', JSON.stringify(newHistorial));
          setSavedCestas(newHistorial);
          alert("Cesta guardada en tu historial");
        }
      } catch (e) {
        console.error("Error saving cesta:", e);
      }
    }
  };

  const handleDeleteCesta = (id) => {
    const newHistorial = savedCestas.filter(c => c.id !== id);
    localStorage.setItem('farmaguinea_historial', JSON.stringify(newHistorial));
    setSavedCestas(newHistorial);
  };

  const handleRestoreCesta = (cesta) => {
    localStorage.setItem('farmaguinea_recipe', JSON.stringify(cesta.medicamentos));
    window.dispatchEvent(new Event('recipe-updated'));
    alert("Cesta restaurada. Ve a la sección de Buscar para consultarla.");
  };

  const handleLogout = async () => {
    if (window.confirm("¿Seguro que quieres cerrar sesión?")) {
      await base44.auth.logout();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white overflow-x-hidden">
      <div className="px-3 py-4 max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-20 h-20 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-full mx-auto mb-4 flex items-center justify-center shadow-lg"
          >
            <User className="w-10 h-10 text-white" />
          </motion.div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Mi Perfil</h1>
          <p className="text-sm text-gray-600">{user?.email}</p>
          <Badge variant="secondary" className="mt-2">
            {user?.role === 'admin' ? 'Administrador' : 'Usuario'}
          </Badge>
        </div>

        {/* Acceso rápido a Mi Farmacia si es gestor */}
        {user?.pharmacy_id && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
            <Card className="bg-gradient-to-r from-orange-50 to-orange-100 border-orange-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center">
                      <Store className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">Gestor de Farmacia</p>
                      <p className="text-xs text-gray-600">Administra tu farmacia</p>
                    </div>
                  </div>
                  <Button asChild size="sm" className="bg-orange-500 hover:bg-orange-600">
                    <Link to={createPageUrl("MiFarmacia")}>
                      Ir a Mi Farmacia
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Tabs */}
        <Tabs defaultValue="personal" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="personal">Personal</TabsTrigger>
            <TabsTrigger value="historial">Historial</TabsTrigger>
            <TabsTrigger value="notificaciones">Notificaciones</TabsTrigger>
          </TabsList>

          {/* Tab: Información Personal */}
          <TabsContent value="personal">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Información Personal</span>
                  {!isEditing && (
                    <Button size="sm" variant="outline" onClick={() => setIsEditing(true)}>
                      Editar
                    </Button>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="full_name">Nombre Completo</Label>
                  <Input
                    id="full_name"
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    disabled={!isEditing}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    value={user?.email || ""}
                    disabled
                    className="bg-gray-100"
                  />
                  <p className="text-xs text-gray-500">El email no puede ser modificado</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Teléfono</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    disabled={!isEditing}
                    placeholder="+240..."
                  />
                </div>

                {isEditing && (
                  <div className="flex gap-2 pt-4">
                    <Button onClick={handleSaveProfile} className="flex-1 bg-emerald-600 hover:bg-emerald-700">
                      <Save className="w-4 h-4 mr-2" />
                      Guardar Cambios
                    </Button>
                    <Button onClick={() => setIsEditing(false)} variant="outline" className="flex-1">
                      Cancelar
                    </Button>
                  </div>
                )}

                <div className="pt-6 border-t mt-6">
                  <Button onClick={handleLogout} variant="destructive" className="w-full">
                    <LogOut className="w-4 h-4 mr-2" />
                    Cerrar Sesión
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab: Historial de Cestas */}
          <TabsContent value="historial">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Cestas Guardadas</span>
                  <Button size="sm" onClick={handleSaveCesta}>
                    <ShoppingCart className="w-4 h-4 mr-2" />
                    Guardar Cesta Actual
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {savedCestas.length === 0 ? (
                  <div className="text-center py-8">
                    <History className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No tienes cestas guardadas</p>
                    <p className="text-sm text-gray-400">Añade medicamentos y guarda tu cesta para verla aquí</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <AnimatePresence>
                      {savedCestas.map((cesta) => (
                        <motion.div
                          key={cesta.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                        >
                          <Card className="border">
                            <CardContent className="p-4">
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <p className="font-medium text-gray-900">
                                    {new Date(cesta.fecha).toLocaleDateString('es-ES', {
                                      day: 'numeric',
                                      month: 'long',
                                      year: 'numeric'
                                    })}
                                  </p>
                                  <p className="text-sm text-gray-500">
                                    {cesta.total} medicamento{cesta.total !== 1 ? 's' : ''}
                                  </p>
                                </div>
                                <Badge variant="secondary">{cesta.total}</Badge>
                              </div>
                              <div className="space-y-1 mb-3">
                                {cesta.medicamentos.slice(0, 3).map((med, idx) => (
                                  <p key={idx} className="text-xs text-gray-600">
                                    • {med.medicine_name} (x{med.quantity})
                                  </p>
                                ))}
                                {cesta.medicamentos.length > 3 && (
                                  <p className="text-xs text-gray-400">
                                    ... y {cesta.medicamentos.length - 3} más
                                  </p>
                                )}
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  onClick={() => handleRestoreCesta(cesta)}
                                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                                >
                                  Restaurar
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => handleDeleteCesta(cesta.id)}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab: Notificaciones */}
          <TabsContent value="notificaciones">
            <Card>
              <CardHeader>
                <CardTitle>Preferencias de Notificación</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between py-3 border-b">
                  <div className="flex items-start gap-3">
                    <Bell className="w-5 h-5 text-emerald-600 mt-1" />
                    <div>
                      <p className="font-medium text-gray-900">Cambios de Precio</p>
                      <p className="text-sm text-gray-500">
                        Te avisaremos cuando cambien los precios de tus medicamentos favoritos
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={preferences.notificaciones_precio}
                    onCheckedChange={(checked) =>
                      setPreferences({ ...preferences, notificaciones_precio: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between py-3 border-b">
                  <div className="flex items-start gap-3">
                    <ShoppingCart className="w-5 h-5 text-blue-600 mt-1" />
                    <div>
                      <p className="font-medium text-gray-900">Disponibilidad de Stock</p>
                      <p className="text-sm text-gray-500">
                        Recibe alertas cuando medicamentos agotados vuelvan a estar disponibles
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={preferences.notificaciones_stock}
                    onCheckedChange={(checked) =>
                      setPreferences({ ...preferences, notificaciones_stock: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between py-3">
                  <div className="flex items-start gap-3">
                    <Mail className="w-5 h-5 text-purple-600 mt-1" />
                    <div>
                      <p className="font-medium text-gray-900">Promociones y Novedades</p>
                      <p className="text-sm text-gray-500">
                        Mantente informado sobre ofertas especiales y nuevas farmacias
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={preferences.notificaciones_promociones}
                    onCheckedChange={(checked) =>
                      setPreferences({ ...preferences, notificaciones_promociones: checked })
                    }
                  />
                </div>

                <Button onClick={handleSavePreferences} className="w-full mt-4 bg-emerald-600 hover:bg-emerald-700">
                  <Save className="w-4 h-4 mr-2" />
                  Guardar Preferencias
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}