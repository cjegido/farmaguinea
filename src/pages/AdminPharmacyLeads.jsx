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
  Star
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

  useEffect(() => {
    checkAdminAndLoadLeads();
  }, []);

  useEffect(() => {
    filterLeads();
  }, [searchTerm, statusFilter, leads]);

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
    let filtered = [...leads];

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
                          {lead.status !== 'contactado' && (
                            <Button
                              onClick={() => updateLeadStatus(lead.id, 'contactado')}
                              variant="outline"
                              size="sm"
                              className="flex-1 md:flex-none border-yellow-300 text-yellow-700 hover:bg-yellow-50"
                            >
                              <Clock className="w-4 h-4 mr-2" />
                              Contactar
                            </Button>
                          )}
                          {lead.status !== 'convertido' && (
                            <Button
                              onClick={() => updateLeadStatus(lead.id, 'convertido')}
                              size="sm"
                              className="flex-1 md:flex-none bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Convertir
                            </Button>
                          )}
                          {lead.status === 'contactado' && (
                            <Button
                              onClick={() => updateLeadStatus(lead.id, 'nuevo')}
                              variant="ghost"
                              size="sm"
                              className="flex-1 md:flex-none text-gray-600"
                            >
                              Marcar como Nuevo
                            </Button>
                          )}
                        </div>
                      </div>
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