import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import BottomNav from '@/components/BottomNav';
import SinConexionBar from '@/components/SinConexionBar';
import OnboardingGate from '@/components/onboarding/OnboardingGate';
import InstallPrompt from '@/components/InstallPrompt';
import GraciasInvitacion from '@/components/invitaciones/GraciasInvitacion';

export default function Layout() {
  // Con el aviso de instalación abajo se deja hueco para que no tape el botón principal.
  const [avisoInstalacion, setAvisoInstalacion] = useState(false);
  // Los paneles tienen su propio indicador de sincronizacion.
  const { pathname } = useLocation();
  const enPanel = pathname.startsWith('/mi-farmacia') || pathname.startsWith('/admin');

  useEffect(() => {
    const onInstalacion = (e) => setAvisoInstalacion(Boolean(e.detail?.instalacion));
    window.addEventListener('fg:banner', onInstalacion);
    return () => {
      window.removeEventListener('fg:banner', onInstalacion);
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {!enPanel && <SinConexionBar />}
      <SiteHeader />
      <main className={avisoInstalacion ? 'flex-1 pb-24' : 'flex-1'}>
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