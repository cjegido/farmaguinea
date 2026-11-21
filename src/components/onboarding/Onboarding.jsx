import { useEffect, useRef, useState } from 'react';
import { MapPin, Check } from 'lucide-react';
import UbicacionSelector from './UbicacionSelector';
import { registrarOnboarding } from '@/lib/onboardingMetrics';
import { guardarZona, leerZona, detectarZona, hayUbicacion, marcarOnboardingHecho } from '@/lib/zona';

const PUNTOS = [
  'Busca por nombre, principio activo o síntoma',
  'Compara precios en XAF entre farmacias',
  'Llama o escribe por WhatsApp directamente',
];

// Bienvenida de 3 pasos: tipografía grande y una lista corta, sin ilustraciones.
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
        <span className="text-[17px] font-semibold tracking-tight text-foreground">FarmaGuinea</span>
        {paso < 2 ? (
          <button type="button" onClick={saltar} className="px-2 py-2 text-[15px] text-muted-foreground">
            Saltar
          </button>
        ) : (
          <span className="w-14" />
        )}
      </header>

      <div className="flex-1 overflow-hidden" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div
          className="flex h-full transition-transform duration-150 ease-out"
          style={{ transform: `translateX(-${paso * 100}%)` }}
        >
          {/* Paso 1 */}
          <section className="flex h-full w-full shrink-0 flex-col overflow-y-auto px-4 pb-4">
            <div className="mx-auto flex w-full max-w-[520px] flex-1 flex-col justify-center">
              <h1 className="text-[26px] font-bold leading-[1.2] tracking-tight text-foreground">
                Encuentra tus medicamentos sin dar vueltas
              </h1>
              <p className="mt-3 text-[17px] leading-[1.4] text-muted-foreground">
                FarmaGuinea te dice qué farmacias de tu ciudad tienen el medicamento que buscas, y a qué precio.
              </p>
              <ul className="mt-6 space-y-2">
                {PUNTOS.map((p) => (
                  <li key={p} className="text-[15px] leading-[1.4] text-foreground">{p}</li>
                ))}
              </ul>
            </div>
          </section>

          {/* Paso 2 */}
          <section className="flex h-full w-full shrink-0 flex-col overflow-y-auto px-4 pb-4">
            <div className="mx-auto flex w-full max-w-[520px] flex-1 flex-col justify-center">
              <h1 className="text-[26px] font-bold leading-[1.2] tracking-tight text-foreground">
                Ahorra tiempo, dinero y viajes
              </h1>
              <ul className="mt-6 space-y-3 border-t border-border pt-4">
                {PUNTOS.map((p, i) => (
                  <li key={p} className="flex gap-3 text-[17px] leading-[1.4] text-foreground">
                    <span className="num shrink-0 font-semibold text-muted-foreground">{i + 1}</span>
                    {p}
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-[15px] text-muted-foreground">Gratis y sin registro.</p>
            </div>
          </section>

          {/* Paso 3 */}
          <section className="flex h-full w-full shrink-0 flex-col overflow-y-auto px-4 pb-4">
            <div className="mx-auto w-full max-w-[520px] pt-4">
              <h1 className="text-[26px] font-bold leading-[1.2] tracking-tight text-foreground">¿Dónde estás?</h1>
              <p className="mt-2 text-[17px] leading-[1.4] text-muted-foreground">
                Así te mostramos primero las farmacias más cercanas y las que están abiertas ahora.
              </p>

              {hayUbicacion(zona) && (
                <p className="mt-4 flex items-center gap-1.5 border-l-2 border-primary pl-3 text-[15px] font-medium text-foreground">
                  <MapPin className="h-5 w-5 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    Estás en: {zona.city}{zona.barrio ? `, barrio ${zona.barrio}` : ''}
                  </span>
                  <Check className="h-5 w-5 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
                </p>
              )}

              {mensaje && <p className="mt-3 text-[15px] font-medium text-foreground">{mensaje}</p>}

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

      <footer className="shrink-0 border-t border-border px-4 pb-5 pt-3">
        <div className="mx-auto max-w-[520px]">
          <div className="mb-3 flex items-center justify-center gap-2">
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPaso(i)}
                aria-label={`Paso ${i + 1}`}
                aria-current={paso === i}
                className={`h-1.5 rounded-full transition-colors duration-150 ${paso === i ? 'w-6 bg-primary' : 'w-2 bg-border'}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => (paso < 2 ? setPaso(paso + 1) : terminar())}
            className="h-12 w-full rounded-lg bg-primary text-[17px] font-semibold text-primary-foreground"
          >
            {paso < 2 ? 'Siguiente' : 'Empezar a buscar'}
          </button>
        </div>
      </footer>
    </div>
  );
}