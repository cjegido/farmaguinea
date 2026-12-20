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
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    var dismissed = false;
    try { dismissed = localStorage.getItem('fg_install_dismiss') === '1'; } catch (x) {}
    if (!dismissed) showInstallBanner();
  });

  function showInstallBanner() {
    if (document.getElementById('fg-install')) return;
    var bar = document.createElement('div');
    bar.id = 'fg-install';
    bar.className = 'install-bar';
    bar.innerHTML =
      '<span class="ib-ico"><svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7V3z" fill="#0a7553"/></svg></span>' +
      '<span class="ib-txt"><b>Instala FarmaGuinea</b><span>Acceso directo, como una app</span></span>' +
      '<button type="button" class="ib-add">Instalar</button>' +
      '<button type="button" class="ib-x" aria-label="Cerrar">&times;</button>';
    document.body.appendChild(bar);
    trackAnalytics('pwa_install_prompt');
    bar.querySelector('.ib-add').addEventListener('click', function () {
      if (!deferredPrompt) { bar.remove(); return; }
      var installPrompt = deferredPrompt;
      installPrompt.prompt();
      installPrompt.userChoice.then(function (choice) {
        trackAnalytics(choice.outcome === 'accepted' ? 'pwa_install_accepted' : 'pwa_install_dismissed');
      }).catch(function () {}).then(function () {
        deferredPrompt = null;
        bar.remove();
      });
    });
    bar.querySelector('.ib-x').addEventListener('click', function () {
      try { localStorage.setItem('fg_install_dismiss', '1'); } catch (x) {}
      trackAnalytics('pwa_install_banner_closed');
      bar.remove();
    });
  }

  window.addEventListener('appinstalled', function () {
    trackAnalytics('pwa_installed');
  });

  var isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  if (isStandalone && analyticsAllowed()) {
    var pwaOpenRecorded = false;
    try {
      pwaOpenRecorded = sessionStorage.getItem('fg_pwa_open_recorded') === '1';
      if (!pwaOpenRecorded) sessionStorage.setItem('fg_pwa_open_recorded', '1');
    } catch (error) {}
    if (!pwaOpenRecorded) trackAnalytics('pwa_opened');
  }
})();
