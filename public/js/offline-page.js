/* Offline público progresivo: conserva el shell de la home y las clases de resultados online. */
(function () {
  'use strict';
  var home = document.querySelector('[data-public-home-shell]');
  var sections = document.querySelector('.home-sections');
  var output = document.querySelector('[data-public-results]');
  if (!home || !sections || !output || !window.FarmaSearch || !window.FarmaOffline) return;

  var search = window.FarmaSearch;
  var catalog = null;
  var originalHeading = home.querySelector('h1') && home.querySelector('h1').textContent;
  var categoryNames = {
    analgesico_fiebre: 'Dolor y fiebre', antibiotico: 'Antibióticos', antipaludico: 'Antipalúdicos',
    diabetes: 'Diabetes', hipertension: 'Hipertensión', otros: 'Otros'
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  function anchor(text, href, className) {
    var node = el('a', className, text);
    node.href = href;
    return node;
  }
  function currentCity() {
    try { return localStorage.getItem('fg_offline_city') || document.body.dataset.offlineCity || ''; }
    catch (error) { return document.body.dataset.offlineCity || ''; }
  }
  function setCity(value) {
    try { localStorage.setItem('fg_offline_city', value); } catch (error) {}
    document.body.dataset.offlineCity = value;
    var label = document.querySelector('.location-trigger-copy');
    if (label) label.textContent = value || 'Elegir ciudad';
    var trigger = document.querySelector('[data-city]');
    if (trigger) trigger.setAttribute('aria-label', value ? 'Ciudad: ' + value + '. Cambiar ciudad' : 'Elegir ciudad');
  }
  function matchingCity(pharmacy) { return !currentCity() || pharmacy.city === currentCity(); }
  function distanceKm(origin, destination) {
    if (!origin || !destination) return null;
    var values = [origin.lat, origin.lon, destination.latitude, destination.longitude].map(Number);
    if (!values.every(Number.isFinite)) return null;
    var radians = function (value) { return value * Math.PI / 180; };
    var lat1 = radians(values[0]), lat2 = radians(values[2]);
    var dLat = lat2 - lat1, dLon = radians(values[3] - values[1]);
    var a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function cityOrigin() { return catalog.cities.find(function (city) { return city.name === currentCity(); }); }
  function pharmacyFor(id) { return catalog.pharmacies.find(function (item) { return String(item.id) === String(id); }); }
  function availabilityFor(medicineId) {
    return catalog.availability.filter(function (row) { return String(row.medicine_id) === String(medicineId); })
      .map(function (row) { return { row: row, pharmacy: pharmacyFor(row.farmacia_id) }; })
      .filter(function (item) { return item.pharmacy && matchingCity(item.pharmacy); });
  }
  function appendAvailability(card, medicine) {
    var rows = availabilityFor(medicine.id).sort(function (a, b) { return Number(b.row.is_available) - Number(a.row.is_available); });
    if (!rows.length) {
      card.appendChild(el('div', 'availability-none', 'Sin disponibilidad guardada para esta ciudad.'));
      return;
    }
    var list = el('div', 'availability-list');
    rows.forEach(function (item) {
      var row = el('div', 'availability-row');
      row.appendChild(anchor(item.pharmacy.name + (item.pharmacy.city ? ' · ' + item.pharmacy.city : ''), '/farmacias/' + encodeURIComponent(item.pharmacy.id)));
      row.appendChild(el('span', 'tag ' + (Number(item.row.is_available) === 1 ? 'ok' : ''), Number(item.row.is_available) === 1 ? 'Constaba disponible' : 'Constaba no disponible'));
      if (item.row.precio_xaf != null) {
        row.appendChild(el('strong', 'availability-price', String(item.row.precio_xaf) + ' XAF' + (item.row.unidad_precio ? ' / ' + item.row.unidad_precio : '')));
      } else row.appendChild(el('span', 'muted small', 'Consultar precio'));
      list.appendChild(row);
    });
    card.appendChild(list);
  }
  function medicineCard(medicine) {
    var card = el('article', 'med-result card');
    var head = el('div', 'med-result-head');
    var details = el('div');
    var name = medicine.nombre_comercial + (medicine.concentracion && !search.normalize(medicine.nombre_comercial).includes(search.normalize(medicine.concentracion)) ? ' · ' + medicine.concentracion : '');
    details.appendChild(anchor(name, '/medicamentos/' + encodeURIComponent(medicine.id), 't med-result-name'));
    details.appendChild(el('div', 'muted small', [search.asArray(medicine.principio_activo).join(', '), medicine.forma].filter(Boolean).join(' · ')));
    head.appendChild(details);
    var tags = el('div', 'tags');
    if (Number(medicine.is_product) === 1) tags.appendChild(el('span', 'tag', 'Producto'));
    if (medicine.categoria) tags.appendChild(el('span', 'tag', categoryNames[medicine.categoria] || medicine.categoria));
    if (Number(medicine.requiere_receta) === 1) tags.appendChild(el('span', 'tag receta', 'Receta'));
    head.appendChild(tags);
    card.appendChild(head);
    appendAvailability(card, medicine);
    return card;
  }
  function renderCategories(params) {
    var chips = el('div', 'chips public-offline-categories');
    var all = anchor('Todos', '/');
    all.className = 'chip' + (!params.get('categoria') && !params.get('q') ? ' active' : '');
    chips.appendChild(all);
    Object.keys(categoryNames).forEach(function (key) {
      var chip = anchor(categoryNames[key], '/?categoria=' + encodeURIComponent(key));
      chip.className = 'chip' + (params.get('categoria') === key ? ' active' : '');
      chips.appendChild(chip);
    });
    output.appendChild(chips);
  }
  function renderMedicines(params) {
    var terms = params.getAll('q').map(function (term) { return term.trim(); }).filter(Boolean).slice(0, search.MAX_SEARCH_TERMS);
    home.querySelector('h1').textContent = 'Medicamentos y productos';
    renderCategories(params);
    var results = catalog.medications;
    if (terms.length) results = search.combineMedicationResults(terms.map(function (term) { return search.searchMedications(catalog.medications, term); }));
    else if (params.get('sintoma')) {
      var symptom = search.matchSymptom(catalog.symptoms, params.get('sintoma'));
      results = symptom ? search.medicationsForPrincipios(catalog.medications, symptom.principios) : [];
      if (symptom && symptom.aviso) output.appendChild(el('p', 'note', symptom.aviso));
    } else if (params.get('categoria')) results = results.filter(function (medicine) { return medicine.categoria === params.get('categoria'); });

    var labs = Array.from(new Set(catalog.medications.flatMap(function (medicine) {
      return String(medicine.laboratorio || '').split('·').map(function (lab) { return lab.trim(); }).filter(Boolean);
    }))).sort(function (a, b) { return a.localeCompare(b, 'es', { sensitivity: 'base' }); });
    if (labs.length) {
      var labForm = el('form', 'laboratory-filter');
      labForm.action = '/'; labForm.method = 'get';
      terms.forEach(function (term) { var input = el('input'); input.type = 'hidden'; input.name = 'q'; input.value = term; labForm.appendChild(input); });
      var label = el('label', 'small muted', 'Filtrar laboratorio'); label.htmlFor = 'offline-laboratory'; labForm.appendChild(label);
      var select = el('select', 'inp'); select.id = 'offline-laboratory'; select.name = 'laboratorio';
      select.add(new Option('Todos', ''));
      labs.forEach(function (lab) { select.add(new Option(lab, lab)); });
      select.value = params.get('laboratorio') || '';
      select.addEventListener('change', function () {
        var next = new URLSearchParams(location.search);
        if (select.value) next.set('laboratorio', select.value); else next.delete('laboratorio');
        go('/' + (next.toString() ? '?' + next : ''));
      });
      labForm.appendChild(select); output.appendChild(labForm);
    }
    if (params.get('laboratorio')) {
      var wantedLab = search.normalize(params.get('laboratorio'));
      results = results.filter(function (medicine) { return String(medicine.laboratorio || '').split('·').some(function (lab) { return search.normalize(lab) === wantedLab; }); });
    }
    if (!results.length) output.appendChild(el('div', 'empty public-offline-empty', terms.length ? 'No hay resultados en la copia guardada. Prueba otro nombre.' : 'No hay medicamentos guardados en esta categoría.'));
    var list = el('div', 'list grid2 public-offline-list');
    results.slice(0, 100).forEach(function (medicine) { list.appendChild(medicineCard(medicine)); });
    output.appendChild(list);
  }
  function pharmacyCard(pharmacy) {
    var li = el('li', 'pharmacy-directory-row');
    var link = anchor('', '/farmacias/' + encodeURIComponent(pharmacy.id), 'pharmacy-directory-item');
    var main = el('span', 'pharmacy-directory-main');
    var meta = el('span', 'pharmacy-directory-meta');
    var opening = pharmacy.openingStatus;
    if (opening && opening.label) {
      var openingClass = opening.status === 'open' ? 'is-open' : opening.status === 'closed' ? 'is-closed' : (opening.status === 'closing_soon' || opening.status === 'opening_soon') ? 'is-soon' : 'is-neutral';
      meta.appendChild(el('span', 'pharmacy-list-status ' + openingClass, opening.label + ' · copia'));
    }
    var distance = distanceKm(cityOrigin(), pharmacy);
    if (distance != null) meta.appendChild(el('span', 'pharmacy-distance', 'Aprox. ' + (distance < 1 ? Math.round(distance * 1000) + ' m' : distance.toFixed(1) + ' km')));
    main.appendChild(meta); main.appendChild(el('strong', 'pharmacy-card-name', pharmacy.name));
    main.appendChild(el('span', 'pharmacy-card-address', [pharmacy.street || pharmacy.address || 'Dirección no indicada', pharmacy.city].filter(Boolean).join(' · ')));
    link.appendChild(main);
    var arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    arrow.setAttribute('class', 'pharmacy-card-chevron'); arrow.setAttribute('aria-hidden', 'true'); arrow.setAttribute('width', '20'); arrow.setAttribute('height', '20'); arrow.setAttribute('viewBox', '0 0 24 24'); arrow.setAttribute('fill', 'none'); arrow.setAttribute('stroke', 'currentColor'); arrow.setAttribute('stroke-width', '2.2');
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', 'm9 18 6-6-6-6'); arrow.appendChild(path); link.appendChild(arrow); li.appendChild(link);
    return li;
  }
  function renderPharmacies(params) {
    home.hidden = true; sections.hidden = true; output.hidden = false; output.replaceChildren();
    var head = el('header', 'pharmacy-directory-head'); head.appendChild(el('h1', '', 'Farmacias cercanas'));
    output.appendChild(head);
    var pharmacies = catalog.pharmacies.filter(matchingCity).map(function (pharmacy, index) {
      return { pharmacy: pharmacy, index: index, distance: distanceKm(cityOrigin(), pharmacy) };
    }).sort(function (a, b) {
      return (a.distance == null ? Infinity : a.distance) - (b.distance == null ? Infinity : b.distance) || a.index - b.index;
    }).map(function (item) { return item.pharmacy; });
    if (params.get('guardia') === '1') {
      pharmacies = pharmacies.filter(function (pharmacy) { return pharmacy.onDuty; });
      output.appendChild(el('p', 'muted small', 'Guardias según la última copia guardada; confirma el turno con la farmacia.'));
    }
    var neighborhoods = Array.from(new Set(pharmacies.map(function (pharmacy) { return String(pharmacy.street || '').trim(); }).filter(Boolean)));
    if (neighborhoods.length > 1) {
      var filter = el('label', 'pharmacy-area-filter'); filter.appendChild(el('span', '', 'Filtrar por barrio'));
      var select = el('select', 'inp'); select.add(new Option('Todos los barrios', ''));
      neighborhoods.sort(function (a, b) { return a.localeCompare(b, 'es'); }).forEach(function (name) { select.add(new Option(name, name)); });
      select.value = params.get('barrio') || '';
      select.addEventListener('change', function () { var next = new URLSearchParams(location.search); if (select.value) next.set('barrio', select.value); else next.delete('barrio'); go('/farmacias' + (next.toString() ? '?' + next : '')); });
      filter.appendChild(select); output.appendChild(filter);
      if (select.value) pharmacies = pharmacies.filter(function (pharmacy) { return search.normalize(pharmacy.street) === search.normalize(select.value); });
    }
    var list = el('ul', 'pharmacy-directory-list');
    pharmacies.forEach(function (pharmacy) { list.appendChild(pharmacyCard(pharmacy)); });
    if (!pharmacies.length) output.appendChild(el('p', 'location-empty', params.get('guardia') === '1' ? 'No hay guardias confirmadas en la copia guardada para esta ciudad.' : 'Aún no hay farmacias guardadas para esta ciudad.'));
    else output.appendChild(list);
  }
  function renderMedicineDetail(id) {
    home.hidden = true; sections.hidden = true; output.hidden = false; output.replaceChildren();
    var medicine = catalog.medications.find(function (item) { return String(item.id) === id; });
    output.appendChild(anchor('← Volver a buscar', '/medicamentos', 'offline-back'));
    if (!medicine) { output.appendChild(el('p', 'empty', 'Esta ficha no está en la copia guardada.')); return; }
    output.appendChild(medicineCard(medicine));
  }
  function renderPharmacyDetail(id) {
    home.hidden = true; sections.hidden = true; output.hidden = false; output.replaceChildren();
    var pharmacy = pharmacyFor(id);
    output.appendChild(anchor('← Volver a farmacias', '/farmacias', 'offline-back'));
    if (!pharmacy) { output.appendChild(el('p', 'empty', 'Esta farmacia no está en la copia guardada.')); return; }
    var card = el('article', 'ph-hero card');
    card.appendChild(el('h1', 'ph-name', pharmacy.name));
    card.appendChild(el('p', 'muted', [pharmacy.city, pharmacy.street || pharmacy.address, pharmacy.reference_point].filter(Boolean).join(' · ')));
    if (pharmacy.schedule) card.appendChild(el('p', 'muted small', 'Horario guardado: ' + pharmacy.schedule));
    else if (Number(pharmacy.is_24h) === 1) card.appendChild(el('p', 'muted small', 'Horario guardado: 24 horas.'));
    output.appendChild(card);
    output.appendChild(el('p', 'note', 'Esta es la última información pública guardada. La disponibilidad y los precios pueden haber cambiado.'));
  }
  function refreshNearby() {
    if (!catalog) return;
    var target = sections.querySelector('.home-pharmacies');
    if (!target) return;
    var heading = target.querySelector('.home-section-kicker');
    if (heading) heading.textContent = currentCity() || 'Guinea Ecuatorial';
    var oldList = target.querySelector('.home-pharmacy-list');
    var empty = target.querySelector('.home-pharmacy-empty');
    var pharmacies = catalog.pharmacies.filter(matchingCity).map(function (pharmacy, index) {
      return { pharmacy: pharmacy, index: index, distance: distanceKm(cityOrigin(), pharmacy) };
    }).sort(function (a, b) { return (a.distance == null ? Infinity : a.distance) - (b.distance == null ? Infinity : b.distance) || a.index - b.index; })
      .slice(0, 3).map(function (item) { return item.pharmacy; });
    var list = document.createElement('ul'); list.className = 'home-pharmacy-list';
    pharmacies.forEach(function (pharmacy) {
      var li = document.createElement('li');
      var item = anchor('', '/farmacias/' + encodeURIComponent(pharmacy.id), 'home-pharmacy-item');
      var main = el('span', 'home-pharmacy-main'); main.appendChild(el('strong', '', pharmacy.name)); main.appendChild(el('span', '', pharmacy.street || pharmacy.address || 'Dirección no indicada'));
      var meta = el('span', 'home-pharmacy-meta'); var distance = distanceKm(cityOrigin(), pharmacy);
      var opening = pharmacy.openingStatus;
      if (opening && opening.label) {
        var openingClass = opening.status === 'open' ? 'is-open' : opening.status === 'closed' ? 'is-closed' : (opening.status === 'closing_soon' || opening.status === 'opening_soon') ? 'is-soon' : 'is-neutral';
        meta.appendChild(el('span', 'pharmacy-list-status ' + openingClass, opening.label + ' · copia'));
      }
      if (distance != null) {
        var distanceLabel = el('span', 'pharmacy-distance', 'Centro · ' + (distance < 1 ? Math.round(distance * 1000) + ' m' : distance.toFixed(1) + ' km'));
        distanceLabel.title = 'Distancia aproximada en línea recta desde el centro de la ciudad';
        meta.appendChild(distanceLabel);
      }
      item.append(main, meta); li.appendChild(item); list.appendChild(li);
    });
    if (oldList) oldList.replaceWith(list); else if (empty) empty.replaceWith(list); else target.appendChild(list);
    if (!pharmacies.length) {
      if (list.isConnected) list.remove();
      if (!empty || !empty.isConnected) { empty = el('p', 'home-pharmacy-empty'); target.appendChild(empty); }
      empty.textContent = currentCity() ? 'Aún no hay farmacias registradas en ' + currentCity() + '.' : 'Elige una ciudad para encontrar farmacias cercanas.';
    } else if (empty && empty.isConnected) empty.remove();
  }
  function go(url) { history.pushState(null, '', url); renderRoute(); window.scrollTo(0, 0); }
  function showHome() {
    home.hidden = false; sections.hidden = false; output.hidden = true;
    output.replaceChildren();
    if (home.querySelector('h1')) home.querySelector('h1').textContent = originalHeading;
  }
  function showExpiredCopy() {
    var list = sections.querySelector('.home-pharmacy-list');
    if (list) list.remove();
    var empty = sections.querySelector('.home-pharmacy-empty');
    if (empty) empty.textContent = 'La copia guardada tiene más de 3 días. Conéctate para actualizar las farmacias.';
    if (location.pathname === '/') { showHome(); return; }
    home.hidden = false; sections.hidden = true; output.hidden = false; output.replaceChildren();
    output.appendChild(el('div', 'empty public-offline-empty', 'La copia guardada tiene más de 3 días. Conéctate para actualizar el catálogo y consultar resultados.'));
  }
  function renderRoute() {
    var url = new URL(location.href);
    var segments = url.pathname.split('/').filter(Boolean);
    output.hidden = false;
    output.replaceChildren();
    if (!segments.length) {
      if (url.searchParams.has('q') || url.searchParams.has('sintoma') || url.searchParams.has('categoria')) {
        if (!catalog) { showExpiredCopy(); return; }
        home.hidden = false; sections.hidden = true;
        renderMedicines(url.searchParams);
      } else showHome();
      return;
    }
    if (segments[0] === 'medicamentos') {
      if (!segments[1] && !url.searchParams.has('q') && !url.searchParams.has('sintoma') && !url.searchParams.has('categoria')) {
        showHome();
        return;
      }
      if (!catalog) { showExpiredCopy(); return; }
      home.hidden = false; sections.hidden = true;
      if (segments[1]) renderMedicineDetail(decodeURIComponent(segments[1])); else renderMedicines(url.searchParams);
    } else if (segments[0] === 'farmacias') {
      if (!catalog) { showExpiredCopy(); return; }
      if (segments[1]) renderPharmacyDetail(decodeURIComponent(segments[1]));
      else renderPharmacies(url.searchParams);
    }
    document.querySelectorAll('.tabbar .tab').forEach(function (tab) {
      var active = segments[0] === 'farmacias' ? tab.getAttribute('href') === '/farmacias' : tab.getAttribute('href') === '/';
      tab.classList.toggle('active', active);
    });
  }
  function isPublicPath(path) { return path === '/' || /^\/(?:medicamentos|farmacias)(?:\/|$)/.test(path); }
  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (!form || form.id !== 'home-medicine-search' || navigator.onLine) return;
    event.preventDefault(); event.stopImmediatePropagation();
    if (!catalog) {
      var searchStatus = form.closest('[data-search]') && form.closest('[data-search]').querySelector('[data-search-status]');
      if (searchStatus) searchStatus.textContent = 'La copia guardada tiene más de 3 días. Conéctate para actualizarla.';
      return;
    }
    var params = new URLSearchParams();
    form.querySelectorAll('[data-selected-term]').forEach(function (input) { if (input.value.trim()) params.append('q', input.value.trim()); });
    var current = form.querySelector('[data-search-input]');
    if (current && current.value.trim()) params.append('q', current.value.trim());
    go('/' + (params.toString() ? '?' + params : ''));
  }, true);
  document.addEventListener('click', function (event) {
    var link = event.target.closest('a');
    if (!link) return;
    var url;
    try { url = new URL(link.href); } catch (error) { return; }
    if (url.origin !== location.origin) return;
    if (!navigator.onLine && url.pathname === '/ubicacion') {
      event.preventDefault();
      var city = url.searchParams.get('city') || '';
      setCity(city); refreshNearby();
      var menu = document.querySelector('[data-city-menu]'); if (menu) menu.classList.add('hidden');
      if (location.pathname === '/farmacias') go('/farmacias' + (location.search || ''));
      return;
    }
    if (!navigator.onLine && isPublicPath(url.pathname)) {
      event.preventDefault(); go(url.pathname + url.search);
    }
  });
  window.addEventListener('popstate', function () { if (catalog) renderRoute(); });
  window.addEventListener('offline', refreshNearby);
  window.addEventListener('fg-offline-catalog-updated', function (event) {
    if (event.detail) catalog = event.detail;
    window.FarmaOffline.loadWithMeta().then(function (saved) {
      refreshNearby();
      if (location.pathname !== '/' || location.search) renderRoute();
    }).catch(function () {});
  });
  window.addEventListener('online', function () { if (location.pathname !== '/') location.reload(); });

  if (location.pathname === '/ubicacion') {
    var locationParams = new URLSearchParams(location.search);
    setCity(locationParams.get('city') || '');
    var next = locationParams.get('next') || '/';
    if (!/^\/(?!\/)/.test(next)) next = '/';
    history.replaceState(null, '', next);
  }
  window.FarmaOfflinePages = { search: renderMedicines };
  window.FarmaOffline.loadWithMeta().then(function (saved) {
    if (!saved) return;
    if (!saved.fresh) { showExpiredCopy(); return; }
    catalog = saved.data;
    refreshNearby();
    if ((location.pathname !== '/' || location.search) && document.querySelector('[data-public-home-shell]')) renderRoute();
  }).catch(function (error) { console.warn('No se pudo preparar la vista pública sin conexión.', error); });
})();
