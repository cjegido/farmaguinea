import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Loader2 } from '@/components/icons/IconosPanel';
import { useToast } from '@/components/ui/use-toast';
import ScheduleEditor from '@/components/pharmacy/ScheduleEditor';
import DutyShiftsEditor from '@/components/pharmacy/DutyShiftsEditor';
import OpenStatusBadge from '@/components/pharmacy/OpenStatusBadge';
import { defaultSchedule, effectiveSchedule, emptySchedule, scheduleSummary } from '@/lib/openingHours';

function Section({ title, hint, children }) {
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-5">
      <div>
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

export default function PharmacyProfileForm({ pharmacy, onSaved }) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: pharmacy?.name || '',
    owner_name: pharmacy?.owner_name || '',
    address: pharmacy?.address || '',
    city: pharmacy?.city || '',
    street: pharmacy?.street || '',
    reference_point: pharmacy?.reference_point || '',
    phone: pharmacy?.phone || '',
    email: pharmacy?.email || '',
    is_24h: pharmacy?.is_24h || false,
    description: pharmacy?.description || '',
    latitude: pharmacy?.latitude ?? '',
    longitude: pharmacy?.longitude ?? '',
  });
  // Si solo habia horario en texto y se puede interpretar, se parte de el; si no, de un horario tipo
  const [schedule, setSchedule] = useState(() => ({
    ...emptySchedule(),
    ...(effectiveSchedule(pharmacy) || defaultSchedule()),
  }));
  const [duties, setDuties] = useState(pharmacy?.duty_shifts || []);
  const [saving, setSaving] = useState(false);

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const badSlot = Object.values(schedule).flat().find(s => !s.open || !s.close || s.open === s.close);
    if (badSlot) {
      toast({ title: 'Revisa el horario', description: 'Cada tramo necesita hora de apertura y de cierre distintas.', variant: 'destructive' });
      return;
    }
    const badDuty = duties.find(d => !d.start || (d.end && d.end < d.start));
    if (badDuty) {
      toast({ title: 'Revisa las guardias', description: 'La fecha final no puede ser anterior a la inicial.', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        owner_name: form.owner_name.trim() || undefined,
        address: form.address,
        city: form.city,
        street: form.street,
        reference_point: form.reference_point || undefined,
        phone: form.phone,
        email: form.email || undefined,
        is_24h: form.is_24h,
        weekly_schedule: schedule,
        // Se mantiene el texto para pantallas o integraciones que aun lo lean
        opening_hours: form.is_24h ? 'Abierta 24 horas' : scheduleSummary(schedule),
        duty_shifts: duties
          .map(d => ({ start: d.start, end: d.end || d.start, note: d.note?.trim() || undefined }))
          .sort((a, b) => a.start.localeCompare(b.start)),
        description: form.description || undefined,
        latitude: form.latitude === '' ? undefined : Number(form.latitude),
        longitude: form.longitude === '' ? undefined : Number(form.longitude),
      };
      // El estado de verificación solo lo cambia administración
      const res = await base44.functions.invoke('guardarMiFarmacia', { pharmacy_id: pharmacy.id, ...payload });
      const data = res?.data || res;
      if (data?.error) throw new Error(data.error);
      toast({
        title: data?.resent ? 'Solicitud reenviada' : 'Perfil actualizado',
        description: data?.resent ? 'Tu farmacia vuelve a estar pendiente de verificación.' : undefined,
      });
      onSaved?.({ ...pharmacy, ...payload, estado: data?.estado });
    } catch (err) {
      toast({ title: 'Error', description: err?.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const preview = { ...pharmacy, is_24h: form.is_24h, weekly_schedule: schedule, duty_shifts: duties };

  return (
    <form onSubmit={submit} className="space-y-5">
      <Section title="Datos de la farmacia">
        <div>
          <Label>Nombre *</Label>
          <Input name="name" value={form.name} onChange={handle} className="mt-1" required />
        </div>
        <div>
          <Label>Nombre del propietario</Label>
          <Input name="owner_name" value={form.owner_name} onChange={handle} placeholder="Farmacéutico titular" className="mt-1" />
        </div>
        <div>
          <Label>Dirección *</Label>
          <Input name="address" value={form.address} onChange={handle} className="mt-1" required />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Calle / barrio</Label>
            <Input name="street" value={form.street} onChange={handle} placeholder="Ej: Barrio Caracolas" className="mt-1" />
          </div>
          <div>
            <Label>Ciudad</Label>
            <Input name="city" value={form.city} onChange={handle} className="mt-1" />
          </div>
        </div>
        <div>
          <Label>Referencia cercana</Label>
          <Input
            name="reference_point"
            value={form.reference_point}
            onChange={handle}
            placeholder="Ej: frente al mercado central, al lado de la gasolinera"
            className="mt-1"
          />
          <p className="mt-1 text-xs text-muted-foreground">Un lugar conocido que ayude a encontrarte.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Teléfono</Label>
            <Input name="phone" value={form.phone} onChange={handle} className="mt-1" />
          </div>
          <div>
            <Label>Correo electrónico</Label>
            <Input name="email" type="email" value={form.email} onChange={handle} className="mt-1" />
          </div>
        </div>
        <div>
          <Label>Descripción</Label>
          <Textarea name="description" value={form.description} onChange={handle} placeholder="Servicios, idiomas, cómo llegar…" className="mt-1" rows={3} />
        </div>
      </Section>

      <Section title="Horario" hint="Con este horario se muestra a los clientes si estás abierta o cerrada en cada momento.">
        <div className="flex items-center justify-between gap-3">
          <OpenStatusBadge pharmacy={preview} />
        </div>
        <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
          <div>
            <Label className="cursor-pointer">Abierta 24 horas</Label>
            <p className="text-xs text-muted-foreground">Todos los días, a cualquier hora</p>
          </div>
          <Switch checked={form.is_24h} onCheckedChange={(v) => setForm({ ...form, is_24h: v })} />
        </div>
        {!form.is_24h && <ScheduleEditor value={schedule} onChange={setSchedule} />}
      </Section>

      <Section title="Guardias" hint="Los días de guardia la farmacia aparece como abierta las 24 horas y con el distintivo «De guardia».">
        <DutyShiftsEditor value={duties} onChange={setDuties} />
      </Section>

      <Section title="Ubicación en el mapa" hint="Coordenadas para el mapa y el botón «Cómo llegar».">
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
      </Section>

      <Button type="submit" disabled={saving} className="w-full">
        {saving && <Loader2 className="h-4 w-4 animate-spin" />} Guardar cambios
      </Button>
    </form>
  );
}