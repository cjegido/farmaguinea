import { useState } from 'react';
import { store } from '@/lib/dataStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export default function PharmacyProfileForm({ pharmacy, onSaved }) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: pharmacy?.name || '',
    address: pharmacy?.address || '',
    city: pharmacy?.city || '',
    street: pharmacy?.street || '',
    phone: pharmacy?.phone || '',
    email: pharmacy?.email || '',
    opening_hours: pharmacy?.opening_hours || '',
    is_24h: pharmacy?.is_24h || false,
    description: pharmacy?.description || '',
    latitude: pharmacy?.latitude ?? '',
    longitude: pharmacy?.longitude ?? '',
  });
  const [saving, setSaving] = useState(false);

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleSwitch = (checked) => setForm({ ...form, is_24h: checked });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        address: form.address,
        city: form.city,
        street: form.street,
        phone: form.phone,
        email: form.email || undefined,
        opening_hours: form.opening_hours,
        is_24h: form.is_24h,
        description: form.description || undefined,
        latitude: form.latitude === '' ? undefined : Number(form.latitude),
        longitude: form.longitude === '' ? undefined : Number(form.longitude),
      };
      const updated = await store.Pharmacy.update(pharmacy.id, payload);
      toast({ title: 'Perfil actualizado' });
      onSaved?.(updated);
    } catch (err) {
      toast({ title: 'Error', description: err?.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 bg-card rounded-xl border border-border p-5">
      <div>
        <Label>Nombre *</Label>
        <Input name="name" value={form.name} onChange={handle} className="mt-1" required />
      </div>
      <div>
        <Label>Dirección *</Label>
        <Input name="address" value={form.address} onChange={handle} className="mt-1" required />
      </div>
      <div>
        <Label>Calle / Barrio</Label>
        <Input name="street" value={form.street} onChange={handle} placeholder="Ej: Calle Mayor, Barrio El Carmen" className="mt-1" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Ciudad</Label>
          <Input name="city" value={form.city} onChange={handle} className="mt-1" />
        </div>
        <div>
          <Label>Teléfono</Label>
          <Input name="phone" value={form.phone} onChange={handle} className="mt-1" />
        </div>
      </div>
      <div>
        <Label>Email</Label>
        <Input name="email" type="email" value={form.email} onChange={handle} className="mt-1" />
      </div>
      <div>
        <Label>Horario</Label>
        <Input name="opening_hours" value={form.opening_hours} onChange={handle} placeholder="L-V 8-20, S 9-14" className="mt-1" />
      </div>
      <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2.5">
        <div>
          <Label className="cursor-pointer">Guardia 24 h</Label>
          <p className="text-xs text-muted-foreground">Farmacia de guardia abierta 24 horas</p>
        </div>
        <Switch checked={form.is_24h} onCheckedChange={handleSwitch} />
      </div>
      <div>
        <Label>Descripción</Label>
        <Textarea name="description" value={form.description} onChange={handle} placeholder="Informacion sobre la farmacia" className="mt-1" rows={3} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Latitud</Label>
          <Input name="latitude" type="number" step="any" value={form.latitude} onChange={handle} className="mt-1" />
        </div>
        <div>
          <Label>Longitud</Label>
          <Input name="longitude" type="number" step="any" value={form.longitude} onChange={handle} className="mt-1" />
        </div>
      </div>
      <Button type="submit" disabled={saving} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
        {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Guardar cambios
      </Button>
    </form>
  );
}