import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export default function PharmacyProfileForm({ pharmacy, onSaved }) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: pharmacy?.name || '',
    address: pharmacy?.address || '',
    city: pharmacy?.city || '',
    phone: pharmacy?.phone || '',
    opening_hours: pharmacy?.opening_hours || '',
    logo_url: pharmacy?.logo_url || '',
  });
  const [saving, setSaving] = useState(false);

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await base44.entities.Pharmacy.update(pharmacy.id, form);
      toast({ title: 'Perfil actualizado' });
      onSaved?.(updated);
    } catch (err) {
      toast({ title: 'Error', description: err?.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 bg-white rounded-2xl border border-slate-200 p-5">
      <div>
        <Label>Nombre *</Label>
        <Input name="name" value={form.name} onChange={handle} className="mt-1" required />
      </div>
      <div>
        <Label>Direccion *</Label>
        <Input name="address" value={form.address} onChange={handle} className="mt-1" required />
      </div>
      <div>
        <Label>Ciudad</Label>
        <Input name="city" value={form.city} onChange={handle} className="mt-1" />
      </div>
      <div>
        <Label>Telefono</Label>
        <Input name="phone" value={form.phone} onChange={handle} className="mt-1" />
      </div>
      <div>
        <Label>Horario</Label>
        <Input name="opening_hours" value={form.opening_hours} onChange={handle} placeholder="L-V 8-20, S 9-14" className="mt-1" />
      </div>
      <div>
        <Label>URL del logo</Label>
        <Input name="logo_url" value={form.logo_url} onChange={handle} className="mt-1" />
      </div>
      <Button type="submit" disabled={saving} className="w-full bg-emerald-600 hover:bg-emerald-700">
        {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Guardar cambios
      </Button>
    </form>
  );
}