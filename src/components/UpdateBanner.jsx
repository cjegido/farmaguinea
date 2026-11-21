import { useEffect, useRef, useState } from 'react';
import Icono from '@/components/icons/Icono';

const log = (...args) => {
  if (import.meta.env.DEV) console.log('[update]', ...args);
};

// Cuando hay un service worker nuevo esperando, avisamos abajo en lugar de
// recargar a la fuerza. Al pulsar «Actualizar» se activa y se recarga una vez.
export default function UpdateBanner() {
  const [hay, setHay] = useState(false);
  const reg = useRef(null);
  const recargando = useRef(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    const mirar = (sw) => {
      if (!sw) return;
      const comprobar = () => {
        if (sw.state === 'installed' && navigator.serviceWorker.controller) {
          log('versión nueva en espera');
          setHay(true);
        }
      };
      comprobar();
      sw.addEventListener('statechange', comprobar);
    };

    const vigilar = (r) => {
      if (!r || reg.current) return;
      reg.current = r;
      mirar(r.waiting);
      mirar(r.installing);
      r.addEventListener('updatefound', () => mirar(r.installing));
      r.update().catch(() => {});
    };

    navigator.serviceWorker.getRegistration().then(vigilar).catch(() => {});
    navigator.serviceWorker.ready.then(vigilar).catch(() => {});

    // Al volver a primer plano, comprobamos si hay versión nueva
    const alVolver = () => {
      if (document.visibilityState === 'visible') reg.current?.update().catch(() => {});
    };
    document.addEventListener('visibilitychange', alVolver);

    const alCambiarControlador = () => {
      if (!recargando.current) return;
      recargando.current = false;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', alCambiarControlador);

    return () => {
      document.removeEventListener('visibilitychange', alVolver);
      navigator.serviceWorker.removeEventListener('controllerchange', alCambiarControlador);
    };
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('fg:actualizacion', { detail: { visible: hay } }));
  }, [hay]);

  const actualizar = () => {
    const esperando = reg.current?.waiting;
    if (!esperando) {
      window.location.reload();
      return;
    }
    recargando.current = true;
    esperando.postMessage('SKIP_WAITING');
    // Red de seguridad por si el navegador no emite controllerchange
    setTimeout(() => {
      if (recargando.current) {
        recargando.current = false;
        window.location.reload();
      }
    }, 3000);
  };

  if (!hay) return null;

  return (
    <div className="fixed inset-x-0 bottom-16 z-50 px-3 pb-2 md:bottom-4">
      <div className="mx-auto flex max-w-md items-center gap-3 rounded-xl border border-primary/30 bg-card px-3 py-2 shadow-lg">
        <span className="min-w-0 flex-1 text-[11px] font-medium leading-snug text-foreground">
          Hay una versión nueva de FarmaGuinea
        </span>
        <button
          type="button"
          onClick={actualizar}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground"
        >
          <Icono nombre="refresh" size={14} /> Actualizar
        </button>
      </div>
    </div>
  );
}