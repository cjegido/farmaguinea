// Registro del service worker (solo en la app publicada; en el editor no se activa).
export function registerServiceWorker() {
  if (typeof window === 'undefined') return;
  // Dentro de la app instalada ocultamos las partes puramente web (pie, enlaces de marketing)
  if (esAppInstalada()) document.documentElement.classList.add('pwa-instalada');
  if (!('serviceWorker' in navigator)) return;
  if (!import.meta.env.PROD) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

export function esAppInstalada() {
  return typeof window !== 'undefined'
    && (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);
}

// El navegador entrega el evento de instalación una sola vez y suele hacerlo antes
// de que React monte, así que lo guardamos en cuanto se carga este módulo.
let promptInstalacion = null;

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (evento) => {
    evento.preventDefault();
    promptInstalacion = evento;
    window.dispatchEvent(new Event('fg:instalable'));
  });
  window.addEventListener('appinstalled', () => {
    promptInstalacion = null;
  });
}

// ¿El navegador puede instalar la app ahora mismo?
export function puedeInstalar() {
  return Boolean(promptInstalacion);
}

// Abre el diálogo nativo de instalación. Devuelve true si el usuario aceptó.
export async function instalarApp() {
  if (!promptInstalacion) return false;
  const evento = promptInstalacion;
  promptInstalacion = null;
  evento.prompt();
  try {
    const eleccion = await evento.userChoice;
    return eleccion?.outcome === 'accepted';
  } catch {
    return false;
  }
}