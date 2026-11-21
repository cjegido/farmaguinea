import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { FileText, ImagePlus, X, Loader2, ShieldCheck, Check, BadgeCheck, MapPin, Phone } from '@/components/icons/IconosPanel';
import FieldStatus from './FieldStatus';

function UploadBox({ label, hint, fileName, onPick, onClear, required }) {
  return (
    <div>
      <Label className="flex items-center gap-1.5 text-sm">
        {label} {required ? '*' : <span className="text-xs font-normal text-muted-foreground">(opcional)</span>}
      </Label>
      {fileName ? (
        <div className="mt-1 flex items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2.5">
          <span className="flex min-w-0 items-center gap-2 text-sm text-foreground">
            <Check className="h-4 w-4 shrink-0 text-primary" />
            <span className="truncate">{fileName}</span>
          </span>
          <button type="button" onClick={onClear} aria-label="Quitar archivo" className="rounded-md p-1 text-muted-foreground hover:bg-muted">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onPick}
          className="mt-1 flex w-full items-center gap-3 rounded-lg border border-dashed border-input px-3 py-3 text-left transition-colors hover:border-primary/40"
        >
          <ImagePlus className="h-5 w-5 shrink-0 text-primary" />
          <span className="text-sm text-muted-foreground">{hint}</span>
        </button>
      )}
    </div>
  );
}

const ROWS = [
  ['Farmacia', 'name'],
  ['Titular', 'owner_name'],
  ['Ciudad', 'city'],
  ['Barrio', 'street'],
  ['Dirección', 'address'],
  ['Teléfono', 'phone'],
  ['Licencia', 'license_number'],
];

export default function DocumentsStep({
  form, errors, onChange,
  permitFile, facadeFile,
  onPickPermit, onPickFacade, onClearPermit, onClearFacade,
  onSubmit, submitting,
}) {
  return (
    <div className="space-y-5">
      <div>
        <Label htmlFor="reg-licencia" className="flex items-center gap-1.5 text-sm">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Nº de licencia sanitaria *
        </Label>
        <Input
          id="reg-licencia"
          placeholder="Ej: MS-2024-00123"
          value={form.license_number}
          onChange={(e) => onChange('license_number', e.target.value)}
          className={`mt-1 h-10 ${errors.license_number ? 'border-destructive' : ''}`}
        />
        <FieldStatus error={errors.license_number} hint="Tal como figura en tu permiso del Ministerio de Sanidad." />
      </div>

      <UploadBox
        label="Foto del permiso sanitario"
        required
        hint="Sube una foto o PDF del permiso del Ministerio de Sanidad."
        fileName={permitFile?.name}
        onPick={onPickPermit}
        onClear={onClearPermit}
      />
      <FieldStatus error={errors.permit} />
      <p className="-mt-3 text-xs text-muted-foreground">Se guarda de forma privada: solo lo ve administración.</p>

      <UploadBox
        label="Foto de la fachada"
        hint="Una foto del exterior ayuda a que te reconozcan."
        fileName={facadeFile?.name}
        onPick={onPickFacade}
        onClear={onClearFacade}
      />

      <div>
        <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          <BadgeCheck className="h-4 w-4 text-primary" /> Revisa tu solicitud
        </p>
        <div className="mt-2 divide-y divide-border rounded-lg border border-border bg-card">
          {ROWS.map(([label, key]) => (
            <div key={key} className="flex items-start justify-between gap-4 px-3.5 py-2.5">
              <span className="text-xs text-muted-foreground">{label}</span>
              <span className="break-all text-right text-xs font-medium text-foreground">
                {form[key] || '—'}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {form.reference_point && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{form.reference_point}</span>}
          {form.whatsapp && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />WhatsApp {form.whatsapp}</span>}
          {typeof form.latitude === 'number' && <span className="flex items-center gap-1"><FileText className="h-3 w-3" />Ubicación marcada</span>}
        </div>
      </div>

      <p className="rounded-lg bg-muted/60 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
        Al enviar, tu farmacia queda <strong className="font-semibold text-foreground">pendiente de verificación</strong>.
        Podrás cargar tu stock desde el panel, pero no aparecerás en el buscador hasta que la aprobemos.
      </p>

      <Button type="button" onClick={onSubmit} disabled={submitting} className="h-11 w-full font-semibold">
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
        {submitting ? 'Enviando solicitud…' : 'Enviar solicitud'}
      </Button>
    </div>
  );
}