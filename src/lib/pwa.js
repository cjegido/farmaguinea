// Registro del service worker (solo en la app publicada; en el editor no se activa).
const CLAVE_INSTALADA = 'farmaguinea_instalada';

const log = (...args) => {
  if (import.meta.env.DEV) console.log('[pwa]', ...args);
};

function marcarInstalada() {
  try { localStorage.setItem(CLAVE_INSTALADA, '1'); } catch { /* modo privado */ }
}

export function registerServiceWorker() {
  if (typeof window === 'undefined') return;
  // Dentro de la app instalada ocultamos las partes puramente web (pie, enlaces de marketing)
  if (esAppInstalada()) document.documentElement.classList.add('pwa-instalada');
  if (!('serviceWorker' in navigator)) return;
  if (!import.meta.env.PROD) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then(actualizarEnSegundoPlano).catch(() => {});
  });
}

// La version nueva se instala sola y se aplica cuando la app queda en segundo
// plano, sin avisos ni recargas a la vista del usuario.
function actualizarEnSegundoPlano(reg) {
  const habiaControlador = Boolean(navigator.serviceWorker.controller);
  let pendiente = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (habiaControlador) pendiente = true;
  });

  document.addEventListener('visibilitychange', () => {
    if (!habiaControlador) return;
    if (document.visibilityState === 'hidden') {
      if (pendiente) {
        pendiente = false;
        window.location.reload();
      }
      return;
    }
    reg.update().catch(() => {});
  });
}

export function esAppInstalada() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(display-mode: standalone)').matches) {
    marcarInstalada();
    return true;
  }
  if (window.navigator.standalone === true) {
    marcarInstalada();
    return true;
  }
  try {
    return localStorage.getItem(CLAVE_INSTALADA) === '1';
  } catch {
    return false;
  }
}

// El navegador entrega el evento de instalación una sola vez y suele hacerlo antes
// de que React monte, así que lo guardamos en cuanto se carga este módulo (main.jsx
// importa este archivo antes de renderizar, y el módulo no se pierde al navegar).
let promptInstalacion = null;

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (evento) => {
    evento.preventDefault();
    promptInstalacion = evento;
    log('beforeinstallprompt recibido y guardado');
    window.dispatchEvent(new Event('fg:instalable'));
  });
  window.addEventListener('appinstalled', () => {
    promptInstalacion = null;
    marcarInstalada();
    log('appinstalled: app instalada');
  });
}

// ¿El navegador puede instalar la app ahora mismo?
export function puedeInstalar() {
  return Boolean(promptInstalacion);
}

// Abre el diálogo nativo de instalación. prompt() se llama dentro del propio clic,
// sin esperas previas. Devuelve 'accepted', 'dismissed' o 'no-disponible'.
export async function instalarApp() {
  if (!promptInstalacion) return 'no-disponible';
  const evento = promptInstalacion;
  promptInstalacion = null;
  evento.prompt();
  try {
    const eleccion = await evento.userChoice;
    log('userChoice:', eleccion?.outcome);
    if (eleccion?.outcome === 'accepted') marcarInstalada();
    return eleccion?.outcome || 'dismissed';
  } catch {
    return 'dismissed';
  }
}