/* FarmaGuinea · interacciones de cliente (onboarding, ciudad, búsqueda predictiva) */
(function () {
  var cityBtn = document.querySelector('[data-city]');
  var cityMenu = document.querySelector('[data-city-menu]');

  // ---------- Onboarding (carrusel de bienvenida, 1ª visita) ----------
  var onb = document.getElementById('onb');
  if (onb) {
    var seen = false;
    try { seen = localStorage.getItem('fg_onb_done') === '1'; } catch (e) {}
    if (seen) {
      onb.remove();
    } else {
      document.body.style.overflow = 'hidden';
      var slides = onb.querySelectorAll('[data-slide]');
      var dots = onb.querySelectorAll('[data-dot]');
      var btnNext = onb.querySelector('[data-next]');
      var btnSkip = onb.querySelector('[data-skip]');
      var btnCityChoice = onb.querySelector('[data-city-choice]');
      var i = 0;
      function render() {
        slides.forEach(function (s, n) { s.classList.toggle('hidden', n !== i); });
        dots.forEach(function (d, n) { d.classList.toggle('on', n === i); });
        if (btnNext) btnNext.textContent = (i === slides.length - 1) ? 'Empezar' : 'Siguiente';
      }
      function done() {
        try { localStorage.setItem('fg_onb_done', '1'); } catch (e) {}
        document.body.style.overflow = '';
        onb.remove();
      }
      if (btnNext) btnNext.addEventListener('click', function () {
        if (i < slides.length - 1) { i++; render(); } else { done(); }
      });
      if (btnSkip) btnSkip.addEventListener('click', done);
      if (btnCityChoice) btnCityChoice.addEventListener('click', function () {
        done();
        if (cityBtn) {
          cityBtn.click();
          cityBtn.focus();
        }
      });
      render();
    }
  }

  // ---------- Selector de ciudad ----------
  if (cityBtn && cityMenu) {
    cityBtn.addEventListener('click', function (e) {
      e.preventDefault();
      cityMenu.classList.toggle('hidden');
    });
    document.addEventListener('click', function (e) {
      if (!cityBtn.contains(e.target) && !cityMenu.contains(e.target)) cityMenu.classList.add('hidden');
    });
  }

  // ---------- Invitación a farmacias ----------
  var inviteUrl = window.location.origin + '/registro';
  var inviteWhatsApp = document.querySelector('[data-invite-whatsapp]');
  var inviteCopy = document.querySelector('[data-invite-copy]');
  var inviteStatus = document.querySelector('[data-invite-status]');

  if (inviteWhatsApp) {
    var inviteMessage = 'Hola 👋 Te recomiendo FarmaGuinea, una plataforma gratuita para que tus clientes encuentren los medicamentos de tu farmacia. Regístrate aquí: ' + inviteUrl;
    inviteWhatsApp.href = 'https://wa.me/?text=' + encodeURIComponent(inviteMessage);
  }

  function copyFallback(text) {
    return new Promise(function (resolve, reject) {
      var field = document.createElement('textarea');
      field.value = text;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      var copied = false;
      try {
        copied = document.execCommand('copy');
      } catch (e) {
        document.body.removeChild(field);
        reject(e);
        return;
      }
      document.body.removeChild(field);
      if (copied) resolve();
      else reject(new Error('No se pudo copiar el enlace.'));
    });
  }

  if (inviteCopy && inviteStatus) {
    inviteCopy.addEventListener('click', function () {
      inviteCopy.disabled = true;
      inviteStatus.textContent = '';
      var copyPromise = navigator.clipboard && navigator.clipboard.writeText
        ? navigator.clipboard.writeText(inviteUrl).catch(function () { return copyFallback(inviteUrl); })
        : copyFallback(inviteUrl);
      copyPromise.then(function () {
        inviteStatus.textContent = 'Enlace copiado.';
      }).catch(function () {
        inviteStatus.textContent = 'No se pudo copiar automáticamente. Comparte este enlace: ' + inviteUrl;
      }).then(function () {
        inviteCopy.disabled = false;
      });
    });
  }

  // ---------- Seguir farmacia: avisos web push ----------
  var followButton = document.querySelector('[data-pharmacy-follow]');
  var followStatus = document.querySelector('[data-follow-status]');
  if (followButton && followStatus) {
    var pharmacyId = followButton.getAttribute('data-pharmacy-id');
    var pushConfig = null;
    var pushConfigError = null;
    var followStateKnown = false;
    var pushSupported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    function setFollowStatus(text, following) {
      followStatus.textContent = text;
      if (following !== undefined) {
        followButton.dataset.following = following ? '1' : '0';
        followButton.setAttribute('aria-pressed', following ? 'true' : 'false');
        followButton.textContent = following ? 'Dejar de seguir' : 'Seguir farmacia';
        followStateKnown = true;
      }
      updateFollowButton();
    }
    function updateFollowButton() {
      if (!pushSupported || !followStateKnown) {
        followButton.disabled = true;
      } else if (followButton.dataset.following === '1') {
        followButton.disabled = false;
      } else {
        followButton.disabled = !pushConfig;
      }
    }
    function fetchJson(url, options) {
      return fetch(url, options).then(function (response) {
        return response.json().then(function (data) {
          if (!response.ok) throw new Error(data.error || 'No se pudo completar la solicitud.');
          return data;
        });
      });
    }
    function encodeApplicationServerKey(value) {
      var padding = '='.repeat((4 - value.length % 4) % 4);
      var raw = atob((value + padding).replace(/-/g, '+').replace(/_/g, '/'));
      var bytes = new Uint8Array(raw.length);
      for (var index = 0; index < raw.length; index++) bytes[index] = raw.charCodeAt(index);
      return bytes;
    }
    function checkFollowState() {
      if (!pushSupported) {
        followStateKnown = true;
        followStatus.textContent = 'Este navegador no permite notificaciones push. Prueba con un navegador compatible y actualizado.';
        updateFollowButton();
        return;
      }
      return navigator.serviceWorker.ready.then(function (registration) {
        return registration.pushManager.getSubscription();
      }).then(function (subscription) {
        if (!subscription) {
          setFollowStatus(
            pushConfigError ? pushConfigError.message : 'Recibe un aviso en este navegador cuando la farmacia publique un medicamento nuevo.',
            false
          );
          return;
        }
        return fetchJson('/api/farmacias/' + encodeURIComponent(pharmacyId) + '/seguir/estado', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        }).then(function (data) {
          setFollowStatus(
            data.following
              ? 'Recibirás avisos de nuevos medicamentos en este navegador.'
              : pushConfigError ? pushConfigError.message : 'Recibe un aviso en este navegador cuando la farmacia publique un medicamento nuevo.',
            data.following
          );
        });
      }).catch(function (error) {
        followStateKnown = true;
        followStatus.textContent = error.message || 'No se pudo comprobar el seguimiento.';
        updateFollowButton();
      });
    }
    updateFollowButton();
    if (pushSupported) {
      fetchJson('/api/push/vapid-public-key').then(function (config) {
        pushConfig = config;
        updateFollowButton();
      }).catch(function (error) {
        pushConfigError = error;
        if (followButton.dataset.following !== '1') followStatus.textContent = error.message;
        updateFollowButton();
      });
    }
    checkFollowState();

    followButton.addEventListener('click', function () {
      followButton.disabled = true;
      var isFollowing = followButton.dataset.following === '1';
      var permission = Promise.resolve('granted');
      if (!isFollowing) {
        if (!pushConfig) {
          setFollowStatus(pushConfigError ? pushConfigError.message : 'Las notificaciones todavía se están preparando.');
          followButton.disabled = false;
          return;
        }
        if (Notification.permission === 'denied') {
          setFollowStatus('Las notificaciones están bloqueadas en los ajustes del navegador.');
          followButton.disabled = false;
          return;
        }
        permission = Notification.permission === 'granted'
          ? Promise.resolve('granted')
          : Notification.requestPermission();
      }
      permission.then(function (result) {
        if (!isFollowing && result !== 'granted') throw new Error('Necesitas permitir las notificaciones para seguir esta farmacia.');
        return navigator.serviceWorker.ready.then(function (registration) {
          return registration.pushManager.getSubscription().then(function (subscription) {
            if (isFollowing) {
              if (!subscription) throw new Error('No se encontró la suscripción de este navegador.');
              return fetchJson('/api/farmacias/' + encodeURIComponent(pharmacyId) + '/seguir', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ endpoint: subscription.endpoint }),
              }).then(function () {
                setFollowStatus('Has dejado de seguir esta farmacia en este navegador.', false);
              });
            }
            return Promise.resolve(subscription || registration.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: encodeApplicationServerKey(pushConfig.publicKey),
            })).then(function (newSubscription) {
              return fetchJson('/api/farmacias/' + encodeURIComponent(pharmacyId) + '/seguir', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ subscription: newSubscription.toJSON() }),
              });
            }).then(function () {
              setFollowStatus('Sigues esta farmacia. Recibirás un aviso cuando publique un medicamento nuevo.', true);
            });
          });
        });
      }).catch(function (error) {
        setFollowStatus(error.message || 'No se pudo actualizar el seguimiento.');
      }).then(function () {
        followButton.disabled = false;
      });
    });
  }

  // ---------- Búsqueda predictiva + historial ----------
  var wrap = document.querySelector('[data-search]');
  if (wrap) {
    var form = wrap.querySelector('form');
    var input = wrap.querySelector('input[name="q"]');
    var box = wrap.querySelector('[data-suggest]');
    var hist = wrap.querySelector('[data-history]');
    var HKEY = 'fg_hist';
    var items = [];
    var active = -1;
    var timer = null;

    function esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }
    function getHist() {
      try { return JSON.parse(localStorage.getItem(HKEY) || '[]'); } catch (e) { return []; }
    }
    function setHist(arr) {
      try { localStorage.setItem(HKEY, JSON.stringify(arr.slice(0, 3))); } catch (e) {}
    }
    function pushHist(term) {
      term = (term || '').trim();
      if (term.length < 2) return;
      var arr = getHist().filter(function (t) { return t.toLowerCase() !== term.toLowerCase(); });
      arr.unshift(term);
      setHist(arr);
    }

    function renderHist() {
      var arr = getHist();
      if (!arr.length) { hist.classList.add('hidden'); hist.innerHTML = ''; return; }
      var html = '<span class="h-label">Búsquedas recientes</span>';
      html += arr.map(function (t) {
        return '<span class="h-chip"><a href="/medicamentos?q=' + encodeURIComponent(t) + '">' + esc(t) + '</a>' +
          '<button type="button" data-del="' + esc(t) + '" aria-label="Quitar">&times;</button></span>';
      }).join('');
      hist.innerHTML = html;
      hist.classList.remove('hidden');
    }
    hist && hist.addEventListener('click', function (e) {
      var b = e.target.closest('[data-del]');
      if (!b) return;
      e.preventDefault();
      var term = b.getAttribute('data-del');
      setHist(getHist().filter(function (t) { return t !== term; }));
      renderHist();
      input.focus();
    });

    var ICON = {
      medicamento: ['#e7f4ef', '#0a7553', '℞'],
      sintoma: ['#fdeaf3', '#d6459a', '•'],
      servicio: ['#e7f0fe', '#2f73e0', '+'],
    };
    function renderBox() {
      if (!items.length) { box.classList.add('hidden'); box.innerHTML = ''; active = -1; return; }
      box.innerHTML = items.map(function (it, n) {
        var m = ICON[it.tipo] || ICON.medicamento;
        return '<a href="' + esc(it.href) + '" class="s-row' + (n === active ? ' active' : '') + '" data-n="' + n + '">' +
          '<span class="s-ico" style="background:' + m[0] + ';color:' + m[1] + '">' + m[2] + '</span>' +
          '<span class="s-txt"><span class="s-main">' + esc(it.label) + '</span>' +
          (it.sub ? '<span class="s-sub">' + esc(it.sub) + '</span>' : '') + '</span>' +
          '<span class="s-tag">' + esc(it.tipo) + '</span></a>';
      }).join('');
      box.classList.remove('hidden');
      hist.classList.add('hidden');
    }

    function fetchSuggest(q) {
      fetch('/api/sugerencias?q=' + encodeURIComponent(q))
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (data) {
          if (document.activeElement !== input) return;
          items = Array.isArray(data) ? data : [];
          active = -1;
          renderBox();
        })
        .catch(function () {});
    }

    input.addEventListener('input', function () {
      var q = input.value.trim();
      clearTimeout(timer);
      if (q.length < 2) { items = []; renderBox(); renderHist(); return; }
      timer = setTimeout(function () { fetchSuggest(q); }, 180);
    });

    input.addEventListener('focus', function () {
      if (input.value.trim().length < 2) renderHist();
    });

    input.addEventListener('keydown', function (e) {
      if (box.classList.contains('hidden') || !items.length) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % items.length; renderBox(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + items.length) % items.length; renderBox(); }
      else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); window.location.href = items[active].href; }
      else if (e.key === 'Escape') { items = []; renderBox(); }
    });

    form.addEventListener('submit', function () { pushHist(input.value); });

    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) { box.classList.add('hidden'); hist.classList.add('hidden'); }
    });
  }

  // ---------- PWA: service worker + instalar ----------
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/service-worker.js?v=' + (window.__SWV || '1')).catch(function () {});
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
    bar.querySelector('.ib-add').addEventListener('click', function () {
      if (!deferredPrompt) { bar.remove(); return; }
      deferredPrompt.prompt();
      deferredPrompt.userChoice.finally(function () { deferredPrompt = null; bar.remove(); });
    });
    bar.querySelector('.ib-x').addEventListener('click', function () {
      try { localStorage.setItem('fg_install_dismiss', '1'); } catch (x) {}
      bar.remove();
    });
  }
})();
