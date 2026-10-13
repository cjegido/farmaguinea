import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { User, Store, Phone, Mail } from 'lucide-react';
import FieldStatus from './FieldStatus';
import { isEmail, isPhone } from './registrationUtils';

const LABEL_CLASS = 'text-sm flex items-center gap-1.5';

export default function OwnerStep({ form, errors, onChange }) {
  return (
    <div className="space-y-4">
      <div>
        <Label className={LABEL_CLASS}>
          <User className="h-3.5 w-3.5 text-teal-400" /> Nombre del propietario *
        </Label>
        <Input
          placeholder="Ej: Juan Garcia Nzang"
          value={form.full_name}
          onChange={(e) => onChange('full_name', e.target.value)}
          className={`mt-1 ${errors.full_name ? 'border-red-500/60' : ''}`}
        />
        <FieldStatus error={errors.full_name} hint="Tal como figura en tu documento de identidad." />
      </div>

      <div>
        <Label className={LABEL_CLASS}>
          <Store className="h-3.5 w-3.5 text-teal-400" /> Nombre de la farmacia *
        </Label>
        <Input
          placeholder="Ej: Farmacia San Jose"
          value={form.pharmacy_name}
          onChange={(e) => onChange('pharmacy_name', e.target.value)}
          className={`mt-1 ${errors.pharmacy_name ? 'border-red-500/60' : ''}`}
        />
        <FieldStatus error={errors.pharmacy_name} hint="Usaremos este nombre en el buscador publico." />
      </div>

      <div>
        <Label className={LABEL_CLASS}>
          <Phone className="h-3.5 w-3.5 text-teal-400" /> Telefono de contacto *
        </Label>
        <Input
          type="tel"
          placeholder="Ej: 555 123 456"
          value={form.phone}
          onChange={(e) => onChange('phone', e.target.value)}
          className={`mt-1 ${errors.phone ? 'border-red-500/60' : ''}`}
        />
        <FieldStatus
          error={errors.phone}
          valid={isPhone(form.phone)}
          hint="Solo el numero local: guardaremos el prefijo +240 automaticamente."
        />
      </div>

      <div>
        <Label className={LABEL_CLASS}>
          <Mail className="h-3.5 w-3.5 text-teal-400" /> Correo electronico *
        </Label>
        <Input
          type="email"
          placeholder="Ej: juan@farmaciasanjose.com"
          value={form.email}
          onChange={(e) => onChange('email', e.target.value)}
          className={`mt-1 ${errors.email ? 'border-red-500/60' : ''}`}
        />
        <FieldStatus
          error={errors.email}
          valid={isEmail(form.email)}
          hint="Aqui recibiras el enlace para activar tu cuenta."
          validLabel="Correo valido"
        />
      </div>
    </div>
  );
}