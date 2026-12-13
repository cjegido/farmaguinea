import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
  ExternalLink,
  Clock,
  Loader2,
} from '@/components/icons/IconosPanel';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { base44 } from '@/api/base44Client';

const statusConfig = {
  nuevo: { label: 'Nuevo', className: 'bg-blue-100 text-blue-700 border-blue-200' },
  contactado: { label: 'Contactado', className: 'bg-amber-100 text-amber-700 border-amber-200' },
  convertido: { label: 'Aprobado', className: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  rechazado: { label: 'Rechazado', className: 'bg-red-100 text-red-700 border-red-200' },
};

export default function LeadDetailModal({ lead, onClose, onApprove, onReject, loading }) {
  const isPending = lead.status === 'nuevo';
  const isConverted = lead.status === 'convertido';
  const [permitLoading, setPermitLoading] = useState(false);
  const [emailOverride, setEmailOverride] = useState(lead.email || '');
  const emailMissing = !lead.email;
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailOverride.trim());
  const canApprove = !emailMissing || emailValid;

  const handleViewPermit = async () => {
    if (!lead.health_permit_url) return;
    setPermitLoading(true);
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
        file_uri: lead.health_permit_url,
      });
      window.open(signed_url, '_blank', 'noopener,noreferrer');
    } catch {
      setPermitLoading(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Store className="h-5 w-5 text-emerald-600" />
            {lead.pharmacy_name}
          </DialogTitle>
          <DialogDescription>
            <Badge className={statusConfig[lead.status]?.className + ' mt-1'}>
              {statusConfig[lead.status]?.label}
            </Badge>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <User className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="text-slate-600">Propietario:</span>
              <span className="font-medium">{lead.full_name}</span>
            </div>

            <div className="flex items-center gap-2 text-sm">
              <Phone className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="text-slate-600">Telefono:</span>
              <a href={`tel:${lead.phone}`} className="font-medium text-emerald-600 hover:underline">
                {lead.phone}
              </a>
            </div>

            {lead.email && (
              <div className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="text-slate-600">Email:</span>
                <a href={`mailto:${lead.email}`} className="font-medium text-emerald-600 hover:underline">
                  {lead.email}
                </a>
              </div>
            )}

            <div className="flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="text-slate-600">Ciudad:</span>
              <span className="font-medium">{lead.city}</span>
            </div>

            {lead.ministry_registration_number && (
              <div className="flex items-center gap-2 text-sm">
                <ShieldCheck className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="text-slate-600">Nº Ministerio:</span>
                <span className="font-medium">{lead.ministry_registration_number}</span>
              </div>
            )}

            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="text-slate-600">Registrado:</span>
              <span className="font-medium">
                {format(new Date(lead.created_date), "d MMM yyyy 'a las' HH:mm", { locale: es })}
              </span>
            </div>
          </div>

          {lead.health_permit_url && (
            <div className="bg-slate-50 rounded-lg p-3">
              <div className="flex items-center gap-2 text-sm mb-2">
                <FileText className="h-4 w-4 text-slate-500" />
                <span className="font-medium text-slate-700">Permiso Sanitario</span>
              </div>
              <button
                type="button"
                onClick={handleViewPermit}
                disabled={permitLoading}
                className="inline-flex items-center gap-1 text-xs text-emerald-600 hover:underline disabled:opacity-60"
              >
                {permitLoading ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <ExternalLink className="h-3 w-3" />
                )}
                Ver documento
              </button>
            </div>
          )}
        </div>

        {isPending && emailMissing && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
            <div className="flex items-center gap-1.5 text-xs text-amber-700 mb-2">
              <Mail className="h-3.5 w-3.5" />
              <span className="font-medium">Esta solicitud no incluye email</span>
            </div>
            <p className="text-[11px] text-amber-600 mb-2">
              Introduce el email del responsable para enviarle la invitacion de acceso.
            </p>
            <input
              type="email"
              placeholder="responsable@farmacia.com"
              value={emailOverride}
              onChange={(e) => setEmailOverride(e.target.value)}
              className="w-full h-9 rounded-md border border-amber-300 bg-white px-3 text-sm"
            />
            {emailOverride && !emailValid && (
              <p className="text-[10px] text-red-500 mt-1">Email no valido</p>
            )}
          </div>
        )}

        {isPending && (
          <DialogFooter className="flex flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => onReject(lead)}
              disabled={loading}
              className="sm:flex-1 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
            >
              <XCircle className="h-4 w-4 mr-2" />
              Rechazar
            </Button>
            <Button
              onClick={() => onApprove(lead, emailOverride.trim())}
              disabled={loading || !canApprove}
              className="sm:flex-1 bg-emerald-600 hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              {loading ? 'Aprobando...' : 'Aprobar Farmacia'}
            </Button>
          </DialogFooter>
        )}

        {isConverted && lead.pharmacy_id && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-center">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 mx-auto mb-1" />
            <p className="text-sm text-emerald-700 font-medium">Farmacia creada</p>
            <p className="text-xs text-emerald-600">ID: {lead.pharmacy_id}</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}