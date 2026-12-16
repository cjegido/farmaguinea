/* FarmaGuinea · interacciones de cliente (onboarding, ciudad, búsqueda) */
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
      var cityChoiceButtons = onb.querySelectorAll('[data-city-choice]');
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
      cityChoiceButtons.forEach(function (button) {
        button.addEventListener('click', function () {
          done();
          if (cityBtn) {
            cityBtn.click();
            cityBtn.focus();
          }
        });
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

  // ---------- Búsqueda de varios medicamentos ----------
  var wrap = document.querySelector('[data-search]');
  if (wrap) {
    var form = wrap.querySelector('form');
    var input = wrap.querySelector('[data-search-input]');
    var addButton = wrap.querySelector('[data-search-add]');
    var selectedList = wrap.querySelector('[data-search-selected]');
    var suggestionBox = wrap.querySelector('[data-search-suggestions]');
    var status = wrap.querySelector('[data-search-status]');
    var hist = wrap.querySelector('[data-history]');
    var HKEY = 'fg_hist';
    var MAX_TERMS = Number(wrap.getAttribute('data-max-terms')) || 5;
    var terms = [];
    var suggestions = [];
    var activeSuggestion = -1;
    var suggestionTimer = null;
    var suggestionRequest = 0;
    var suggestionController = null;
    input.removeAttribute('name');

    function closeSuggestions() {
      if (suggestionController) suggestionController.abort();
      suggestionRequest += 1;
      suggestions = [];
      activeSuggestion = -1;
      suggestionBox.innerHTML = '';
      suggestionBox.classList.add('hidden');
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }

    function renderSuggestions(items) {
      suggestions = items.slice(0, 10);
      activeSuggestion = -1;
      suggestionBox.innerHTML = '';
      if (!suggestions.length) {
        closeSuggestions();
        return;
      }
      suggestions.forEach(function (item, index) {
        var option = document.createElement('button');
        option.type = 'button';
        option.className = 'search-suggestion';
        option.id = 'medicine-search-suggestion-' + index;
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', 'false');
        option.setAttribute('data-suggestion-index', String(index));
        var text = document.createElement('span');
        text.className = 'search-suggestion-text';
        var label = document.createElement('strong');
        label.textContent = item.label;
        text.appendChild(label);
        if (item.sub) {
          var sub = document.createElement('span');
          sub.className = 'search-suggestion-sub';
          sub.textContent = item.sub;
          text.appendChild(sub);
        }
        var type = document.createElement('span');
        type.className = 'search-suggestion-type';
        type.textContent = item.tipo === 'medicamento' ? 'Medicamento' : item.tipo === 'sintoma' ? 'Síntoma' : 'Servicio';
        option.appendChild(text);
        option.appendChild(type);
        suggestionBox.appendChild(option);
      });
      suggestionBox.classList.remove('hidden');
      input.setAttribute('aria-expanded', 'true');
    }

    function requestSuggestions(query) {
      if (suggestionController) suggestionController.abort();
      suggestionController = new AbortController();
      var requestId = ++suggestionRequest;
      fetch('/api/sugerencias?q=' + encodeURIComponent(query), {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
        signal: suggestionController.signal
      }).then(function (response) {
        if (!response.ok) throw new Error('No se pudieron cargar las sugerencias.');
        return response.json();
      }).then(function (items) {
        if (requestId !== suggestionRequest || input.value.trim() !== query) return;
        renderSuggestions(items);
      }).catch(function (error) {
        if (error.name === 'AbortError' || requestId !== suggestionRequest) return;
        closeSuggestions();
        status.textContent = 'No se pudieron cargar las sugerencias. Puedes seguir escribiendo y buscar.';
      });
    }

    function setActiveSuggestion(index) {
      activeSuggestion = (index + suggestions.length) % suggestions.length;
      var options = suggestionBox.querySelectorAll('[data-suggestion-index]');
      options.forEach(function (option, optionIndex) {
        var selected = optionIndex === activeSuggestion;
        option.setAttribute('aria-selected', selected ? 'true' : 'false');
        option.classList.toggle('active', selected);
      });
      input.setAttribute('aria-activedescendant', 'medicine-search-suggestion-' + activeSuggestion);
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

    function renderTerms() {
      selectedList.innerHTML = '';
      form.querySelectorAll('[data-selected-term]').forEach(function (field) { field.remove(); });
      terms.forEach(function (term, index) {
        var hidden = document.createElement('input');
        hidden.type = 'hidden';
        hidden.name = 'q';
        hidden.value = term;
        hidden.setAttribute('data-selected-term', '');
        form.appendChild(hidden);

        var chip = document.createElement('li');
        chip.className = 'search-term';
        var label = document.createElement('span');
        label.textContent = term;
        var remove = document.createElement('button');
        remove.type = 'button';
        remove.textContent = '×';
        remove.setAttribute('data-remove-term', String(index));
        remove.setAttribute('aria-label', 'Quitar ' + term);
        chip.appendChild(label);
        chip.appendChild(remove);
        selectedList.appendChild(chip);
      });
      selectedList.classList.toggle('hidden', terms.length === 0);
      input.disabled = terms.length >= MAX_TERMS;
      input.placeholder = input.disabled ? 'Límite de ' + MAX_TERMS + ' medicamentos alcanzado' : 'Ej. paracetamol';
      addButton.disabled = input.disabled || !input.value.trim();
    }

    function addTerm(value) {
      var term = (typeof value === 'string' ? value : input.value).trim().replace(/\s+/g, ' ');
      if (!term) {
        status.textContent = 'Escribe el nombre de un medicamento.';
        return false;
      }
      closeSuggestions();
      if (term.length < 2) {
        status.textContent = 'Escribe al menos 2 caracteres.';
        return false;
      }
      if (terms.some(function (item) { return item.toLowerCase() === term.toLowerCase(); })) {
        input.value = '';
        status.textContent = 'Ese medicamento ya está en la lista.';
        renderTerms();
        return true;
      }
      if (terms.length >= MAX_TERMS) {
        status.textContent = 'Puedes buscar hasta ' + MAX_TERMS + ' medicamentos a la vez.';
        return false;
      }
      terms.push(term);
      input.value = '';
      status.textContent = term + ' añadido. ' + terms.length + ' de ' + MAX_TERMS + '.';
      hist.classList.add('hidden');
      renderTerms();
      input.focus();
      return true;
    }

    function renderHist() {
      var arr = getHist();
      hist.innerHTML = '';
      if (!arr.length) { hist.classList.add('hidden'); return; }
      var label = document.createElement('span');
      label.className = 'h-label';
      label.textContent = 'Búsquedas recientes';
      hist.appendChild(label);
      arr.forEach(function (term) {
        var chip = document.createElement('span');
        chip.className = 'h-chip';
        var add = document.createElement('button');
        add.type = 'button';
        add.className = 'h-term';
        add.textContent = term;
        add.setAttribute('data-history-term', term);
        var remove = document.createElement('button');
        remove.type = 'button';
        remove.textContent = '×';
        remove.setAttribute('data-del', term);
        remove.setAttribute('aria-label', 'Quitar ' + term + ' del historial');
        chip.appendChild(add);
        chip.appendChild(remove);
        hist.appendChild(chip);
      });
      hist.classList.remove('hidden');
    }

    hist.addEventListener('click', function (e) {
      var remove = e.target.closest('[data-del]');
      if (remove) {
        e.preventDefault();
        var removedTerm = remove.getAttribute('data-del');
        setHist(getHist().filter(function (term) { return term !== removedTerm; }));
        renderHist();
        return;
      }
      var recent = e.target.closest('[data-history-term]');
      if (recent) {
        e.preventDefault();
        input.value = recent.getAttribute('data-history-term');
        addTerm();
      }
    });

    suggestionBox.addEventListener('mousedown', function (e) {
      if (e.target.closest('[data-suggestion-index]')) e.preventDefault();
    });

    suggestionBox.addEventListener('click', function (e) {
      var option = e.target.closest('[data-suggestion-index]');
      if (!option) return;
      var item = suggestions[Number(option.getAttribute('data-suggestion-index'))];
      if (!item) return;
      if (item.tipo === 'medicamento') {
        input.value = '';
        addTerm(item.label);
      } else {
        window.location.href = item.href;
      }
    });

    input.addEventListener('input', function () {
      status.textContent = '';
      addButton.disabled = !input.value.trim() || terms.length >= MAX_TERMS;
      if (input.value.trim()) hist.classList.add('hidden');
      if (suggestionTimer) clearTimeout(suggestionTimer);
      closeSuggestions();
      var query = input.value.trim();
      if (query.length < 2 || terms.length >= MAX_TERMS) {
        return;
      }
      suggestionTimer = setTimeout(function () {
        requestSuggestions(query);
      }, 180);
    });

    input.addEventListener('focus', function () {
      if (input.value.trim().length < 2) renderHist();
    });

    input.addEventListener('keydown', function (e) {
      if (suggestions.length && e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveSuggestion(activeSuggestion + 1);
      } else if (suggestions.length && e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveSuggestion(activeSuggestion < 0 ? suggestions.length - 1 : activeSuggestion - 1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (activeSuggestion >= 0 && suggestions[activeSuggestion]) {
          var item = suggestions[activeSuggestion];
          if (item.tipo === 'medicamento') {
            input.value = '';
            addTerm(item.label);
          } else {
            window.location.href = item.href;
          }
        } else {
          addTerm();
        }
      } else if (e.key === 'Escape') {
        closeSuggestions();
      }
    });

    addButton.addEventListener('click', addTerm);

    selectedList.addEventListener('click', function (e) {
      var remove = e.target.closest('[data-remove-term]');
      if (!remove) return;
      terms.splice(Number(remove.getAttribute('data-remove-term')), 1);
      status.textContent = '';
      renderTerms();
      input.focus();
    });

    form.addEventListener('submit', function (e) {
      if (input.value.trim() && !addTerm()) {
        e.preventDefault();
        return;
      }
      if (!terms.length) {
        e.preventDefault();
        status.textContent = 'Añade al menos un medicamento para buscar.';
        input.focus();
        return;
      }
      terms.forEach(pushHist);
    });

    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) hist.classList.add('hidden');
      if (!wrap.contains(e.target)) closeSuggestions();
    });
    renderTerms();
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
