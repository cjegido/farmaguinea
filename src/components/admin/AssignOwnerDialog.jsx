import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Loader2, UserCheck, AlertTriangle } from '@/components/icons/IconosPanel';
import { useToast } from '@/components/ui/use-toast';
import { apiErrorData, apiErrorMessage } from '@/lib/apiError';

// Propietario de la farmacia (el nombre del formulario de registro) y, opcionalmente,
// la cuenta que la gestionara desde "Mi farmacia".
export default function AssignOwnerDialog({ pharmacy, open, onOpenChange, onDone }) {
  const { toast } = useToast();
  const [name, setName] = useState(pharmacy?.owner_name || '');
  const [email, setEmail] = useState('');
  const [sendEmail, setSendEmail] = useState(true);
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(null); // nombre de la farmacia que ya gestiona ese correo

  const save = async (move = false) => {
    setSaving(true);
    try {
      const res = await base44.functions.invoke('assignPharmacyOwner', {
        pharmacy_id: pharmacy.id,
        owner_name: name,
        email: email.trim() || undefined,
        send_email: sendEmail,
        move,
      });
      const data = res?.data || res;
      if (data?.error) throw Object.assign(new Error(data.error), { data });
      const parts = [`Propietario: ${data.owner_name}.`];
      if (data.linked_email) parts.push(data.moved ? `${data.linked_email} pasa a gestionar esta farmacia.` : `${data.linked_email} podrá gestionarla al iniciar sesión.`);
      if (data.linked_email && sendEmail) parts.push(data.emailSent ? 'Correo de activación enviado.' : `No se pudo enviar el correo (${data.emailError || 'error desconocido'}).`);
      toast({ title: 'Farmacia actualizada', description: parts.join(' ') });
      onOpenChange(false);
      onDone?.();
    } catch (err) {
      const data = apiErrorData(err);
      if (data?.conflict) {
        setConflict(data.conflict_pharmacy_name || 'otra farmacia');
      } else {
        toast({ title: 'No se pudo guardar', description: apiErrorMessage(err), variant: 'destructive' });
      }
    } finally {
      setSaving(false);
    }
  };

  const submit = (e) => { e.preventDefault(); setConflict(null); save(false); };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><UserCheck className="h-5 w-5 text-primary" /> Propietario</DialogTitle>
          <DialogDescription>{pharmacy?.name}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label>Nombre del propietario *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1" placeholder="Como en el formulario de registro" required />
          </div>

          <div className="rounded-lg border border-border p-3">
            <Label>Cuenta de acceso (opcional)</Label>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Correo con el que el propietario gestionará la farmacia desde «Mi farmacia». Déjalo vacío para guardar solo el nombre.
            </p>
            <Input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setConflict(null); }} className="mt-2" placeholder="correo@ejemplo.com" />
            {email.trim() && (
              <div className="mt-3 flex items-center justify-between">
                <Label className="cursor-pointer text-sm font-normal">Enviar correo de activación</Label>
                <Switch checked={sendEmail} onCheckedChange={setSendEmail} />
              </div>
            )}
          </div>

          {conflict && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <p className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Ese correo ya gestiona <strong>{conflict}</strong>. Una cuenta solo puede gestionar una farmacia.</span>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button type="button" size="sm" onClick={() => save(true)} disabled={saving}>Pasarla a {pharmacy?.name}</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setConflict(null)}>Usar otro correo</Button>
              </div>
            </div>
          )}

          <Button type="submit" disabled={saving} className="w-full">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Guardar
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}