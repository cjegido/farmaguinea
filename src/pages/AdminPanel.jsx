import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { store } from '@/lib/dataStore';
import { Shield, BadgeCheck, Store, MapPin, Trash2, Brain, Inbox } from 'lucide-react';
import LeadsPanel from '@/components/admin/LeadsPanel';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';
import { useNavigate } from 'react-router-dom';
import LearningPanel from '@/components/admin/LearningPanel';

export default function AdminPanel() {
  const { user } = useAuth();
  const [pharmacies, setPharmacies] = useState([]);
  const [loading, setLoading] = useState(true);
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
      toast({ title: p.verified ? 'Verificacion retirada' : 'Farmacia verificada' });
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
    <div className="max-w-lg mx-auto px-4 py-6">
      <header className="flex items-center gap-3 mb-6">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-teal-300 to-emerald-400 flex items-center justify-center shadow-lg shadow-teal-500/20">
          <Shield className="h-6 w-6 text-slate-900" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-foreground">Administracion</h1>
          <p className="text-xs text-muted-foreground">Gestion de farmacias y aprendizaje</p>
        </div>
      </header>

      <Tabs defaultValue="solicitudes">
        <TabsList className="grid grid-cols-3 mb-4">
          <TabsTrigger value="solicitudes">
            <Inbox className="h-4 w-4 mr-1.5" /> Solicitudes
          </TabsTrigger>
          <TabsTrigger value="farmacias">
            <Store className="h-4 w-4 mr-1.5" /> Farmacias
          </TabsTrigger>
          <TabsTrigger value="aprendizaje">
            <Brain className="h-4 w-4 mr-1.5" /> Aprendizaje
          </TabsTrigger>
        </TabsList>

        <TabsContent value="solicitudes">
          <LeadsPanel />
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
                <div key={p.id} className="bg-card rounded-2xl border border-border p-4">
                  <button onClick={() => navigate(`/pharmacy/${p.id}`)} className="w-full text-left flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-teal-500/10 flex items-center justify-center shrink-0">
                      <span className="text-teal-300 font-bold">{p.name?.[0]?.toUpperCase()}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-semibold text-foreground truncate">{p.name}</h3>
                        {p.verified && <BadgeCheck className="h-4 w-4 text-teal-400 shrink-0" />}
                      </div>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3 w-3" /> {p.city || p.address}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                    <div className="flex items-center gap-2">
                      <Switch checked={!!p.verified} onCheckedChange={() => toggleVerify(p)} />
                      <span className="text-sm text-muted-foreground flex items-center gap-1">
                        <BadgeCheck className="h-4 w-4 text-teal-400" /> Verificada
                      </span>
                    </div>
                    <Button variant="ghost" size="sm" className="text-red-400 hover:text-red-300 hover:bg-red-500/10" onClick={() => handleDelete(p)}>
                      <Trash2 className="h-4 w-4 mr-1" /> Eliminar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="aprendizaje">
          <LearningPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}