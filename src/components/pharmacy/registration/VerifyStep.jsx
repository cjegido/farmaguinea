import { Button } from '@/components/ui/button';
import { Upload, X, FileText, Loader2, ShieldCheck, Check } from 'lucide-react';

const ROWS = [
  ['Propietario', 'full_name'],
  ['Farmacia', 'pharmacy_name'],
  ['Ciudad', 'city'],
  ['Telefono', 'phone'],
  ['Correo', 'email'],
];

export default function VerifyStep({ form, file, submitting, onPickFile, onRemoveFile, onSubmit }) {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
          <Check className="h-4 w-4 text-teal-400" /> Revisa tus datos
        </p>
        <div className="mt-3 rounded-xl border border-border bg-card/50 divide-y divide-border">
          {ROWS.map(([label, key]) => (
            <div key={key} className="flex items-start justify-between gap-4 px-3.5 py-2.5">
              <span className="text-xs text-muted-foreground">{label}</span>
              <span className="text-xs font-medium text-foreground text-right break-all">
                {form[key] || '—'}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-teal-400" /> Certificado / Permiso sanitario
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Sube una foto o PDF del permiso del Ministerio de Sanidad (max 10 MB). Acelera la verificacion.
        </p>

        {file ? (
          <div className="flex items-center justify-between bg-teal-500/10 border border-teal-500/20 rounded-lg p-3 mt-3">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="h-4 w-4 text-teal-300 shrink-0" />
              <span className="text-sm text-teal-200 truncate">{file.name}</span>
              <span className="text-[10px] text-muted-foreground">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
            </div>
            <button type="button" onClick={onRemoveFile} className="text-muted-foreground hover:text-red-400 shrink-0">
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            onClick={onPickFile}
            className="w-full h-20 mt-3 border-dashed border-2 border-border hover:border-teal-400/60 hover:bg-teal-500/5 flex flex-col gap-1 bg-transparent"
          >
            <Upload className="h-5 w-5 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Haz clic para subir</span>
            <span className="text-xs text-muted-foreground">JPG, PNG, WebP o PDF</span>
          </Button>
        )}
      </div>

      <Button
        type="button"
        onClick={onSubmit}
        disabled={submitting}
        className="w-full bg-teal-400 hover:bg-teal-300 text-slate-900 h-11 text-base font-semibold"
      >
        {submitting
          ? (<><Loader2 className="h-5 w-5 animate-spin mr-2" /> Enviando registro...</>)
          : 'Enviar Registro'}
      </Button>

      <p className="text-xs text-muted-foreground text-center">
        Al enviar, aceptas que revisemos tu solicitud y te contactemos para activar tu cuenta.
      </p>
    </div>
  );
}