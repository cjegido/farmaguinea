import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  ArrowLeft, 
  Search, 
  Mail, 
  Phone, 
  Building2,
  User,
  Filter,
  CheckCircle,
  Clock,
  Star,
  Rocket,
  Loader2,
  Edit,
  X,
  Save,
  Trash2,
  RotateCcw,
  Eye,
  EyeOff
} from "lucide-react";
import { motion } from "framer-motion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function AdminPharmacyLeadsPage() {
  const navigate = useNavigate();
  const [leads, setLeads] = useState([]);
  const [filteredLeads, setFilteredLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [user, setUser] = useState(null);
  const [activatingLead, setActivatingLead] = useState(null);
  const [editingLead, setEditingLead] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [showDeleted, setShowDeleted] = useState(false);

  useEffect(() => {
    checkAdminAndLoadLeads();
  }, []);

  useEffect(() => {
    filterLeads();
  }, [searchTerm, statusFilter, leads, showDeleted]);

  const checkAdminAndLoadLeads = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      
      if (currentUser.role !== 'admin') {
        navigate('/');
        return;
      }

      await loadLeads();
    } catch (error) {
      console.error("Error loading data:", error);
      navigate('/');
    }
  };

  const loadLeads = async () => {
    setLoading(true);
    try {
      const data = await base44.entities.PharmacyLead.list('-created_date');
      setLeads(data);
    } catch (error) {
      console.error("Error loading leads:", error);
    } finally {
      setLoading(false);
    }
  };

  const filterLeads = () => {
    let filtered = leads.filter(lead => showDeleted ? lead.deleted === true : !lead.deleted);

    if (searchTerm) {
      filtered = filtered.filter(lead => 
        lead.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        lead.pharmacy_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        lead.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        lead.phone?.includes(searchTerm)
      );
    }

    if (statusFilter !== "todos") {
      filtered = filtered.filter(lead => lead.status === statusFilter);
    }

    setFilteredLeads(filtered);
  };

  const updateLeadStatus = async (leadId, newStatus) => {
    try {
      await base44.entities.PharmacyLead.update(leadId, { status: newStatus });
      await loadLeads();
    } catch (error) {
      console.error("Error updating lead status:", error);
    }
  };

  const startEditingLead = (lead) => {
    setEditingLead(lead.id);
    setEditFormData({
      full_name: lead.full_name || "",
      pharmacy_name: lead.pharmacy_name || "",
      email: lead.email || "",
      phone: lead.phone || ""
    });
  };

  const cancelEditingLead = () => {
    setEditingLead(null);
    setEditFormData({});
  };

  const saveLeadChanges = async () => {
    try {
      await base44.entities.PharmacyLead.update(editingLead, editFormData);
      await loadLeads();
      setEditingLead(null);
      setEditFormData({});
    } catch (error) {
      console.error("Error updating lead:", error);
      alert("Error al actualizar la información. Inténtalo de nuevo.");
    }
  };

  const activatePharmacy = async (lead) => {
    setActivatingLead(lead.id);
    try {
      const { activatePharmacyAndInviteUser } = await import("@/functions/activatePharmacyAndInviteUser");
      const result = await activatePharmacyAndInviteUser({ leadId: lead.id });

      await loadLeads();
      alert(`✅ Farmacia "${lead.pharmacy_name}" activada.\n\nSe ha enviado un email de bienvenida a ${lead.email}${!result.data?.userAlreadyExists ? '\n\nTambién se ha enviado una invitación para que pueda crear su contraseña.' : ''}`);

    } catch (error) {
      console.error("Error activating pharmacy:", error);
      // Si el lead ya estaba activado, recargar la lista sin mostrar error
      if (error.message?.includes('alreadyActivated') || error.message?.includes('convertido')) {
        await loadLeads();
      } else {
        alert(`Error al activar la farmacia: ${error.message || error}`);
      }
    } finally {
      setActivatingLead(null);
    }
  };

  const getStatusConfig = (status) => {
    const configs = {
      nuevo: {
        label: "Nuevo",
        color: "bg-blue-100 text-blue-700 border-blue-300",
        icon: Star
      },
      contactado: {
        label: "Contactado",
        color: "bg-yellow-100 text-yellow-700 border-yellow-300",
        icon: Clock
      },
      convertido: {
        label: "Convertido",
        color: "bg-green-100 text-green-700 border-green-300",
        icon: CheckCircle
      }
    };
    return configs[status] || configs.nuevo;
  };

  const stats = {
    total: leads.length,
    nuevos: leads.filter(l => l.status === 'nuevo').length,
    contactados: leads.filter(l => l.status === 'contactado').length,
    convertidos: leads.filter(l => l.status === 'convertido').length
  };

  if (!user || user.role !== 'admin') {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button
            onClick={() => navigate('/GerenciaDashboard')}
            variant="ghost"
            size="icon"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Gestión de Leads</h1>
            <p className="text-gray-600 text-sm">Farmacias interesadas en Farmaguinea</p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <p className="text-gray-600 text-sm">Total</p>
              <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
            </CardContent>
          </Card>
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="p-4">
              <p className="text-blue-700 text-sm font-medium">Nuevos</p>
              <p className="text-3xl font-bold text-blue-900">{stats.nuevos}</p>
            </CardContent>
          </Card>
          <Card className="border-yellow-200 bg-yellow-50">
            <CardContent className="p-4">
              <p className="text-yellow-700 text-sm font-medium">Contactados</p>
              <p className="text-3xl font-bold text-yellow-900">{stats.contactados}</p>
            </CardContent>
          </Card>
          <Card className="border-green-200 bg-green-50">
            <CardContent className="p-4">
              <p className="text-green-700 text-sm font-medium">Convertidos</p>
              <p className="text-3xl font-bold text-green-900">{stats.convertidos}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Buscar por nombre, farmacia, email o teléfono..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              {!showDeleted && (
                <div className="w-full md:w-48">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger>
                      <Filter className="w-4 h-4 mr-2" />
                      <SelectValue placeholder="Estado" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos los estados</SelectItem>
                      <SelectItem value="nuevo">Nuevos</SelectItem>
                      <SelectItem value="contactado">Contactados</SelectItem>
                      <SelectItem value="convertido">Convertidos</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
              <Button
                onClick={() => setShowDeleted(!showDeleted)}
                variant="outline"
                size="sm"
                className={`whitespace-nowrap ${showDeleted ? 'border-red-300 text-red-600 bg-red-50' : 'text-gray-600'}`}
              >
                {showDeleted ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
                {showDeleted ? "Ver activos" : "Ver eliminados"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Leads List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto"></div>
            <p className="text-gray-600 mt-4">Cargando leads...</p>
          </div>
        ) : filteredLeads.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No hay leads</h3>
              <p className="text-gray-600">
                {searchTerm || statusFilter !== "todos" 
                  ? "No se encontraron resultados con los filtros aplicados" 
                  : "Aún no hay farmacias interesadas registradas"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredLeads.map((lead, index) => {
              const statusConfig = getStatusConfig(lead.status);
              const StatusIcon = statusConfig.icon;

              return (
                <motion.div
                  key={lead.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                >
                  <Card className="hover:shadow-lg transition-shadow">
                    <CardContent className="p-6">
                      {editingLead === lead.id ? (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-bold text-gray-900">Editar Información</h3>
                            <Button
                              onClick={cancelEditingLead}
                              variant="ghost"
                              size="icon"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="text-sm font-medium text-gray-700 mb-1 block">
                                Nombre Completo
                              </label>
                              <Input
                                value={editFormData.full_name}
                                onChange={(e) => setEditFormData({...editFormData, full_name: e.target.value})}
                                placeholder="Nombre del contacto"
                              />
                            </div>

                            <div>
                              <label className="text-sm font-medium text-gray-700 mb-1 block">
                                Nombre de la Farmacia
                              </label>
                              <Input
                                value={editFormData.pharmacy_name}
                                onChange={(e) => setEditFormData({...editFormData, pharmacy_name: e.target.value})}
                                placeholder="Nombre de la farmacia"
                              />
                            </div>

                            <div>
                              <label className="text-sm font-medium text-gray-700 mb-1 block">
                                Correo Electrónico
                              </label>
                              <Input
                                type="email"
                                value={editFormData.email}
                                onChange={(e) => setEditFormData({...editFormData, email: e.target.value})}
                                placeholder="correo@ejemplo.com"
                              />
                            </div>

                            <div>
                              <label className="text-sm font-medium text-gray-700 mb-1 block">
                                Teléfono
                              </label>
                              <Input
                                value={editFormData.phone}
                                onChange={(e) => setEditFormData({...editFormData, phone: e.target.value})}
                                placeholder="+240 222 123 456"
                              />
                            </div>
                          </div>

                          <div className="flex gap-2 pt-2">
                            <Button
                              onClick={saveLeadChanges}
                              className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                            >
                              <Save className="w-4 h-4 mr-2" />
                              Guardar Cambios
                            </Button>
                            <Button
                              onClick={cancelEditingLead}
                              variant="outline"
                              className="flex-1"
                            >
                              Cancelar
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                          <div className="flex-1 space-y-3">
                            <div className="flex items-start justify-between">
                              <div>
                                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                  <Building2 className="w-5 h-5 text-emerald-600" />
                                  {lead.pharmacy_name}
                                </h3>
                                <p className="text-gray-600 flex items-center gap-2 mt-1">
                                  <User className="w-4 h-4" />
                                  {lead.full_name}
                                </p>
                              </div>
                              <Badge className={`${statusConfig.color} border flex items-center gap-1`}>
                                <StatusIcon className="w-3 h-3" />
                                {statusConfig.label}
                              </Badge>
                            </div>

                            <div className="space-y-1 text-sm">
                              <a 
                                href={`mailto:${lead.email}`}
                                className="flex items-center gap-2 text-gray-700 hover:text-emerald-600 transition-colors"
                              >
                                <Mail className="w-4 h-4" />
                                {lead.email}
                              </a>
                              {lead.phone && (
                                <a 
                                  href={`tel:${lead.phone}`}
                                  className="flex items-center gap-2 text-gray-700 hover:text-emerald-600 transition-colors"
                                >
                                  <Phone className="w-4 h-4" />
                                  {lead.phone}
                                </a>
                              )}
                            </div>

                            <p className="text-xs text-gray-500">
                              Registrado: {new Date(lead.created_date).toLocaleDateString('es-ES', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>

                          <div className="flex md:flex-col gap-2">
                            {lead.status !== 'convertido' && (
                              <Button
                                onClick={() => startEditingLead(lead)}
                                variant="outline"
                                size="sm"
                                className="flex-1 md:flex-none"
                              >
                                <Edit className="w-4 h-4 mr-2" />
                                Editar
                              </Button>
                            )}
                            {lead.status === 'nuevo' && (
                              <Button
                                onClick={() => updateLeadStatus(lead.id, 'contactado')}
                                variant="outline"
                                size="sm"
                                className="flex-1 md:flex-none border-yellow-300 text-yellow-700 hover:bg-yellow-50"
                              >
                                <Clock className="w-4 h-4 mr-2" />
                                Marcar Contactado
                              </Button>
                            )}
                            {lead.status === 'contactado' && (
                              <>
                                <Button
                                  onClick={() => activatePharmacy(lead)}
                                  disabled={activatingLead === lead.id}
                                  size="sm"
                                  className="flex-1 md:flex-none bg-emerald-600 hover:bg-emerald-700"
                                >
                                  {activatingLead === lead.id ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                  ) : (
                                    <Rocket className="w-4 h-4 mr-2" />
                                  )}
                                  {activatingLead === lead.id ? "Activando..." : "Activar Farmacia"}
                                </Button>
                                <Button
                                  onClick={() => updateLeadStatus(lead.id, 'nuevo')}
                                  variant="ghost"
                                  size="sm"
                                  className="flex-1 md:flex-none text-gray-600"
                                >
                                  Volver a Nuevo
                                </Button>
                              </>
                            )}
                            {lead.status === 'convertido' && (
                              <Badge className="bg-green-100 text-green-700 border-green-300 border px-3 py-1.5 flex items-center gap-1 justify-center">
                                <CheckCircle className="w-4 h-4" />
                                Activado
                              </Badge>
                            )}
                            {lead.deleted ? (
                              <Button
                                onClick={() => {
                                  base44.entities.PharmacyLead.update(lead.id, { deleted: false }).then(loadLeads);
                                }}
                                variant="ghost"
                                size="sm"
                                className="flex-1 md:flex-none text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50"
                              >
                                <RotateCcw className="w-4 h-4 mr-2" />
                                Restaurar
                              </Button>
                            ) : (
                              <Button
                                onClick={() => {
                                  if (confirm(`¿Archivar el lead de "${lead.pharmacy_name}"? Podrás recuperarlo después.`)) {
                                    base44.entities.PharmacyLead.update(lead.id, { deleted: true }).then(loadLeads);
                                  }
                                }}
                                variant="ghost"
                                size="sm"
                                className="flex-1 md:flex-none text-red-500 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Eliminar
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
      </div>
    </div>
  );
}