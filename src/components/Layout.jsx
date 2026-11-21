import { Outlet } from 'react-router-dom';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import BottomNav from '@/components/BottomNav';
import UpdateBanner from '@/components/UpdateBanner';
import OnboardingGate from '@/components/onboarding/OnboardingGate';
import InstallPrompt from '@/components/InstallPrompt';
import GraciasInvitacion from '@/components/invitaciones/GraciasInvitacion';

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <UpdateBanner />
      <main className="flex-1">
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