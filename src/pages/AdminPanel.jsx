import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { store } from '@/lib/dataStore';
import { Shield, BadgeCheck, Store, MapPin, Trash2, Brain, Inbox, UserCheck, Package, CopyCheck, Database } from 'lucide-react';
import AssignOwnerDialog from '@/components/admin/AssignOwnerDialog';
import LeadsPanel from '@/components/admin/LeadsPanel';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';
import { useNavigate } from 'react-router-dom';
import LearningPanel from '@/components/admin/LearningPanel';
import SeedTestDataCard from '@/components/admin/SeedTestDataCard';
import SolicitudesMedicamentoPanel from '@/components/admin/SolicitudesMedicamentoPanel';
import DuplicadosPanel from '@/components/admin/DuplicadosPanel';
import LimpiezaDatosPanel from '@/components/admin/LimpiezaDatosPanel';

export default function AdminPanel() {
  const { user } = useAuth();
  const [pharmacies, setPharmacies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    store.Pharmacy.list()
      .then(setPharmacies)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const toggleVerify = async (p) => {
    try {
      await store.Pharmacy.update(p.id, { verified: !p.verified });
      toast({ title: p.verified ? 'Verificación retirada' : 'Farmacia verificada' });
      load();
    } catch (err) {
      toast({ title: 'Error', variant: 'destructive' });
    }
  };

  const handleDelete = async (p) => {
    if (!confirm(`¿Eliminar la farmacia ${p.name}?`)) return;
    try {
      await store.Pharmacy.delete(p.id);
      toast({ title: 'Farmacia eliminada' });
      load();
    } catch (err) {
      toast({ title: 'Error', variant: 'destructive' });
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto px-4 py-10 text-center">
        <Shield className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
        <p className="text-foreground font-medium">Acceso restringido</p>
        <p className="text-sm text-muted-foreground">Solo administradores.</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 lg:px-8">
      <header className="flex items-center gap-3 mb-6">
        <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center">
          <Shield className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-foreground">Administración</h1>
          <p className="text-xs text-muted-foreground">Gestión de farmacias y aprendizaje</p>
        </div>
      </header>

      <Tabs defaultValue="solicitudes">
        <TabsList className="grid grid-cols-2 sm:grid-cols-3 mb-4 h-auto">
          <TabsTrigger value="solicitudes">
            <Inbox className="h-4 w-4 mr-1.5" /> Farmacias
          </TabsTrigger>
          <TabsTrigger value="medicamentos">
            <Package className="h-4 w-4 mr-1.5" /> Altas
          </TabsTrigger>
          <TabsTrigger value="duplicados">
            <CopyCheck className="h-4 w-4 mr-1.5" /> Duplicados
          </TabsTrigger>
          <TabsTrigger value="farmacias">
            <Store className="h-4 w-4 mr-1.5" /> Registradas
          </TabsTrigger>
          <TabsTrigger value="aprendizaje">
            <Brain className="h-4 w-4 mr-1.5" /> Aprendizaje
          </TabsTrigger>
          <TabsTrigger value="limpieza">
            <Database className="h-4 w-4 mr-1.5" /> Datos de prueba
          </TabsTrigger>
        </TabsList>

        <TabsContent value="solicitudes">
          <LeadsPanel />
        </TabsContent>

        <TabsContent value="medicamentos">
          <SolicitudesMedicamentoPanel />
        </TabsContent>

        <TabsContent value="duplicados">
          <DuplicadosPanel />
        </TabsContent>

        <TabsContent value="farmacias">
          {loading ? (
            <p className="text-muted-foreground text-sm text-center py-6">Cargando...</p>
          ) : pharmacies.length === 0 ? (
            <div className="text-center py-10">
              <Store className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
              <p className="text-muted-foreground text-sm">No hay farmacias registradas.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pharmacies.map(p => (
                <div key={p.id} className="surface p-4">
                  <button onClick={() => navigate(`/pharmacy/${p.id}`)} className="w-full text-left flex items-start gap-3">
                    <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-primary font-bold">{p.name?.[0]?.toUpperCase()}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-semibold text-foreground truncate">{p.name}</h3>
                        {p.verified && <BadgeCheck className="h-4 w-4 text-primary shrink-0" />}
                      </div>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3 w-3" /> {p.city || p.address}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Propietario: {p.owner_name || <span className="italic">sin indicar</span>}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                    <div className="flex items-center gap-2">
                      <Switch checked={!!p.verified} onCheckedChange={() => toggleVerify(p)} />
                      <span className="text-sm text-muted-foreground flex items-center gap-1">
                        <BadgeCheck className="h-4 w-4 text-primary" /> Verificada
                      </span>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setAssigning(p)}>
                        <UserCheck className="h-4 w-4 mr-1" /> Propietario
                      </Button>
                      <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => handleDelete(p)}>
                        <Trash2 className="h-4 w-4 mr-1" /> Eliminar
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="aprendizaje" className="space-y-5">
          <LearningPanel />
          <SeedTestDataCard onDone={load} />
        </TabsContent>

        <TabsContent value="limpieza">
          <LimpiezaDatosPanel />
        </TabsContent>
      </Tabs>

      {assigning && (
        <AssignOwnerDialog
          key={assigning.id}
          pharmacy={assigning}
          open={!!assigning}
          onOpenChange={(v) => { if (!v) setAssigning(null); }}
          onDone={load}
        />
      )}
    </div>
  );
}