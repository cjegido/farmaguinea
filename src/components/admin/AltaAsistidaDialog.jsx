import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Store } from '@/components/icons/IconosPanel';
import { useToast } from '@/components/ui/use-toast';
import { CITY_NAMES } from '@/components/pharmacy/registration/registrationUtils';

const EMPTY = {
  name: '', owner_name: '', phone: '', email: '', city: '',
  street: '', address: '', reference_point: '', license_number: '',
};

// Alta asistida: administracion crea la farmacia en nombre de su propietario
export default function AltaAsistidaDialog({ open, onOpenChange, onDone }) {
  const { toast } = useToast();
  const [form, setForm] = useState(EMPTY);
  const [estado, setEstado] = useState('pendiente');
  const [saving, setSaving] = useState(false);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    if (!form.name.trim()) {
      toast({ title: 'Indica el nombre de la farmacia', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const res = await base44.functions.invoke('adminFarmacia', {
        action: 'crear',
        ...form,
        estado,
      });
      const data = res?.data || res;
      if (data?.error) throw new Error(data.error);
      toast({ title: 'Farmacia creada', description: `${form.name} · ${estado === 'verificada' ? 'Verificada' : 'Pendiente'}` });
      setForm(EMPTY);
      setEstado('pendiente');
      onOpenChange(false);
      onDone?.();
    } catch (err) {
      toast({ title: 'Error', description: err?.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Store className="h-5 w-5 text-primary" /> Alta asistida
          </DialogTitle>
          <DialogDescription>
            Crea la ficha de una farmacia captada en persona. El propietario podrá gestionarla al entrar con su correo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <div>
            <Label>Nombre de la farmacia *</Label>
            <Input value={form.name} onChange={(e) => set('name', e.target.value)} className="mt-1" placeholder="Ej: Farmacia Central" />
          </div>
          <div>
            <Label>Farmacéutico titular</Label>
            <Input value={form.owner_name} onChange={(e) => set('owner_name', e.target.value)} className="mt-1" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Teléfono</Label>
              <Input value={form.phone} onChange={(e) => set('phone', e.target.value)} className="mt-1" placeholder="+240 555 123 456" />
            </div>
            <div>
              <Label>Correo</Label>
              <Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} className="mt-1" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Ciudad</Label>
              <select
                value={form.city}
                onChange={(e) => set('city', e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
              >
                <option value="">Sin indicar</option>
                {CITY_NAMES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <Label>Barrio</Label>
              <Input value={form.street} onChange={(e) => set('street', e.target.value)} className="mt-1" />
            </div>
          </div>
          <div>
            <Label>Dirección</Label>
            <Input value={form.address} onChange={(e) => set('address', e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Punto de referencia</Label>
            <Input value={form.reference_point} onChange={(e) => set('reference_point', e.target.value)} className="mt-1" placeholder="Ej: junto a la catedral" />
          </div>
          <div>
            <Label>Nº de licencia sanitaria</Label>
            <Input value={form.license_number} onChange={(e) => set('license_number', e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label>Estado inicial</Label>
            <select
              value={estado}
              onChange={(e) => setEstado(e.target.value)}
              className="mt-1 h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
            >
              <option value="pendiente">Pendiente (no aparece en el buscador)</option>
              <option value="verificada">Verificada (visible al público)</option>
            </select>
          </div>

          <Button onClick={save} disabled={saving} className="w-full">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Crear farmacia
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}