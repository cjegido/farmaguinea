import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

// Nueva version lista: avisamos en lugar de recargar a la fuerza.
export default function UpdateBanner() {
  const [nuevo, setNuevo] = useState(null);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    let reg = null;

    const vigilar = () => {
      const instalando = reg?.installing;
      if (!instalando) return;
      instalando.addEventListener('statechange', () => {
        if (instalando.state === 'installed' && navigator.serviceWorker.controller) setNuevo(instalando);
      });
    };

    navigator.serviceWorker.getRegistration()
      .then((r) => {
        reg = r;
        if (!r) return;
        r.addEventListener('updatefound', vigilar);
        r.update().catch(() => {});
      })
      .catch(() => {});

    return () => { reg?.removeEventListener('updatefound', vigilar); };
  }, []);

  const actualizar = () => {
    if (!nuevo) return;
    nuevo.postMessage('SKIP_WAITING');
    setTimeout(() => window.location.reload(), 500);
  };

  if (!nuevo) return null;

  return (
    <div className="flex items-center justify-center gap-3 bg-primary px-4 py-2 text-primary-foreground">
      <span className="text-xs font-medium">Nueva versión disponible</span>
      <button
        type="button"
        onClick={actualizar}
        className="inline-flex items-center gap-1 rounded-md bg-primary-foreground/15 px-2.5 py-1 text-xs font-semibold"
      >
        <RefreshCw className="h-3 w-3" /> Actualizar
      </button>
    </div>
  );
}