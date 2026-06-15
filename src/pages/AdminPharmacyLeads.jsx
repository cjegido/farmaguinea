import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Store,
  User,
  Phone,
  MapPin,
  FileText,
  Mail,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Eye,
  ArrowUpDown,
  Search,
  Clock,
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import LeadDetailModal from '@/components/admin/LeadDetailModal';

const statusConfig = {
  nuevo: { label: 'Nuevo', className: 'bg-blue-100 text-blue-700 border-blue-200' },
  contactado: { label: 'Contactado', className: 'bg-amber-100 text-amber-700 border-amber-200' },
  convertido: { label: 'Aprobado', className: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  rechazado: { label: 'Rechazado', className: 'bg-red-100 text-red-700 border-red-200' },
};

export default function AdminPharmacyLeads() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLead, setSelectedLead] = useState(null);
  const [filter, setFilter] = useState('pendientes');
  const [search, setSearch] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadLeads = async () => {
    setLoading(true);
    try {
      const data = await base44.entities.PharmacyLead.filter({ deleted: false }, '-created_date', 100);
      setLeads(data);
    } catch (err) {
      toast.error('Error al cargar solicitudes');
    }
    setLoading(false);
  };

  useEffect(() => { loadLeads(); }, []);

  const getFilteredLeads = () => {
    let filtered = [...leads];
    if (filter === 'pendientes') filtered = filtered.filter((l) => l.status === 'nuevo');
    if (filter === 'aprobados') filtered = filtered.filter((l) => l.status === 'convertido');
    if (filter === 'rechazados') filtered = filtered.filter((l) => l.status === 'rechazado');
    if (search) {
      const s = search.toLowerCase();
      filtered = filtered.filter(
        (l) =>
          l.pharmacy_name?.toLowerCase().includes(s) ||
          l.full_name?.toLowerCase().includes(s) ||
          l.city?.toLowerCase().includes(s)
      );
    }
    return filtered;
  };

  const handleApprove = async (lead) => {
    setActionLoading(true);
    try {
      const pharmacy = await base44.entities.Pharmacy.create({
        name: lead.pharmacy_name,
        address: lead.city,
        city: lead.city,
        phone: lead.phone,
        health_permit_url: lead.health_permit_url || '',
        verified: true,
      });

      await base44.entities.PharmacyLead.update(lead.id, {
        status: 'convertido',
        pharmacy_id: pharmacy.id,
      });

      if (lead.email) {
        try {
          await base44.integrations.Core.SendEmail({
            to: lead.email,
            subject: '¡Tu farmacia ha sido aprobada en Farmaguinea!',
            body: `Hola ${lead.full_name},

Tu farmacia "${lead.pharmacy_name}" ha sido aprobada y ya forma parte de la red Farmaguinea.

Proximos pasos:
1. Crear una cuenta en Farmaguinea con este mismo correo
2. Un administrador asociara tu cuenta a tu farmacia
3. Podras empezar a gestionar tu stock de medicamentos

¡Bienvenido a la red!

- Equipo Farmaguinea`,
          });
        } catch {}
      }

      toast.success(`${lead.pharmacy_name} aprobada correctamente`);
      setSelectedLead(null);
      loadLeads();
    } catch (err) {
      toast.error('Error al aprobar la farmacia');
    }
    setActionLoading(false);
  };

  const handleReject = async (lead) => {
    setActionLoading(true);
    try {
      await base44.entities.PharmacyLead.update(lead.id, { status: 'rechazado' });

      if (lead.email) {
        try {
          await base44.integrations.Core.SendEmail({
            to: lead.email,
            subject: 'Actualizacion sobre tu registro en Farmaguinea',
            body: `Hola ${lead.full_name},

Lamentamos informarte que tu solicitud para "${lead.pharmacy_name}" no ha sido aprobada en este momento.

Si crees que se trata de un error, por favor contactanos respondiendo a este correo.

- Equipo Farmaguinea`,
          });
        } catch {}
      }

      toast.success('Farmacia rechazada');
      setSelectedLead(null);
      loadLeads();
    } catch (err) {
      toast.error('Error al procesar');
    }
    setActionLoading(false);
  };

  const filtered = getFilteredLeads();
  const pendingCount = leads.filter((l) => l.status === 'nuevo').length;

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-20 bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
              <ShieldCheck className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-slate-800">Administracion</h1>
              <p className="text-xs text-slate-500">Gestion de farmacias</p>
            </div>
          </div>
          {pendingCount > 0 && (
            <Badge className="bg-blue-100 text-blue-700 text-xs px-3 py-1.5">
              {pendingCount} pendiente{pendingCount !== 1 ? 's' : ''}
            </Badge>
          )}
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-4">
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Buscar por nombre o ciudad..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-10 text-sm rounded-xl border-slate-200"
            />
          </div>
          <div className="flex gap-1 bg-slate-100 rounded-lg p-0.5">
            {[
              { key: 'todos', label: 'Todos' },
              { key: 'pendientes', label: 'Pendientes', count: pendingCount },
              { key: 'aprobados', label: 'Aprobados' },
              { key: 'rechazados', label: 'Rechazados' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  filter === tab.key
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {tab.label}
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="ml-1 text-[10px] opacity-60">({tab.count})</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-4 animate-pulse">
                <div className="h-4 bg-slate-100 rounded w-1/2 mb-2" />
                <div className="h-3 bg-slate-50 rounded w-1/4" />
              </Card>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Store className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">No hay solicitudes {filter !== 'todos' ? filter : ''}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((lead) => (
              <Card
                key={lead.id}
                className="p-4 hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => setSelectedLead(lead)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-sm truncate">{lead.pharmacy_name}</h3>
                      <Badge className={statusConfig[lead.status]?.className + ' text-[10px]'}>
                        {statusConfig[lead.status]?.label}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3" /> {lead.full_name}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {lead.city}
                      </span>
                      <span className="flex items-center gap-1">
                        <Phone className="h-3 w-3" /> {lead.phone}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDistanceToNow(new Date(lead.created_date), { addSuffix: true, locale: es })}
                    </span>
                    <Eye className="h-4 w-4 text-slate-400" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {selectedLead && (
          <LeadDetailModal
            lead={selectedLead}
            onClose={() => setSelectedLead(null)}
            onApprove={handleApprove}
            onReject={handleReject}
            loading={actionLoading}
          />
        )}
      </div>
    </div>
  );
}