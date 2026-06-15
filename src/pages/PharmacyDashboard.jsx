import { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScanLine, Package, History, Store, PencilLine } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useOfflineSync } from '@/hooks/useOfflineSync';
import BarcodeScanner from '@/components/pharmacy/BarcodeScanner';
import StockForm from '@/components/pharmacy/StockForm';
import ManualMedicineForm from '@/components/pharmacy/ManualMedicineForm';
import StockList from '@/components/pharmacy/StockList';
import OfflineSyncIndicator from '@/components/pharmacy/OfflineSyncIndicator';
import { toast } from 'sonner';

export default function PharmacyDashboard() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [pharmacy, setPharmacy] = useState(null);
  const [pharmacies, setPharmacies] = useState([]);
  const [selectedPharmacyId, setSelectedPharmacyId] = useState(null);
  const [stockItems, setStockItems] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showScanner, setShowScanner] = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);
  const [scannedMedicine, setScannedMedicine] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('stock');

  const {
    isOnline,
    pendingCount,
    isSyncing,
    addToQueue,
    getQueue,
    removeFromQueue,
    cacheMedicine,
    getCachedMedicine,
    setSyncCallback,
    updatePendingCount,
  } = useOfflineSync();

  const pharmacyId = isAdmin ? selectedPharmacyId : (user?.pharmacy_id || user?.data?.pharmacy_id);

  useEffect(() => {
    if (isAdmin) {
      loadPharmacies();
    }
  }, [isAdmin]);

  const loadPharmacies = async () => {
    try {
      const all = await base44.entities.Pharmacy.list('-created_date', 200);
      setPharmacies(all);
      if (!selectedPharmacyId && all.length > 0) {
        setSelectedPharmacyId(all[0].id);
      }
    } catch {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pharmacyId) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [pharmacyId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pharmacyData, stockData] = await Promise.all([
        base44.entities.Pharmacy.get(pharmacyId),
        base44.entities.StockItem.filter({ pharmacy_id: pharmacyId }, '-created_date', 100),
      ]);
      setPharmacy(pharmacyData);
      setStockItems(stockData);

      const medicineIds = [...new Set(stockData.map((s) => s.medicine_id))];
      if (medicineIds.length > 0) {
        const allMedicines = await base44.entities.Medicine.list('-created_date', 500);
        setMedicines(allMedicines);
      }
    } catch (err) {
      toast.error('Error al cargar los datos');
    }
    setLoading(false);
  };

  const handleScan = useCallback(async (barcode) => {
    setShowScanner(false);
    setLookupLoading(true);

    const cached = getCachedMedicine(barcode);
    if (cached) {
      setScannedMedicine(cached);
      setLookupLoading(false);
      return;
    }

    try {
      const existing = await base44.entities.Medicine.filter({ barcode }, null, 1);
      if (existing.length > 0) {
        cacheMedicine(existing[0]);
        setScannedMedicine(existing[0]);
        setLookupLoading(false);
        return;
      }
    } catch {}

    if (isOnline) {
      try {
        const res = await base44.integrations.Core.InvokeLLM({
          prompt: `Busca informacion sobre el medicamento con codigo de barras EAN "${barcode}". Devuelve los datos en español. Si no encuentras nada, devuelve "no_encontrado".`,
          add_context_from_internet: true,
          response_json_schema: {
            type: 'object',
            properties: {
              encontrado: { type: 'boolean' },
              nombre: { type: 'string' },
              dosis: { type: 'string' },
              principio_activo: { type: 'string' },
              laboratorio: { type: 'string' },
              categoria: { type: 'string' },
            },
          },
        });

        if (res.encontrado && res.nombre) {
          const newMedicine = await base44.entities.Medicine.create({
            barcode,
            name: res.nombre,
            dosage: res.dosis || '',
            active_ingredient: res.principio_activo || '',
            manufacturer: res.laboratorio || '',
            category: res.categoria || 'otros',
          });
          cacheMedicine(newMedicine);
          setScannedMedicine(newMedicine);
          toast.success('Medicamento encontrado y registrado');
        } else {
          const newMedicine = await base44.entities.Medicine.create({
            barcode,
            name: `Producto ${barcode}`,
          });
          cacheMedicine(newMedicine);
          setScannedMedicine(newMedicine);
          toast('Medicamento no encontrado. Completa los datos manualmente.');
        }
      } catch {
        const newMedicine = await base44.entities.Medicine.create({
          barcode,
          name: `Producto ${barcode}`,
        });
        cacheMedicine(newMedicine);
        setScannedMedicine(newMedicine);
      }
    } else {
      const newMedicine = {
        id: `local_${Date.now()}`,
        barcode,
        name: `Producto ${barcode}`,
        dosage: '',
        active_ingredient: '',
        manufacturer: '',
      };
      setScannedMedicine(newMedicine);
      toast('Modo offline: registra los datos manualmente');
    }

    setLookupLoading(false);
  }, [isOnline, cacheMedicine, getCachedMedicine]);

  const handleSubmitStock = async (stockData) => {
    if (isOnline) {
      await base44.entities.StockItem.create(stockData);
      toast.success('Stock guardado correctamente');
    } else {
      addToQueue(stockData);
      toast.success('Guardado localmente. Se sincronizara al conectar.');
    }
    setScannedMedicine(null);
    setShowManualForm(false);
    loadData();
  };

  const handleManualSave = async (formData) => {
    try {
      const newMedicine = await base44.entities.Medicine.create({
        barcode: formData.barcode,
        name: formData.name,
        dosage: formData.dosage,
        active_ingredient: formData.active_ingredient,
        manufacturer: formData.manufacturer,
        category: formData.category,
      });
      setShowManualForm(false);
      setScannedMedicine(newMedicine);
      toast.success('Medicamento registrado. Ahora añade precio y stock.');
    } catch (err) {
      toast.error('Error al registrar el medicamento');
    }
  };

  const syncPendingItems = useCallback(async () => {
    const queue = getQueue();
    if (queue.length === 0) return;

    let successCount = 0;
    for (let i = queue.length - 1; i >= 0; i--) {
      const item = queue[i];
      if (item.synced) continue;
      try {
        await base44.entities.StockItem.create({
          pharmacy_id: item.pharmacy_id,
          medicine_id: item.medicine_id,
          price: item.price,
          quantity: item.quantity,
          expiry_date: item.expiry_date,
          last_updated_by_pharmacy: item.last_updated_by_pharmacy,
        });
        removeFromQueue(i);
        successCount++;
      } catch (err) {
        console.error('Sync error:', err);
        break;
      }
    }
    if (successCount > 0) {
      toast.success(`${successCount} producto(s) sincronizado(s)`);
      loadData();
    }
    updatePendingCount();
  }, [getQueue, removeFromQueue, updatePendingCount, pharmacyId]);

  useEffect(() => {
    setSyncCallback(syncPendingItems);
  }, [syncPendingItems, setSyncCallback]);

  useEffect(() => {
    if (isOnline && pendingCount > 0 && !isSyncing) {
      syncPendingItems();
    }
  }, [isOnline]);

  if (!pharmacyId && !isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center max-w-sm">
          <Package className="h-16 w-16 text-slate-300 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-slate-700 mb-2">Sin farmacia asignada</h2>
          <p className="text-sm text-slate-500">
            Contacta al administrador para que asigne tu cuenta a una farmacia.
          </p>
        </div>
      </div>
    );
  }

  if (isAdmin && (!pharmacies.length || !pharmacyId)) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center max-w-sm">
          <Store className="h-16 w-16 text-slate-300 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-slate-700 mb-2">Sin farmacias registradas</h2>
          <p className="text-sm text-slate-500">
            Registra farmacias desde el panel de administracion para empezar a gestionar stock.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-20 bg-white border-b border-slate-200">
        <div className="max-w-lg mx-auto px-4 py-4">
          {isAdmin && pharmacies.length > 0 && (
            <div className="mb-3">
              <Select value={selectedPharmacyId} onValueChange={(v) => { setSelectedPharmacyId(v); setPharmacy(null); setStockItems([]); }}>
                <SelectTrigger className="w-full h-10 text-sm border-emerald-200 bg-emerald-50 rounded-xl">
                  <Store className="h-4 w-4 mr-2 text-emerald-600" />
                  <SelectValue placeholder="Selecciona una farmacia" />
                </SelectTrigger>
                <SelectContent>
                  {pharmacies.map((p) => (
                    <SelectItem key={p.id} value={p.id} className="text-sm">
                      {p.name} {p.city ? `(${p.city})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center">
                <Store className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-lg text-slate-800 truncate max-w-[180px]">
                  {pharmacy?.name || 'Mi Farmacia'}
                </h1>
                <p className="text-xs text-slate-500">Gestion de stock</p>
              </div>
            </div>
            <OfflineSyncIndicator
              isOnline={isOnline}
              pendingCount={pendingCount}
              isSyncing={isSyncing}
            />
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full grid grid-cols-2 mb-4">
            <TabsTrigger value="stock" className="text-sm">
              <Package className="h-4 w-4 mr-2" />
              Mi Stock
            </TabsTrigger>
            <TabsTrigger value="scan" className="text-sm">
              <ScanLine className="h-4 w-4 mr-2" />
              Escanear
            </TabsTrigger>
          </TabsList>

          <TabsContent value="stock" className="mt-0">
            {!isOnline && pendingCount > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4 flex items-start gap-3">
                <History className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm text-amber-800 font-medium">
                    {pendingCount} producto{pendingCount !== 1 ? 's' : ''} pendiente{pendingCount !== 1 ? 's' : ''} de sincronizacion
                  </p>
                  <p className="text-xs text-amber-600">Se enviaran automaticamente al recuperar la conexion</p>
                </div>
              </div>
            )}

            <div className="mb-4">
              <Button
                onClick={() => {
                  setScannedMedicine(null);
                  setShowScanner(true);
                  setActiveTab('scan');
                }}
                className="w-full bg-emerald-600 hover:bg-emerald-700 h-12 text-base rounded-xl"
              >
                <ScanLine className="h-5 w-5 mr-2" />
                Escanear Nuevo Medicamento
              </Button>
            </div>

            <StockList items={stockItems} medicines={medicines} isLoading={loading} />
          </TabsContent>

          <TabsContent value="scan" className="mt-0">
            {showScanner && (
              <div className="mb-4">
                <BarcodeScanner
                  onScan={handleScan}
                  onClose={() => setShowScanner(false)}
                />
              </div>
            )}

            {showManualForm && (
              <ManualMedicineForm
                onSave={handleManualSave}
                onCancel={() => setShowManualForm(false)}
              />
            )}

            {!showScanner && !scannedMedicine && !lookupLoading && !showManualForm && (
              <div className="text-center py-8">
                <ScanLine className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 mb-4">Escanea el codigo de barras del producto</p>
                <div className="flex flex-col gap-2 max-w-[220px] mx-auto">
                  <Button
                    onClick={() => setShowScanner(true)}
                    className="bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                  >
                    <ScanLine className="h-4 w-4 mr-2" />
                    Abrir Escaner
                  </Button>
                  <Button
                    onClick={() => setShowManualForm(true)}
                    variant="outline"
                    className="text-sm"
                  >
                    <PencilLine className="h-4 w-4 mr-2" />
                    Agregar Manualmente
                  </Button>
                </div>
              </div>
            )}

            {lookupLoading && (
              <div className="text-center py-12">
                <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mx-auto mb-4" />
                <p className="text-sm text-slate-500">Buscando informacion del medicamento...</p>
              </div>
            )}

            {scannedMedicine && !showScanner && (
              <StockForm
                medicineData={scannedMedicine}
                pharmacyId={pharmacyId}
                onSubmit={handleSubmitStock}
                isOffline={!isOnline}
              />
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}