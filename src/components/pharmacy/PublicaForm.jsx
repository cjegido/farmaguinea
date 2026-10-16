import { useState, useEffect, useRef, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowRight, ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { store } from '@/lib/dataStore';
import { toast } from 'sonner';
import RegistrationStepper from './registration/RegistrationStepper';
import OwnerStep from './registration/OwnerStep';
import PharmacyStep from './registration/PharmacyStep';
import VerifyStep from './registration/VerifyStep';
import { isEmail, isPhone, normalizePhone, normalizeName, nearestCity } from './registration/registrationUtils';

const STEPS = ['Datos y farmacia', 'Ubicacion', 'Verificacion'];

const EMPTY_FORM = {
  full_name: '',
  pharmacy_name: '',
  phone: '',
  email: '',
  city: '',
  ministry_registration_number: '',
};

export default function PublicaForm({ onSuccess }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(EMPTY_FORM);
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [knownPharmacies, setKnownPharmacies] = useState([]);
  const [detectingCity, setDetectingCity] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    store.Pharmacy.list()
      .then(list => setKnownPharmacies(list || []))
      .catch(() => {});
  }, []);

  const update = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: null }));
  };

  // Deteccion de duplicados: avisa si ya existe una farmacia con un nombre muy parecido.
  const duplicate = useMemo(() => {
    const q = normalizeName(form.pharmacy_name);
    if (q.length < 4) return null;
    return knownPharmacies.find(p => {
      const name = normalizeName(p.name);
      return name === q || name.includes(q) || q.includes(name);
    }) || null;
  }, [form.pharmacy_name, knownPharmacies]);

  const detectCity = () => {
    if (!('geolocation' in navigator)) {
      toast.error('Tu dispositivo no permite detectar la ubicacion.');
      return;
    }
    setDetectingCity(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const city = nearestCity(pos.coords.latitude, pos.coords.longitude);
        setDetectingCity(false);
        if (city) {
          update('city', city);
          toast.success(`Ciudad detectada: ${city}`);
        } else {
          toast.error('No pudimos identificar tu ciudad. Seleccionala manualmente.');
        }
      },
      () => {
        setDetectingCity(false);
        toast.error('Activa el permiso de ubicacion o selecciona tu ciudad.');
      },
      { timeout: 8000 }
    );
  };

  const validateStep = (index) => {
    const next = {};
    if (index === 0) {
      if (!form.full_name.trim()) next.full_name = 'Indica el nombre del propietario';
      if (!form.pharmacy_name.trim()) next.pharmacy_name = 'Indica el nombre de la farmacia';
      if (!form.phone.trim()) next.phone = 'Indica un telefono de contacto';
      else if (!isPhone(form.phone)) next.phone = 'El telefono parece incompleto';
      if (!form.email.trim()) next.email = 'El correo es necesario para activar tu cuenta';
      else if (!isEmail(form.email)) next.email = 'Revisa el formato del correo';
    }
    if (index === 1) {
      if (!form.city) next.city = 'Selecciona la ciudad';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const goNext = () => {
    if (validateStep(step)) setStep(s => Math.min(s + 1, STEPS.length - 1));
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(selected.type)) {
      toast.error('Formato no permitido. Usa JPG, PNG, WebP o PDF.');
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      toast.error('El archivo no debe superar los 10 MB.');
      return;
    }
    setFile(selected);
  };

  const handleSubmit = async () => {
    if (!validateStep(0)) { setStep(0); return; }
    if (!validateStep(1)) { setStep(1); return; }

    setSubmitting(true);
    try {
      let healthPermitUrl = '';
      if (file) {
        if (navigator.onLine) {
          const uploadResult = await base44.integrations.Core.UploadPrivateFile({ file });
          healthPermitUrl = uploadResult.file_uri;
        } else {
          toast.warning('Sin conexión: el permiso se enviará al reconectar (sube el archivo de nuevo más tarde).');
        }
      }

      await store.PharmacyLead.create({
        ...form,
        phone: normalizePhone(form.phone),
        email: form.email.trim().toLowerCase(),
        health_permit_url: healthPermitUrl,
        status: 'nuevo',
      });

      setSubmitted(true);
      if (onSuccess) onSuccess();
    } catch (err) {
      toast.error('Error al enviar el registro. Intentalo de nuevo.');
    }
    setSubmitting(false);
  };

  if (submitted) {
    return (
      <div className="bg-card border border-border rounded-xl p-8 text-center">
        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="h-8 w-8 text-primary" />
        </div>
        <h2 className="text-xl font-bold text-foreground mb-2">¡Registro enviado con exito!</h2>
        <p className="text-muted-foreground text-sm mb-4">
          Tu solicitud para <strong className="text-foreground">{form.pharmacy_name}</strong> ha sido recibida.
          Nuestro equipo la revisara y te contactara pronto para activar tu cuenta.
        </p>
        <div className="bg-muted/50 rounded-lg p-3 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 inline mr-1 text-primary" />
          Recibiras el enlace de activacion en <strong className="text-foreground">{form.email}</strong>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-xl p-6 shadow-md shadow-slate-200/60">
      <RegistrationStepper steps={STEPS} current={step} />

      {step === 0 && <OwnerStep form={form} errors={errors} onChange={update} />}
      {step === 1 && (
        <PharmacyStep
          form={form}
          errors={errors}
          onChange={update}
          duplicate={duplicate}
          onDetectCity={detectCity}
          detectingCity={detectingCity}
        />
      )}
      {step === 2 && (
        <VerifyStep
          form={form}
          file={file}
          submitting={submitting}
          onPickFile={() => fileInputRef.current?.click()}
          onRemoveFile={() => setFile(null)}
          onSubmit={handleSubmit}
        />
      )}

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
        className="hidden"
      />

      {step < 2 && (
        <div className="flex items-center gap-3 mt-6">
          {step > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep(s => Math.max(s - 1, 0))}
              className="h-11 rounded-xl border-border bg-transparent"
            >
              <ArrowLeft className="h-4 w-4" /> Atras
            </Button>
          )}
          <Button
            type="button"
            onClick={goNext}
            className="flex-1 h-11 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
          >
            {step === 1 ? 'Revisar y enviar' : 'Continuar'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {step === 2 && (
        <Button
          type="button"
          variant="outline"
          onClick={() => setStep(1)}
          className="w-full mt-3 h-10 rounded-xl border-border bg-transparent"
        >
          <ArrowLeft className="h-4 w-4" /> Atras
        </Button>
      )}
    </div>
  );
}