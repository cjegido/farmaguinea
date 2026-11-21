import { useEffect, useState } from 'react';
import { esAppInstalada, puedeInstalar, instalarApp } from '@/lib/pwa';

const KEY = 'farmaguinea_install';
const VISITAS = 'farmaguinea_visitas';
const SIETE_DIAS = 7 * 24 * 60 * 60 * 1000;

// Aviso de instalación: solo tras una búsqueda con resultados con stock o en la
// segunda visita. El botón instala de verdad (diálogo del navegador); si el
// navegador no puede instalar, el aviso no se muestra (salvo la pista de iPhone).
export default function InstallPrompt() {
  const [visible, setVisible] = useState(false);
  const [instalable, setInstalable] = useState(false);
  const [instalando, setInstalando] = useState(false);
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

    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    setInstalable(puedeInstalar());

    let timer;
    const onBusqueda = () => setVisible(true);
    const onInstalable = () => setInstalable(true);
    const onInstalled = () => {
      setVisible(false);
      setInstalable(false);
      try { localStorage.setItem(KEY, JSON.stringify({ noMostrarHasta: Date.now() + SIETE_DIAS * 52 })); } catch { /* nada */ }
    };

    window.addEventListener('fg:busqueda-ok', onBusqueda);
    window.addEventListener('fg:instalable', onInstalable);
    window.addEventListener('appinstalled', onInstalled);

    if (visitas >= 2) timer = setTimeout(() => setVisible(true), 2000);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('fg:busqueda-ok', onBusqueda);
      window.removeEventListener('fg:instalable', onInstalable);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const cerrar = () => {
    setVisible(false);
    try { localStorage.setItem(KEY, JSON.stringify({ noMostrarHasta: Date.now() + SIETE_DIAS })); } catch { /* nada */ }
  };

  const instalar = async () => {
    setInstalando(true);
    const aceptado = await instalarApp();
    setInstalando(false);
    if (aceptado) {
      setVisible(false);
      try { localStorage.setItem(KEY, JSON.stringify({ noMostrarHasta: Date.now() + SIETE_DIAS * 52 })); } catch { /* nada */ }
    } else {
      cerrar();
    }
  };

  if (!visible) return null;
  if (!instalable && !ios) return null;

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
        <div className="mt-2 flex gap-2">
          {instalable && (
            <button
              type="button"
              onClick={instalar}
              disabled={instalando}
              className="h-10 flex-1 rounded-lg bg-primary text-xs font-semibold text-primary-foreground disabled:opacity-60"
            >
              {instalando ? 'Instalando…' : 'Instalar'}
            </button>
          )}
          <button
            type="button"
            onClick={cerrar}
            className="h-10 flex-1 rounded-lg border border-input text-xs font-medium text-foreground"
          >
            {instalable ? 'Ahora no' : 'Entendido'}
          </button>
        </div>
        {!instalable && ios && (
          <p className="mt-1.5 text-center text-[10px] leading-snug text-muted-foreground">
            En iPhone: Compartir y «Añadir a pantalla de inicio».
          </p>
        )}
      </div>
    </div>
  );
}