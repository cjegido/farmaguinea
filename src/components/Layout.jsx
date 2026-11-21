import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import BottomNav from '@/components/BottomNav';
import UpdateBanner from '@/components/UpdateBanner';
import SinConexionBar from '@/components/SinConexionBar';
import OnboardingGate from '@/components/onboarding/OnboardingGate';
import InstallPrompt from '@/components/InstallPrompt';
import GraciasInvitacion from '@/components/invitaciones/GraciasInvitacion';

export default function Layout() {
  // Con un aviso fijo abajo (versión nueva o instalación) se deja hueco para que
  // no tape el botón principal de la página.
  const [avisoActualizacion, setAvisoActualizacion] = useState(false);
  const [avisoInstalacion, setAvisoInstalacion] = useState(false);
  // Los paneles tienen su propio indicador de sincronizacion.
  const { pathname } = useLocation();
  const enPanel = pathname.startsWith('/mi-farmacia') || pathname.startsWith('/admin');

  useEffect(() => {
    const onActualizacion = (e) => setAvisoActualizacion(Boolean(e.detail?.visible));
    const onInstalacion = (e) => setAvisoInstalacion(Boolean(e.detail?.instalacion));
    window.addEventListener('fg:actualizacion', onActualizacion);
    window.addEventListener('fg:banner', onInstalacion);
    return () => {
      window.removeEventListener('fg:actualizacion', onActualizacion);
      window.removeEventListener('fg:banner', onInstalacion);
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {!enPanel && <SinConexionBar />}
      <SiteHeader />
      <UpdateBanner />
      <main className={avisoActualizacion || avisoInstalacion ? 'flex-1 pb-24' : 'flex-1'}>
        <Outlet />
      </main>
      <SiteFooter />
      {/* Espacio para la barra inferior en movil */}
      <div className="h-16 md:hidden" />
      <BottomNav />
      <InstallPrompt />
      <GraciasInvitacion />
      <OnboardingGate />
    </div>
  );
}