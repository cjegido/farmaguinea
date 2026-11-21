import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FORMAS } from '@/lib/catalogo';
import { useToast } from '@/components/ui/use-toast';
import { Upload } from '@/components/icons/IconosPanel';

export default function SolicitarMedicamentoDialog({ open, onOpenChange, pharmacyId, onSent }) {
  const [form, setForm] = useState({ nombre_comercial: '', principio_activo: '', concentracion: '', forma: 'comprimido', notas: '' });
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const set = (campo, valor) => setForm((prev) => ({ ...prev, [campo]: valor }));

  const enviar = async () => {
    if (!form.nombre_comercial.trim()) {
      toast({ title: 'Escribe el nombre del medicamento', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      let foto_uri = '';
      if (file) {
        const res = await base44.integrations.Core.UploadPrivateFile({ file });
        foto_uri = res?.file_uri || '';
      }
      const user = await base44.auth.me().catch(() => null);
      await base44.entities.SolicitudMedicamento.create({
        farmacia_id: pharmacyId,
        solicitante_email: user?.email || '',
        nombre_comercial: form.nombre_comercial.trim(),
        principio_activo: form.principio_activo.trim(),
        concentracion: form.concentracion.trim(),
        forma: form.forma,
        foto_url: foto_uri,
        notas: form.notas.trim(),
        estado: 'pendiente',
      });
      toast({ title: 'Solicitud enviada', description: 'Un administrador la revisará.' });
      setForm({ nombre_comercial: '', principio_activo: '', concentracion: '', forma: 'comprimido', notas: '' });
      setFile(null);
      onSent?.();
      onOpenChange(false);
    } catch {
      toast({ title: 'No se pudo enviar la solicitud', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Solicitar alta de medicamento</DialogTitle>
          <DialogDescription>
            Si no encuentras el medicamento en el catálogo, pídelo aquí. Un administrador lo aprobará o lo unirá a uno existente.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label htmlFor="sol-nombre">Nombre comercial</Label>
            <Input id="sol-nombre" value={form.nombre_comercial} onChange={(e) => set('nombre_comercial', e.target.value)} className="mt-1.5 h-11" placeholder="Ej.: Coartem" />
          </div>
          <div>
            <Label htmlFor="sol-principio">Principio activo</Label>
            <Input id="sol-principio" value={form.principio_activo} onChange={(e) => set('principio_activo', e.target.value)} className="mt-1.5 h-11" placeholder="Ej.: artemeter, lumefantrina" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="sol-conc">Concentración</Label>
              <Input id="sol-conc" value={form.concentracion} onChange={(e) => set('concentracion', e.target.value)} className="mt-1.5 h-11" placeholder="Ej.: 20/120 mg" />
            </div>
            <div>
              <Label htmlFor="sol-forma">Forma</Label>
              <select
                id="sol-forma"
                value={form.forma}
                onChange={(e) => set('forma', e.target.value)}
                className="mt-1.5 h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {FORMAS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <Label htmlFor="sol-foto">Foto de la caja (opcional)</Label>
            <label htmlFor="sol-foto" className="mt-1.5 flex h-11 cursor-pointer items-center gap-2 rounded-md border border-dashed border-input px-3 text-sm text-muted-foreground hover:border-primary/50">
              <Upload className="h-4 w-4" /> {file ? file.name : 'Adjuntar foto'}
            </label>
            <input id="sol-foto" type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </div>
          <div>
            <Label htmlFor="sol-notas">Notas (opcional)</Label>
            <Textarea id="sol-notas" value={form.notas} onChange={(e) => set('notas', e.target.value)} rows={2} className="mt-1.5" />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button onClick={enviar} disabled={saving}>{saving ? 'Enviando…' : 'Enviar solicitud'}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}