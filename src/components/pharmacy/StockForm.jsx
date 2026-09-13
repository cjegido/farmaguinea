import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { store } from '@/lib/dataStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ScanLine, Loader2 } from 'lucide-react';
import BarcodeScanner from '@/components/pharmacy/BarcodeScanner';
import NaturalLanguageAssistant from '@/components/pharmacy/NaturalLanguageAssistant';
import { useToast } from '@/components/ui/use-toast';
import { lookupMedicine } from '@/functions/lookupMedicine';
import * as offlineDb from '@/lib/offlineDb';
import { parseGS1, gs1DateToISO, normalizeGTIN } from '@/lib/gs1Parser';

const FORMAS = ['comprimidos', 'capsulas', 'jarabe', 'crema', 'inyectable', 'otros'];
const CATEGORIAS = ['analgesico', 'antibiotico', 'antihistaminico', 'cardiovascular', 'digestivo', 'respiratorio', 'dermatologico', 'antiparasitario', 'antimalarico', 'vacuna', 'otros'];

export default function StockForm({ pharmacyId, editing, onSaved, onCancel, medicines = [], initialBarcode = '' }) {
  const { toast } = useToast();
  const [barcode, setBarcode] = useState(editing?.medicine?.barcode || '');
  const [medicineId, setMedicineId] = useState(editing?.medicine_id || '');
  const [known, setKnown] = useState(!!editing?.medicine);
  const [med, setMed] = useState({
    name: editing?.medicine?.name || '',
    generic_name: editing?.medicine?.generic_name || '',
    active_ingredient: editing?.medicine?.active_ingredient || '',
    concentration: editing?.medicine?.concentration || '',
    forma_farmaceutica: editing?.medicine?.forma_farmaceutica || 'comprimidos',
    manufacturer: editing?.medicine?.manufacturer || '',
    pais_fabricacion: editing?.medicine?.pais_fabricacion || '',
    registro_sanitario: editing?.medicine?.registro_sanitario || '',
    codigo_nacional: editing?.medicine?.codigo_nacional || '',
    description: editing?.medicine?.description || '',
    requires_prescription: editing?.medicine?.requires_prescription || false,
    category: editing?.medicine?.category || 'otros',
  });
  const [lot, setLot] = useState({
    codigo_lote: editing?.codigo_lote || '',
    fecha_fabricacion: editing?.fecha_fabricacion || '',
    expiry_date: editing?.expiry_date || '',
    quantity: editing?.quantity ?? '',
    price: editing?.price ?? '',
    ubicacion_interna: editing?.ubicacion_interna || '',
  });
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [aiNotFound, setAiNotFound] = useState(false);
  const [manualName, setManualName] = useState('');

  const applyDraft = (draft) => {
    if (draft.matched) {
      setMedicineId(draft.matched.id);
      setBarcode(draft.matched.barcode || barcode);
      setKnown(true);
      setMed({
        name: draft.matched.name || '', generic_name: draft.matched.generic_name || '',
        active_ingredient: draft.matched.active_ingredient || '', concentration: draft.matched.concentration || '',
        forma_farmaceutica: draft.matched.forma_farmaceutica || 'comprimidos', manufacturer: draft.matched.manufacturer || '',
        pais_fabricacion: draft.matched.pais_fabricacion || '', registro_sanitario: draft.matched.registro_sanitario || '',
        codigo_nacional: draft.matched.codigo_nacional || '', description: draft.matched.description || '',
        requires_prescription: !!draft.matched.requires_prescription, category: draft.matched.category || 'otros',
      });
    } else {
      setMed(draft.med);
      setKnown(false);
    }
    setLot(prev => ({ ...prev, quantity: draft.lot.quantity || prev.quantity, price: draft.lot.price || prev.price, expiry_date: draft.lot.expiry_date || prev.expiry_date }));
  };

  const fillFromMedicine = (m) => {
    setMedicineId(m.id);
    if (m.barcode) setBarcode(m.barcode);
    setKnown(true);
    setMed({
      name: m.name || '', generic_name: m.generic_name || '', active_ingredient: m.active_ingredient || '',
      concentration: m.concentration || '', forma_farmaceutica: m.forma_farmaceutica || 'comprimidos',
      manufacturer: m.manufacturer || '', pais_fabricacion: m.pais_fabricacion || '',
      registro_sanitario: m.registro_sanitario || '', codigo_nacional: m.codigo_nacional || '',
      description: m.description || '', requires_prescription: !!m.requires_prescription, category: m.category || 'otros',
    });
  };

  const lookupBarcode = async (code) => {
    if (!code) return;
    setBarcode(code);
    setAiNotFound(false);
    try {
      const found = await store.Medicine.filter({ barcode: code });
      if (found.length > 0) {
        fillFromMedicine(found[0]);
        toast({ title: 'Medicamento reconocido', description: found[0].name });
        return;
      }
    } catch {}
    if (!navigator.onLine) {
      setMedicineId('');
      setKnown(false);
      toast({ title: 'Sin conexion', description: 'Identificacion automatica no disponible. Rellena manualmente.' });
      return;
    }
    setLookingUp(true);
    try {
      const res = await lookupMedicine({ barcode: code });
      const data = res.data || res;
      if (data && data.found && data.medicine) {
        await offlineDb.upsertRecord('Medicine', data.medicine);
        fillFromMedicine(data.medicine);
        toast({ title: 'Identificado por IA', description: data.medicine.name });
      } else {
        setMedicineId('');
        setKnown(false);
        setAiNotFound(true);
        toast({ title: 'No identificado', description: 'Escribe el nombre para buscar de nuevo' });
      }
    } catch (e) {
      setMedicineId('');
      setKnown(false);
      setAiNotFound(true);
      toast({ title: 'Error en la busqueda', description: 'Escribe el nombre para buscar de nuevo' });
    } finally {
      setLookingUp(false);
    }
  };

  const lookupByName = async () => {
    if (!manualName.trim()) return;
    setLookingUp(true);
    try {
      const res = await lookupMedicine({ name: manualName.trim() });
      const data = res.data || res;
      if (data && data.found && data.medicine) {
        await offlineDb.upsertRecord('Medicine', data.medicine);
        fillFromMedicine(data.medicine);
        setAiNotFound(false);
        toast({ title: 'Identificado por IA', description: data.medicine.name });
      } else {
        toast({ title: 'No encontrado', description: 'Rellena los datos manualmente' });
      }
    } catch (e) {
      toast({ title: 'Error', description: 'No se pudo buscar. Rellena manualmente.' });
    } finally {
      setLookingUp(false);
    }
  };

  const processScannedCode = (code) => {
    const parsed = parseGS1(code);
    if (parsed.isGS1 && parsed.gtin) {
      const ean = normalizeGTIN(parsed.gtin);
      if (parsed.lot) setLot(prev => ({ ...prev, codigo_lote: parsed.lot }));
      if (parsed.expiry) {
        const iso = gs1DateToISO(parsed.expiry);
        if (iso) setLot(prev => ({ ...prev, expiry_date: iso }));
      }
      if (parsed.productionDate) {
        const iso = gs1DateToISO(parsed.productionDate);
        if (iso) setLot(prev => ({ ...prev, fecha_fabricacion: iso }));
      }
      lookupBarcode(ean);
    } else {
      lookupBarcode(code);
    }
  };

  const handleScan = (code) => {
    setScanning(false);
    processScannedCode(code);
  };

  useEffect(() => {
    if (initialBarcode) processScannedCode(initialBarcode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!lot.price || lot.quantity === '' || !lot.expiry_date) {
      toast({ title: 'Faltan datos', description: 'Precio, cantidad y caducidad son obligatorios', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      let finalMedId = medicineId;
      if (!finalMedId) {
        if (!med.name || !barcode) {
          toast({ title: 'Faltan datos del medicamento', description: 'Nombre y codigo de barras son obligatorios', variant: 'destructive' });
          setSaving(false);
          return;
        }
        const created = await store.Medicine.create({ ...med, barcode });
        finalMedId = created.id;
      }
      const payload = {
        pharmacy_id: pharmacyId,
        medicine_id: finalMedId,
        price: Number(lot.price),
        quantity: Number(lot.quantity),
        expiry_date: lot.expiry_date,
        fecha_fabricacion: lot.fecha_fabricacion || undefined,
        codigo_lote: lot.codigo_lote || undefined,
        ubicacion_interna: lot.ubicacion_interna || undefined,
        last_updated_by_pharmacy: new Date().toISOString(),
      };
      const prevQty = editing?.id ? (editing.quantity ?? 0) : 0;
      const newQty = Number(lot.quantity);
      if (editing?.id) {
        await store.StockItem.update(editing.id, payload);
        toast({ title: 'Producto actualizado' });
      } else {
        await store.StockItem.create(payload);
        toast({ title: 'Producto añadido' });
      }
      // registrar movimiento de stock
      try {
        const medName = (editing?.medicine?.name) || med.name || 'Medicamento';
        if (!editing?.id && newQty > 0) {
          await store.StockMovement.create({
            pharmacy_id: pharmacyId, medicine_id: finalMedId, medicine_name: medName,
            type: 'entrada', quantity: newQty, date: new Date().toISOString(),
          });
        } else if (editing?.id && newQty !== prevQty) {
          await store.StockMovement.create({
            pharmacy_id: pharmacyId, medicine_id: finalMedId, medicine_name: medName,
            type: newQty > prevQty ? 'entrada' : 'salida', quantity: Math.abs(newQty - prevQty), date: new Date().toISOString(),
          });
        }
      } catch {}
      onSaved?.();
    } catch (err) {
      toast({ title: 'Error', description: err?.message || 'No se pudo guardar', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto">
      <NaturalLanguageAssistant medicines={medicines} onApply={applyDraft} existingItem={editing} />
      <div>
        <Label>Codigo de barras</Label>
        <div className="flex gap-2 mt-1">
          <Input value={barcode} onChange={(e) => setBarcode(e.target.value)} placeholder="EAN/GTIN" className="flex-1" />
          <Button type="button" variant="outline" onClick={() => setScanning(true)}>
            <ScanLine className="h-4 w-4" />
          </Button>
        </div>
        {barcode && !known && !medicineId && (
          <Button type="button" variant="link" size="sm" className="px-0 text-teal-400" onClick={() => lookupBarcode(barcode)}>
            Buscar codigo
          </Button>
        )}
        {lookingUp && (
          <div className="flex items-center gap-2 text-sm text-teal-300 bg-teal-400/10 border border-teal-400/25 rounded-lg px-3 py-2 mt-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Buscando en internet...
          </div>
        )}
        {aiNotFound && !known && !lookingUp && (
          <div className="space-y-2 bg-amber-400/10 border border-amber-400/25 rounded-lg p-3 mt-2">
            <p className="text-sm text-amber-300">No se identifico el codigo. Escribe el nombre del producto:</p>
            <div className="flex gap-2">
              <Input value={manualName} onChange={(e) => setManualName(e.target.value)} placeholder="Nombre del medicamento" className="flex-1" />
              <Button type="button" variant="outline" onClick={lookupByName}>Buscar por nombre</Button>
            </div>
          </div>
        )}
      </div>

      {scanning && <BarcodeScanner onScan={handleScan} onClose={() => setScanning(false)} />}

      <div className={`space-y-3 ${known ? 'opacity-60' : ''}`}>
        <div className="text-xs font-semibold text-teal-300 uppercase tracking-wide">
          {known ? 'Medicamento reconocido' : 'Datos del medicamento'}
        </div>
        <div>
          <Label>Nombre comercial *</Label>
          <Input value={med.name} onChange={(e) => setMed({ ...med, name: e.target.value })} disabled={known} className="mt-1" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Principio activo</Label>
            <Input value={med.active_ingredient} onChange={(e) => setMed({ ...med, active_ingredient: e.target.value })} disabled={known} className="mt-1" />
          </div>
          <div>
            <Label>Concentracion</Label>
            <Input value={med.concentration} onChange={(e) => setMed({ ...med, concentration: e.target.value })} disabled={known} placeholder="500mg" className="mt-1" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Forma farmaceutica</Label>
            <Select value={med.forma_farmaceutica} onValueChange={(v) => setMed({ ...med, forma_farmaceutica: v })} disabled={known}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Selecciona" /></SelectTrigger>
              <SelectContent>{FORMAS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Categoria</Label>
            <Select value={med.category} onValueChange={(v) => setMed({ ...med, category: v })} disabled={known}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Selecciona" /></SelectTrigger>
              <SelectContent>{CATEGORIAS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Laboratorio</Label>
            <Input value={med.manufacturer} onChange={(e) => setMed({ ...med, manufacturer: e.target.value })} disabled={known} className="mt-1" />
          </div>
          <div>
            <Label>Pais fabricacion</Label>
            <Input value={med.pais_fabricacion} onChange={(e) => setMed({ ...med, pais_fabricacion: e.target.value })} disabled={known} className="mt-1" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Registro sanitario</Label>
            <Input value={med.registro_sanitario} onChange={(e) => setMed({ ...med, registro_sanitario: e.target.value })} disabled={known} className="mt-1" />
          </div>
          <div>
            <Label>Codigo nacional</Label>
            <Input value={med.codigo_nacional} onChange={(e) => setMed({ ...med, codigo_nacional: e.target.value })} disabled={known} className="mt-1" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="rx" checked={med.requires_prescription} onChange={(e) => setMed({ ...med, requires_prescription: e.target.checked })} disabled={known} className="accent-teal-400" />
          <Label htmlFor="rx">Requiere receta medica</Label>
        </div>
      </div>

      <div className="space-y-3 border-t border-border pt-3">
        <div className="text-xs font-semibold text-teal-300 uppercase tracking-wide">Datos del lote</div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Precio (XAF) *</Label>
            <Input type="number" value={lot.price} onChange={(e) => setLot({ ...lot, price: e.target.value })} className="mt-1" />
          </div>
          <div>
            <Label>Cantidad *</Label>
            <Input type="number" value={lot.quantity} onChange={(e) => setLot({ ...lot, quantity: e.target.value })} className="mt-1" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Codigo de lote</Label>
            <Input value={lot.codigo_lote} onChange={(e) => setLot({ ...lot, codigo_lote: e.target.value })} className="mt-1" />
          </div>
          <div>
            <Label>Fecha fabricacion</Label>
            <Input type="date" value={lot.fecha_fabricacion} onChange={(e) => setLot({ ...lot, fecha_fabricacion: e.target.value })} className="mt-1" />
          </div>
        </div>
        <div>
          <Label>Fecha caducidad *</Label>
          <Input type="date" value={lot.expiry_date} onChange={(e) => setLot({ ...lot, expiry_date: e.target.value })} className="mt-1" />
        </div>
        <div>
          <Label>Ubicación interna (opcional)</Label>
          <Input value={lot.ubicacion_interna} onChange={(e) => setLot({ ...lot, ubicacion_interna: e.target.value })} placeholder="Estantería / depósito" className="mt-1" />
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <Button type="submit" disabled={saving} className="flex-1 bg-teal-400 hover:bg-teal-300 text-slate-900 font-semibold">
          {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Guardar
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
      </div>
    </form>
  );
}