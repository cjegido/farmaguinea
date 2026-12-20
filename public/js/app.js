// ... existing code ...
  // ---------- PWA: service worker + instalar ----------
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js?v=' + (window.__SWV || '1'), {
        updateViaCache: 'none'
      }).then(function (registration) {
        registration.update().catch(function () {});
      }).catch(function (error) {
        console.warn('[SW] No se pudo registrar:', error);
      });
    });
  }

  var deferredPrompt = null;
// ... existing code ...
