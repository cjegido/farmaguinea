import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Store, Package } from 'lucide-react';
import StockManager from '@/components/pharmacy/StockManager';
import PharmacyProfileForm from '@/components/pharmacy/PharmacyProfileForm';

export default function PharmacyDashboard() {
  const { user } = useAuth();
  const pharmacyId = user?.data?.pharmacy_id || user?.pharmacy_id;
  const [pharmacy, setPharmacy] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!pharmacyId) { setLoading(false); return; }
    base44.entities.Pharmacy.get(pharmacyId)
      .then(setPharmacy)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [pharmacyId]);

  if (loading) return <div className="max-w-lg mx-auto px-4 py-10 text-center text-muted-foreground">Cargando...</div>;

  if (!pharmacyId) {
    return (
      <div className="max-w-lg mx-auto px-4 py-10 text-center">
        <Store className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
        <p className="text-foreground font-medium">No tienes una farmacia asignada</p>
        <p className="text-sm text-muted-foreground mt-1">Contacta al administrador para registrar tu farmacia.</p>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <header className="flex items-center gap-3 mb-6">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-teal-300 to-emerald-400 flex items-center justify-center shadow-lg shadow-teal-500/20">
          <Store className="h-6 w-6 text-slate-900" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-foreground">{pharmacy?.name || 'Mi Farmacia'}</h1>
          <p className="text-xs text-muted-foreground">Panel de gestion</p>
        </div>
      </header>

      <Tabs defaultValue="stock">
        <TabsList className="grid grid-cols-2 w-full">
          <TabsTrigger value="stock"><Package className="h-4 w-4 mr-1" /> Inventario</TabsTrigger>
          <TabsTrigger value="profile"><Store className="h-4 w-4 mr-1" /> Perfil</TabsTrigger>
        </TabsList>
        <TabsContent value="stock" className="mt-4">
          <StockManager pharmacyId={pharmacyId} />
        </TabsContent>
        <TabsContent value="profile" className="mt-4">
          <PharmacyProfileForm pharmacy={pharmacy} onSaved={setPharmacy} />
        </TabsContent>
      </Tabs>
    </div>
  );
}