import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Onboarding from './Onboarding';
import { useAuth } from '@/lib/AuthContext';
import { onboardingHecho, marcarOnboardingHecho, esEnlaceDirecto } from '@/lib/zona';

// Decide si toca mostrar la bienvenida: solo la primera vez, nunca en enlaces
// compartidos a un medicamento o farmacia, y nunca a usuarios de farmacia.
export default function OnboardingGate() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, isLoadingAuth } = useAuth();
  const [abierto, setAbierto] = useState(false);
  const [forzado, setForzado] = useState(false);

  useEffect(() => {
    const abrir = () => { setForzado(true); setAbierto(true); };
    window.addEventListener('fg:ver-intro', abrir);
    return () => window.removeEventListener('fg:ver-intro', abrir);
  }, []);

  // El aviso de instalación escucha esto para no tapar nunca la bienvenida
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('fg:onboarding', { detail: { abierto } }));
  }, [abierto]);

  useEffect(() => {
    if (abierto || forzado || isLoadingAuth) return;
    if (onboardingHecho()) return;
    if (esEnlaceDirecto(pathname)) return;
    if (user?.data?.pharmacy_id || user?.pharmacy_id) {
      marcarOnboardingHecho();
      return;
    }
    setAbierto(true);
  }, [pathname, isLoadingAuth, user, abierto, forzado]);

  const cerrar = () => { setAbierto(false); setForzado(false); };

  if (!abierto) return null;

  return (
    <Onboarding
      onFinish={() => {
        cerrar();
        if (pathname !== '/') navigate('/');
        setTimeout(() => window.dispatchEvent(new Event('fg:focus-buscador')), 200);
      }}
    />
  );
}