import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Pharmacy } from "@/entities/Pharmacy";
import { autoLinkPharmacy } from "@/functions/autoLinkPharmacy";
import { StockItem } from "@/entities/StockItem";
import { Medicine } from "@/entities/Medicine";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Store, Shield, QrCode, Package, Save, CheckCircle,
  Upload, Plus, Pencil, Trash2, AlertTriangle,
  Download, Share2, Copy
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import VerificationProgress from "../components/pharmacy/VerificationProgress";

// ---- StockForm subcomponent ----
const StockForm = ({ stockItem, onSubmit, onCancel, medicines }) => {
  const [formData, setFormData] = useState({
    medicine_id: stockItem?.medicine_id || "",
    price: stockItem?.price || 0,
    quantity: stockItem?.quantity || 0
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ ...formData, price: parseFloat(formData.price), quantity: parseInt(formData.quantity) });
  };

  return (
    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
      <form onSubmit={handleSubmit}>
        <Card className="mb-4">
          <CardHeader><CardTitle>{stockItem ? "Editar Stock" : "Añadir Stock"}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Medicamento</Label>
              <Select value={formData.medicine_id} onValueChange={(v) => setFormData({ ...formData, medicine_id: v })} disabled={!!stockItem}>
                <SelectTrigger><SelectValue placeholder="Seleccionar medicamento" /></SelectTrigger>
                <SelectContent>
                  {medicines.map(med => <SelectItem key={med.id} value={med.id}>{med.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Precio (XAF)</Label>
                <Input type="number" value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label>Cantidad</Label>
                <Input type="number" value={formData.quantity} onChange={(e) => setFormData({ ...formData, quantity: e.target.value })} required />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700">Guardar</Button>
              <Button type="button" onClick={onCancel} variant="outline" className="flex-1">Cancelar</Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </motion.div>
  );
};

// ---- Main page ----
const TABS = [
  { id: "perfil", label: "Perfil", icon: Store },
  { id: "stock", label: "Stock", icon: Package },
  { id: "qr", label: "QR", icon: QrCode }
];

export default function MiFarmaciaPage() {
  const [activeTab, setActiveTab] = useState("perfil");
  const [user, setUser] = useState(null);
  const [pharmacy, setPharmacy] = useState(null);
  const [loading, setLoading] = useState(true);

  // Perfil state
  const [isEditing, setIsEditing] = useState(false);
  const [uploadingPermit, setUploadingPermit] = useState(false);
  const [formData, setFormData] = useState({
    name: "", address: "", city: "", phone: "", email: "",
    description: "", opening_hours: "", latitude: "", longitude: "",
    is_open: false, is_24h: false, health_permit_url: ""
  });

  // Stock state
  const [stockItems, setStockItems] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [showStockForm, setShowStockForm] = useState(false);
  const [editingStock, setEditingStock] = useState(null);

  // QR state
  const [copied, setCopied] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      let currentUser = await base44.auth.me();

      // Si no tiene pharmacy_id, intentar vinculación automática
      if (!currentUser.pharmacy_id) {
        const linkResult = await autoLinkPharmacy({});
        if (linkResult.data?.pharmacy_id) {
          currentUser = await base44.auth.me(); // Recargar usuario con pharmacy_id actualizado
        }
      }

      setUser(currentUser);
      if (currentUser.pharmacy_id) {
        let pharmacyData = await Pharmacy.get(currentUser.pharmacy_id);
        // Generate QR if missing
        if (!pharmacyData.qr_code) {
          const qrCode = `FG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          await Pharmacy.update(currentUser.pharmacy_id, { qr_code: qrCode });
          pharmacyData = await Pharmacy.get(currentUser.pharmacy_id);
        }
        setPharmacy(pharmacyData);
        setFormData({
          name: pharmacyData.name || "", address: pharmacyData.address || "",
          city: pharmacyData.city || "", phone: pharmacyData.phone || "",
          email: pharmacyData.email || "", description: pharmacyData.description || "",
          opening_hours: pharmacyData.opening_hours || "",
          latitude: pharmacyData.latitude || "", longitude: pharmacyData.longitude || "",
          is_open: pharmacyData.is_open || false, is_24h: pharmacyData.is_24h || false,
          health_permit_url: pharmacyData.health_permit_url || ""
        });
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

  // --- Perfil handlers ---
  const handleSave = async () => {
    const updateData = { ...formData, latitude: parseFloat(formData.latitude) || 0, longitude: parseFloat(formData.longitude) || 0 };
    const isFullyComplete = !!(updateData.name && updateData.city && pharmacy?.phone_verified && pharmacy?.email_verified && updateData.health_permit_url);
    if (isFullyComplete) updateData.verified = true;
    await Pharmacy.update(pharmacy.id, updateData);
    await loadData();
    setIsEditing(false);
    alert("Perfil actualizado correctamente");
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingPermit(true);
    const result = await base44.integrations.Core.UploadFile({ file });
    setFormData({ ...formData, health_permit_url: result.file_url });
    setUploadingPermit(false);
  };

  const handleVerifyPhone = async () => {
    if (!formData.phone) { alert("Ingresa un número primero"); return; }
    if (confirm(`¿Confirmas que este número es correcto?\n${formData.phone}`)) {
      await Pharmacy.update(pharmacy.id, { phone_verified: true });
      await loadData();
    }
  };

  const handleVerifyEmail = async () => {
    if (!formData.email) { alert("Ingresa un correo primero"); return; }
    if (confirm(`¿Confirmas que este correo es correcto?\n${formData.email}`)) {
      await Pharmacy.update(pharmacy.id, { email_verified: true });
      await loadData();
    }
  };

  // --- Stock handlers ---
  const handleStockSubmit = async (data) => {
    if (editingStock) {
      await StockItem.update(editingStock.id, data);
    } else {
      await StockItem.create({ ...data, pharmacy_id: user.pharmacy_id });
    }
    setShowStockForm(false);
    setEditingStock(null);
    await loadData();
  };

  const handleDeleteStock = async (id) => {
    if (window.confirm("¿Eliminar este item del stock?")) {
      await StockItem.delete(id);
      await loadData();
    }
  };

  const getMedicineName = (id) => medicines.find(m => m.id === id)?.name || "Desconocido";

  // --- QR handlers ---
  const publicUrl = pharmacy?.qr_code
    ? `${window.location.origin}${createPageUrl("FarmaciaPublica")}?code=${pharmacy.qr_code}`
    : "";
  const qrApiUrl = pharmacy?.qr_code
    ? `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(publicUrl)}`
    : "";

  const handleCopyLink = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQR = () => {
    const link = document.createElement('a');
    link.href = qrApiUrl;
    link.download = `farmaguinea-qr-${pharmacy.qr_code}.png`;
    link.click();
  };

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({ title: `${pharmacy.name} - Farmaguinea`, text: `Visita el perfil de ${pharmacy.name} en Farmaguinea`, url: publicUrl });
    } else {
      handleCopyLink();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  if (!user?.pharmacy_id) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <Store className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">No hay farmacia asociada</h2>
            <p className="text-gray-600 mb-4">Tu cuenta no está vinculada a ninguna farmacia. Contacta con un administrador.</p>
            <Button asChild><Link to={createPageUrl("Perfil")}>Volver a Mi Perfil</Link></Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 py-4 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Store className="w-6 h-6 text-emerald-600" />
            <div>
              <h1 className="text-lg font-bold text-gray-900">{pharmacy?.name || "Mi Farmacia"}</h1>
              <p className="text-xs text-gray-500">{pharmacy?.city || "Sin ciudad"}</p>
            </div>
          </div>
          {pharmacy?.verified && (
            <Badge className="bg-blue-100 text-blue-700 border-blue-200">
              <Shield className="w-3 h-3 mr-1" />Verificada
            </Badge>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-4xl mx-auto flex">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium border-b-2 transition-colors ${
                  isActive ? "border-emerald-500 text-emerald-600" : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-6">

        {/* ---- PERFIL TAB ---- */}
        {activeTab === "perfil" && (
          <div className="space-y-6">
            <VerificationProgress pharmacy={pharmacy} />
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Información de la Farmacia</span>
                  {!isEditing && <Button size="sm" onClick={() => setIsEditing(true)}>Editar</Button>}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Nombre</Label>
                    <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} disabled={!isEditing} />
                  </div>
                  <div className="space-y-2">
                    <Label>Ciudad</Label>
                    <Input value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} disabled={!isEditing} placeholder="Malabo, Bata..." />
                  </div>
                  <div className="space-y-2">
                    <Label>Teléfono</Label>
                    <div className="flex gap-2">
                      <Input value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} disabled={!isEditing} />
                      {pharmacy?.phone_verified
                        ? <Badge className="bg-green-100 text-green-700 flex items-center gap-1 px-3"><CheckCircle className="w-3 h-3" />Verificado</Badge>
                        : <Button size="sm" variant="outline" onClick={handleVerifyPhone} disabled={!formData.phone}>Verificar</Button>}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Correo</Label>
                    <div className="flex gap-2">
                      <Input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} disabled={!isEditing} />
                      {pharmacy?.email_verified
                        ? <Badge className="bg-green-100 text-green-700 flex items-center gap-1 px-3"><CheckCircle className="w-3 h-3" />Verificado</Badge>
                        : <Button size="sm" variant="outline" onClick={handleVerifyEmail} disabled={!formData.email}>Verificar</Button>}
                    </div>
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>Dirección</Label>
                    <Input value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} disabled={!isEditing} />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>Descripción</Label>
                    <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} disabled={!isEditing} rows={3} />
                  </div>
                  <div className="space-y-2">
                    <Label>Horario</Label>
                    <Input value={formData.opening_hours} onChange={(e) => setFormData({ ...formData, opening_hours: e.target.value })} disabled={!isEditing} placeholder="Lun-Vie 8:00-20:00" />
                  </div>
                  <div className="space-y-2">
                    <Label>Estado</Label>
                    <div className="flex items-center gap-4 pt-2">
                      <div className="flex items-center gap-2">
                        <Switch checked={formData.is_open} onCheckedChange={(v) => setFormData({ ...formData, is_open: v })} disabled={!isEditing} />
                        <Label>Abierta</Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch checked={formData.is_24h} onCheckedChange={(v) => setFormData({ ...formData, is_24h: v })} disabled={!isEditing} />
                        <Label>Guardia 24h</Label>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Latitud</Label>
                    <Input type="number" step="any" value={formData.latitude} onChange={(e) => setFormData({ ...formData, latitude: e.target.value })} disabled={!isEditing} />
                  </div>
                  <div className="space-y-2">
                    <Label>Longitud</Label>
                    <Input type="number" step="any" value={formData.longitude} onChange={(e) => setFormData({ ...formData, longitude: e.target.value })} disabled={!isEditing} />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>Permiso del Ministerio de Sanidad</Label>
                    {pharmacy?.health_permit_url ? (
                      <div className="flex items-center gap-2">
                        <Badge className="bg-green-100 text-green-700 flex items-center gap-1"><CheckCircle className="w-3 h-3" />Subido</Badge>
                        <a href={pharmacy.health_permit_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-sm">Ver documento</a>
                        {isEditing && (
                          <Button size="sm" variant="outline" onClick={() => document.getElementById('permit-upload').click()} disabled={uploadingPermit}>
                            <Upload className="w-4 h-4 mr-1" />{uploadingPermit ? "Subiendo..." : "Cambiar"}
                          </Button>
                        )}
                      </div>
                    ) : (
                      <Button variant="outline" onClick={() => document.getElementById('permit-upload').click()} disabled={!isEditing || uploadingPermit} className="w-full">
                        <Upload className="w-4 h-4 mr-2" />{uploadingPermit ? "Subiendo..." : "Subir Permiso Sanitario"}
                      </Button>
                    )}
                    <input id="permit-upload" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileUpload} className="hidden" />
                    <p className="text-xs text-gray-500">Formatos: PDF, JPG, PNG</p>
                  </div>
                </div>
                {isEditing && (
                  <div className="flex gap-2 pt-4">
                    <Button onClick={handleSave} className="flex-1 bg-emerald-600 hover:bg-emerald-700"><Save className="w-4 h-4 mr-2" />Guardar</Button>
                    <Button onClick={() => setIsEditing(false)} variant="outline" className="flex-1">Cancelar</Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* ---- STOCK TAB ---- */}
        {activeTab === "stock" && (
          <div>
            <div className="flex justify-end mb-4">
              <Button onClick={() => { setEditingStock(null); setShowStockForm(true); }} className="bg-emerald-600 hover:bg-emerald-700">
                <Plus className="w-4 h-4 mr-2" />Añadir
              </Button>
            </div>
            <AnimatePresence>
              {showStockForm && (
                <StockForm
                  stockItem={editingStock}
                  onSubmit={handleStockSubmit}
                  onCancel={() => { setShowStockForm(false); setEditingStock(null); }}
                  medicines={medicines}
                />
              )}
            </AnimatePresence>
            {stockItems.length === 0 ? (
              <Card>
                <CardContent className="text-center py-12">
                  <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 font-medium mb-2">No hay stock registrado</p>
                  <p className="text-sm text-gray-400 mb-4">Añade medicamentos a tu inventario</p>
                  <Button onClick={() => setShowStockForm(true)}>Añadir primer medicamento</Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3">
                {stockItems.map((item) => (
                  <motion.div key={item.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                    <Card>
                      <CardContent className="p-4 flex justify-between items-center">
                        <div>
                          <h3 className="font-semibold text-gray-900">{getMedicineName(item.medicine_id)}</h3>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge className="bg-emerald-100 text-emerald-700">{item.price.toLocaleString('es-ES')} XAF</Badge>
                            <Badge className={item.quantity < 10 ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"}>{item.quantity} uds</Badge>
                            {item.quantity < 10 && <Badge variant="destructive" className="text-xs"><AlertTriangle className="w-3 h-3 mr-1" />Stock bajo</Badge>}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button size="icon" variant="outline" onClick={() => { setEditingStock(item); setShowStockForm(true); }}><Pencil className="w-4 h-4" /></Button>
                          <Button size="icon" variant="destructive" onClick={() => handleDeleteStock(item.id)}><Trash2 className="w-4 h-4" /></Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ---- QR TAB ---- */}
        {activeTab === "qr" && (
          <div className="max-w-lg mx-auto space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{pharmacy.name}</span>
                  {pharmacy.verified && <Badge className="bg-blue-100 text-blue-700 border-blue-200"><Shield className="w-3 h-3 mr-1" />Verificada</Badge>}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-white p-6 rounded-lg border-2 border-dashed border-gray-300 text-center">
                  {qrApiUrl && <img src={qrApiUrl} alt="Código QR" className="mx-auto mb-4 w-64 h-64" />}
                  <p className="text-sm text-gray-600 mb-2">Escanea para ver el perfil público</p>
                  <p className="text-xs text-gray-500 font-mono bg-gray-50 p-2 rounded">{pharmacy.qr_code}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Enlace Público</CardTitle></CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <input type="text" value={publicUrl} readOnly className="flex-1 px-3 py-2 border rounded-lg bg-gray-50 text-sm" />
                  <Button onClick={handleCopyLink} variant="outline">
                    {copied ? <CheckCircle className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-2 gap-3">
              <Button onClick={handleDownloadQR} className="bg-emerald-600 hover:bg-emerald-700"><Download className="w-4 h-4 mr-2" />Descargar QR</Button>
              <Button onClick={handleShare} variant="outline"><Share2 className="w-4 h-4 mr-2" />Compartir</Button>
            </div>

            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-4">
                <h3 className="font-semibold text-blue-900 mb-1 flex items-center gap-2"><Shield className="w-4 h-4" />Sello Verificada</h3>
                <p className="text-sm text-blue-700">Este QR certifica que tu farmacia está registrada en Farmaguinea.</p>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}