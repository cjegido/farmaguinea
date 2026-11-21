import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { store } from '@/lib/dataStore';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Store, Package, AlertTriangle, History, Info, Bell, LayoutDashboard, Settings, BarChart3, Stethoscope } from '@/components/icons/IconosPanel';
import { Button } from '@/components/ui/button';
import PharmacyQR from '@/components/pharmacy/PharmacyQR';
import { alertCounts } from '@/lib/stockStatus';
import { countSubscribers } from '@/lib/subscriptions';
import MiStockPanel from '@/components/pharmacy/stock/MiStockPanel';
import OfflineBanner from '@/components/pharmacy/OfflineBanner';
import StockStats from '@/components/pharmacy/stock/StockStats';
import RecordatorioActualizacion from '@/components/pharmacy/RecordatorioActualizacion';
import { loadPharmacyStock, loadMedicinesByIds } from '@/lib/catalogo';
import PharmacyProfileForm from '@/components/pharmacy/PharmacyProfileForm';
import PharmacyKPIs from '@/components/pharmacy/PharmacyKPIs';
import StockAlerts from '@/components/pharmacy/StockAlerts';
import StockHistory from '@/components/pharmacy/StockHistory';
import EstadoFarmaciaBanner from '@/components/pharmacy/EstadoFarmaciaBanner';
import MisServiciosPanel from '@/components/pharmacy/servicios/MisServiciosPanel';
import EstadisticasServicios from '@/components/pharmacy/servicios/EstadisticasServicios';

export default function PharmacyDashboard() {
  const { user, isAuthenticated, navigateToLogin } = useAuth();
  const userPharmacyId = user?.data?.pharmacy_id || user?.pharmacy_id;
  // Una cuenta normal sin farmacia no ve la demo de otra farmacia: se le explica que hacer
  const isPlainAccount = isAuthenticated && !userPharmacyId && user?.role !== 'admin';
  const [linkState, setLinkState] = useState(isPlainAccount ? 'checking' : 'idle'); // checking | none
  const [demoPharmacyId, setDemoPharmacyId] = useState(null);
  const pharmacyId = userPharmacyId || demoPharmacyId;
  const isDemo = !userPharmacyId;

  const [pharmacy, setPharmacy] = useState(null);
  const [items, setItems] = useState([]);
  const [medicines, setMedicines] = useState({});
  const [loading, setLoading] = useState(true);
  // ?tab=alertas permite enlazar directamente a una pestaña (p. ej. desde un aviso)
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') || 'resumen');
  const [stockFilter, setStockFilter] = useState('all');
  const alerts = useMemo(() => alertCounts(items), [items]);
  const [subscribers, setSubscribers] = useState(null);

  useEffect(() => {
    if (!pharmacyId || isDemo) return;
    countSubscribers(pharmacyId).then(setSubscribers).catch(() => setSubscribers(null));
  }, [pharmacyId, isDemo]);

  // Desde un KPI: los avisos van a su pestaña y el resto al inventario filtrado
  const openFromKpi = (key) => {
    if (['low', 'expiring', 'out', 'expired'].includes(key)) { setTab('alertas'); return; }
    setStockFilter(key === 'ok' ? 'ok' : 'all');
    setTab('stock');
  };

  const loadDashboard = () => {
    if (isPlainAccount) { setLoading(false); return; }
    if (!pharmacyId) {
      // Modo demo: usar la primera farmacia disponible
      store.Pharmacy.list()
        .then(list => {
          if (list.length > 0) setDemoPharmacyId(list[0].id);
          else setLoading(false);
        })
        .catch(() => setLoading(false));
      return;
    }
    Promise.all([
      store.Pharmacy.get(pharmacyId).catch(() => null),
      loadPharmacyStock(pharmacyId).catch(() => []),
    ]).then(async ([p, list]) => {
      setPharmacy(p);
      setItems(list);
      const meds = await loadMedicinesByIds([...new Set(list.map(x => x.medicine_id))]);
      setMedicines(meds);
      setLoading(false);
    });
  };

  // Auto-vincular la cuenta con su farmacia si hay una solicitud aprobada con su email
  useEffect(() => {
    if (isAuthenticated && !userPharmacyId && user?.email) {
      base44.functions.invoke('linkMyPharmacy', {})
        .then(res => {
          const data = res?.data || res;
          if (data?.linked && data.pharmacy_id && !data.already) {
            window.location.reload();
            return;
          }
          setLinkState('none');
        })
        .catch(() => setLinkState('none'));
    }
  }, [isAuthenticated, userPharmacyId, user?.email]);

  useEffect(() => { loadDashboard(); }, [pharmacyId]);

  if (isPlainAccount) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
          <Store className="h-6 w-6 text-primary" />
        </div>
        {linkState === 'checking' ? (
          <p className="mt-4 text-sm text-muted-foreground">Comprobando si tu cuenta tiene una farmacia…</p>
        ) : (
          <>
            <h1 className="mt-4 text-xl font-bold tracking-tight text-foreground">Tu cuenta no tiene una farmacia vinculada</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Si ya registraste tu farmacia, se vinculará sola cuando la solicitud esté aprobada. Entra con el
              mismo correo que pusiste en el registro ({user?.email}).
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button asChild><Link to="/publica">Registrar mi farmacia</Link></Button>
              <Button variant="outline" onClick={() => window.location.reload()}>Volver a comprobar</Button>
            </div>
          </>
        )}
      </div>
    );
  }

  if (loading) return <div className="min-h-[60vh]"><div className="max-w-lg mx-auto px-4 py-10 text-center text-muted-foreground">Cargando...</div></div>;

  if (!pharmacyId || !pharmacy) {
    return (
      <div className="min-h-[60vh]">
        <div className="mx-auto max-w-lg px-4 py-10 text-center">
          <Store className="mx-auto mb-3 h-12 w-12 text-muted-foreground/40" />
          <p className="font-medium text-foreground">Todavía no gestionas ninguna farmacia</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Registra tu farmacia para cargar tu stock y aparecer en el buscador.
          </p>
          <Button asChild className="mt-5">
            <Link to="/publica">Registrar mi farmacia</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 lg:px-8">
      <OfflineBanner />
      {isDemo && (
        <div className="mb-5 flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 p-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
          <p className="text-sm text-sky-900">
            Estás viendo una <span className="font-semibold">demo</span> del panel de farmacéutico con datos de ejemplo.{' '}
            <button onClick={() => navigateToLogin()} className="font-semibold underline underline-offset-2">Inicia sesión</button> para gestionar tu farmacia.
          </p>
        </div>
      )}

      <EstadoFarmaciaBanner pharmacy={pharmacy} onEdit={() => setTab('perfil')} />

      {!isDemo && <RecordatorioActualizacion items={items} onIrAStock={() => setTab('stock')} />}

      <header className="mb-6 flex flex-wrap items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Store className="h-6 w-6" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold tracking-tight text-foreground">{pharmacy?.name || 'Mi Farmacia'}</h1>
          <p className="text-sm text-muted-foreground">
            Panel de la farmacia{isDemo ? ' · Demo' : ''}
            {subscribers != null && <> · <span className="font-medium text-foreground">{subscribers}</span> suscriptor{subscribers === 1 ? '' : 'es'}</>}
          </p>
        </div>
        {alerts.total > 0 && (
          <button
            onClick={() => setTab('alertas')}
            className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100"
          >
            <Bell className="h-4 w-4" /> {alerts.total} aviso{alerts.total === 1 ? '' : 's'}
          </button>
        )}
        <Button onClick={() => setTab('stock')}>
          <Package className="h-4 w-4" /> Añadir stock
        </Button>
      </header>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-5 h-auto w-full justify-start gap-1 overflow-x-auto bg-muted p-1 sm:w-auto">
          <TabsTrigger value="resumen" className="gap-1.5 px-3 py-1.5"><LayoutDashboard className="h-4 w-4" /> Resumen</TabsTrigger>
          <TabsTrigger value="stock" className="gap-1.5 px-3 py-1.5"><Package className="h-4 w-4" /> Mi stock</TabsTrigger>
          <TabsTrigger value="servicios" className="gap-1.5 px-3 py-1.5"><Stethoscope className="h-4 w-4" /> Servicios</TabsTrigger>
          <TabsTrigger value="estadisticas" className="gap-1.5 px-3 py-1.5"><BarChart3 className="h-4 w-4" /> Estadísticas</TabsTrigger>
          <TabsTrigger value="alertas" className="gap-1.5 px-3 py-1.5">
            <AlertTriangle className="h-4 w-4" /> Avisos
            {alerts.total > 0 && <span className="rounded-full bg-red-600 px-1.5 text-[10px] font-semibold leading-4 text-white">{alerts.total}</span>}
          </TabsTrigger>
          <TabsTrigger value="historial" className="gap-1.5 px-3 py-1.5"><History className="h-4 w-4" /> Historial</TabsTrigger>
          <TabsTrigger value="perfil" className="gap-1.5 px-3 py-1.5"><Settings className="h-4 w-4" /> Perfil y QR</TabsTrigger>
        </TabsList>

        <TabsContent value="resumen" className="mt-0 space-y-6">
          <PharmacyKPIs items={items} onSelect={openFromKpi} />
          {alerts.total > 0 && (
            <div>
              <h2 className="mb-3 text-base font-semibold text-foreground">Lo que requiere atención</h2>
              <StockAlerts items={items} medicines={medicines} />
            </div>
          )}
        </TabsContent>

        <TabsContent value="stock" className="mt-0">
          <MiStockPanel pharmacyId={pharmacyId} onMutated={loadDashboard} />
        </TabsContent>

        <TabsContent value="servicios" className="mt-0 space-y-4">
          <MisServiciosPanel pharmacyId={pharmacyId} />
          {!isDemo && <EstadisticasServicios />}
        </TabsContent>

        <TabsContent value="estadisticas" className="mt-0">
          <StockStats pharmacyId={pharmacyId} />
        </TabsContent>

        <TabsContent value="alertas" className="mt-0">
          <StockAlerts items={items} medicines={medicines} />
        </TabsContent>

        <TabsContent value="historial" className="mt-0">
          <StockHistory pharmacyId={pharmacyId} />
        </TabsContent>

        <TabsContent value="perfil" className="mt-0 grid gap-6 lg:grid-cols-[1fr_380px]">
          <div>
            <h2 className="mb-3 text-base font-semibold text-foreground">Perfil público</h2>
            <PharmacyProfileForm pharmacy={pharmacy} onSaved={setPharmacy} />
          </div>
          <div className="lg:pt-9">
            <PharmacyQR pharmacy={pharmacy} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}