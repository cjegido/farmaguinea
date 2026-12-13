import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MapPin, Landmark, Building2 } from '@/components/icons/IconosPanel';
import FieldStatus from './FieldStatus';
import LocationPicker from './LocationPicker';
import { CITY_NAMES } from './registrationUtils';

const LABEL_CLASS = 'flex items-center gap-1.5 text-sm';
const SELECT_CLASS = 'mt-1 h-10 w-full rounded-md border bg-card px-3 text-sm text-foreground';

export default function LocationStep({ form, errors, onChange, onPickLocation }) {
  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="reg-ciudad" className={LABEL_CLASS}>
          <MapPin className="h-3.5 w-3.5 text-primary" /> Ciudad *
        </Label>
        <select
          id="reg-ciudad"
          value={form.city}
          onChange={(e) => onChange('city', e.target.value)}
          className={`${SELECT_CLASS} ${errors.city ? 'border-destructive' : 'border-input'}`}
        >
          <option value="">Selecciona una ciudad</option>
          {CITY_NAMES.map((city) => (
            <option key={city} value={city}>{city}</option>
          ))}
        </select>
        <FieldStatus error={errors.city} hint="Si no aparece tu ciudad, elige «Otra»." />
      </div>

      <div>
        <Label htmlFor="reg-barrio" className={LABEL_CLASS}>
          <Building2 className="h-3.5 w-3.5 text-primary" /> Barrio *
        </Label>
        <Input
          id="reg-barrio"
          placeholder="Ej: Barrio Caracolas"
          value={form.street}
          onChange={(e) => onChange('street', e.target.value)}
          className={`mt-1 h-10 ${errors.street ? 'border-destructive' : ''}`}
        />
        <FieldStatus error={errors.street} hint="Barrio o zona donde está la farmacia." />
      </div>

      <div>
        <Label htmlFor="reg-direccion" className={LABEL_CLASS}>
          <MapPin className="h-3.5 w-3.5 text-primary" /> Dirección *
        </Label>
        <Input
          id="reg-direccion"
          placeholder="Ej: Calle de la Independencia, local 4"
          value={form.address}
          onChange={(e) => onChange('address', e.target.value)}
          className={`mt-1 h-10 ${errors.address ? 'border-destructive' : ''}`}
        />
        <FieldStatus error={errors.address} hint="Calle, número y cualquier detalle útil." />
      </div>

      <div>
        <Label htmlFor="reg-referencia" className={LABEL_CLASS}>
          <Landmark className="h-3.5 w-3.5 text-primary" /> Punto de referencia
        </Label>
        <Input
          id="reg-referencia"
          placeholder="Ej: frente al mercado central"
          value={form.reference_point}
          onChange={(e) => onChange('reference_point', e.target.value)}
          className="mt-1 h-10"
        />
        <FieldStatus hint="Un lugar conocido cerca de la farmacia, ayuda a encontrarte." />
      </div>

      <div>
        <Label className={LABEL_CLASS}>
          <MapPin className="h-3.5 w-3.5 text-primary" /> Ubicación en el mapa *
        </Label>
        <div className="mt-2">
          <LocationPicker
            latitude={form.latitude}
            longitude={form.longitude}
            city={form.city}
            onChange={onPickLocation}
          />
        </div>
        <FieldStatus error={errors.location} />
      </div>
    </div>
  );
}