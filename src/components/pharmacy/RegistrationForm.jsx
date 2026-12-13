import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Store,
  User,
  Phone,
  MapPin,
  FileText,
  Mail,
  Upload,
  X,
  Loader2,
  CheckCircle2,
  ShieldCheck,
} from '@/components/icons/IconosPanel';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';

const CITIES = [
  'Bata', 'Malabo', 'Ebibeyin', 'Mongomo', 'Evinayong',
  'Aconibe', 'Anisoc', 'Luba', 'Mbini', 'Nsok', 'Otra',
];

export default function RegistrationForm({ onSuccess }) {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    pharmacy_name: '',
    city: '',
    phone: '',
    ministry_registration_number: '',
  });
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});
  const fileInputRef = useRef(null);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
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

  const validate = () => {
    const newErrors = {};
    if (!formData.full_name.trim()) newErrors.full_name = 'Nombre del propietario requerido';
    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Correo no valido';
    }
    if (!formData.pharmacy_name.trim()) newErrors.pharmacy_name = 'Nombre de la farmacia requerido';
    if (!formData.city) newErrors.city = 'Selecciona una ciudad';
    if (!formData.phone.trim()) {
      newErrors.phone = 'Telefono requerido';
    } else if (formData.phone.replace(/[+\s]/g, '').length < 7) {
      newErrors.phone = 'Telefono no valido';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);

    try {
      let healthPermitUrl = '';

      if (file) {
        const uploadResult = await base44.integrations.Core.UploadFile({ file });
        healthPermitUrl = uploadResult.file_url;
      }

      await base44.entities.PharmacyLead.create({
        ...formData,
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
      <Card className="p-8 text-center max-w-md mx-auto">
        <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="h-8 w-8 text-emerald-600" />
        </div>
        <h2 className="text-xl font-bold text-slate-800 mb-2">¡Registro enviado con exito!</h2>
        <p className="text-slate-500 text-sm mb-4">
          Tu solicitud para <strong>{formData.pharmacy_name}</strong> ha sido recibida.
          Nuestro equipo la revisara y te contactara pronto para activar tu cuenta.
        </p>
        <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 inline mr-1 text-emerald-500" />
          Recibiras una confirmacion en <strong>{formData.email}</strong>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 max-w-md mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
          <Store className="h-5 w-5 text-emerald-600" />
        </div>
        <div>
          <h2 className="font-semibold text-lg text-slate-800">Registra tu Farmacia</h2>
          <p className="text-xs text-slate-500">Unete a la red de Farmaguinea</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label className="text-sm flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-slate-400" />
            Nombre del propietario *
          </Label>
          <Input
            placeholder="Ej: Juan Garcia Nzang"
            value={formData.full_name}
            onChange={(e) => handleChange('full_name', e.target.value)}
            className={errors.full_name ? 'border-red-300' : ''}
          />
          {errors.full_name && (
            <p className="text-xs text-red-500 mt-1">{errors.full_name}</p>
          )}
        </div>

        <div>
          <Label className="text-sm flex items-center gap-1.5">
            <Store className="h-3.5 w-3.5 text-slate-400" />
            Nombre de la farmacia *
          </Label>
          <Input
            placeholder="Ej: Farmacia San Jose"
            value={formData.pharmacy_name}
            onChange={(e) => handleChange('pharmacy_name', e.target.value)}
            className={errors.pharmacy_name ? 'border-red-300' : ''}
          />
          {errors.pharmacy_name && (
            <p className="text-xs text-red-500 mt-1">{errors.pharmacy_name}</p>
          )}
        </div>

        <div>
          <Label className="text-sm flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            Ciudad *
          </Label>
          <select
            value={formData.city}
            onChange={(e) => handleChange('city', e.target.value)}
            className={`w-full h-9 rounded-md border px-3 text-sm bg-background ${
              errors.city ? 'border-red-300' : 'border-input'
            }`}
          >
            <option value="">Selecciona una ciudad</option>
            {CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
          {errors.city && (
            <p className="text-xs text-red-500 mt-1">{errors.city}</p>
          )}
        </div>

        <div>
          <Label className="text-sm flex items-center gap-1.5">
            <Phone className="h-3.5 w-3.5 text-slate-400" />
            Telefono de contacto *
          </Label>
          <Input
            type="tel"
            placeholder="Ej: +240 555 123 456"
            value={formData.phone}
            onChange={(e) => handleChange('phone', e.target.value)}
            className={errors.phone ? 'border-red-300' : ''}
          />
          {errors.phone && (
            <p className="text-xs text-red-500 mt-1">{errors.phone}</p>
          )}
        </div>

        <div>
          <Label className="text-sm flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 text-slate-400" />
            Correo electronico
            <span className="text-xs text-slate-400 font-normal">(opcional)</span>
          </Label>
          <Input
            type="email"
            placeholder="Ej: juan@farmaciasanjose.com"
            value={formData.email}
            onChange={(e) => handleChange('email', e.target.value)}
            className={errors.email ? 'border-red-300' : ''}
          />
          {errors.email && (
            <p className="text-xs text-red-500 mt-1">{errors.email}</p>
          )}
        </div>

        <div>
          <Label className="text-sm flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
            Nº Registro Ministerio de Sanidad
          </Label>
          <Input
            placeholder="Ej: MS-2024-00123"
            value={formData.ministry_registration_number}
            onChange={(e) => handleChange('ministry_registration_number', e.target.value)}
          />
        </div>

        <div>
          <Label className="text-sm flex items-center gap-1.5">
            <Upload className="h-3.5 w-3.5 text-slate-400" />
            Certificado / Permiso sanitario
          </Label>
          <p className="text-xs text-slate-400 mb-2">
            Sube una foto o PDF del permiso del Ministerio de Sanidad (max 10 MB)
          </p>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
            className="hidden"
          />

          {file ? (
            <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-lg p-3">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="h-4 w-4 text-emerald-600 shrink-0" />
                <span className="text-sm text-emerald-700 truncate">{file.name}</span>
                <Badge className="bg-emerald-100 text-emerald-700 text-[10px]">
                  {(file.size / 1024 / 1024).toFixed(1)} MB
                </Badge>
              </div>
              <button
                type="button"
                onClick={() => setFile(null)}
                className="text-slate-400 hover:text-red-500 shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="w-full h-20 border-dashed border-2 border-slate-300 hover:border-emerald-400 hover:bg-emerald-50/50 flex flex-col gap-1"
            >
              <Upload className="h-5 w-5 text-slate-400" />
              <span className="text-sm text-slate-500">Haz clic para subir</span>
              <span className="text-xs text-slate-400">JPG, PNG, WebP o PDF</span>
            </Button>
          )}
        </div>

        <Button
          type="submit"
          disabled={submitting}
          className="w-full bg-emerald-600 hover:bg-emerald-700 h-11 text-base"
        >
          {submitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
              Enviando registro...
            </>
          ) : (
            'Enviar Registro'
          )}
        </Button>

        <p className="text-xs text-slate-400 text-center">
          Al enviar, aceptas que revisemos tu solicitud y te contactemos para activar tu cuenta.
        </p>
      </form>
    </Card>
  );
}