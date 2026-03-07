import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import PharmacyForm from "../components/pharmacies/PharmacyForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
  Plus, Pencil, Trash2, ArrowLeft, MapPin, Clock, Phone,
  Search, Mail, User, Building2, Filter, CheckCircle,
  Star, Rocket, Loader2, Edit, X, Save, Trash, RotateCcw,
  Eye, EyeOff
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

export default function GerenciaFarmaciasPage() {
  // --- Farmacias ---
  const [pharmacies, setPharmacies] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingPharmacy, setEditingPharmacy] = useState(null);
  const [loadingPharmacies, setLoadingPharmacies] = useState(true);

  // --- Leads ---
  const [leads, setLeads] = useState([]);
  const [filteredLeads, setFilteredLeads] = useState([]);
  const [loadingLeads, setLoadingLeads] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [activatingLead, setActivatingLead] = useState(null);
  const [editingLead, setEditingLead] = useState(null);
  const [editLeadFormData, setEditLeadFormData] = useState({});
  const [showDeleted, setShowDeleted] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    loadPharmacies();
    loadLeads();
  }, []);

  useEffect(() => {
    filterLeads();
  }, [searchTerm, statusFilter, leads, showDeleted]);

  // ====== FARMACIAS ======
  const loadPharmacies = async () => {
    setLoadingPharmacies(true);
    const data = await base44.entities.Pharmacy.list("-created_date");
    setPharmacies(data);
    setLoadingPharmacies(false);
  };

  const handleEdit = (pharmacy) => {
    navigate(createPageUrl(`GerenciaFarmaciaDetalle?id=${pharmacy.id}`));
  };

  const handleDelete = async (id) => {
    if (window.confirm("¿Estás seguro de que quieres eliminar esta farmacia?")) {
      await base44.entities.Pharmacy.delete(id);
      loadPharmacies();
    }
  };

  const handleSubmit = async (formData) => {
    if (editingPharmacy) {
      await base44.entities.Pharmacy.update(editingPharmacy.id, formData);
    } else {
      await base44.entities.Pharmacy.create(formData);
    }
    setShowForm(false);
    setEditingPharmacy(null);
    loadPharmacies();
  };

  // ====== LEADS ======
  const loadLeads = async () => {
    setLoadingLeads(true);
    const data = await base44.entities.PharmacyLead.list("-created_date");
    setLeads(data);
    setLoadingLeads(false);
  };

  const filterLeads = () => {
    let filtered = leads.filter(l => showDeleted ? l.deleted === true : !l.deleted);
    if (searchTerm) {
      filtered = filtered.filter(l =>
        l.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.pharmacy_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.phone?.includes(searchTerm)
      );
    }
    if (statusFilter !== "todos") {
      filtered = filtered.filter(l => l.status === statusFilter);
    }
    setFilteredLeads(filtered);
  };

  const updateLeadStatus = async (leadId, newStatus) => {
    await base44.entities.PharmacyLead.update(leadId, { status: newStatus });
    loadLeads();
  };

  const startEditingLead = (lead) => {
    setEditingLead(lead.id);
    setEditLeadFormData({
      full_name: lead.full_name || "",
      pharmacy_name: lead.pharmacy_name || "",
      email: lead.email || "",
      phone: lead.phone || ""
    });
  };

  const saveLeadChanges = async () => {
    await base44.entities.PharmacyLead.update(editingLead, editLeadFormData);
    loadLeads();
    setEditingLead(null);
    setEditLeadFormData({});
  };

  const activatePharmacy = async (lead) => {
    setActivatingLead(lead.id);
    try {
      const { activatePharmacyAndInviteUser } = await import("@/functions/activatePharmacyAndInviteUser");
      const result = await activatePharmacyAndInviteUser({ leadId: lead.id });
      await loadLeads();
      await loadPharmacies();
      if (result.data?.alreadyActivated) {
        alert(`ℹ️ La farmacia "${lead.pharmacy_name}" ya estaba activada anteriormente.`);
      } else {
        alert(`✅ Farmacia "${lead.pharmacy_name}" activada.\n\nSe ha enviado un email de bienvenida a ${lead.email}${!result.data?.userAlreadyExists ? '\n\nTambién se ha enviado una invitación para crear su contraseña.' : ''}`);
      }
    } catch (error) {
      await loadLeads();
      await loadPharmacies();
      console.error("Error activating pharmacy:", error);
    } finally {
      setActivatingLead(null);
    }
  };

  const getStatusConfig = (status) => {
    const configs = {
      nuevo: { label: "Nuevo", color: "bg-blue-100 text-blue-700 border-blue-300", icon: Star },
      contactado: { label: "Contactado", color: "bg-yellow-100 text-yellow-700 border-yellow-300", icon: Clock },
      convertido: { label: "Convertido", color: "bg-green-100 text-green-700 border-green-300", icon: CheckCircle }
    };
    return configs[status] || configs.nuevo;
  };

  const activeLeads = leads.filter(l => !l.deleted);
  const leadStats = {
    total: activeLeads.length,
    nuevos: activeLeads.filter(l => l.status === 'nuevo').length,
    contactados: activeLeads.filter(l => l.status === 'contactado').length,
    convertidos: activeLeads.filter(l => l.status === 'convertido').length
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
              <p className="text-gray-500">Farmacias activas y leads interesados</p>
            </div>
          </div>
        </div>
      </div>

      <div className="p-6">
        <Tabs defaultValue="farmacias">
          <TabsList className="mb-6">
            <TabsTrigger value="farmacias" className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              Farmacias ({pharmacies.length})
            </TabsTrigger>
            <TabsTrigger value="leads" className="flex items-center gap-2">
              <Rocket className="w-4 h-4" />
              Leads ({leadStats.total})
              {leadStats.nuevos > 0 && (
                <Badge className="bg-blue-500 text-white text-xs ml-1 px-1.5 py-0">{leadStats.nuevos}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* ===== TAB FARMACIAS ===== */}
          <TabsContent value="farmacias">
            <div className="flex justify-end mb-4">
              <Button onClick={() => { setEditingPharmacy(null); setShowForm(true); }} className="bg-emerald-600 hover:bg-emerald-700">
                <Plus className="w-4 h-4 mr-2" />
                Añadir Farmacia
              </Button>
            </div>

            <AnimatePresence>
              {showForm && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  className="mb-6 overflow-hidden"
                >
                  <PharmacyForm
                    pharmacy={editingPharmacy}
                    onSubmit={handleSubmit}
                    onCancel={() => { setShowForm(false); setEditingPharmacy(null); }}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-emerald-600" />
                  Farmacias Registradas ({pharmacies.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingPharmacies ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="animate-pulse h-20 bg-gray-200 rounded-lg" />
                    ))}
                  </div>
                ) : pharmacies.length === 0 ? (
                  <div className="text-center py-12">
                    <MapPin className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 font-medium">No hay farmacias registradas</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pharmacies.map((pharmacy, index) => (
                      <motion.div
                        key={pharmacy.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-all"
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <h3 className="font-semibold text-lg text-gray-900">{pharmacy.name}</h3>
                                <Badge className={pharmacy.is_open ? "bg-emerald-100 text-emerald-700 border-emerald-200" : "bg-red-100 text-red-700 border-red-200"}>
                                  <Clock className="w-3 h-3 mr-1" />
                                  {pharmacy.is_open ? "Abierta" : "Cerrada"}
                                </Badge>
                              </div>
                            </div>
                            <div className="space-y-1 text-sm text-gray-600">
                              <div className="flex items-center gap-2"><MapPin className="w-4 h-4" />{pharmacy.address}</div>
                              {pharmacy.phone && <div className="flex items-center gap-2"><Phone className="w-4 h-4" />{pharmacy.phone}</div>}
                              {pharmacy.opening_hours && <div className="flex items-center gap-2"><Clock className="w-4 h-4" />{pharmacy.opening_hours}</div>}
                            </div>
                          </div>
                          <div className="flex gap-2 ml-4">
                            <Button variant="outline" size="icon" onClick={() => handleEdit(pharmacy)}>
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button variant="destructive" size="icon" onClick={() => handleDelete(pharmacy.id)}>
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
          </TabsContent>

          {/* ===== TAB LEADS ===== */}
          <TabsContent value="leads">
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <Card><CardContent className="p-4"><p className="text-gray-600 text-sm">Total</p><p className="text-3xl font-bold text-gray-900">{leadStats.total}</p></CardContent></Card>
              <Card className="border-blue-200 bg-blue-50"><CardContent className="p-4"><p className="text-blue-700 text-sm font-medium">Nuevos</p><p className="text-3xl font-bold text-blue-900">{leadStats.nuevos}</p></CardContent></Card>
              <Card className="border-yellow-200 bg-yellow-50"><CardContent className="p-4"><p className="text-yellow-700 text-sm font-medium">Contactados</p><p className="text-3xl font-bold text-yellow-900">{leadStats.contactados}</p></CardContent></Card>
              <Card className="border-green-200 bg-green-50"><CardContent className="p-4"><p className="text-green-700 text-sm font-medium">Convertidos</p><p className="text-3xl font-bold text-green-900">{leadStats.convertidos}</p></CardContent></Card>
            </div>

            {/* Filters */}
            <Card className="mb-6">
              <CardContent className="p-4">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input placeholder="Buscar por nombre, farmacia, email o teléfono..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-10" />
                  </div>
                  {!showDeleted && (
                    <div className="w-full md:w-48">
                      <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger><Filter className="w-4 h-4 mr-2" /><SelectValue placeholder="Estado" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="todos">Todos los estados</SelectItem>
                          <SelectItem value="nuevo">Nuevos</SelectItem>
                          <SelectItem value="contactado">Contactados</SelectItem>
                          <SelectItem value="convertido">Convertidos</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <Button onClick={() => setShowDeleted(!showDeleted)} variant="outline" size="sm" className={`whitespace-nowrap ${showDeleted ? 'border-red-300 text-red-600 bg-red-50' : 'text-gray-600'}`}>
                    {showDeleted ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
                    {showDeleted ? "Ver activos" : "Ver eliminados"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Leads list */}
            {loadingLeads ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto" />
                <p className="text-gray-600 mt-4">Cargando leads...</p>
              </div>
            ) : filteredLeads.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">No hay leads</h3>
                  <p className="text-gray-600">{searchTerm || statusFilter !== "todos" ? "No se encontraron resultados" : "Aún no hay farmacias interesadas registradas"}</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredLeads.map((lead, index) => {
                  const statusConfig = getStatusConfig(lead.status);
                  const StatusIcon = statusConfig.icon;
                  return (
                    <motion.div key={lead.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: index * 0.05 }}>
                      <Card className="hover:shadow-lg transition-shadow">
                        <CardContent className="p-6">
                          {editingLead === lead.id ? (
                            <div className="space-y-4">
                              <div className="flex items-center justify-between mb-2">
                                <h3 className="text-lg font-bold text-gray-900">Editar Información</h3>
                                <Button onClick={() => setEditingLead(null)} variant="ghost" size="icon"><X className="w-4 h-4" /></Button>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {[
                                  { label: "Nombre Completo", key: "full_name", placeholder: "Nombre del contacto" },
                                  { label: "Nombre de la Farmacia", key: "pharmacy_name", placeholder: "Nombre de la farmacia" },
                                  { label: "Correo Electrónico", key: "email", placeholder: "correo@ejemplo.com", type: "email" },
                                  { label: "Teléfono", key: "phone", placeholder: "+240 222 123 456" }
                                ].map(field => (
                                  <div key={field.key}>
                                    <label className="text-sm font-medium text-gray-700 mb-1 block">{field.label}</label>
                                    <Input type={field.type || "text"} value={editLeadFormData[field.key]} onChange={e => setEditLeadFormData({ ...editLeadFormData, [field.key]: e.target.value })} placeholder={field.placeholder} />
                                  </div>
                                ))}
                              </div>
                              <div className="flex gap-2 pt-2">
                                <Button onClick={saveLeadChanges} className="flex-1 bg-emerald-600 hover:bg-emerald-700"><Save className="w-4 h-4 mr-2" />Guardar</Button>
                                <Button onClick={() => setEditingLead(null)} variant="outline" className="flex-1">Cancelar</Button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                              <div className="flex-1 space-y-3">
                                <div className="flex items-start justify-between">
                                  <div>
                                    <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                      <Building2 className="w-5 h-5 text-emerald-600" />{lead.pharmacy_name}
                                    </h3>
                                    <p className="text-gray-600 flex items-center gap-2 mt-1"><User className="w-4 h-4" />{lead.full_name}</p>
                                  </div>
                                  <Badge className={`${statusConfig.color} border flex items-center gap-1`}>
                                    <StatusIcon className="w-3 h-3" />{statusConfig.label}
                                  </Badge>
                                </div>
                                <div className="space-y-1 text-sm">
                                  <a href={`mailto:${lead.email}`} className="flex items-center gap-2 text-gray-700 hover:text-emerald-600"><Mail className="w-4 h-4" />{lead.email}</a>
                                  {lead.phone && <a href={`tel:${lead.phone}`} className="flex items-center gap-2 text-gray-700 hover:text-emerald-600"><Phone className="w-4 h-4" />{lead.phone}</a>}
                                </div>
                                <p className="text-xs text-gray-500">Registrado: {new Date(lead.created_date).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                              </div>
                              <div className="flex md:flex-col gap-2">
                                {lead.status !== 'convertido' && (
                                  <Button onClick={() => startEditingLead(lead)} variant="outline" size="sm"><Edit className="w-4 h-4 mr-2" />Editar</Button>
                                )}
                                {lead.status === 'nuevo' && (
                                  <Button onClick={() => updateLeadStatus(lead.id, 'contactado')} variant="outline" size="sm" className="border-yellow-300 text-yellow-700 hover:bg-yellow-50">
                                    <Clock className="w-4 h-4 mr-2" />Contactado
                                  </Button>
                                )}
                                {lead.status === 'contactado' && (
                                  <>
                                    <Button onClick={() => activatePharmacy(lead)} disabled={activatingLead === lead.id} size="sm" className="bg-emerald-600 hover:bg-emerald-700">
                                      {activatingLead === lead.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Rocket className="w-4 h-4 mr-2" />}
                                      {activatingLead === lead.id ? "Activando..." : "Activar"}
                                    </Button>
                                    <Button onClick={() => updateLeadStatus(lead.id, 'nuevo')} variant="ghost" size="sm" className="text-gray-600">Volver a Nuevo</Button>
                                  </>
                                )}
                                {lead.status === 'convertido' && (
                                  <Badge className="bg-green-100 text-green-700 border-green-300 border px-3 py-1.5 flex items-center gap-1 justify-center">
                                    <CheckCircle className="w-4 h-4" />Activado
                                  </Badge>
                                )}
                                {lead.deleted ? (
                                  <Button onClick={() => base44.entities.PharmacyLead.update(lead.id, { deleted: false }).then(loadLeads)} variant="ghost" size="sm" className="text-emerald-600 hover:bg-emerald-50">
                                    <RotateCcw className="w-4 h-4 mr-2" />Restaurar
                                  </Button>
                                ) : (
                                  <Button onClick={() => { if (confirm(`¿Archivar el lead de "${lead.pharmacy_name}"?`)) base44.entities.PharmacyLead.update(lead.id, { deleted: true }).then(loadLeads); }} variant="ghost" size="sm" className="text-red-500 hover:bg-red-50">
                                    <Trash className="w-4 h-4 mr-2" />Eliminar
                                  </Button>
                                )}
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}