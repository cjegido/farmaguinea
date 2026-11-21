import { useEffect, useState } from 'react';
import { X, Share } from 'lucide-react';

const CLAVE = 'farmaguinea_install_oculto';

// Aviso discreto para añadir la web a la pantalla de inicio (PWA).
export default function InstallPrompt() {
  const [evento, setEvento] = useState(null);
  const [visible, setVisible] = useState(false);
  const [esIOS, setEsIOS] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches) return;
    if (localStorage.getItem(CLAVE)) return;

    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    let timer;

    const onPrompt = (e) => {
      e.preventDefault();
      setEvento(e);
      setVisible(true);
    };
    const onInstalled = () => {
      setVisible(false);
      localStorage.setItem(CLAVE, '1');
    };

    if (ios) {
      setEsIOS(true);
      // Safari no avisa cuando la web es instalable: mostramos la instruccion tras unos segundos
      timer = setTimeout(() => setVisible(true), 5000);
    }

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      clearTimeout(timer);
    };
  }, []);

  const cerrar = () => {
    setVisible(false);
    localStorage.setItem(CLAVE, '1');
  };

  const instalar = async () => {
    if (!evento) return;
    evento.prompt();
    try { await evento.userChoice; } catch { /* cancelado */ }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-16 z-40 px-3 pb-2 md:bottom-4">
      <div className="mx-auto flex max-w-md items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-lg">
        <img src="/icon-192.png" alt="" className="h-9 w-9 shrink-0 rounded-lg" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold leading-snug text-foreground">
            Añade FarmaGuinea a tu pantalla de inicio
          </p>
          <p className="mt-0.5 flex items-start gap-1 text-[11px] leading-snug text-muted-foreground">
            {esIOS
              ? <><Share className="mt-px h-3 w-3 shrink-0" /> Toca Compartir y luego «Añadir a pantalla de inicio».</>
              : 'Accede más rápido, como una app.'}
          </p>
        </div>
        {!esIOS && evento && (
          <button
            type="button"
            onClick={instalar}
            className="shrink-0 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
          >
            Añadir
          </button>
        )}
        <button type="button" onClick={cerrar} aria-label="Cerrar aviso" className="shrink-0 p-1 text-muted-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}