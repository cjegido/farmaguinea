function initOnboarding() {
    var onboarding = document.querySelector('[data-onboarding]');
    if (!onboarding) return;
    var onboardingSeen = false;
    try { onboardingSeen = localStorage.getItem('fg_onb_location_v2_done') === '1'; } catch (error) {}
    if (onboardingSeen) {
      onboarding.remove();
      return;
    }
    document.body.style.overflow = 'hidden';
    var onboardingSlides = Array.prototype.slice.call(onboarding.querySelectorAll('[data-slide]'));
    var onboardingDots = Array.prototype.slice.call(onboarding.querySelectorAll('[data-dot]'));
    var onboardingNext = onboarding.querySelector('[data-onb-next]');
    var onboardingForm = onboarding.querySelector('[data-onb-location-form]');
    var onboardingCity = onboardingForm && onboardingForm.querySelector('select');
    var onboardingLocationButton = onboarding.querySelector('[data-onb-use-location]');
    var onboardingLocationStatus = onboarding.querySelector('[data-onb-location-status]');
    var onboardingLocationHeading = onboarding.querySelector('[data-onb-location-heading]');
    var onboardingStep = 0;

    function markOnboardingSeen() {
      try { localStorage.setItem('fg_onb_location_v2_done', '1'); } catch (error) {}
    }

    function completeOnboarding() {
      markOnboardingSeen();
      document.body.style.overflow = '';
      onboarding.remove();
    }

    function renderOnboardingStep() {
      onboardingSlides.forEach(function (slide, index) {
        slide.classList.toggle('hidden', index !== onboardingStep);
      });
      onboardingDots.forEach(function (dot, index) {
        dot.classList.toggle('on', index === onboardingStep);
      });
      if (onboardingNext) {
        onboardingNext.textContent = onboardingStep === onboardingSlides.length - 1
          ? 'Encontrar productos'
          : 'Siguiente';
      }
    }

    // Delegación de eventos para evitar fallos si el DOM cambia o se reemplazan nodos
    onboarding.addEventListener('click', function (e) {
      var skipBtn = e.target.closest('[data-onb-skip]');
      if (skipBtn) {
        e.preventDefault();
        completeOnboarding();
        return;
      }

      var nextBtn = e.target.closest('[data-onb-next]');
      if (nextBtn) {
        e.preventDefault();
        if (onboardingStep < onboardingSlides.length - 1) {
          onboardingStep += 1;
          renderOnboardingStep();
        } else if (onboardingForm) {
          if (onboardingForm.requestSubmit) onboardingForm.requestSubmit();
          else onboardingForm.submit();
        } else {
          completeOnboarding();
        }
      }
    });

    if (onboardingCity && onboardingLocationButton && onboardingLocationStatus) {
      onboardingCity.addEventListener('change', function () {
        if (onboardingLocationHeading) onboardingLocationHeading.textContent = 'Confirma tu ciudad';
        onboardingLocationStatus.textContent = '';
      });
      onboardingLocationButton.addEventListener('click', function () {
        var previousCity = onboardingCity.value;
        requestDeviceLocation(onboardingLocationButton, onboardingLocationStatus, function (position) {
          if (onboardingCity.value !== previousCity) {
            onboardingLocationStatus.textContent = 'Se mantiene la ciudad que has elegido.';
            return;
          }
          var nearest = nearestCity(position, Array.prototype.slice.call(onboardingCity.options));
          if (!nearest) {
            onboardingLocationStatus.textContent = 'No hay coordenadas para comparar. Elige una ciudad de la lista.';
            return;
          }
          onboardingCity.value = nearest.value;
          if (onboardingLocationHeading) onboardingLocationHeading.textContent = 'Confirma tu ciudad';
          onboardingLocationStatus.textContent = 'La ciudad disponible más cercana es ' + nearest.value + '. Puedes cambiarla.';
        });
      });
    }
    if (onboardingForm) onboardingForm.addEventListener('submit', function () {
      markOnboardingSeen();
      document.body.style.overflow = '';
    });
    renderOnboardingStep();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initOnboarding);
  } else {
    initOnboarding();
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
