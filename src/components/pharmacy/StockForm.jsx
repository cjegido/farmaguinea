import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { store } from '@/lib/dataStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScanLine, Loader2, Sparkles, Keyboard, CheckCircle2, Package, AlertTriangle, ArrowLeft } from 'lucide-react';
import BarcodeScanner from '@/components/pharmacy/BarcodeScanner';
import NaturalLanguageAssistant from '@/components/pharmacy/NaturalLanguageAssistant';
import MedicineProposalCard, { ConfidenceBadge } from '@/components/pharmacy/MedicineProposalCard';
import { useToast } from '@/components/ui/use-toast';
import * as offlineDb from '@/lib/offlineDb';
import { parseGS1, gs1DateToISO, normalizeGTIN } from '@/lib/gs1Parser';
import { sanitizeMedicine } from '@/lib/medicineSanitize';

const emptyMed = () => ({
  name: '', generic_name: '', active_ingredient: '', concentration: '',
  forma_farmaceutica: 'otros', manufacturer: '', pais_fabricacion: '',
  registro_sanitario: '', codigo_nacional: '', description: '',
  requires_prescription: false, category: 'otros', barcode: '',
});

export default function StockForm({ pharmacyId, editing, onSaved, onCancel, medicines = [], initialBarcode = '' }) {
  const { toast } = useToast();
  const isEditing = !!editing;

  const [phase, setPhase] = useState(isEditing ? 'stock' : 'identify');
  const [mode, setMode] = useState(null); // 'scan' | 'nl' | 'manual'
  const [scanning, setScanning] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState(null);
  const [proposal, setProposal] = useState(null); // { confidence, source, existing_id }
  const [duplicate, setDuplicate] = useState(null); // { type, medicine }
  const [barcode, setBarcode] = useState(editing?.medicine?.barcode || '');
  const [searchTerm, setSearchTerm] = useState('');
  const [medicineId, setMedicineId] = useState(editing?.medicine_id || '');
  const [med, setMed] = useState(editing?.medicine ? {
    ...emptyMed(),
    ...Object.fromEntries(Object.entries(editing.medicine).filter(([k]) => k in emptyMed())),
  } : emptyMed());
  const [lot, setLot] = useState({
    codigo_lote: editing?.codigo_lote || '',
    fecha_fabricacion: editing?.fecha_fabricacion || '',
    expiry_date: editing?.expiry_date || '',
    quantity: editing?.quantity ?? '',
    price: editing?.price ?? '',
    ubicacion_interna: editing?.ubicacion_interna || '',
  });
  const [saving, setSaving] = useState(false);

  // --- Lookup helpers ---

  const handleLookupResult = (data) => {
    setLookupError(null);
    if (data && data.found && data.medicine) {
      setMed({ ...emptyMed(), ...data.medicine });
      setBarcode(data.medicine.barcode || barcode);
      setProposal({
        confidence: data.confidence ?? 0.5,
        source: data.source,
        existing_id: data.existing_id || null,
      });
      if (data.existing_id) {
        setMedicineId(data.existing_id);
      }
      if (data.search_term) {
        setSearchTerm(data.search_term);
      }
      // Cachear localmente para offline
      if (data.medicine.id) {
        offlineDb.upsertRecord('Medicine', data.medicine);
      }
    } else {
      setProposal(null);
      setLookupError('not_found');
    }
  };

  const lookupBarcode = async (code) => {
    if (!code) return;
    setBarcode(code);
    setSearchTerm(code);
    setLookingUp(true);
    setLookupError(null);
    setProposal(null);
    setDuplicate(null);

    // 1. Caché local primero (offline-first)
    try {
      const found = await store.Medicine.filter({ barcode: code });
      if (found.length > 0) {
        handleLookupResult({
          found: true, confidence: 1.0, source: 'local_database',
          existing_id: found[0].id, medicine: found[0],
        });
        setLookingUp(false);
        return;
      }
    } catch {}

    // 2. Sin conexión → no se puede identificar automáticamente
    if (!navigator.onLine) {
      setLookingUp(false);
      setLookupError('offline');
      return;
    }

    // 3. Backend lookupMedicine
    try {
      const res = await base44.functions.invoke('lookupMedicine', { barcode: code });
      handleLookupResult(res.data || res);
    } catch (e) {
      setLookupError('api_error');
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

  // Auto-lookup si llega initialBarcode (desde QuickScanDialog)
  useEffect(() => {
    if (initialBarcode && !isEditing) {
      setMode('scan');
      processScannedCode(initialBarcode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Deduplicación ---

  const findDuplicate = async (medData, bar) => {
    // 1. Barcode exacto
    if (bar) {
      const byBarcode = await store.Medicine.filter({ barcode: bar });
      if (byBarcode.length > 0) return { type: 'exact', medicine: byBarcode[0] };
    }
    // 2. Coincidencia por campos (solo si todos los clave están presentes)
    const fields = ['generic_name', 'active_ingredient', 'concentration', 'forma_farmaceutica', 'manufacturer'];
    const allPresent = fields.every(f => medData[f] && String(medData[f]).trim());
    if (allPresent) {
      const query = {};
      fields.forEach(f => query[f] = medData[f]);
      const byFields = await store.Medicine.filter(query);
      if (byFields.length > 0) return { type: 'possible', medicine: byFields[0] };
    }
    return null;
  };

  // Aprendizaje: guardar sinónimo + registrar confirmación de fuente
  const learnIdentification = async (existingId) => {
    if (!navigator.onLine || !searchTerm) return;
    try {
      await base44.functions.invoke('confirmMedicineIdentification', {
        existing_id: existingId,
        search_term: searchTerm,
        source: proposal?.source,
        medicine_data: med,
      });
    } catch {}
  };

  const confirmMedicine = async () => {
    if (!med.name || !med.name.trim()) {
      toast({ title: 'Falta el nombre', description: 'El nombre comercial es obligatorio', variant: 'destructive' });
      return;
    }

    // Si el lookup ya encontró un medicamento existente, usarlo y aprender
    if (proposal?.existing_id) {
      setMedicineId(proposal.existing_id);
      await learnIdentification(proposal.existing_id);
      setPhase('stock');
      return;
    }

    setSaving(true);
    try {
      const dup = await findDuplicate(med, barcode);
      if (dup) {
        setDuplicate(dup);
        setSaving(false);
        return;
      }
      await createMedicine();
    } catch (e) {
      toast({ title: 'Error', description: 'No se pudo verificar duplicados', variant: 'destructive' });
      setSaving(false);
    }
  };

  const useExistingDuplicate = async () => {
    setMedicineId(duplicate.medicine.id);
    setMed({ ...emptyMed(), ...duplicate.medicine });
    if (duplicate.medicine.barcode) setBarcode(duplicate.medicine.barcode);
    const dupId = duplicate.medicine.id;
    setDuplicate(null);
    await learnIdentification(dupId);
    setPhase('stock');
  };

  const createMedicine = async () => {
    const payload = sanitizeMedicine({ ...med, barcode: barcode || med.barcode || '' });
    try {
      if (navigator.onLine) {
        // Backend crea el medicamento + aprende (sinónimo, source hit)
        const res = await base44.functions.invoke('confirmMedicineIdentification', {
          medicine_data: payload,
          search_term: searchTerm,
          source: proposal?.source,
        });
        const data = res.data || res;
        if (data?.medicine_id) {
          setMedicineId(data.medicine_id);
          offlineDb.upsertRecord('Medicine', { ...payload, id: data.medicine_id });
        } else {
          throw new Error('No se recibió medicine_id');
        }
      } else {
        // Offline: crear localmente, el aprendizaje ocurrirá en la próxima identificación online
        const created = await store.Medicine.create(payload);
        setMedicineId(created.id);
      }
    } catch {
      // Fallback: crear localmente
      try {
        const created = await store.Medicine.create(payload);
        setMedicineId(created.id);
      } catch (e2) {
        toast({ title: 'Error al crear medicamento', description: e2?.message, variant: 'destructive' });
        setSaving(false);
        return;
      }
    }
    setDuplicate(null);
    setSaving(false);
    setPhase('stock');
  };

  // --- Guardar stock ---

  const handleSaveStock = async (e) => {
    e.preventDefault();
    if (!lot.price || lot.quantity === '' || !lot.expiry_date) {
      toast({ title: 'Faltan datos', description: 'Precio, cantidad y caducidad son obligatorios', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        pharmacy_id: pharmacyId,
        medicine_id: medicineId,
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
      // Mismo medicamento y mismo lote ya en inventario: se suman unidades en lugar de duplicar el lote
      const sameLot = !editing?.id && lot.codigo_lote
        ? (await store.StockItem.filter({ pharmacy_id: pharmacyId, medicine_id: medicineId, codigo_lote: lot.codigo_lote }).catch(() => []))[0]
        : null;
      if (editing?.id) {
        await store.StockItem.update(editing.id, payload);
        toast({ title: 'Lote actualizado' });
      } else if (sameLot) {
        await store.StockItem.update(sameLot.id, { ...payload, quantity: Number(sameLot.quantity || 0) + newQty });
        toast({ title: 'Unidades añadidas al lote existente', description: `Lote ${lot.codigo_lote}: ${Number(sameLot.quantity || 0) + newQty} uds` });
      } else {
        await store.StockItem.create(payload);
        toast({ title: 'Producto añadido' });
        // Medicamento nuevo para la farmacia: avisar a sus suscriptores (el servidor comprueba que sea nuevo)
        if (newQty > 0 && navigator.onLine) {
          base44.functions.invoke('notifySubscribers', { medicine_id: medicineId, pharmacy_id: pharmacyId })
            .then((res) => {
              const n = (res?.data || res)?.notified;
              if (n > 0) toast({ title: `Avisados ${n} suscriptor${n === 1 ? '' : 'es'}` });
            })
            .catch(() => {});
        }
      }
      // Registrar movimiento de stock
      try {
        const medName = med.name || editing?.medicine?.name || 'Medicamento';
        if (!editing?.id && newQty > 0) {
          await store.StockMovement.create({
            pharmacy_id: pharmacyId, medicine_id: medicineId, medicine_name: medName,
            type: 'entrada', quantity: newQty, date: new Date().toISOString(),
          });
        } else if (editing?.id && newQty !== prevQty) {
          await store.StockMovement.create({
            pharmacy_id: pharmacyId, medicine_id: medicineId, medicine_name: medName,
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

  // --- Render ---

  const lookupErrorMessages = {
    not_found: 'No hemos encontrado este código. Puedes introducir los datos manualmente.',
    api_error: 'No se pudo consultar el servicio de identificación. Puedes continuar manualmente.',
    offline: 'No hay conexión para realizar la identificación automática. Puedes introducir los datos manualmente.',
  };

  // FASE 2: Datos del stock
  if (phase === 'stock') {
    return (
      <form onSubmit={handleSaveStock} className="space-y-4 max-h-[70vh] overflow-y-auto">
        <div className="surface rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            <span className="text-sm font-semibold text-foreground">Medicamento confirmado</span>
          </div>
          <p className="font-semibold text-foreground">{med.name || 'Medicamento'}</p>
          <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
            {med.active_ingredient && <p>Principio activo: {med.active_ingredient}</p>}
            {med.concentration && <p>Concentración: {med.concentration}</p>}
            {med.manufacturer && <p>Laboratorio: {med.manufacturer}</p>}
            {barcode && <p className="font-mono">Código: {barcode}</p>}
          </div>
        </div>

        <div className="space-y-3 border-t border-border pt-3">
          <div className="text-sm font-semibold text-foreground">Datos del lote</div>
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
              <Label>Código de lote</Label>
              <Input value={lot.codigo_lote} onChange={(e) => setLot({ ...lot, codigo_lote: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label>Fecha fabricación</Label>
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
          {!isEditing && (
            <Button type="button" variant="outline" onClick={() => setPhase('identify')}>
              <ArrowLeft className="h-4 w-4 mr-1" /> Atrás
            </Button>
          )}
          <Button type="submit" disabled={saving} className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Guardar stock
          </Button>
          <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
        </div>
      </form>
    );
  }

  // FASE 1: Identificación
  return (
    <div className="space-y-4 max-h-[70vh] overflow-y-auto">
      {/* Selector de modo */}
      {!mode && !proposal && !lookingUp && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground text-center mb-3">¿Cómo quieres añadir el medicamento?</p>
          <button
            type="button"
            onClick={() => { setMode('scan'); setScanning(true); }}
            className="w-full surface surface-hover rounded-xl p-4 flex items-center gap-3 text-left"
          >
            <ScanLine className="h-6 w-6 text-primary" />
            <div>
              <p className="font-semibold text-foreground">Escanear código de barras</p>
              <p className="text-xs text-muted-foreground">Usa la cámara del dispositivo</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMode('nl')}
            className="w-full surface surface-hover rounded-xl p-4 flex items-center gap-3 text-left"
          >
            <Sparkles className="h-6 w-6 text-primary" />
            <div>
              <p className="font-semibold text-foreground">Describir con IA</p>
              <p className="text-xs text-muted-foreground">Ej: "Paracetamol Cinfa 500 mg comprimidos"</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => { setMode('manual'); setProposal({ confidence: 0, source: 'manual' }); }}
            className="w-full surface surface-hover rounded-xl p-4 flex items-center gap-3 text-left"
          >
            <Keyboard className="h-6 w-6 text-primary" />
            <div>
              <p className="font-semibold text-foreground">Introducir manualmente</p>
              <p className="text-xs text-muted-foreground">Rellena los datos tú mismo</p>
            </div>
          </button>
        </div>
      )}

      {/* Escáner */}
      {scanning && (
        <BarcodeScanner onScan={handleScan} onClose={() => setScanning(false)} />
      )}

      {/* Asistente de lenguaje natural */}
      {mode === 'nl' && !proposal && !lookingUp && (
        <NaturalLanguageAssistant onResult={(data) => { handleLookupResult(data); }} />
      )}

      {/* Estado de búsqueda */}
      {lookingUp && (
        <div className="flex items-center gap-2 text-sm text-primary bg-primary/10 border border-primary/25 rounded-lg px-3 py-3">
          <Loader2 className="h-4 w-4 animate-spin" /> Buscando medicamento...
        </div>
      )}

      {/* Error de lookup */}
      {lookupError && !lookingUp && (
        <div className="space-y-3 bg-amber-50 border border-amber-200 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-700 mt-0.5 shrink-0" />
            <p className="text-sm text-amber-700">{lookupErrorMessages[lookupError]}</p>
          </div>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => { setMode('manual'); setProposal({ confidence: 0, source: 'manual' }); setLookupError(null); }}>
              Introducir manualmente
            </Button>
            {(lookupError === 'not_found' || lookupError === 'api_error') && (
              <Button type="button" size="sm" variant="ghost" onClick={() => { setMode(null); setLookupError(null); }}>
                Volver
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Barcode display + re-scan */}
      {(barcode || mode === 'scan') && !lookingUp && !lookupError && (
        <div className="flex items-center gap-2">
          <Input value={barcode} onChange={(e) => setBarcode(e.target.value)} placeholder="Código de barras" className="flex-1" />
          <Button type="button" variant="outline" size="icon" onClick={() => setScanning(true)}>
            <ScanLine className="h-4 w-4" />
          </Button>
          {barcode && !proposal && (
            <Button type="button" variant="link" size="sm" className="text-primary" onClick={() => lookupBarcode(barcode)}>Buscar código</Button>
          )}
        </div>
      )}

      {/* Tarjeta de propuesta / formulario */}
      {proposal && !lookingUp && !lookupError && (
        <div className="space-y-3">
          <MedicineProposalCard
            med={med}
            setMed={setMed}
            confidence={proposal.confidence}
            source={proposal.source}
          />

          {/* Duplicado detectado */}
          {duplicate && (
            <div className="surface rounded-xl p-4 border-amber-200">
              <div className="flex items-start gap-2 mb-3">
                <AlertTriangle className="h-5 w-5 text-amber-700 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-amber-700">
                    {duplicate.type === 'exact' ? 'Este medicamento ya existe en Farmaguinea' : 'Posible medicamento existente'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {duplicate.medicine.name} · {duplicate.medicine.manufacturer || 'Sin laboratorio'}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="button" size="sm" onClick={useExistingDuplicate} className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
                  Usar existente
                </Button>
                {duplicate.type === 'possible' && (
                  <Button type="button" size="sm" variant="outline" onClick={createMedicine}>
                    Crear nuevo
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Botones de confirmación */}
          {!duplicate && (
            <div className="flex gap-2">
              <Button onClick={confirmMedicine} disabled={saving || !med.name?.trim()} className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
                {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
                Confirmar medicamento
              </Button>
              <Button type="button" variant="outline" onClick={() => { setProposal(null); setMode(null); setBarcode(''); }}>
                Cancelar
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Cancelar general */}
      <div className="flex justify-end pt-1">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>Cancelar</Button>
      </div>
    </div>
  );
}