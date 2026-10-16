import './App.css';
import { Toaster } from "@/components/ui/toaster";
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClientInstance } from '@/lib/query-client';
import VisualEditAgent from '@/lib/VisualEditAgent';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import Layout from './components/Layout';
import Home from './pages/Home';
import PharmacyDetail from './pages/PharmacyDetail';
import PharmacyDashboard from './pages/PharmacyDashboard';
import AdminPanel from './pages/AdminPanel';
import Medicamentos from './pages/Medicamentos';
import MedicationDetail from './pages/MedicationDetail';
import PublicaTuFarmacia from './pages/PublicaTuFarmacia';
import Acceder from './pages/Acceder';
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
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/pharmacy/:id" element={<PharmacyDetail />} />
        <Route path="/mi-farmacia" element={<PharmacyDashboard />} />
        <Route path="/admin/farmacias" element={<AdminPanel />} />
        <Route path="/medicamentos" element={<Medicamentos />} />
        <Route path="/medicamento/:id" element={<MedicationDetail />} />
        <Route path="/publica" element={<PublicaTuFarmacia />} />
      </Route>
      <Route path="/acceder" element={<Acceder />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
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