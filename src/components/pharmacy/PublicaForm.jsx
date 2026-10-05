import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Store, User, Phone, MapPin, FileText, Mail, Upload, X, Loader2, CheckCircle2, ShieldCheck,
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { store } from '@/lib/dataStore';
import { toast } from 'sonner';

const CITIES = ['Bata', 'Malabo', 'Ebibeyin', 'Mongomo', 'Evinayong', 'Aconibe', 'Anisoc', 'Luba', 'Mbini', 'Nsok', 'Otra'];

export default function PublicaForm({ onSuccess }) {
  const [formData, setFormData] = useState({
    full_name: '', email: '', pharmacy_name: '', city: '', phone: '', ministry_registration_number: '',
  });
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});
  const fileInputRef = useRef(null);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: null }));
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(selected.type)) { toast.error('Formato no permitido. Usa JPG, PNG, WebP o PDF.'); return; }
    if (selected.size > 10 * 1024 * 1024) { toast.error('El archivo no debe superar los 10 MB.'); return; }
    setFile(selected);
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.full_name.trim()) newErrors.full_name = 'Nombre del propietario requerido';
    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Correo no valido';
    if (!formData.pharmacy_name.trim()) newErrors.pharmacy_name = 'Nombre de la farmacia requerido';
    if (!formData.city) newErrors.city = 'Selecciona una ciudad';
    if (!formData.phone.trim()) newErrors.phone = 'Telefono requerido';
    else if (formData.phone.replace(/[+\s]/g, '').length < 7) newErrors.phone = 'Telefono no valido';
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
        if (navigator.onLine) {
          const uploadResult = await base44.integrations.Core.UploadPrivateFile({ file });
          healthPermitUrl = uploadResult.file_uri;
        } else {
          toast.warning('Sin conexión: el permiso se enviará al reconectar (sube el archivo de nuevo más tarde).');
        }
      }
      await store.PharmacyLead.create({ ...formData, health_permit_url: healthPermitUrl, status: 'nuevo' });
      setSubmitted(true);
      if (onSuccess) onSuccess();
    } catch (err) {
      toast.error('Error al enviar el registro. Intentalo de nuevo.');
    }
    setSubmitting(false);
  };

  if (submitted) {
    return (
      <div className="bg-card border border-border rounded-2xl p-8 text-center">
        <div className="w-16 h-16 bg-teal-500/15 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="h-8 w-8 text-teal-300" />
        </div>
        <h2 className="text-xl font-bold text-foreground mb-2">¡Registro enviado con exito!</h2>
        <p className="text-muted-foreground text-sm mb-4">
          Tu solicitud para <strong className="text-foreground">{formData.pharmacy_name}</strong> ha sido recibida.
          Nuestro equipo la revisara y te contactara pronto para activar tu cuenta.
        </p>
        <div className="bg-muted/50 rounded-lg p-3 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 inline mr-1 text-teal-400" />
          Recibiras una confirmacion en <strong className="text-foreground">{formData.email || 'tu telefono'}</strong>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-2xl p-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label className="text-sm flex items-center gap-1.5"><User className="h-3.5 w-3.5 text-teal-400" /> Nombre del propietario *</Label>
          <Input placeholder="Ej: Juan Garcia Nzang" value={formData.full_name} onChange={(e) => handleChange('full_name', e.target.value)} className={`mt-1 ${errors.full_name ? 'border-red-500/60' : ''}`} />
          {errors.full_name && <p className="text-xs text-red-400 mt-1">{errors.full_name}</p>}
        </div>
        <div>
          <Label className="text-sm flex items-center gap-1.5"><Store className="h-3.5 w-3.5 text-teal-400" /> Nombre de la farmacia *</Label>
          <Input placeholder="Ej: Farmacia San Jose" value={formData.pharmacy_name} onChange={(e) => handleChange('pharmacy_name', e.target.value)} className={`mt-1 ${errors.pharmacy_name ? 'border-red-500/60' : ''}`} />
          {errors.pharmacy_name && <p className="text-xs text-red-400 mt-1">{errors.pharmacy_name}</p>}
        </div>
        <div>
          <Label className="text-sm flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-teal-400" /> Ciudad *</Label>
          <select value={formData.city} onChange={(e) => handleChange('city', e.target.value)} className={`w-full h-9 rounded-md border px-3 text-sm bg-card text-foreground ${errors.city ? 'border-red-500/60' : 'border-border'}`}>
            <option value="">Selecciona una ciudad</option>
            {CITIES.map((city) => <option key={city} value={city}>{city}</option>)}
          </select>
          {errors.city && <p className="text-xs text-red-400 mt-1">{errors.city}</p>}
        </div>
        <div>
          <Label className="text-sm flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-teal-400" /> Telefono de contacto *</Label>
          <Input type="tel" placeholder="Ej: +240 555 123 456" value={formData.phone} onChange={(e) => handleChange('phone', e.target.value)} className={`mt-1 ${errors.phone ? 'border-red-500/60' : ''}`} />
          {errors.phone && <p className="text-xs text-red-400 mt-1">{errors.phone}</p>}
        </div>
        <div>
          <Label className="text-sm flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-teal-400" /> Correo electronico <span className="text-xs text-muted-foreground font-normal">(opcional)</span></Label>
          <Input type="email" placeholder="Ej: juan@farmaciasanjose.com" value={formData.email} onChange={(e) => handleChange('email', e.target.value)} className={`mt-1 ${errors.email ? 'border-red-500/60' : ''}`} />
          {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email}</p>}
        </div>
        <div>
          <Label className="text-sm flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-teal-400" /> Nº Registro Ministerio de Sanidad</Label>
          <Input placeholder="Ej: MS-2024-00123" value={formData.ministry_registration_number} onChange={(e) => handleChange('ministry_registration_number', e.target.value)} className="mt-1" />
        </div>
        <div>
          <Label className="text-sm flex items-center gap-1.5"><Upload className="h-3.5 w-3.5 text-teal-400" /> Certificado / Permiso sanitario</Label>
          <p className="text-xs text-muted-foreground mb-2">Sube una foto o PDF del permiso del Ministerio de Sanidad (max 10 MB)</p>
          <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf" className="hidden" />
          {file ? (
            <div className="flex items-center justify-between bg-teal-500/10 border border-teal-500/20 rounded-lg p-3">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="h-4 w-4 text-teal-300 shrink-0" />
                <span className="text-sm text-teal-200 truncate">{file.name}</span>
                <span className="text-[10px] text-muted-foreground">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
              </div>
              <button type="button" onClick={() => setFile(null)} className="text-muted-foreground hover:text-red-400 shrink-0"><X className="h-4 w-4" /></button>
            </div>
          ) : (
            <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} className="w-full h-20 border-dashed border-2 border-border hover:border-teal-400/60 hover:bg-teal-500/5 flex flex-col gap-1 bg-transparent">
              <Upload className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Haz clic para subir</span>
              <span className="text-xs text-muted-foreground">JPG, PNG, WebP o PDF</span>
            </Button>
          )}
        </div>
        <Button type="submit" disabled={submitting} className="w-full bg-teal-400 hover:bg-teal-300 text-slate-900 h-11 text-base font-semibold">
          {submitting ? (<><Loader2 className="h-5 w-5 animate-spin mr-2" /> Enviando registro...</>) : 'Enviar Registro'}
        </Button>
        <p className="text-xs text-muted-foreground text-center">Al enviar, aceptas que revisemos tu solicitud y te contactemos para activar tu cuenta.</p>
      </form>
    </div>
  );
}