import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Store, UserRound, Phone, MessageCircle, Mail, Building2 } from '@/components/icons/IconosPanel';
import FieldStatus from './FieldStatus';
import { isEmail, isPhone, localPhone } from './registrationUtils';

const LABEL_CLASS = 'flex items-center gap-1.5 text-sm';

function PhoneField({ id, value, onChange, error, hint, icon: Icon, label, placeholder }) {
  return (
    <div>
      <Label htmlFor={id} className={LABEL_CLASS}>
        <Icon className="h-3.5 w-3.5 text-primary" /> {label}
      </Label>
      <div className="mt-1 flex gap-2">
        <span className="flex h-10 shrink-0 items-center rounded-md border border-input bg-muted px-3 text-sm font-medium text-muted-foreground">
          +240
        </span>
        <Input
          id={id}
          type="tel"
          inputMode="numeric"
          placeholder={placeholder}
          value={localPhone(value)}
          onChange={(e) => onChange(e.target.value)}
          className={`h-10 ${error ? 'border-destructive' : ''}`}
        />
      </div>
      <FieldStatus error={error} valid={isPhone(value)} hint={hint} validLabel="Número correcto" />
    </div>
  );
}

export default function DataStep({ form, errors, onChange }) {
  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="reg-nombre" className={LABEL_CLASS}>
          <Store className="h-3.5 w-3.5 text-primary" /> Nombre de la farmacia *
        </Label>
        <Input
          id="reg-nombre"
          placeholder="Ej: Farmacia San José"
          value={form.name}
          onChange={(e) => onChange('name', e.target.value)}
          className={`mt-1 h-10 ${errors.name ? 'border-destructive' : ''}`}
        />
        <FieldStatus error={errors.name} hint="Es el nombre que verán los clientes en el buscador." />
      </div>

      <div>
        <Label htmlFor="reg-tipo" className={LABEL_CLASS}>
          <Building2 className="h-3.5 w-3.5 text-primary" /> Tipo de establecimiento
        </Label>
        <select
          id="reg-tipo"
          value={form.tipo_establecimiento || 'farmacia'}
          onChange={(e) => onChange('tipo_establecimiento', e.target.value)}
          className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
        >
          <option value="farmacia">Farmacia</option>
          <option value="laboratorio">Laboratorio de análisis</option>
          <option value="centro_salud">Centro de salud</option>
        </select>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          ¿Eres un laboratorio? También puedes unirte para que te encuentren quienes necesitan un análisis.
        </p>
      </div>

      <div>
        <Label htmlFor="reg-titular" className={LABEL_CLASS}>
          <UserRound className="h-3.5 w-3.5 text-primary" /> Farmacéutico titular *
        </Label>
        <Input
          id="reg-titular"
          placeholder="Ej: Juan García Nzang"
          value={form.owner_name}
          onChange={(e) => onChange('owner_name', e.target.value)}
          className={`mt-1 h-10 ${errors.owner_name ? 'border-destructive' : ''}`}
        />
        <FieldStatus error={errors.owner_name} hint="Nombre del propietario o responsable de la farmacia." />
      </div>

      <PhoneField
        id="reg-telefono"
        icon={Phone}
        label="Teléfono *"
        placeholder="555 123 456"
        value={form.phone}
        onChange={(v) => onChange('phone', v)}
        error={errors.phone}
        hint="Guardamos el prefijo +240 automáticamente."
      />

      <PhoneField
        id="reg-whatsapp"
        icon={MessageCircle}
        label="WhatsApp *"
        placeholder="555 123 456"
        value={form.whatsapp}
        onChange={(v) => onChange('whatsapp', v)}
        error={errors.whatsapp}
        hint="Por defecto el mismo número que el teléfono."
      />

      <div>
        <Label htmlFor="reg-correo" className={LABEL_CLASS}>
          <Mail className="h-3.5 w-3.5 text-primary" /> Correo electrónico
          <span className="text-xs font-normal text-muted-foreground">(opcional)</span>
        </Label>
        <Input
          id="reg-correo"
          type="email"
          placeholder="Ej: farmacia@correo.com"
          value={form.email}
          onChange={(e) => onChange('email', e.target.value)}
          className={`mt-1 h-10 ${errors.email ? 'border-destructive' : ''}`}
        />
        <FieldStatus
          error={errors.email}
          valid={isEmail(form.email)}
          hint="Sirve para avisarte de la verificación."
          validLabel="Correo válido"
        />
      </div>
    </div>
  );
}