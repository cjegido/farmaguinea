import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Loader2, UserCheck } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

// Asigna la cuenta que gestionara una farmacia. Al iniciar sesion con ese correo y entrar
// en "Mi farmacia", la cuenta queda vinculada automaticamente.
export default function AssignOwnerDialog({ pharmacy, open, onOpenChange, onDone }) {
  const { toast } = useToast();
  const [email, setEmail] = useState(pharmacy?.email || '');
  const [name, setName] = useState('');
  const [sendEmail, setSendEmail] = useState(true);
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await base44.functions.invoke('assignPharmacyOwner', {
        pharmacy_id: pharmacy.id, email, full_name: name, send_email: sendEmail,
      });
      const data = res?.data || res;
      if (data?.error) throw new Error(data.error);
      toast({
        title: 'Responsable asignado',
        description: sendEmail
          ? (data.emailSent ? `Enviado el correo de activación a ${data.email}.` : `Asignado, pero el correo no se pudo enviar: ${data.emailError || 'error desconocido'}`)
          : `${data.email} podrá gestionar la farmacia al iniciar sesión.`,
      });
      onOpenChange(false);
      onDone?.();
    } catch (err) {
      toast({ title: 'No se pudo asignar', description: err?.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><UserCheck className="h-5 w-5 text-primary" /> Asignar responsable</DialogTitle>
          <DialogDescription>
            {pharmacy?.name}: la persona que gestionará el inventario y el perfil. Al iniciar sesión con este
            correo y abrir «Mi farmacia», su cuenta quedará vinculada.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label>Nombre del responsable *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1" required />
          </div>
          <div>
            <Label>Correo electrónico *</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1" required />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
            <div>
              <Label className="cursor-pointer">Enviar correo de activación</Label>
              <p className="text-xs text-muted-foreground">Con el enlace para crear la cuenta</p>
            </div>
            <Switch checked={sendEmail} onCheckedChange={setSendEmail} />
          </div>
          <Button type="submit" disabled={saving} className="w-full">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Asignar
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
