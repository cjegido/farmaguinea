import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ShieldCheck, AlertTriangle, CircleAlert } from 'lucide-react';

const FORMAS = ['comprimidos', 'capsulas', 'jarabe', 'crema', 'inyectable', 'otros'];
const CATEGORIAS = ['analgesico', 'antibiotico', 'antihistaminico', 'cardiovascular', 'digestivo', 'respiratorio', 'dermatologico', 'antiparasitario', 'antimalarico', 'vacuna', 'otros'];

const SOURCE_LABELS = {
  local_database: 'Catálogo Farmaguinea',
  upcitemdb: 'Base de datos de códigos',
  openfoodfacts: 'Parafarmacia (Open Food Facts)',
  ai: 'Identificación por IA',
};

export function ConfidenceBadge({ confidence, source }) {
  const level = confidence >= 0.9 ? 'high' : confidence >= 0.7 ? 'medium' : 'low';
  const config = {
    high: { icon: ShieldCheck, color: 'text-emerald-300', bg: 'bg-emerald-400/10', border: 'border-emerald-400/30', label: 'Alta confianza' },
    medium: { icon: AlertTriangle, color: 'text-amber-300', bg: 'bg-amber-400/10', border: 'border-amber-400/30', label: 'Confianza media' },
    low: { icon: CircleAlert, color: 'text-red-300', bg: 'bg-red-400/10', border: 'border-red-400/30', label: 'Confianza baja' },
  }[level];
  const Icon = config.icon;
  return (
    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.bg} ${config.border} border ${config.color}`}>
      <Icon className="h-3.5 w-3.5" />
      {config.label}
      {source && <span className="opacity-70">· {SOURCE_LABELS[source] || source}</span>}
    </div>
  );
}

export default function MedicineProposalCard({ med, setMed, confidence, source, editable = true }) {
  const update = (field, value) => setMed(prev => ({ ...prev, [field]: value }));

  return (
    <div className="glow-card rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-teal-300 uppercase tracking-wide">Medicamento identificado</span>
        <ConfidenceBadge confidence={confidence} source={source} />
      </div>

      <div>
        <Label>Nombre comercial *</Label>
        <Input value={med.name || ''} onChange={(e) => update('name', e.target.value)} disabled={!editable} className="mt-1" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Principio activo</Label>
          <Input value={med.active_ingredient || ''} onChange={(e) => update('active_ingredient', e.target.value)} disabled={!editable} className="mt-1" />
        </div>
        <div>
          <Label>Concentración</Label>
          <Input value={med.concentration || ''} onChange={(e) => update('concentration', e.target.value)} disabled={!editable} placeholder="500mg" className="mt-1" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Forma farmacéutica</Label>
          <Select value={med.forma_farmaceutica || 'otros'} onValueChange={(v) => update('forma_farmaceutica', v)} disabled={!editable}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{FORMAS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label>Categoría</Label>
          <Select value={med.category || 'otros'} onValueChange={(v) => update('category', v)} disabled={!editable}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>{CATEGORIAS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Laboratorio</Label>
          <Input value={med.manufacturer || ''} onChange={(e) => update('manufacturer', e.target.value)} disabled={!editable} className="mt-1" />
        </div>
        <div>
          <Label>País fabricación</Label>
          <Input value={med.pais_fabricacion || ''} onChange={(e) => update('pais_fabricacion', e.target.value)} disabled={!editable} className="mt-1" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Registro sanitario</Label>
          <Input value={med.registro_sanitario || ''} onChange={(e) => update('registro_sanitario', e.target.value)} disabled={!editable} className="mt-1" />
        </div>
        <div>
          <Label>Código nacional</Label>
          <Input value={med.codigo_nacional || ''} onChange={(e) => update('codigo_nacional', e.target.value)} disabled={!editable} className="mt-1" />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="rx"
          checked={!!med.requires_prescription}
          onChange={(e) => update('requires_prescription', e.target.checked)}
          disabled={!editable}
          className="accent-teal-400"
        />
        <Label htmlFor="rx">Requiere receta médica</Label>
      </div>
    </div>
  );
}