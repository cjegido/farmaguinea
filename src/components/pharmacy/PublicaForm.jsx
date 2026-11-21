import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowRight, ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { toast } from 'sonner';
import RegistrationStepper from './registration/RegistrationStepper';
import DataStep from './registration/DataStep';
import LocationStep from './registration/LocationStep';
import ScheduleStep from './registration/ScheduleStep';
import ServiciosStep from './registration/ServiciosStep';
import DocumentsStep from './registration/DocumentsStep';
import { isEmail, isPhone, normalizePhone } from './registration/registrationUtils';
import { defaultSchedule } from '@/lib/openingHours';
import { waSoporte, HORARIO_SOPORTE } from '@/lib/contacto';

const STEPS = ['Datos', 'Ubicación', 'Horario', 'Servicios', 'Documentos'];

const EMPTY_FORM = {
  name: '',
  tipo_establecimiento: 'farmacia',
  owner_name: '',
  phone: '',
  whatsapp: '',
  email: '',
  city: '',
  street: '',
  address: '',
  reference_point: '',
  latitude: '',
  longitude: '',
  is_24h: false,
  license_number: '',
};

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

export default function PublicaForm({ onSuccess }) {
  const { user } = useAuth();
  // Enlace de invitación: se conserva hasta el envío del registro
  const invitacionCodigo = new URLSearchParams(window.location.search).get('inv') || '';
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ ...EMPTY_FORM, email: user?.email || '' });
  const [schedule, setSchedule] = useState(defaultSchedule());
  const [duties, setDuties] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [permitFile, setPermitFile] = useState(null);
  const [facadeFile, setFacadeFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const permitInput = useRef(null);
  const facadeInput = useRef(null);

  const update = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      // El WhatsApp es por defecto el mismo número que el teléfono
      if (field === 'phone' && (!prev.whatsapp || prev.whatsapp === prev.phone)) next.whatsapp = value;
      return next;
    });
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: null }));
  };

  const pickFile = (file, setter) => {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error('Formato no permitido. Usa JPG, PNG, WebP o PDF.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('El archivo no debe superar los 10 MB.');
      return;
    }
    setter(file);
  };

  const validate = (index) => {
    const next = {};
    if (index === 0) {
      if (!form.name.trim()) next.name = 'Indica el nombre de la farmacia';
      if (!form.owner_name.trim()) next.owner_name = 'Indica el farmacéutico titular';
      if (!form.phone.trim()) next.phone = 'Indica un teléfono';
      else if (!isPhone(form.phone)) next.phone = 'El teléfono parece incompleto';
      if (!form.whatsapp.trim()) next.whatsapp = 'Indica un número de WhatsApp';
      else if (!isPhone(form.whatsapp)) next.whatsapp = 'El número parece incompleto';
      if (form.email.trim() && !isEmail(form.email)) next.email = 'Revisa el formato del correo';
    }
    if (index === 1) {
      if (!form.city) next.city = 'Selecciona la ciudad';
      if (!form.street.trim()) next.street = 'Indica el barrio';
      if (!form.address.trim()) next.address = 'Indica la dirección';
      if (typeof form.latitude !== 'number') next.location = 'Marca la ubicación de tu farmacia en el mapa';
    }
    if (index === 2 && !form.is_24h) {
      const hasOpenDay = Object.values(schedule).some((slots) => Array.isArray(slots) && slots.length > 0);
      if (!hasOpenDay) next.schedule = 'Indica al menos un día de apertura';
    }
    if (index === 4) {
      if (!form.license_number.trim()) next.license_number = 'Indica el número de licencia';
      if (!permitFile) next.permit = 'Adjunta la foto del permiso sanitario';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const goNext = () => {
    if (validate(step)) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const handleSubmit = async () => {
    for (const i of [0, 1, 2, 4]) {
      if (!validate(i)) {
        setStep(i);
        return;
      }
    }
    setSubmitting(true);
    try {
      const permit = await base44.integrations.Core.UploadPrivateFile({ file: permitFile });
      let facadeUrl = '';
      if (facadeFile) {
        const facade = await base44.integrations.Core.UploadPrivateFile({ file: facadeFile });
        facadeUrl = facade.file_uri;
      }

      const res = await base44.functions.invoke('registrarFarmacia', {
        name: form.name.trim(),
        tipo_establecimiento: form.tipo_establecimiento || 'farmacia',
        owner_name: form.owner_name.trim(),
        phone: normalizePhone(form.phone),
        whatsapp: normalizePhone(form.whatsapp),
        email: form.email.trim().toLowerCase(),
        city: form.city,
        street: form.street.trim(),
        address: form.address.trim(),
        reference_point: form.reference_point.trim(),
        latitude: typeof form.latitude === 'number' ? form.latitude : undefined,
        longitude: typeof form.longitude === 'number' ? form.longitude : undefined,
        weekly_schedule: schedule,
        duty_shifts: duties.filter((d) => d.start),
        is_24h: !!form.is_24h,
        license_number: form.license_number.trim(),
        invitacion_codigo: invitacionCodigo,
        health_permit_url: permit.file_uri,
        facade_photo_url: facadeUrl,
        servicios: servicios
          .filter((s) => s.servicio_id)
          .map((s) => ({ servicio_id: s.servicio_id, precio_xaf: Number(s.precio_xaf) || 0 })),
      });
      const data = res?.data || res;
      if (data?.error) throw new Error(data.error);

      setSubmitted(true);
      onSuccess?.();
    } catch (err) {
      toast.error(err?.message || 'No pudimos enviar la solicitud. Inténtalo de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="surface p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <CheckCircle2 className="h-8 w-8 text-primary" />
        </div>
        <h2 className="mt-4 text-xl font-bold tracking-tight text-foreground">Solicitud enviada</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          <strong className="font-semibold text-foreground">{form.name}</strong> queda pendiente de verificación.
          Ya puedes cargar tu stock, pero todavía no aparecerás en el buscador público.
        </p>
        <div className="mt-4 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
          <ShieldCheck className="mr-1 inline h-4 w-4 text-primary" />
          Revisaremos tu permiso sanitario y activaremos tu farmacia en el buscador.
        </div>
        <Button className="mt-6 h-11 w-full" onClick={() => window.location.assign('/mi-farmacia')}>
          Ir a mi farmacia <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="surface p-6">
      <RegistrationStepper steps={STEPS} current={step} />

      {step === 0 && <DataStep form={form} errors={errors} onChange={update} />}
      {step === 1 && (
        <LocationStep
          form={form}
          errors={errors}
          onChange={update}
          onPickLocation={({ latitude, longitude }) => {
            setForm((prev) => ({ ...prev, latitude, longitude }));
            if (errors.location) setErrors((prev) => ({ ...prev, location: null }));
          }}
        />
      )}
      {step === 2 && (
        <>
          <ScheduleStep
            form={form}
            schedule={schedule}
            duties={duties}
            onChange={update}
            onSchedule={setSchedule}
            onDuties={setDuties}
          />
          {errors.schedule && <p className="mt-2 text-xs text-destructive">{errors.schedule}</p>}
        </>
      )}
      {step === 3 && <ServiciosStep seleccion={servicios} onChange={setServicios} />}
      {step === 4 && (
        <DocumentsStep
          form={form}
          errors={errors}
          onChange={update}
          permitFile={permitFile}
          facadeFile={facadeFile}
          onPickPermit={() => permitInput.current?.click()}
          onPickFacade={() => facadeInput.current?.click()}
          onClearPermit={() => setPermitFile(null)}
          onClearFacade={() => setFacadeFile(null)}
          onSubmit={handleSubmit}
          submitting={submitting}
        />
      )}

      <input
        ref={permitInput}
        type="file"
        aria-label="Foto de la licencia sanitaria"
        accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
        className="hidden"
        onChange={(e) => { pickFile(e.target.files?.[0], setPermitFile); e.target.value = ''; }}
      />
      <input
        ref={facadeInput}
        type="file"
        aria-label="Foto de la fachada"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => { pickFile(e.target.files?.[0], setFacadeFile); e.target.value = ''; }}
      />

      {step < STEPS.length - 1 && (
        <div className="mt-6 flex items-center gap-3">
          {step > 0 && (
            <Button type="button" variant="outline" onClick={() => setStep((s) => Math.max(s - 1, 0))} className="h-11">
              <ArrowLeft className="h-4 w-4" /> Atrás
            </Button>
          )}
          <Button type="button" onClick={goNext} className="h-11 flex-1 font-semibold">
            {step === 3 ? 'Documentos' : 'Continuar'} <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {step === STEPS.length - 1 && (
        <Button type="button" variant="outline" onClick={() => setStep(3)} className="mt-3 h-10 w-full">
          <ArrowLeft className="h-4 w-4" /> Atrás
        </Button>
      )}

      <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
        ¿Necesitas ayuda?{' '}
        <a
          href={waSoporte()}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-primary underline underline-offset-4"
        >
          Escríbenos por WhatsApp
        </a>{' '}
        ({HORARIO_SOPORTE})
      </p>
    </div>
  );
}