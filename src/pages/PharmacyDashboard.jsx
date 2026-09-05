import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Store, Package, AlertTriangle, History, ScanLine } from 'lucide-react';
import StockManager from '@/components/pharmacy/StockManager';
import PharmacyProfileForm from '@/components/pharmacy/PharmacyProfileForm';
import PharmacyKPIs from '@/components/pharmacy/PharmacyKPIs';
import StockAlerts from '@/components/pharmacy/StockAlerts';
import StockHistory from '@/components/pharmacy/StockHistory';
import QuickScanDialog from '@/components/pharmacy/QuickScanDialog';

export default function PharmacyDashboard() {
  const { user } = useAuth();
  const pharmacyId = user?.data?.pharmacy_id || user?.pharmacy_id;
  const [pharmacy, setPharmacy] = useState(null);
  const [items, setItems] = useState([]);
  const [medicines, setMedicines] = useState({});
  const [loading, setLoading] = useState(true);

  const loadDashboard = () => {
    if (!pharmacyId) { setLoading(false); return; }
    Promise.all([
      base44.entities.Pharmacy.get(pharmacyId).catch(() => null),
      base44.entities.StockItem.filter({ pharmacy_id: pharmacyId }).catch(() => []),
    ]).then(async ([p, list]) => {
      setPharmacy(p);
      setItems(list);
      const ids = [...new Set(list.map(x => x.medicine_id))];
      const meds = {};
      await Promise.all(ids.map(mid =>
        base44.entities.Medicine.get(mid).then(m => { meds[mid] = m; }).catch(() => {})
      ));
      setMedicines(meds);
      setLoading(false);
    });
  };

  useEffect(() => { loadDashboard(); }, [pharmacyId]);

  if (loading) return <div className="app-gradient-bg min-h-screen"><div className="max-w-lg mx-auto px-4 py-10 text-center text-muted-foreground">Cargando...</div></div>;

  if (!pharmacyId) {
    return (
      <div className="app-gradient-bg min-h-screen">
        <div className="max-w-lg mx-auto px-4 py-10 text-center">
          <Store className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
          <p className="text-foreground font-medium">No tienes una farmacia asignada</p>
          <p className="text-sm text-muted-foreground mt-1">Contacta al administrador para registrar tu farmacia.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-gradient-bg min-h-screen">
      <div className="max-w-lg mx-auto px-4 py-6">
        <header className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-teal-300 to-emerald-400 flex items-center justify-center glow-logo">
            <Store className="h-6 w-6 text-slate-900" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-gradient-teal truncate">{pharmacy?.name || 'Mi Farmacia'}</h1>
            <p className="text-xs text-muted-foreground">Panel de control</p>
          </div>
          <QuickScanDialog
            pharmacyId={pharmacyId}
            medicines={Object.values(medicines)}
            onSaved={loadDashboard}
            trigger={
              <button className="flex items-center gap-2 bg-teal-400 hover:bg-teal-300 text-slate-900 font-semibold text-sm px-4 py-2.5 rounded-xl glow-pill transition shrink-0">
                <ScanLine className="h-4 w-4" /> Escanear
              </button>
            }
          />
        </header>

        <Tabs defaultValue="resumen">
          <TabsList className="grid grid-cols-4 w-full mb-4">
            <TabsTrigger value="resumen"><Store className="h-4 w-4" /></TabsTrigger>
            <TabsTrigger value="stock"><Package className="h-4 w-4" /></TabsTrigger>
            <TabsTrigger value="alertas"><AlertTriangle className="h-4 w-4" /></TabsTrigger>
            <TabsTrigger value="historial"><History className="h-4 w-4" /></TabsTrigger>
          </TabsList>

          <TabsContent value="resumen" className="mt-2 space-y-5">
            <PharmacyKPIs items={items} />
            <div>
              <h2 className="font-semibold text-foreground mb-3">Perfil de la farmacia</h2>
              <PharmacyProfileForm pharmacy={pharmacy} onSaved={setPharmacy} />
            </div>
          </TabsContent>

          <TabsContent value="stock" className="mt-2">
            <StockManager pharmacyId={pharmacyId} items={items} medicines={medicines} onMutated={loadDashboard} />
          </TabsContent>

          <TabsContent value="alertas" className="mt-2">
            <h2 className="font-semibold text-foreground mb-3">Alertas de inventario</h2>
            <StockAlerts items={items} medicines={medicines} />
          </TabsContent>

          <TabsContent value="historial" className="mt-2">
            <h2 className="font-semibold text-foreground mb-3">Historial de movimientos</h2>
            <StockHistory pharmacyId={pharmacyId} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}