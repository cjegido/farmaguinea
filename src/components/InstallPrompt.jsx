import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { esAppInstalada, puedeInstalar, instalarApp } from '@/lib/pwa';

// Páginas donde el aviso de instalación estorba (invitación a farmacias y registro)
const SIN_AVISO = ['/unete', '/publica'];

const KEY = 'farmaguinea_install';
const VISITAS = 'farmaguinea_visitas';
const SIETE_DIAS = 7 * 24 * 60 * 60 * 1000;
const TRES_DIAS = 3 * 24 * 60 * 60 * 1000;
const PRIMERA_VISITA_MS = 20000;

const log = (...args) => {
  if (import.meta.env.DEV) console.log('[install]', ...args);
};

// Aviso de instalación: primera visita a los 20 s, tras cualquier búsqueda o en la
// segunda visita. Nunca encima de la bienvenida. Si el navegador no ofrece el
// diálogo, muestra las instrucciones en el propio aviso (no manda a otra página).
export default function InstallPrompt() {
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(false);
  const [instalable, setInstalable] = useState(false);
  const [instrucciones, setInstrucciones] = useState(false);
  const [onboarding, setOnboarding] = useState(false);
  const [actualizacion, setActualizacion] = useState(false);
  const [ios, setIos] = useState(false);
  const mostrado = useRef(false);

  useEffect(() => {
    if (esAppInstalada()) {
      log('app ya instalada: no se muestra el aviso');
      return;
    }

    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    setInstalable(puedeInstalar());

    let visitas = 1;
    try {
      const aplazado = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (aplazado && aplazado.noMostrarHasta > Date.now()) return;
      visitas = Number(localStorage.getItem(VISITAS) || 0) + 1;
      localStorage.setItem(VISITAS, String(visitas));
    } catch { /* modo privado */ }

    const mostrar = (motivo) => {
      if (mostrado.current) return;
      mostrado.current = true;
      log('mostrando aviso de instalación por:', motivo);
      setVisible(true);
    };

    let timer;
    if (visitas >= 2) timer = setTimeout(() => mostrar('segunda visita'), 1500);
    else timer = setTimeout(() => mostrar('20 s de uso'), PRIMERA_VISITA_MS);

    const onBusqueda = () => mostrar('búsqueda');
    const onInstalable = () => {
      log('banner: diálogo de instalación disponible');
      setInstalable(true);
    };
    const onInstalled = () => setVisible(false);
    const onOnboarding = (e) => setOnboarding(Boolean(e.detail?.abierto));
    const onActualizacion = (e) => setActualizacion(Boolean(e.detail?.visible));

    window.addEventListener('fg:busqueda-ok', onBusqueda);
    window.addEventListener('fg:instalable', onInstalable);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('fg:onboarding', onOnboarding);
    window.addEventListener('fg:actualizacion', onActualizacion);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('fg:busqueda-ok', onBusqueda);
      window.removeEventListener('fg:instalable', onInstalable);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('fg:onboarding', onOnboarding);
      window.removeEventListener('fg:actualizacion', onActualizacion);
    };
  }, []);

  const cerrar = (dias) => {
    setVisible(false);
    setInstrucciones(false);
    try { localStorage.setItem(KEY, JSON.stringify({ noMostrarHasta: Date.now() + dias })); } catch { /* nada */ }
  };

  const instalar = async () => {
    if (!puedeInstalar()) {
      log('sin evento guardado: se muestran instrucciones');
      setInstrucciones(true);
      return;
    }
    const resultado = await instalarApp();
    if (resultado === 'accepted') {
      setVisible(false);
      return;
    }
    cerrar(TRES_DIAS);
  };

  // Nunca dos avisos a la vez: manda el de versión nueva. En /unete y /publica no sale.
  const oculto = onboarding || actualizacion || SIN_AVISO.some((p) => pathname.startsWith(p));

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('fg:banner', { detail: { instalacion: visible && !oculto } }));
  }, [visible, oculto]);

  if (!visible || oculto) return null;

  return (
    <div className="fixed inset-x-0 bottom-16 z-40 px-3 pb-2 md:bottom-4">
      <div className="mx-auto max-w-md rounded-xl border border-border bg-card p-3 shadow-lg">
        <div className="flex items-center gap-3">
          <img src="/icon-192.png" alt="" className="h-9 w-9 shrink-0 rounded-lg" loading="lazy" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold leading-snug text-foreground">Instala FarmaGuinea en tu móvil</p>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
              Ocupa muy poco y puedes consultar farmacias aunque no tengas internet.
            </p>
          </div>
        </div>

        {instrucciones && (
          <p className="mt-2 rounded-lg bg-muted p-2.5 text-[11px] leading-snug text-foreground">
            {ios
              ? 'Pulsa Compartir y luego «Añadir a pantalla de inicio».'
              : 'Abre el menú ⋮ de Chrome y pulsa «Instalar aplicación» o «Añadir a pantalla de inicio».'}
          </p>
        )}

        <div className="mt-2 flex gap-2">
          {instrucciones ? (
            <button
              type="button"
              onClick={() => cerrar(SIETE_DIAS)}
              className="h-10 flex-1 rounded-lg bg-primary text-xs font-semibold text-primary-foreground"
            >
              Entendido
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={instalar}
                className="h-10 flex-1 rounded-lg bg-primary text-xs font-semibold text-primary-foreground"
              >
                Instalar
              </button>
              <button
                type="button"
                onClick={() => cerrar(SIETE_DIAS)}
                className="h-10 flex-1 rounded-lg border border-input text-xs font-medium text-foreground"
              >
                Ahora no
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}