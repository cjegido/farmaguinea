import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Pill, X, Loader2 } from '@/components/icons/IconosPanel';

const categories = [
  'analgesico', 'antibiotico', 'antihistaminico', 'cardiovascular',
  'digestivo', 'respiratorio', 'dermatologico', 'antiparasitario',
  'antimalarico', 'vacuna', 'otros',
];

export default function ManualMedicineForm({ onSave, onCancel }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    barcode: '',
    dosage: '',
    active_ingredient: '',
    manufacturer: '',
    category: 'otros',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    onSave({
      ...form,
      name: form.name.trim(),
      barcode: form.barcode.trim() || `manual_${Date.now()}`,
    });
  };

  return (
    <Card className="mb-4">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Pill className="h-5 w-5 text-emerald-600" />
            <CardTitle className="text-base">Agregar Medicamento Manual</CardTitle>
          </div>
          <Button variant="ghost" size="icon" onClick={onCancel} disabled={saving}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <Label className="text-xs">Nombre del medicamento *</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ej: Paracetamol"
              className="h-9 text-sm mt-1"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Codigo de barras</Label>
              <Input
                value={form.barcode}
                onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                placeholder="Opcional"
                className="h-9 text-sm mt-1"
              />
            </div>
            <div>
              <Label className="text-xs">Dosis</Label>
              <Input
                value={form.dosage}
                onChange={(e) => setForm({ ...form, dosage: e.target.value })}
                placeholder="Ej: 500mg"
                className="h-9 text-sm mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Principio activo</Label>
              <Input
                value={form.active_ingredient}
                onChange={(e) => setForm({ ...form, active_ingredient: e.target.value })}
                placeholder="Ej: Paracetamol"
                className="h-9 text-sm mt-1"
              />
            </div>
            <div>
              <Label className="text-xs">Laboratorio</Label>
              <Input
                value={form.manufacturer}
                onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
                placeholder="Ej: Sanofi"
                className="h-9 text-sm mt-1"
              />
            </div>
          </div>

          <div>
            <Label className="text-xs">Categoria</Label>
            <Select
              value={form.category}
              onValueChange={(v) => setForm({ ...form, category: v })}
            >
              <SelectTrigger className="h-9 text-sm mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c} value={c} className="text-sm capitalize">
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              className="flex-1 h-9 text-sm"
              onClick={onCancel}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="flex-1 h-9 text-sm bg-emerald-600 hover:bg-emerald-700"
              disabled={saving || !form.name.trim()}
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Continuar al Stock'
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}