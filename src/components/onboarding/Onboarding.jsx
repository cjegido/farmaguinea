import { useEffect, useRef, useState } from 'react';
import { MapPin, Search, Coins, BadgeCheck, MessageCircle, Check } from 'lucide-react';
import { IlustracionFarmacia, IlustracionMapa } from './Ilustraciones';
import UbicacionSelector from './UbicacionSelector';
import { registrarOnboarding } from '@/lib/onboardingMetrics';
import { guardarZona, leerZona, detectarZona, hayUbicacion, marcarOnboardingHecho } from '@/lib/zona';

const BENEFICIOS = [
  { icon: Search, texto: 'Busca por nombre, principio activo o síntoma' },
  { icon: Coins, texto: 'Compara precios en XAF entre farmacias' },
  { icon: BadgeCheck, texto: 'Solo farmacias verificadas por el Ministerio de Sanidad' },
  { icon: MessageCircle, texto: 'Llama o escribe por WhatsApp directamente' },
];

// Bienvenida de 3 pasos, a pantalla completa y deslizable.
export default function Onboarding({ onFinish }) {
  const [paso, setPaso] = useState(0);
  const [zona, setZona] = useState(leerZona);
  const [gpsStatus, setGpsStatus] = useState('idle');
  const [mensaje, setMensaje] = useState('');
  const [mostrarCiudades, setMostrarCiudades] = useState(false);
  const inicioX = useRef(null);

  useEffect(() => {
    registrarOnboarding('paso', { paso: paso + 1 });
  }, [paso]);

  // La pagina de debajo no se desplaza mientras dura la bienvenida
  useEffect(() => {
    const previo = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previo; };
  }, []);

  const falloGps = () => {
    setGpsStatus('denied');
    setMostrarCiudades(true);
    setMensaje('No pasa nada, elige tu ciudad');
    registrarOnboarding('gps_rechazado');
  };

  const usarGps = () => {
    if (!('geolocation' in navigator)) { falloGps(); return; }
    setGpsStatus('asking');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const detectada = detectarZona(latitude, longitude);
        const guardada = guardarZona({ ...detectada, gps: true, lat: latitude, lon: longitude });
        setZona(guardada);
        setGpsStatus('idle');
        setMensaje('');
        registrarOnboarding('gps_aceptado', { ciudad: detectada.city });
      },
      falloGps,
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const elegirZona = (z) => {
    const guardada = guardarZona({ ...z, gps: false });
    setZona(guardada);
    registrarOnboarding('ciudad_manual', { ciudad: guardada.city });
  };

  const saltar = () => {
    registrarOnboarding('saltar', { paso: paso + 1 });
    setPaso(2);
  };

  const terminar = () => {
    const final = leerZona();
    if (!hayUbicacion(final)) registrarOnboarding('sin_ubicacion');
    registrarOnboarding('completado', { ciudad: final.city });
    marcarOnboardingHecho();
    onFinish?.(final);
  };

  const onTouchStart = (e) => { inicioX.current = e.touches[0].clientX; };
  const onTouchEnd = (e) => {
    if (inicioX.current == null) return;
    const dx = e.changedTouches[0].clientX - inicioX.current;
    inicioX.current = null;
    if (dx < -50 && paso < 2) setPaso(paso + 1);
    if (dx > 50 && paso > 0) setPaso(paso - 1);
  };

  return (
    <div className="fixed inset-0 z-[90] flex flex-col bg-background">
      <header className="flex h-14 shrink-0 items-center justify-between px-4">
        <span className="text-sm font-bold tracking-tight text-primary">FarmaGuinea</span>
        {paso < 2 ? (
          <button type="button" onClick={saltar} className="px-2 py-2 text-sm font-medium text-muted-foreground">
            Saltar
          </button>
        ) : (
          <span className="w-14" />
        )}
      </header>

      <div className="flex-1 overflow-hidden" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div
          className="flex h-full transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${paso * 100}%)` }}
        >
          {/* Paso 1 */}
          <section className="flex h-full w-full shrink-0 flex-col overflow-y-auto px-5 pb-4">
            <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
              <div className="flex justify-center"><IlustracionFarmacia /></div>
              <h1 className="mt-6 text-[1.65rem] font-bold leading-tight tracking-tight text-foreground">
                Encuentra tus medicamentos sin dar vueltas
              </h1>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                FarmaGuinea te dice qué farmacias de tu ciudad tienen el medicamento que buscas, y a qué precio.
              </p>
            </div>
          </section>

          {/* Paso 2 */}
          <section className="flex h-full w-full shrink-0 flex-col overflow-y-auto px-5 pb-4">
            <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
              <h1 className="text-[1.65rem] font-bold leading-tight tracking-tight text-foreground">
                Ahorra tiempo, dinero y viajes
              </h1>
              <ul className="mt-5 space-y-3">
                {BENEFICIOS.map(({ icon: Icon, texto }) => (
                  <li key={texto} className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <Icon className="h-5 w-5 text-primary" />
                    </span>
                    <span className="pt-1.5 text-[15px] leading-snug text-foreground">{texto}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-muted-foreground">Gratis y sin registro.</p>
            </div>
          </section>

          {/* Paso 3 */}
          <section className="flex h-full w-full shrink-0 flex-col overflow-y-auto px-5 pb-4">
            <div className="mx-auto w-full max-w-md">
              <div className="flex justify-center"><IlustracionMapa /></div>
              <h1 className="mt-4 text-[1.65rem] font-bold leading-tight tracking-tight text-foreground">¿Dónde estás?</h1>
              <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                Así te mostramos primero las farmacias más cercanas y las que están abiertas ahora.
              </p>

              {hayUbicacion(zona) && (
                <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-900">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span className="min-w-0 flex-1">
                    Estás en: {zona.city}{zona.barrio ? `, barrio ${zona.barrio}` : ''}
                  </span>
                  <Check className="h-4 w-4 shrink-0" />
                </p>
              )}

              {mensaje && <p className="mt-3 text-sm font-medium text-foreground">{mensaje}</p>}

              <div className="mt-4">
                <UbicacionSelector
                  zona={zona}
                  onSelect={elegirZona}
                  onUseMyLocation={usarGps}
                  gpsStatus={gpsStatus}
                  autoMostrarCiudades={mostrarCiudades}
                  mostrarPrivacidad
                />
              </div>
            </div>
          </section>
        </div>
      </div>

      <footer className="shrink-0 border-t border-border px-5 pb-5 pt-3">
        <div className="mx-auto max-w-md">
          <div className="mb-3 flex items-center justify-center gap-2">
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPaso(i)}
                aria-label={`Paso ${i + 1}`}
                aria-current={paso === i}
                className={`h-2 rounded-full transition-all ${paso === i ? 'w-6 bg-primary' : 'w-2 bg-border'}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => (paso < 2 ? setPaso(paso + 1) : terminar())}
            className="h-12 w-full rounded-lg bg-primary text-[15px] font-semibold text-primary-foreground"
          >
            {paso < 2 ? 'Siguiente' : 'Empezar a buscar'}
          </button>
        </div>
      </footer>
    </div>
  );
}