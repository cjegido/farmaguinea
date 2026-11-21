import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  BadgeCheck, Phone, Mail, MapPin, UserRound, ShieldCheck, FileText, Image as ImageIcon,
  Loader2, Check, X, Ban, RotateCcw, Trash2, Save, Landmark, Clock, MessageCircle,
} from '@/components/icons/IconosPanel';
import { useToast } from '@/components/ui/use-toast';
import { estadoConfig, estadoDe } from '@/lib/pharmacyEstado';
import { scheduleSummary } from '@/lib/openingHours';

function Row({ icon: Icon, label, value }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-2 text-sm">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <span className="text-muted-foreground">{label}:</span>
      <span className="min-w-0 break-words font-medium text-foreground">{value}</span>
    </div>
  );
}

export default function FarmaciaDetalle({ pharmacy, onClose, onChanged, onAssignOwner }) {
  const { toast } = useToast();
  const [docs, setDocs] = useState([]);
  const [notes, setNotes] = useState(pharmacy.admin_notes || '');
  const [motivo, setMotivo] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [facadeUrl, setFacadeUrl] = useState(null);

  useEffect(() => {
    let alive = true;
    base44.entities.DocumentoFarmacia.filter({ farmacia_id: pharmacy.id })
      .then((list) => { if (alive) setDocs(list || []); })
      .catch(() => {})
      .finally(() => { if (alive) setLoadingDocs(false); });

    if (pharmacy.facade_photo_url) {
      base44.integrations.Core.CreateFileSignedUrl({ file_uri: pharmacy.facade_photo_url })
        .then(({ signed_url }) => { if (alive) setFacadeUrl(signed_url); })
        .catch(() => {});
    }
    return () => { alive = false; };
  }, [pharmacy.id, pharmacy.facade_photo_url]);

  const openFile = async (uri) => {
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri });
      window.open(signed_url, '_blank', 'noopener,noreferrer');
    } catch {
      toast({ title: 'No se pudo abrir el documento', variant: 'destructive' });
    }
  };

  const act = async (action, extra = {}) => {
    setBusy(true);
    try {
      const res = await base44.functions.invoke('adminFarmacia', { pharmacy_id: pharmacy.id, action, ...extra });
      const data = res?.data || res;
      if (data?.error) throw new Error(data.error);
      const mensajes = {
        aprobar: 'Farmacia verificada',
        reactivar: 'Farmacia reactivada',
        suspender: 'Farmacia suspendida',
        rechazar: 'Solicitud rechazada',
        notas: 'Notas guardadas',
        permitir_reenvio: 'Permiso de reenvío actualizado',
      };
      toast({ title: mensajes[action] || 'Guardado' });
      setRejecting(false);
      setMotivo('');
      onChanged?.();
    } catch (err) {
      toast({ title: 'Error', description: err?.message, variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirm(`¿Eliminar definitivamente la farmacia ${pharmacy.name}?`)) return;
    setBusy(true);
    try {
      await base44.entities.Pharmacy.delete(pharmacy.id);
      toast({ title: 'Farmacia eliminada' });
      onClose();
      onChanged?.();
    } catch (err) {
      toast({ title: 'Error', description: err?.message, variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const cfg = estadoConfig(pharmacy);
  const estado = estadoDe(pharmacy);

  // Recordatorio de actualizacion de stock por WhatsApp
  const digitos = String(pharmacy.whatsapp || pharmacy.phone || '').replace(/\D/g, '');
  const waNumero = digitos ? (digitos.startsWith('240') ? digitos : `240${digitos}`) : null;
  const recordatorio = `Hola${pharmacy.owner_name ? ` ${pharmacy.owner_name}` : ''}, te escribimos del equipo de FarmaGuinea. Hace días que no actualizas el stock de ${pharmacy.name}, así que apareces más abajo en las búsquedas. Puedes actualizarlo en un minuto aquí: https://farmaguinea.com/mi-farmacia`;
  const waUrl = waNumero ? `https://wa.me/${waNumero}?text=${encodeURIComponent(recordatorio)}` : null;

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-6">
            {pharmacy.name}
          </DialogTitle>
          <DialogDescription asChild>
            <span className={`mt-1 inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${cfg.className}`}>
              {cfg.label}
            </span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-1">
          <div className="space-y-2.5">
            <Row icon={UserRound} label="Titular" value={pharmacy.owner_name} />
            <Row icon={Phone} label="Teléfono" value={pharmacy.phone} />
            <Row icon={Phone} label="WhatsApp" value={pharmacy.whatsapp} />
            <Row icon={Mail} label="Email" value={pharmacy.email} />
            <Row icon={MapPin} label="Ciudad" value={[pharmacy.city, pharmacy.street].filter(Boolean).join(' · ')} />
            <Row icon={MapPin} label="Dirección" value={pharmacy.address} />
            <Row icon={Landmark} label="Referencia" value={pharmacy.reference_point} />
            <Row icon={ShieldCheck} label="Licencia" value={pharmacy.license_number} />
            <Row icon={Clock} label="Horario" value={pharmacy.is_24h ? 'Abierta 24 horas' : scheduleSummary(pharmacy.weekly_schedule)} />
            {Array.isArray(pharmacy.duty_shifts) && pharmacy.duty_shifts.length > 0 && (
              <Row icon={Clock} label="Guardias" value={pharmacy.duty_shifts.map((d) => `${d.start} → ${d.end || d.start}`).join(', ')} />
            )}
          </div>

          {pharmacy.rejection_reason && estado === 'rechazada' && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <strong className="font-semibold">Motivo del rechazo:</strong> {pharmacy.rejection_reason}
            </div>
          )}

          <section className="space-y-2">
            <p className="text-sm font-semibold text-foreground">Documentos</p>
            {loadingDocs ? (
              <p className="text-xs text-muted-foreground">Cargando documentos…</p>
            ) : docs.length === 0 && !pharmacy.facade_photo_url ? (
              <p className="text-xs text-muted-foreground">No hay documentos adjuntos.</p>
            ) : (
              <div className="space-y-1.5">
                {docs.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => openFile(d.file_uri)}
                    className="flex w-full items-center gap-2 rounded-lg border border-border px-3 py-2 text-left text-sm text-foreground transition-colors hover:border-primary/40"
                  >
                    <FileText className="h-4 w-4 shrink-0 text-primary" />
                    <span className="flex-1 truncate">
                      {d.tipo === 'licencia' ? 'Licencia sanitaria' : 'Permiso sanitario'}
                      {d.numero_licencia ? ` · ${d.numero_licencia}` : ''}
                    </span>
                    <span className="text-xs text-primary">Ver</span>
                  </button>
                ))}
                {pharmacy.facade_photo_url && (
                  <button
                    type="button"
                    onClick={() => openFile(pharmacy.facade_photo_url)}
                    className="flex w-full items-center gap-2 rounded-lg border border-border px-3 py-2 text-left text-sm text-foreground transition-colors hover:border-primary/40"
                  >
                    <ImageIcon className="h-4 w-4 shrink-0 text-primary" />
                    <span className="flex-1 truncate">Foto de la fachada</span>
                    <span className="text-xs text-primary">Ver</span>
                  </button>
                )}
                {facadeUrl && (
                  <img src={facadeUrl} alt={`Fachada de ${pharmacy.name}`} className="mt-2 max-h-40 w-full rounded-lg object-cover" />
                )}
              </div>
            )}
          </section>

          <section className="space-y-2">
            <Label className="text-sm font-semibold">Notas internas</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Solo visible para administración"
            />
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => act('notas', { admin_notes: notes })}>
              <Save className="h-4 w-4" /> Guardar notas
            </Button>
          </section>

          {rejecting && (
            <div className="space-y-2 rounded-lg border border-border p-3">
              <Label className="text-sm">Motivo del rechazo</Label>
              <Textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={2} placeholder="Ej: el permiso sanitario no es legible" />
              <div className="flex gap-2">
                <Button type="button" size="sm" variant="destructive" disabled={busy || !motivo.trim()} onClick={() => act('rechazar', { motivo, allow_resubmit: true })}>
                  Rechazar y permitir corrección
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={busy || !motivo.trim()} onClick={() => act('rechazar', { motivo, allow_resubmit: false })}>
                  Rechazar sin reenvío
                </Button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2 border-t border-border pt-3">
            {estado !== 'verificada' && (
              <Button type="button" size="sm" disabled={busy} onClick={() => act('aprobar')}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Aprobar
              </Button>
            )}
            {estado === 'verificada' && (
              <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => act('suspender')}>
                <Ban className="h-4 w-4" /> Suspender
              </Button>
            )}
            {(estado === 'suspendida' || estado === 'rechazada') && (
              <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => act('reactivar')}>
                <RotateCcw className="h-4 w-4" /> Reactivar
              </Button>
            )}
            {estado !== 'rechazada' && !rejecting && (
              <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => setRejecting(true)}>
                <X className="h-4 w-4" /> Rechazar
              </Button>
            )}
            {estado === 'rechazada' && (
              <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => act('permitir_reenvio', { allow_resubmit: pharmacy.allow_resubmit === false })}>
                <RotateCcw className="h-4 w-4" />
                {pharmacy.allow_resubmit === false ? 'Permitir reenvío' : 'Cerrar reenvío'}
              </Button>
            )}
            {waUrl && (
              <Button type="button" size="sm" variant="outline" asChild>
                <a href={waUrl} target="_blank" rel="noreferrer">
                  <MessageCircle className="h-4 w-4" /> Recordar stock
                </a>
              </Button>
            )}
            <Button type="button" size="sm" variant="ghost" onClick={() => onAssignOwner?.(pharmacy)}>
              <BadgeCheck className="h-4 w-4" /> Propietario
            </Button>
            <Button type="button" size="sm" variant="ghost" className="text-red-600 hover:bg-red-50 hover:text-red-700" disabled={busy} onClick={remove}>
              <Trash2 className="h-4 w-4" /> Eliminar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}