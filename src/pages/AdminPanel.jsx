import { useAuth } from '@/lib/AuthContext';
import { Shield, Package, CopyCheck, Brain, Database, Sparkles, Stethoscope, MapPin, Megaphone, HeartPulse, Pill } from '@/components/icons/IconosPanel';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import FarmaciasPanel from '@/components/admin/FarmaciasPanel';
import LearningPanel from '@/components/admin/LearningPanel';
import SeedTestDataCard from '@/components/admin/SeedTestDataCard';
import SolicitudesMedicamentoPanel from '@/components/admin/SolicitudesMedicamentoPanel';
import DuplicadosPanel from '@/components/admin/DuplicadosPanel';
import LimpiezaDatosPanel from '@/components/admin/LimpiezaDatosPanel';
import OnboardingPanel from '@/components/admin/OnboardingPanel';
import SintomasPanel from '@/components/admin/SintomasPanel';
import BarriosPanel from '@/components/admin/BarriosPanel';
import InvitacionesPanel from '@/components/admin/InvitacionesPanel';
import ContactosPanel from '@/components/admin/ContactosPanel';
import DolenciasPanel from '@/components/admin/DolenciasPanel';
import DolenciasStats from '@/components/admin/DolenciasStats';
import RecetaCategoriaPanel from '@/components/admin/RecetaCategoriaPanel';

export default function AdminPanel() {
  const { user } = useAuth();

  if (user?.role !== 'admin') {
    return (
      <div className="mx-auto max-w-lg px-4 py-10 text-center">
        <Shield className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
        <p className="font-medium text-foreground">Acceso restringido</p>
        <p className="text-sm text-muted-foreground">Solo administradores.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 lg:px-8">
      <header className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10">
          <Shield className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-foreground">Administración</h1>
          <p className="text-xs text-muted-foreground">Farmacias, catálogo y aprendizaje</p>
        </div>
      </header>

      <Tabs defaultValue="farmacias">
        <TabsList className="mb-4 grid h-auto grid-cols-2 sm:grid-cols-3">
          <TabsTrigger value="farmacias">
            <Shield className="mr-1.5 h-4 w-4" /> Farmacias
          </TabsTrigger>
          <TabsTrigger value="medicamentos">
            <Package className="mr-1.5 h-4 w-4" /> Altas
          </TabsTrigger>
          <TabsTrigger value="duplicados">
            <CopyCheck className="mr-1.5 h-4 w-4" /> Duplicados
          </TabsTrigger>
          <TabsTrigger value="aprendizaje">
            <Brain className="mr-1.5 h-4 w-4" /> Aprendizaje
          </TabsTrigger>
          <TabsTrigger value="limpieza">
            <Database className="mr-1.5 h-4 w-4" /> Datos de prueba
          </TabsTrigger>
          <TabsTrigger value="bienvenida">
            <Sparkles className="mr-1.5 h-4 w-4" /> Bienvenida
          </TabsTrigger>
          <TabsTrigger value="sintomas">
            <Stethoscope className="mr-1.5 h-4 w-4" /> Síntomas
          </TabsTrigger>
          <TabsTrigger value="barrios">
            <MapPin className="mr-1.5 h-4 w-4" /> Barrios
          </TabsTrigger>
          <TabsTrigger value="invitaciones">
            <Megaphone className="mr-1.5 h-4 w-4" /> Invitaciones
          </TabsTrigger>
          <TabsTrigger value="dolencias">
            <HeartPulse className="mr-1.5 h-4 w-4" /> Dolencias
          </TabsTrigger>
          <TabsTrigger value="recetas">
            <Pill className="mr-1.5 h-4 w-4" /> Recetas
          </TabsTrigger>
        </TabsList>

        <TabsContent value="farmacias">
          <FarmaciasPanel />
        </TabsContent>

        <TabsContent value="medicamentos">
          <SolicitudesMedicamentoPanel />
        </TabsContent>

        <TabsContent value="duplicados">
          <DuplicadosPanel />
        </TabsContent>

        <TabsContent value="aprendizaje" className="space-y-5">
          <LearningPanel />
          <SeedTestDataCard />
        </TabsContent>

        <TabsContent value="limpieza">
          <LimpiezaDatosPanel />
        </TabsContent>

        <TabsContent value="bienvenida">
          <OnboardingPanel />
        </TabsContent>

        <TabsContent value="sintomas">
          <SintomasPanel />
        </TabsContent>

        <TabsContent value="barrios">
          <BarriosPanel />
        </TabsContent>

        <TabsContent value="invitaciones" className="space-y-5">
          <InvitacionesPanel />
          <ContactosPanel />
        </TabsContent>

        <TabsContent value="dolencias" className="space-y-5">
          <DolenciasPanel />
          <DolenciasStats />
        </TabsContent>

        <TabsContent value="recetas">
          <RecetaCategoriaPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}