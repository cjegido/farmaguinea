import { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { Inbox, CheckCircle2, XCircle, Loader2, Mail, MapPin, Clock } from 'lucide-react';
import LeadDetailModal from '@/components/admin/LeadDetailModal';

const statusConfig = {
  nuevo: { label: 'Nueva', dot: 'bg-blue-400', text: 'text-blue-300' },
  contactado: { label: 'Contactada', dot: 'bg-amber-400', text: 'text-amber-300' },
  convertido: { label: 'Aprobada', dot: 'bg-emerald-400', text: 'text-emerald-300' },
  rechazado: { label: 'Rechazada', dot: 'bg-red-400', text: 'text-red-300' },
};

export default function LeadsPanel() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await base44.entities.PharmacyLead.list('-created_date', 100);
      setLeads(list || []);
    } catch {
      toast({ title: 'Error al cargar solicitudes', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const handleApprove = async (lead, emailOverride) => {
    setActionLoading(true);
    try {
      const res = await base44.functions.invoke('approvePharmacyLead', {
        lead_id: lead.id,
        action: 'approve',
        email: emailOverride || undefined,
      });
      const data = res.data || res;
      if (data.error) throw new Error(data.error);
      toast({
        title: data.already_converted ? 'Ya estaba aprobada' : 'Farmacia aprobada',
        description: data.already_converted
          ? 'Esta solicitud ya tenia una farmacia creada'
          : `Perfil creado. Correo de activacion enviado a ${emailOverride || lead.email}.`,
      });
      setSelected(null);
      load();
    } catch (err) {
      toast({ title: 'Error al aprobar', description: err.message, variant: 'destructive' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (lead) => {
    setActionLoading(true);
    try {
      const res = await base44.functions.invoke('approvePharmacyLead', {
        lead_id: lead.id,
        action: 'reject',
      });
      const data = res.data || res;
      if (data.error) throw new Error(data.error);
      toast({ title: 'Solicitud rechazada' });
      setSelected(null);
      load();
    } catch (err) {
      toast({ title: 'Error al rechazar', description: err.message, variant: 'destructive' });
    } finally {
      setActionLoading(false);
    }
  };

  const pendingCount = leads.filter(l => l.status === 'nuevo').length;

  if (loading) {
    return (
      <div className="text-center py-10">
        <Loader2 className="h-6 w-6 text-teal-400 animate-spin mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">Cargando solicitudes...</p>
      </div>
    );
  }

  if (leads.length === 0) {
    return (
      <div className="text-center py-10">
        <Inbox className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
        <p className="text-muted-foreground text-sm">No hay solicitudes de registro.</p>
      </div>
    );
  }

  return (
    <>
      {pendingCount > 0 && (
        <div className="mb-3 text-xs text-teal-300 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
          {pendingCount} solicitud{pendingCount !== 1 ? 'es' : ''} pendiente{pendingCount !== 1 ? 's' : ''}
        </div>
      )}
      <div className="space-y-2.5">
        {leads.map(lead => {
          const cfg = statusConfig[lead.status] || statusConfig.nuevo;
          return (
            <button
              key={lead.id}
              onClick={() => setSelected(lead)}
              className="w-full text-left bg-card rounded-2xl border border-border p-4 hover:border-teal-400/40 transition-colors"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-500/10 flex items-center justify-center shrink-0">
                  <span className="text-teal-300 font-bold text-sm">
                    {lead.pharmacy_name?.[0]?.toUpperCase() || '?'}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-foreground truncate text-sm">{lead.pharmacy_name}</h3>
                    <span className={`flex items-center gap-1 text-[10px] ${cfg.text} shrink-0`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                      {cfg.label}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{lead.full_name}</p>
                  <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
                    {lead.city && <span className="flex items-center gap-0.5"><MapPin className="h-2.5 w-2.5" />{lead.city}</span>}
                    {lead.email && <span className="flex items-center gap-0.5"><Mail className="h-2.5 w-2.5" />{lead.email}</span>}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {selected && (
        <LeadDetailModal
          lead={selected}
          onClose={() => setSelected(null)}
          onApprove={handleApprove}
          onReject={handleReject}
          loading={actionLoading}
        />
      )}
    </>
  );
}