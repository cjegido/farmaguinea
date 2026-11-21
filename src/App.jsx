import './App.css';
import { lazy, Suspense } from 'react';
import { Toaster } from "@/components/ui/toaster";
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClientInstance } from '@/lib/query-client';
import VisualEditAgent from '@/lib/VisualEditAgent';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import Layout from './components/Layout';
import Home from './pages/Home';
import Acceder from './pages/Acceder';

// El resto de pantallas se descargan solo al entrar (primera carga ligera en 3G)
const PharmacyDetail = lazy(() => import('./pages/PharmacyDetail'));
const PharmacyDashboard = lazy(() => import('./pages/PharmacyDashboard'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const Medicamentos = lazy(() => import('./pages/Medicamentos'));
const MedicationDetail = lazy(() => import('./pages/MedicationDetail'));
const PublicaTuFarmacia = lazy(() => import('./pages/PublicaTuFarmacia'));
const Farmacias = lazy(() => import('./pages/Farmacias'));
const MisListas = lazy(() => import('./pages/MisListas'));
const Cuenta = lazy(() => import('./pages/Cuenta'));
const Instalar = lazy(() => import('./pages/Instalar'));
const Unete = lazy(() => import('./pages/Unete'));
const Invitar = lazy(() => import('./pages/Invitar'));
const Dolencias = lazy(() => import('./pages/Dolencias'));
const DolenciaDetalle = lazy(() => import('./pages/DolenciaDetalle'));
const Explorar = lazy(() => import('./pages/Explorar'));
const ComoFunciona = lazy(() => import('./pages/ComoFunciona'));
import { base44 } from '@/api/base44Client';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError) {
    // La app entera exige sesion (configuracion de Base44): pagina de acceso de la plataforma
    if (authError.type === 'auth_required') {
      if (window.location.pathname !== '/acceder') base44.auth.redirectToLogin(window.location.href);
      return null;
    }
    return (
      <div className="fixed inset-0 flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-red-500 text-lg">{authError.message || 'Error al cargar la aplicación'}</p>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600" /></div>}>
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/pharmacy/:id" element={<PharmacyDetail />} />
        <Route path="/mi-farmacia" element={<PharmacyDashboard />} />
        <Route path="/admin/farmacias" element={<AdminPanel />} />
        <Route path="/medicamentos" element={<Medicamentos />} />
        <Route path="/medicamento/:id" element={<MedicationDetail />} />
        <Route path="/publica" element={<PublicaTuFarmacia />} />
        <Route path="/farmacias" element={<Farmacias />} />
        <Route path="/mis-listas" element={<MisListas />} />
        <Route path="/cuenta" element={<Cuenta />} />
        <Route path="/instalar" element={<Instalar />} />
        <Route path="/unete" element={<Unete />} />
        <Route path="/invitar" element={<Invitar />} />
        <Route path="/dolencias" element={<Dolencias />} />
        <Route path="/dolencias/:id" element={<DolenciaDetalle />} />
        <Route path="/explorar" element={<Explorar />} />
        <Route path="/como-funciona" element={<ComoFunciona />} />
      </Route>
      <Route path="/acceder" element={<Acceder />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
    </Suspense>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AuthenticatedApp />
        </Router>
        <Toaster />
        <VisualEditAgent />
      </QueryClientProvider>
    </AuthProvider>
  );
}

export default App;