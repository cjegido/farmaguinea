/* FarmaGuinea · ubicación, búsqueda y acciones de farmacia */
(function () {
  function coordinate(value) {
    if (value == null || value === '') return null;
    var number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function distanceKm(origin, destination) {
    var lat1 = coordinate(origin.latitude), lon1 = coordinate(origin.longitude);
    var lat2 = coordinate(destination.latitude), lon2 = coordinate(destination.longitude);
    if ([lat1, lon1, lat2, lon2].some(function (value) { return value === null; })) return null;
    var radians = function (degrees) { return degrees * Math.PI / 180; };
    var dLat = radians(lat2 - lat1), dLon = radians(lon2 - lon1);
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(radians(lat1)) * Math.cos(radians(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function requestDeviceLocation(button, status, onSuccess) {
    if (!navigator.geolocation) {
      status.textContent = 'La ubicación no está disponible en este navegador. Elige una ciudad.';
      return;
    }

    button.disabled = true;
    status.textContent = 'Buscando ubicación…';
    navigator.geolocation.getCurrentPosition(function (position) {
      button.disabled = false;
      status.textContent = '';
      onSuccess({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
      });
    }, function (error) {
      button.disabled = false;
      status.textContent = error.code === 1
        ? 'Permite el acceso a tu ubicación o elige una ciudad.'
        : 'No pudimos detectar tu ubicación. Elige una ciudad.';
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
  }

  function normalizeCity(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  function nearestCity(position, options) {
    var nearest = null, nearestDistance = Infinity;
    options.forEach(function (option) {
      var distance = distanceKm(position, {
        latitude: option.dataset.lat,
        longitude: option.dataset.lon,
      });
      if (distance !== null && distance < nearestDistance) {
        nearest = option;
        nearestDistance = distance;
      }
    });
    return nearest;
  }

  function analyticsAllowed() {
    var doNotTrack = navigator.doNotTrack || window.doNotTrack;
    return doNotTrack !== '1' && doNotTrack !== 'yes' && navigator.globalPrivacyControl !== true;
  }

  function trackAnalytics(eventName) {
    if (!analyticsAllowed()) return;
    function queueEvent() {
      try {
        var queue = JSON.parse(localStorage.getItem('fg_analytics_pending_v1') || '[]');
        if (!Array.isArray(queue)) queue = [];
        queue.push(eventName);
        localStorage.setItem('fg_analytics_pending_v1', JSON.stringify(queue.slice(-30)));
      } catch (error) {}
    }
    if (!navigator.onLine) { queueEvent(); return; }
    fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: eventName }),
      keepalive: true,
    }).then(function (response) {
      if (!response.ok) queueEvent();
    }).catch(queueEvent);
  }

  var analyticsFlushBusy = false;
  function flushAnalyticsQueue() {
    if (!analyticsAllowed() || !navigator.onLine) return;
    if (analyticsFlushBusy) return;
    var queue;
    try { queue = JSON.parse(localStorage.getItem('fg_analytics_pending_v1') || '[]'); } catch (error) { queue = []; }
    if (!Array.isArray(queue) || !queue.length) return;
    var eventName = queue[0];
    analyticsFlushBusy = true;
    fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: eventName }),
      keepalive: true,
    }).then(function (response) {
      analyticsFlushBusy = false;
      if (!response.ok) return;
      var current;
      try { current = JSON.parse(localStorage.getItem('fg_analytics_pending_v1') || '[]'); } catch (error) { current = []; }
      if (Array.isArray(current)) {
        current.shift();
        try { localStorage.setItem('fg_analytics_pending_v1', JSON.stringify(current)); } catch (error) {}
      }
      if (current && current.length) flushAnalyticsQueue();
    }).catch(function () { analyticsFlushBusy = false; });
  }
  window.addEventListener('online', flushAnalyticsQueue);
  if (navigator.onLine) window.setTimeout(flushAnalyticsQueue, 0);

  // Pregunta voluntaria y agregada: no guardamos el término buscado ni identificadores.
  function initSearchOutcomeFeedback() {
    if (!analyticsAllowed()) return;
    if (!/^\/(?:farmacias|medicamentos)(?:\/[^/]+)?\/?$/.test(window.location.pathname) && window.location.pathname !== '/') return;
    var key = 'fg_search_outcome_v1';
    var state = {};
    var contactAt = 0;
    var away = false;
    var timer;
    var returnKey = 'fg_contact_return_v1';

    function save() {
      try { localStorage.setItem(key, JSON.stringify(state)); } catch (error) {}
    }

    function showPrompt() {
      if (document.hidden || document.getElementById('fg-search-outcome')) return;
      var now = Date.now();
      try {
        var saved = JSON.parse(localStorage.getItem(key) || 'null');
        if (saved) state = { completedAt: saved.completedAt, snoozedUntil: saved.snoozedUntil };
      } catch (error) {}
      if (state.snoozedUntil > now || (state.completedAt && now - state.completedAt < 90 * 86400000)) return;
      state.snoozedUntil = now + 14 * 24 * 60 * 60 * 1000;
      save();

      var card = document.createElement('section');
      card.id = 'fg-search-outcome';
      card.className = 'fg-outcome-card';
      card.setAttribute('role', 'region');
      card.setAttribute('aria-labelledby', 'fg-outcome-title');

      var heading = document.createElement('h2');
      heading.id = 'fg-outcome-title';
      heading.textContent = '¿Encontraste una farmacia que lo tiene?';
      var note = document.createElement('p');
      note.textContent = 'Tu respuesta nos ayuda a mejorar FarmaGuinea.';
      var actions = document.createElement('div');
      actions.className = 'fg-outcome-actions';
      var yes = document.createElement('button');
      yes.type = 'button';
      yes.className = 'btn';
      yes.textContent = 'Sí, encontré una opción';
      var no = document.createElement('button');
      no.type = 'button';
      no.className = 'btn ghost';
      no.textContent = 'Aún no';
      var close = document.createElement('button');
      close.type = 'button';
      close.className = 'fg-outcome-close';
      close.textContent = 'Ahora no';
      close.setAttribute('aria-label', 'Cerrar pregunta');
      actions.append(yes, no);
      card.append(heading, note, actions, close);
      var install = document.getElementById('fg-install');
      if (install) install.remove();
      document.body.appendChild(card);

      close.addEventListener('click', function () { card.remove(); });
      no.addEventListener('click', function () {
        trackAnalytics('search_outcome_not_found');
        state.completedAt = Date.now();
        save();
        heading.textContent = 'Gracias por contárnoslo';
        note.textContent = 'Puedes volver a buscar o consultar más farmacias cuando quieras.';
        actions.replaceChildren();
        var searchAgain = document.createElement('a');
        searchAgain.className = 'btn';
        searchAgain.href = '/medicamentos';
        searchAgain.textContent = 'Volver a buscar';
        actions.appendChild(searchAgain);
        close.textContent = 'Cerrar';
      });
      yes.addEventListener('click', function () {
        trackAnalytics('search_outcome_found');
        state.completedAt = Date.now();
        save();
        heading.textContent = '¡Gracias!';
        note.textContent = '¿Quieres recomendar FarmaGuinea a alguien?';
        actions.replaceChildren();
        var share = document.createElement('button');
        share.type = 'button';
        share.className = 'btn';
        share.textContent = 'Compartir FarmaGuinea';
        share.addEventListener('click', function () {
          trackAnalytics('app_share_started');
          var url = 'https://farmaguinea.com/';
          var shareData = { title: 'FarmaGuinea', text: 'Encuentra medicamentos y farmacias cercanas con FarmaGuinea.', url: url };
          if (navigator.share) {
            navigator.share(shareData).catch(function (error) {
              if (error && error.name === 'AbortError') return;
              window.location.href = 'https://wa.me/?text=' + encodeURIComponent(shareData.text + ' ' + url);
            });
          } else {
            window.location.href = 'https://wa.me/?text=' + encodeURIComponent(shareData.text + ' ' + url);
          }
        });
        actions.appendChild(share);
        close.textContent = 'Terminar';
      });
    }

    // El evento toggle no burbujea. Capturarlo incluye tarjetas creadas sin conexión.
    document.addEventListener('toggle', function (event) {
      var details = event.target;
      if (!details.matches('details[data-pharmacy-details]') || !details.open) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        if (details.isConnected && details.open) showPrompt();
      }, 1800);
    }, true);

    // Solo un enlace de contacto de farmacia puede iniciar esta secuencia.
    document.addEventListener('click', function (event) {
      if (event.defaultPrevented || !event.target.closest('a[data-pharmacy-contact]')) return;
      window.clearTimeout(timer);
      contactAt = Date.now();
      away = false;
    });

    function leftPage() {
      if (!contactAt || away) return;
      if (Date.now() - contactAt > 30000) contactAt = 0;
      else away = true;
    }
    function returned() {
      if (document.hidden || !away) return;
      away = false;
      var recent = contactAt && Date.now() - contactAt < 2 * 60 * 60 * 1000;
      contactAt = 0;
      if (recent) {
        window.clearTimeout(timer);
        timer = window.setTimeout(showPrompt, 800);
      }
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) leftPage();
      else returned();
    });
    window.addEventListener('blur', leftPage);
    window.addEventListener('focus', returned);
    // Si el navegador reconstruye la pestaña al volver, recuperar solo la hora.
    window.addEventListener('pagehide', function () {
      leftPage();
      if (away) {
        try { sessionStorage.setItem(returnKey, String(contactAt)); } catch (error) {}
      }
    });
    window.addEventListener('pageshow', function (event) {
      try {
        var pending = Number(sessionStorage.getItem(returnKey));
        sessionStorage.removeItem(returnKey);
        var navigation = window.performance && window.performance.getEntriesByType('navigation')[0];
        if (pending && (event.persisted || (navigation && navigation.type === 'back_forward'))) {
          contactAt = pending;
          away = true;
        }
      } catch (error) {}
      returned();
    });
  }

  initSearchOutcomeFeedback();

  // ---------- Onboarding ----------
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

  // ---------- Selector de ubicación ----------
  document.querySelectorAll('[data-location-picker]').forEach(function (picker) {
    var trigger = picker.querySelector('[data-city]');
    var menu = picker.querySelector('[data-city-menu]');
    var filter = picker.querySelector('[data-city-filter]');
    var status = picker.querySelector('[data-location-status]');
    var useLocation = picker.querySelector('[data-use-location]');
    var options = Array.prototype.slice.call(picker.querySelectorAll('[data-city-option]'));
    if (!trigger || !menu) return;

    function setOpen(open) {
      menu.classList.toggle('hidden', !open);
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open && filter) {
        filter.value = '';
        options.forEach(function (option) { option.hidden = false; });
      }
    }

    trigger.addEventListener('click', function () {
      setOpen(menu.classList.contains('hidden'));
    });
    var closeButton = picker.querySelector('[data-close-location]');
    if (closeButton) closeButton.addEventListener('click', function () {
      setOpen(false);
      trigger.focus();
    });
    document.addEventListener('click', function (event) {
      if (!picker.contains(event.target)) setOpen(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !menu.classList.contains('hidden')) {
        setOpen(false);
        trigger.focus();
      }
    });

    if (filter) filter.addEventListener('input', function () {
      var query = normalizeCity(filter.value);
      options.forEach(function (option) {
        option.hidden = !normalizeCity(option.dataset.name).includes(query);
      });
    });

    const areaField = picker.querySelector('[data-area-field]');
    const selectArea = picker.querySelector('[data-user-area]');
    const city = document.body.dataset.offlineCity || '';
    const areaKey = name => 'fg_search_area_v1:' + normalizeCity(name);
    const points = window.FarmaAreas || [];
    function estimate(name, coords) {
      return window.FarmaNearbyArea && window.FarmaNearbyArea(name, coords.accuracy, area =>
        distanceKm(coords, {latitude:area.lat, longitude:area.lng}));
    }
    function displayArea(name, area, automatic) {
      if (!name || !areaField) return;
      const label = trigger.querySelector('.location-trigger-copy');
      if (!label) return;
      const text = area ? (automatic ? 'Cerca de ' : '') + area.barrio : '';
      label.textContent = name;
      if (text) {
        const line = document.createElement('small');
        line.textContent = text;
        label.appendChild(line);
      }
      trigger.setAttribute('aria-label', [name,text,'Cambiar ubicación'].filter(Boolean).join('. '));
      const choices = points.filter(a => a.ciudad === name);
      areaField.hidden = !choices.length;
      if (!choices.length) return;
      areaField.querySelector('[data-area-city]').textContent = name;
      selectArea.replaceChildren(new Option('Centro de la ciudad',''));
      for (const choice of choices) selectArea.add(new Option(choice.barrio,choice.barrio));
      selectArea.value = area ? area.barrio : '';
      areaField.querySelector('[data-area-hint]').textContent = automatic && area
        ? 'Barrio estimado por GPS. Puedes corregirlo.' : 'La selección manual se recuerda en este dispositivo.';
    }
    function savedArea(name) {
      try {
        const saved = localStorage.getItem(areaKey(name));
        return points.find(a => a.ciudad === name && a.barrio === saved);
      } catch { return null; }
    }
    function rememberEstimate(area) {
      try {
        if (area) sessionStorage.setItem('fg_nearby_area',JSON.stringify({city:area.ciudad,name:area.barrio,time:Date.now()}));
        else sessionStorage.removeItem('fg_nearby_area');
      } catch { /* Solo se guarda el nombre aproximado si se permite. */ }
    }
    function updateHeader(name, area, automatic) {
      rememberEstimate(automatic ? area : null);
      displayArea(name, area, automatic);
    }
    window.fgDisplayArea = updateHeader;
    let initial = savedArea(city);
    if (initial) displayArea(city, initial, false);
    else {
      let recent;
      try { recent = JSON.parse(sessionStorage.getItem('fg_nearby_area')); } catch {}
      const cached = recent && Date.now() - recent.time < 60000 && (!city || recent.city === city)
        && points.find(a=>a.ciudad === recent.city && a.barrio === recent.name);
      displayArea(city || (cached && cached.ciudad),cached,true);
      const params = new URLSearchParams(location.search);
      const searching = document.querySelector('[data-public-home-shell]') &&
        ['q','categoria','sintoma'].some(key=>params.has(key));
      if (!cached && !searching && navigator.geolocation && navigator.permissions && navigator.permissions.query &&
          points.some(a=>!city || a.ciudad === city)) {
        navigator.permissions.query({name:'geolocation'}).then(permission=>{
          if (permission.state !== 'granted') return;
          navigator.geolocation.getCurrentPosition(pos=>{
            const area = estimate(city,pos.coords);
            if (area && !savedArea(area.ciudad)) updateHeader(area.ciudad,area,true);
          },()=>{}, {maximumAge:60000,timeout:8000});
        }).catch(()=>{});
      }
    }
    if (selectArea) selectArea.addEventListener('change', () => {
      const name = areaField.querySelector('[data-area-city]').textContent;
      const area = points.find(a=>a.ciudad === name && a.barrio === selectArea.value);
      try {
        if (area) localStorage.setItem(areaKey(name),area.barrio);
        else localStorage.removeItem(areaKey(name));
      } catch {}
      updateHeader(name,area,false);
      setOpen(false);
      const option = options.find(o=>o.dataset.name === name);
      if (city !== name && option) { window.location.href = option.href; return; }
      const resultsPicker = document.querySelector('[data-public-results] [data-area-origin]');
      if (resultsPicker) {
        resultsPicker.value = area ? area.barrio : '';
        resultsPicker.dispatchEvent(new Event('change'));
      }
    });
    if (useLocation && status) useLocation.addEventListener('click', function () {
      requestDeviceLocation(useLocation, status, function (position) {
        var nearest = nearestCity(position, options);
        if (nearest) {
          const name = nearest.dataset.name;
          try { localStorage.removeItem(areaKey(name)); } catch {}
          rememberEstimate(estimate(name,position));
          window.location.href = nearest.href;
        }
        else status.textContent = 'No hay coordenadas para comparar. Elige una ciudad de la lista.';
      });
    });
  });

  var areaForm = document.querySelector('[data-pharmacy-area-form]');
  var areaSelect = document.querySelector('[data-pharmacy-area-select]');
  if (areaForm && areaSelect) {
    var areaSubmit = areaForm.querySelector('[data-pharmacy-area-submit]');
    if (areaSubmit) areaSubmit.hidden = true;
    areaSelect.addEventListener('change', function () { areaForm.requestSubmit(); });
  }

  var pharmacyList = document.querySelector('[data-pharmacy-list]');
  var sortNearbyButton = document.querySelector('[data-sort-nearby]');
  var sortStatus = document.querySelector('[data-sort-status]');
  if (pharmacyList && sortNearbyButton && sortStatus) {
    sortNearbyButton.addEventListener('click', function () {
      requestDeviceLocation(sortNearbyButton, sortStatus, function (position) {
        var items = Array.prototype.slice.call(pharmacyList.querySelectorAll('[data-pharmacy-item]'));
        items.forEach(function (item) {
          var distance = distanceKm(position, {
            latitude: item.dataset.lat,
            longitude: item.dataset.lon,
          });
          item.dataset.distance = distance == null ? '' : String(distance);
          var label = item.querySelector('[data-pharmacy-distance]');
          if (label) {
            label.textContent = distance == null
              ? ''
              : distance < 1 ? Math.round(distance * 1000) + ' m' : distance.toFixed(1) + ' km';
          }
          if (label && distance != null && item.dataset.source === 'neighborhood') label.textContent += ' hasta el barrio';
        });
        items.sort(function (a, b) {
          var distanceA = coordinate(a.dataset.distance);
          var distanceB = coordinate(b.dataset.distance);
          var rankA = distanceA == null ? Infinity : distanceA;
          var rankB = distanceB == null ? Infinity : distanceB;
          if (rankA !== rankB) return rankA - rankB;
          var nameA = a.querySelector('strong').textContent;
          var nameB = b.querySelector('strong').textContent;
          return nameA.localeCompare(nameB, 'es');
        });
        items.forEach(function (item) { pharmacyList.appendChild(item); });
        sortStatus.textContent = 'Ordenadas desde tu ubicación.';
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
    var pharmacyInventoryRoot = document.querySelector('[data-pharmacy-inventory]');
    function showInventoryMessage(message) {
      if (!pharmacyInventoryRoot) return;
      pharmacyInventoryRoot.replaceChildren();
      var note = document.createElement('div');
      note.className = 'empty';
      note.textContent = message;
      pharmacyInventoryRoot.appendChild(note);
    }
    function loadSubscribedInventory(subscription) {
      if (!pharmacyInventoryRoot || !subscription) return Promise.resolve();
      showInventoryMessage('Cargando medicamentos y productos…');
      return fetchJson('/api/farmacias/' + encodeURIComponent(pharmacyId) + '/inventario-suscrito', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      }).then(function (data) {
        pharmacyInventoryRoot.replaceChildren();
        if (!data.medicines.length) {
          showInventoryMessage('Esta farmacia todavía no ha publicado artículos.');
          return;
        }
        var list = document.createElement('ul');
        list.className = 'pharmacy-medicine-list';
        data.medicines.forEach(function (medicine) {
          var item = document.createElement('li');
          item.className = 'pharmacy-medicine-row';
          var main = document.createElement('div');
          main.className = 'pharmacy-medicine-main';
          var name = document.createElement('a');
          name.className = 'pharmacy-medicine-name';
          name.href = '/medicamentos/' + encodeURIComponent(medicine.medicine_id);
          name.textContent = medicine.nombre_comercial + (medicine.concentracion ? ' · ' + medicine.concentracion : '');
          main.appendChild(name);
          var detail = document.createElement('div');
          detail.className = 'muted small pharmacy-medicine-detail';
          detail.textContent = medicine.is_product ? 'Producto' : [medicine.principio_activo, medicine.forma].filter(Boolean).join(' · ');
          main.appendChild(detail);
          var meta = document.createElement('div');
          meta.className = 'pharmacy-medicine-meta';
          var availability = document.createElement('span');
          availability.className = 'tag' + (Number(medicine.is_available) === 1 ? ' ok' : '');
          availability.textContent = Number(medicine.is_available) === 1 ? 'Disponible' : 'No disponible';
          if (medicine.precio_xaf != null) {
            var price = document.createElement('strong');
            price.className = 'availability-price';
            price.textContent = medicine.precio_xaf + ' XAF' + (medicine.unidad_precio ? ' / ' + medicine.unidad_precio : '');
            meta.appendChild(price);
          } else {
            var consult = document.createElement('span');
            consult.className = 'muted small';
            consult.textContent = 'Consultar';
            meta.appendChild(consult);
          }
          meta.appendChild(availability);
          if (medicine.is_demo) {
            var demo = document.createElement('span');
            demo.className = 'demo-badge';
            demo.textContent = 'Demo';
            meta.appendChild(demo);
          }
          item.append(main, meta);
          list.appendChild(item);
        });
        var card = document.createElement('div');
        card.className = 'card';
        card.style.padding = '2px 14px';
        card.appendChild(list);
        pharmacyInventoryRoot.appendChild(card);
      }).catch(function (error) {
        showInventoryMessage(error.message || 'No se pudo comprobar la suscripción. Conéctate e inténtalo de nuevo.');
      });
    }
    function setFollowStatus(text, following) {
      followStatus.textContent = text;
      if (following !== undefined) {
        followButton.dataset.following = following ? '1' : '0';
        followButton.setAttribute('aria-pressed', following ? 'true' : 'false');
        followButton.textContent = following ? 'Desactivar avisos' : 'Activar avisos';
        followStateKnown = true;
        if (!following) showInventoryMessage('Activa los avisos de esta farmacia para consultar sus medicamentos y productos.');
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
          if (!response.ok) throw new Error(data.error || 'No se pudieron actualizar los avisos. Inténtalo de nuevo.');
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
        followStatus.textContent = 'Para activar avisos, usa un navegador compatible y actualizado.';
        showInventoryMessage('Activa los avisos desde un navegador compatible para consultar esta lista.');
        updateFollowButton();
        return;
      }
      return navigator.serviceWorker.ready.then(function (registration) {
        return registration.pushManager.getSubscription();
      }).then(function (subscription) {
        if (!subscription) {
          setFollowStatus(
            pushConfigError ? pushConfigError.message : 'Pulsa «Activar avisos» y permite las notificaciones para saber cuándo añada medicamentos.',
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
              ? 'Suscripción activa para esta farmacia.'
              : pushConfigError ? pushConfigError.message : 'Pulsa «Activar avisos» y permite las notificaciones para saber cuándo añada medicamentos.',
            data.following
          );
          if (data.following) loadSubscribedInventory(subscription);
        });
      }).catch(function (error) {
        followStateKnown = true;
        followStatus.textContent = error.message || 'No se pudo comprobar si los avisos están activados. Recarga la página.';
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
          setFollowStatus('Permite las notificaciones para FarmaGuinea en los ajustes de tu navegador.');
          followButton.disabled = false;
          return;
        }
        permission = Notification.permission === 'granted'
          ? Promise.resolve('granted')
          : Notification.requestPermission();
      }
      permission.then(function (result) {
        if (!isFollowing && result !== 'granted') throw new Error('Permite las notificaciones en tu navegador para activar los avisos.');
        return navigator.serviceWorker.ready.then(function (registration) {
          return registration.pushManager.getSubscription().then(function (subscription) {
            if (isFollowing) {
              if (!subscription) throw new Error('No se encontró la suscripción de este navegador.');
              return fetchJson('/api/farmacias/' + encodeURIComponent(pharmacyId) + '/seguir', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ endpoint: subscription.endpoint }),
              }).then(function () {
                setFollowStatus('Avisos desactivados para esta farmacia.', false);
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
              }).then(function () { return newSubscription; });
            }).then(function (newSubscription) {
              setFollowStatus('Suscripción activa para esta farmacia.', true);
              return loadSubscribedInventory(newSubscription);
            });
          });
        });
      }).catch(function (error) {
        setFollowStatus(error.message || 'No se pudieron actualizar los avisos. Inténtalo de nuevo.');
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
    var initialSearchParams = new URLSearchParams(window.location.search);
    var terms = initialSearchParams.getAll('q').map(function (term) { return term.trim(); }).filter(Boolean).slice(0, MAX_TERMS);
    var suggestions = [];
    var activeSuggestion = -1;
    var suggestionTimer = null;
    var suggestionRequest = 0;
    var suggestionController = null;
    input.removeAttribute('name');

    function closeSuggestions() {
      if (suggestionTimer) clearTimeout(suggestionTimer);
      suggestionTimer = null;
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
        type.textContent = item.tipo === 'medicamento' ? 'Medicamento' : item.tipo === 'producto' ? 'Producto' : item.tipo === 'sintoma' ? 'Síntoma' : 'Servicio';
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
      function localSuggestions() {
        if (!window.FarmaOffline || !window.FarmaSearch) return Promise.reject(new Error('Copia offline no disponible.'));
        return window.FarmaOffline.load().then(function (data) {
          var matches = window.FarmaSearch.searchMedicationSuggestions(data.medications, query).map(function (medicine) {
            var details = Number(medicine.is_product) === 1 ? ['Producto'] : [medicine.concentracion, (medicine.principio_activo || [])[0] || ''];
            if (medicine.laboratorio) details.push('Laboratorio: ' + medicine.laboratorio);
            return { tipo: Number(medicine.is_product) === 1 ? 'producto' : 'medicamento', label: medicine.nombre_comercial, sub: details.filter(Boolean).join(' · '), href: '/medicamentos/' + encodeURIComponent(medicine.id) };
          });
          var symptom = window.FarmaSearch.matchSymptom(data.symptoms, query);
          if (symptom) matches.push({ tipo: 'sintoma', label: symptom.nombre, sub: 'Síntoma', href: '/?sintoma=' + encodeURIComponent(symptom.nombre) });
          return matches.slice(0, 10);
        });
      }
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
        localSuggestions().then(function (items) {
          if (requestId !== suggestionRequest || input.value.trim() !== query) return;
          renderSuggestions(items);
        }).catch(function () {
          closeSuggestions();
          status.textContent = 'No se pudieron cargar las sugerencias. Puedes seguir escribiendo y buscar.';
        });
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
      input.placeholder = input.disabled ? 'Límite de ' + MAX_TERMS + ' artículos alcanzado' : 'Ej. paracetamol o leche';
      addButton.disabled = input.disabled || !input.value.trim();
    }

    renderTerms();

    function addTerm(value) {
      var term = (typeof value === 'string' ? value : input.value).trim().replace(/\s+/g, ' ');
      if (!term) {
        status.textContent = 'Escribe el nombre de un medicamento o producto.';
        return false;
      }
      closeSuggestions();
      if (term.length < 2) {
        status.textContent = 'Escribe al menos 2 caracteres.';
        return false;
      }
      if (terms.some(function (item) { return item.toLowerCase() === term.toLowerCase(); })) {
        input.value = '';
        status.textContent = 'Ese artículo ya está en la lista.';
        renderTerms();
        return true;
      }
      if (terms.length >= MAX_TERMS) {
        status.textContent = 'Puedes buscar hasta ' + MAX_TERMS + ' artículos a la vez.';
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
      if (item.tipo === 'medicamento' || item.tipo === 'producto') {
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
        if (e.isComposing) return;
        e.preventDefault();
        if (activeSuggestion >= 0 && suggestions[activeSuggestion]) {
          var item = suggestions[activeSuggestion];
          if (item.tipo === 'medicamento' || item.tipo === 'producto') {
            input.value = '';
            addTerm(item.label);
          } else {
            window.location.href = item.href;
          }
        } else {
          form.requestSubmit();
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
        status.textContent = 'Añade al menos un artículo para buscar.';
        input.focus();
        return;
      }
      trackAnalytics('search_submitted');
      terms.forEach(pushHist);
    });

    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) hist.classList.add('hidden');
      if (!wrap.contains(e.target)) closeSuggestions();
    });
    if (/^\/medicamentos(?:\/|$)/.test(window.location.pathname)) {
      terms = new URLSearchParams(window.location.search).getAll('q').map(function (term) { return term.trim(); }).filter(Boolean).slice(0, MAX_TERMS);
    }
    renderTerms();
  }

  // ---------- PWA: service worker + instalar ----------
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/service-worker.js?v=' + (window.__SWV || '1'), { updateViaCache: 'none' })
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
    if (document.getElementById('fg-install') || document.getElementById('fg-search-outcome')) return;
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

// Registro y edición: no solicitar la posición del personal sin una acción explícita.
(function () {
  const box = document.querySelector('[data-fg-position]');
  if (!box) return;
  const fields = box.closest('form').elements;
  const capture = box.querySelector('[data-capture]');
  const undo = box.querySelector('[data-undo]');
  const status = box.querySelector('[role="status"]');
  const selector = box.closest('form').querySelector('select[name=street]');
  const custom = fields.namedItem('other_street');
  function toggleCustom() {
    const show = selector.value === '__other__';
    custom.closest('label').hidden = !show;
    custom.disabled = !show;
    custom.required = show;
  }
  function updateOptions(saved) {
    const city = fields.city.value;
    const areas = (window.FarmaAreas || []).filter(area => area.ciudad === city);
    selector.replaceChildren(new Option('Selecciona un barrio', ''));
    for (const area of areas) selector.add(new Option(area.barrio, area.barrio));
    selector.add(new Option('Otro barrio', '__other__'));
    const match = areas.find(area => normalizeName(area.barrio) === normalizeName(saved));
    selector.value = match ? match.barrio : (saved || !areas.length ? '__other__' : '');
    selector.required = Boolean(city);
    selector.disabled = !city;
    selector.closest('label').hidden = !areas.length;
    if (!city) selector.value = '';
    custom.value = match ? '' : saved;
    toggleCustom();
  }
  function normalizeName(name) {
    return name.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').toLowerCase();
  }
  const reference = box.querySelector('[data-position-reference]');
  function previewPosition() {
    if (!reference) return;
    const street = selector.value === '__other__' ? custom.value : selector.value;
    const area = (window.FarmaAreas || []).find(a => a.ciudad === fields.city.value &&
      normalizeName(a.barrio) === normalizeName(street));
    const gps = fields.latitude.value ? fields.latitude.value + ', ' + fields.longitude.value :
      reference.dataset.city === fields.city.value && reference.dataset.gps;
    reference.textContent = gps ? 'Ubicación del local · ' + gps :
      area ? 'Referencia aproximada del barrio · ' + area.lat + ', ' + area.lng :
      street ? 'Barrio sin referencia. Puedes capturar la ubicación del local.' : '';
  }
  selector.addEventListener('change', toggleCustom);
  selector.addEventListener('change', previewPosition);
  custom.addEventListener('input', previewPosition);
  function clearCapture() {
    fields.latitude.value = fields.longitude.value = '';
    undo.hidden = true;
    previewPosition();
    status.textContent = '';
  }
  updateOptions(custom.value);
  previewPosition();
  fields.city.addEventListener('change', () => {
    updateOptions('');
    clearCapture();
    fields.reference_point.value = '';
  });
  undo.addEventListener('click', clearCapture);
  capture.addEventListener('click', () => {
    if (!navigator.geolocation) {
      status.textContent = 'GPS no disponible. Puedes indicar el barrio y la referencia.';
      return;
    }
    const city = fields.city.value;
    clearCapture();
    capture.disabled = true;
    status.textContent = 'Obteniendo ubicación…';
    navigator.geolocation.getCurrentPosition(({coords}) => {
      capture.disabled = false;
      if (city !== fields.city.value) return;
      fields.latitude.value = coords.latitude.toFixed(6);
      fields.longitude.value = coords.longitude.toFixed(6);
      status.textContent = 'Posición capturada. Precisión estimada: ' + Math.ceil(coords.accuracy) + ' m.';
      undo.hidden = false;
      previewPosition();
    }, () => {
      capture.disabled = false;
      status.textContent = 'No se pudo obtener la ubicación. Puedes guardar sin captura.';
    }, {enableHighAccuracy: true, maximumAge: 0, timeout: 15000});
  });
})();
