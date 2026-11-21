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