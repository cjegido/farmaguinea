import { useEffect, useState } from 'react';
import { X, Share } from 'lucide-react';
import { esAppInstalada } from '@/lib/pwa';

const KEY = 'farmaguinea_install';
const VISITAS = 'farmaguinea_visitas';
const SIETE_DIAS = 7 * 24 * 60 * 60 * 1000;

// Aviso discreto de instalacion: tras la segunda visita o la primera busqueda con exito.
export default function InstallPrompt() {
  const [evento, setEvento] = useState(null);
  const [visible, setVisible] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    if (esAppInstalada()) return;

    let visitas = 1;
    try {
      const aplazado = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (aplazado && aplazado.noMostrarHasta > Date.now()) return;
      visitas = Number(localStorage.getItem(VISITAS) || 0) + 1;
      localStorage.setItem(VISITAS, String(visitas));
    } catch { /* modo privado */ }

    const esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    setIos(esIOS);

    let timer;
    const onPrompt = (e) => {
      e.preventDefault();
      setEvento(e);
    };
    const onBusqueda = () => setVisible(true);
    const onInstalled = () => {
      setVisible(false);
      try { localStorage.setItem(KEY, JSON.stringify({ noMostrarHasta: Date.now() + SIETE_DIAS * 52 })); } catch { /* nada */ }
    };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('fg:busqueda-ok', onBusqueda);
    window.addEventListener('appinstalled', onInstalled);

    // Segunda visita (en iPhone no hay evento de instalacion, mostramos instrucciones)
    if (visitas >= 2) timer = setTimeout(() => setVisible(true), 2000);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('fg:busqueda-ok', onBusqueda);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const cerrar = () => {
    setVisible(false);
    try { localStorage.setItem(KEY, JSON.stringify({ noMostrarHasta: Date.now() + SIETE_DIAS })); } catch { /* nada */ }
  };

  const instalar = async () => {
    if (!evento) return;
    evento.prompt();
    try { await evento.userChoice; } catch { /* cancelado */ }
    cerrar();
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-16 z-40 px-3 pb-2 md:bottom-4">
      <div className="mx-auto flex max-w-md items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-lg">
        <img src="/icon-192.png" alt="" className="h-9 w-9 shrink-0 rounded-lg" loading="lazy" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold leading-snug text-foreground">
            Instala FarmaGuinea: ocupa poco y funciona sin internet
          </p>
          <p className="mt-0.5 flex items-start gap-1 text-[11px] leading-snug text-muted-foreground">
            {ios
              ? <><Share className="mt-px h-3 w-3 shrink-0" /> Pulsa Compartir y luego «Añadir a pantalla de inicio».</>
              : 'Se abre como una app, sin ocupar espacio.'}
          </p>
        </div>
        {!ios && evento && (
          <button
            type="button"
            onClick={instalar}
            className="shrink-0 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
          >
            Instalar
          </button>
        )}
        <button type="button" onClick={cerrar} aria-label="Ahora no" className="shrink-0 p-1 text-muted-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}