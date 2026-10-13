import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MapPin, ShieldCheck, LocateFixed, Loader2, Info } from 'lucide-react';
import FieldStatus from './FieldStatus';
import { CITY_NAMES } from './registrationUtils';

const LABEL_CLASS = 'text-sm flex items-center gap-1.5';
const SELECT_CLASS = 'w-full h-9 rounded-md border px-3 text-sm bg-card text-foreground';

export default function PharmacyStep({ form, errors, onChange, duplicate, onDetectCity, detectingCity }) {
  return (
    <div className="space-y-4">
      <div>
        <Label className={LABEL_CLASS}>
          <MapPin className="h-3.5 w-3.5 text-teal-400" /> Ciudad *
        </Label>
        <div className="flex gap-2 mt-1">
          <select
            value={form.city}
            onChange={(e) => onChange('city', e.target.value)}
            className={`${SELECT_CLASS} ${errors.city ? 'border-red-500/60' : 'border-border'}`}
          >
            <option value="">Selecciona una ciudad</option>
            {CITY_NAMES.map((city) => (
              <option key={city} value={city}>{city}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={onDetectCity}
            disabled={detectingCity}
            className="shrink-0 h-9 px-3 rounded-md border border-border bg-card text-muted-foreground hover:text-teal-300 hover:border-teal-400/50 transition flex items-center gap-1.5 text-xs font-medium disabled:opacity-60"
          >
            {detectingCity
              ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
              : <LocateFixed className="h-3.5 w-3.5" />}
            Detectar
          </button>
        </div>
        <FieldStatus
          error={errors.city}
          valid={!!form.city}
          hint="Si no encuentras tu ciudad, elige «Otra»."
          validLabel="Ciudad seleccionada"
        />
      </div>

      <div>
        <Label className={LABEL_CLASS}>
          <ShieldCheck className="h-3.5 w-3.5 text-teal-400" /> Nº Registro Ministerio de Sanidad
        </Label>
        <Input
          placeholder="Ej: MS-2024-00123"
          value={form.ministry_registration_number}
          onChange={(e) => onChange('ministry_registration_number', e.target.value)}
          className="mt-1"
        />
        <FieldStatus hint="Acelera la verificacion. Puedes dejarlo vacio." />
      </div>

      {duplicate && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3">
          <Info className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-100 leading-relaxed">
            Ya esta registrada una farmacia con un nombre muy parecido
            <strong className="font-semibold"> ({duplicate.name}{duplicate.city ? `, ${duplicate.city}` : ''})</strong>.
            Si se trata de tu farmacia, continua con el registro y la vinculemos a tu cuenta.
          </p>
        </div>
      )}
    </div>
  );
}