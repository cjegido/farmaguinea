(function () {
  'use strict';
  const content = document.querySelector('[data-offline-content]');
  const status = document.querySelector('[data-offline-status]');
  const citySelect = document.querySelector('[data-offline-city]');
  const search = window.FarmaSearch;
  let catalog;
  let pharmaciesById;
  let medicinesById;
  let availabilityByMedicine;
  let availabilityByPharmacy;
  let currentOrigin = null;
  let lastRefresh = 0;

  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value != null) node.textContent = value;
    return node;
  }
  function link(label, href, className) {
    const node = element('a', className, label);
    node.href = href;
    return node;
  }
  function city() { return citySelect.value; }
  function matchingCity(pharmacy) { return !city() || pharmacy.city === city(); }
  function distanceKm(origin, destination) {
    const raw = [origin.latitude, origin.longitude, destination.latitude, destination.longitude];
    if (raw.some((value) => value == null || value === '')) return null;
    const values = raw.map(Number);
    if (!values.every(Number.isFinite)) return null;
    const [lat1, lon1, lat2, lon2] = values.map((value) => value * Math.PI / 180);
    const dLat = lat2 - lat1, dLon = lon2 - lon1;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function pharmacyById(id) { return pharmaciesById.get(String(id)); }
  function medicineById(id) { return medicinesById.get(String(id)); }
  function pathFor(kind, id) { return '/' + kind + '/' + encodeURIComponent(id); }
  function notice() {
    const date = new Date(catalog.updatedAt).toLocaleString('es-GQ', { dateStyle: 'medium', timeStyle: 'short' });
    status.textContent = 'Copia del ' + date + '. La disponibilidad y los precios pueden haber cambiado; confirma con la farmacia.';
  }
  function navigate(url) {
    history.pushState(null, '', url);
    render();
    window.scrollTo(0, 0);
  }
  function searchForm(value) {
    const form = element('form', 'search offline-search');
    form.action = '/medicamentos';
    form.method = 'get';
    const input = element('input');
    input.type = 'search';
    input.name = 'q';
    input.value = value || '';
    input.placeholder = 'Medicamento, principio activo o producto';
    input.setAttribute('aria-label', 'Buscar medicamentos y productos');
    const button = element('button', 'btn', 'Buscar');
    button.type = 'submit';
    form.append(input, button);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const params = new URLSearchParams();
      if (input.value.trim()) params.set('q', input.value.trim());
      navigate('/medicamentos' + (params.toString() ? '?' + params : ''));
    });
    return form;
  }
  function stockLine(row, label) {
    const line = element('div', 'offline-stock');
    const name = label || '';
    if (name) line.append(element('strong', '', name));
    const availability = Number(row.is_available) === 1 ? 'Constaba disponible' : 'Constaba no disponible';
    const price = row.precio_xaf == null ? '' : ' Â· ' + row.precio_xaf + ' XAF' + (row.unidad_precio ? ' / ' + row.unidad_precio : '');
    line.append(element('span', 'muted small', availability + price + (Number(row.is_demo) === 1 ? ' Â· Simulado' : '')));
    return line;
  }
  function medicineCard(med, expanded) {
    const card = element('article', 'card offline-card');
    const name = med.nombre_comercial + (med.concentracion ? ' Â· ' + med.concentracion : '');
    card.append(expanded ? element('strong', 'offline-card-title', name) : link(name, pathFor('medicamentos', med.id), 'offline-card-title'));
    const details = [Number(med.is_product) === 1 ? 'Producto' : 'Medicamento', ...(med.principio_activo || []), med.forma].filter(Boolean).join(' Â· ');
    card.append(element('p', 'muted small', details));
    if (Number(med.requiere_receta) === 1) card.append(element('span', 'tag receta', 'Receta'));
    const rows = (availabilityByMedicine.get(String(med.id)) || [])
      .map((row) => ({ row, pharmacy: pharmacyById(row.farmacia_id) }))
      .filter((entry) => entry.pharmacy && matchingCity(entry.pharmacy))
      .sort((a, b) => Number(b.row.is_available) - Number(a.row.is_available));
    if (!rows.length) card.append(element('p', 'muted small', 'Sin disponibilidad registrada en esta copia para la ciudad elegida.'));
    (expanded ? rows : rows.slice(0, 3)).forEach(({ row, pharmacy }) => {
      const line = stockLine(row);
      line.prepend(link(pharmacy.name + (pharmacy.city ? ' Â· ' + pharmacy.city : ''), pathFor('farmacias', pharmacy.id)));
      card.append(line);
    });
    if (!expanded && rows.length > 3) card.append(link('Ver todas las farmacias (' + rows.length + ')', pathFor('medicamentos', med.id), 'offline-more'));
    return card;
  }
  function pharmacyCard(pharmacy, expanded) {
    const card = element('article', 'card offline-card');
    if (!expanded) card.append(link(pharmacy.name, pathFor('farmacias', pharmacy.id), 'offline-card-title'));
    card.append(element('p', 'muted small', [pharmacy.street || pharmacy.address, pharmacy.city].filter(Boolean).join(' Â· ') || 'DirecciÃ³n no indicada'));
    if (currentOrigin) {
      const distance = distanceKm(currentOrigin, pharmacy);
      if (distance != null) card.append(element('p', 'muted small', 'Aprox. ' + (distance < 1 ? Math.round(distance * 1000) + ' m' : distance.toFixed(1) + ' km')));
    }
    if (pharmacy.estado === 'demo') card.append(element('span', 'demo-badge', 'Farmacia de prueba'));
    return card;
  }
  function renderMedicines(params) {
    const terms = params.getAll('q').map((term) => term.trim()).filter(Boolean).slice(0, search.MAX_SEARCH_TERMS);
    content.append(element('h1', '', 'Medicamentos y productos'), searchForm(terms.join(' ')));
    let results = catalog.medications;
    const symptomWarnings = [];
    if (terms.length) {
      results = search.combineMedicationResults(terms.map((term) => {
        let matches = search.searchMedications(catalog.medications, term);
        if (!matches.length && search.normalize(term).length >= 2) {
          const symptom = search.matchSymptom(catalog.symptoms, term);
          if (symptom) {
            matches = search.medicationsForPrincipios(catalog.medications, symptom.principios);
            symptomWarnings.push(symptom.aviso || 'Consulta con un profesional sanitario antes de usar un medicamento.');
          }
        }
        return matches;
      }));
    } else if (params.get('sintoma')) {
      const symptom = search.matchSymptom(catalog.symptoms, params.get('sintoma'));
      results = symptom ? search.medicationsForPrincipios(catalog.medications, symptom.principios) : [];
      if (symptom) symptomWarnings.push(symptom.aviso || 'Consulta con un profesional sanitario antes de usar un medicamento.');
    } else if (params.get('categoria')) {
      results = results.filter((item) => item.categoria === params.get('categoria'));
    }
    symptomWarnings.forEach((warning) => content.append(element('p', 'note', warning)));
    if (!results.length) content.append(element('p', 'empty', 'No hay resultados en la copia guardada. Prueba otro nombre.'));
    if (results.length > 100) content.append(element('p', 'muted small', 'Se muestran los primeros 100 resultados. Busca por nombre para afinarlos.'));
    const list = element('div', 'offline-list');
    results.slice(0, 100).forEach((item) => list.append(medicineCard(item)));
    content.append(list);
  }
  function renderPharmacies(params) {
    content.append(element('h1', '', 'Farmacias'));
    const nearbyButton = element('button', 'btn ghost', 'Ordenar por mi ubicaciÃ³n');
    nearbyButton.type = 'button';
    nearbyButton.disabled = !navigator.geolocation;
    const locationStatus = element('p', 'muted small', '');
    locationStatus.setAttribute('role', 'status');
    locationStatus.setAttribute('data-offline-location-status', '');
    nearbyButton.addEventListener('click', () => {
      locationStatus.textContent = 'Buscando ubicaciÃ³nâ€¦';
      navigator.geolocation.getCurrentPosition((position) => {
        currentOrigin = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        citySelect.value = '';
        render();
        const nextStatus = content.querySelector('[data-offline-location-status]');
        if (nextStatus) nextStatus.textContent = 'Farmacias ordenadas por cercanÃ­a usando la copia guardada.';
      }, () => {
        locationStatus.textContent = 'No pudimos obtener tu ubicaciÃ³n. Elige una ciudad para ver sus farmacias.';
      }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
    });
    content.append(nearbyButton, locationStatus);
    if (params.get('guardia') === '1') {
      content.append(element('p', 'note', 'No se puede confirmar la guardia sin conexiÃ³n. La lista no estÃ¡ filtrada por guardia.'));
    }
    let pharmacies = catalog.pharmacies.filter(matchingCity);
    const neighborhoods = [...new Set(pharmacies.map((item) => String(item.street || '').trim()).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'es'));
    if (neighborhoods.length) {
      const label = element('label', 'offline-filter', 'Filtrar por barrio');
      const select = element('select', 'inp');
      select.setAttribute('aria-label', 'Filtrar por barrio');
      select.add(new Option('Todos los barrios', ''));
      neighborhoods.forEach((name) => select.add(new Option(name, name)));
      const requested = params.get('barrio') || '';
      select.value = neighborhoods.find((name) => search.normalize(name) === search.normalize(requested)) || '';
      if (select.value) pharmacies = pharmacies.filter((item) => search.normalize(item.street) === search.normalize(select.value));
      select.addEventListener('change', () => {
        const next = new URLSearchParams(location.search);
        if (select.value) next.set('barrio', select.value);
        else next.delete('barrio');
        navigate('/farmacias' + (next.toString() ? '?' + next : ''));
      });
      label.append(select);
      content.append(label);
    }
    if (currentOrigin) {
      pharmacies = pharmacies.map((pharmacy, index) => ({
        pharmacy,
        index,
        distance: distanceKm(currentOrigin, pharmacy),
      })).sort((a, b) => {
        const distanceA = a.distance == null ? Infinity : a.distance;
        const distanceB = b.distance == null ? Infinity : b.distance;
        return distanceA - distanceB || a.index - b.index;
      }).map(({ pharmacy }) => pharmacy);
    }
    if (!pharmacies.length) content.append(element('p', 'empty', 'No hay farmacias guardadas para esta ciudad.'));
    const list = element('div', 'offline-list');
    pharmacies.forEach((item) => list.append(pharmacyCard(item)));
    content.append(list);
  }
  function renderMedicine(id) {
    const med = medicineById(id);
    content.append(link('â† Volver a buscar', '/medicamentos', 'offline-back'));
    if (!med) { content.append(element('p', 'empty', 'Esta ficha no estÃ¡ en la copia guardada.')); return; }
    content.append(element('h1', '', med.nombre_comercial), medicineCard(med, true));
    if (med.nota_ficha) content.append(element('p', 'note', med.nota_ficha));
  }
  function renderPharmacy(id) {
    const pharmacy = pharmacyById(id);
    content.append(link('â† Volver a farmacias', '/farmacias', 'offline-back'));
    if (!pharmacy) { content.append(element('p', 'empty', 'Esta farmacia no estÃ¡ en la copia guardada.')); return; }
    content.append(element('h1', '', pharmacy.name), pharmacyCard(pharmacy, true));
    if (pharmacy.reference_point) content.append(element('p', 'muted small', 'Referencia: ' + pharmacy.reference_point));
    if (pharmacy.schedule) content.append(element('p', 'muted small', 'Horario guardado' + (pharmacy.simulated_schedule ? ' (simulado)' : '') + ': ' + pharmacy.schedule));
    else if (Number(pharmacy.is_24h) === 1) content.append(element('p', 'muted small', 'Horario guardado: 24 horas.'));
    const phone = String(pharmacy.phone || pharmacy.whatsapp || '').replace(/[^\d+]/g, '');
    if (phone) content.append(link('Llamar a la farmacia', 'tel:' + phone, 'btn offline-call'));
    content.append(element('h2', '', 'Medicamentos y productos registrados'));
    const rows = availabilityByPharmacy.get(String(pharmacy.id)) || [];
    if (!rows.length) content.append(element('p', 'muted', 'No hay artÃ­culos registrados en la copia guardada.'));
    const list = element('div', 'offline-list');
    rows.forEach((row) => {
      const med = medicineById(row.medicine_id);
      if (!med) return;
      const card = element('article', 'card offline-card');
      card.append(link(med.nombre_comercial, pathFor('medicamentos', med.id), 'offline-card-title'), stockLine(row));
      list.append(card);
    });
    content.append(list);
  }
  function render() {
    if (!catalog) return;
    content.replaceChildren();
    const url = new URL(location.href);
    const segments = url.pathname.split('/').filter(Boolean);
    const isPharmacy = segments[0] === 'farmacias';
    let id;
    try { id = segments.length === 2 ? decodeURIComponent(segments[1]) : ''; }
    catch (error) {
      content.append(element('p', 'empty', 'La direcciÃ³n de esta ficha no es vÃ¡lida.'));
      return;
    }
    document.querySelectorAll('[data-offline-tab]').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.offlineTab === (isPharmacy ? 'farmacias' : 'buscar'));
    });
    if (!segments.length || segments[0] === 'medicamentos') {
      if (segments.length === 2) renderMedicine(id);
      else renderMedicines(url.searchParams);
    } else if (isPharmacy) {
      if (segments.length === 2) renderPharmacy(id);
      else renderPharmacies(url.searchParams);
    } else {
      content.append(element('h1', '', 'Esta pÃ¡gina necesita conexiÃ³n'),
        element('p', 'muted', 'Puedes seguir consultando la copia de medicamentos, productos y farmacias.'),
        link('Buscar medicamentos y productos', '/medicamentos', 'btn'));
    }
  }
  function setCatalog(data) {
    catalog = data;
    pharmaciesById = new Map(data.pharmacies.map((item) => [String(item.id), item]));
    medicinesById = new Map(data.medications.map((item) => [String(item.id), item]));
    availabilityByMedicine = new Map();
    availabilityByPharmacy = new Map();
    data.availability.forEach((row) => {
      for (const [index, id] of [[availabilityByMedicine, row.medicine_id], [availabilityByPharmacy, row.farmacia_id]]) {
        const key = String(id);
        if (!index.has(key)) index.set(key, []);
        index.get(key).push(row);
      }
    });
    let savedCity = '';
    try { savedCity = localStorage.getItem('fg_offline_city') || ''; }
    catch (error) { console.warn('No se pudo leer la ciudad guardada.', error); }
    citySelect.replaceChildren(new Option('Todas', ''));
    data.cities.forEach((item) => citySelect.add(new Option(item.name, item.name)));
    citySelect.value = data.cities.some((item) => item.name === savedCity) ? savedCity : '';
    notice();
    render();
  }
  citySelect.addEventListener('change', () => {
    try { localStorage.setItem('fg_offline_city', city()); }
    catch (error) { console.warn('No se pudo guardar la ciudad.', error); }
    render();
  });
  document.addEventListener('click', (event) => {
    const anchor = event.target.closest('a');
    if (!catalog || !anchor || anchor.hasAttribute('data-online-link') || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || anchor.target || anchor.hasAttribute('download')) return;
    const url = new URL(anchor.href);
    if (url.origin === location.origin && /^\/(?:medicamentos|farmacias)(?:\/|$)/.test(url.pathname)) {
      event.preventDefault();
      navigate(url.pathname + url.search);
    }
  });
  window.addEventListener('popstate', render);
  async function refresh(connectionRestored) {
    if (connectionRestored) {
      status.textContent = 'ConexiÃ³n recuperada. Sincronizando para obtener la Ãºltima versiÃ³nâ€¦';
    }
    try {
      setCatalog(await window.FarmaOffline.sync(true));
      lastRefresh = Date.now();
      const onlineLink = link('Volver a la versiÃ³n conectada', location.href);
      onlineLink.setAttribute('data-online-link', '');
      status.append(connectionRestored ? ' ConexiÃ³n recuperada; copia actualizada. ' : ' Copia actualizada. ', onlineLink);
    } catch (error) {
      console.warn('No se pudo actualizar la copia pÃºblica.', error);
      if (catalog) {
        notice();
        status.append(' No se pudo actualizar la copia; se volverÃ¡ a intentar automÃ¡ticamente.');
      }
    }
  }
  window.addEventListener('online', () => refresh(true));
  window.addEventListener('offline', () => { if (catalog) notice(); });
  window.setInterval(() => {
    if (navigator.onLine && Date.now() - lastRefresh >= 15 * 60 * 1000) refresh();
  }, 60000);
  Promise.resolve().then(() => {
    if (!window.FarmaOffline || !search) {
      throw new Error('Faltan archivos de la consulta sin conexiÃ³n. ConÃ©ctate y vuelve a abrir la aplicaciÃ³n.');
    }
    return window.FarmaOffline.load();
  }).then((data) => {
    if (!data) {
      status.textContent = 'No hay una copia guardada todavÃ­a.';
      content.replaceChildren();
      content.append(element('h1', '', 'ConexiÃ³n necesaria'), element('p', 'muted', 'ConÃ©ctate una vez para guardar el catÃ¡logo en este dispositivo.'),
        link('Intentar de nuevo', location.href, 'btn'));
      if (navigator.onLine) refresh();
      return;
    }
    setCatalog(data);
    if (navigator.onLine) refresh();
  }).catch((error) => {
    status.textContent = error.message;
    content.replaceChildren();
    content.append(element('h1', '', 'No se pudo abrir la copia'), link('Intentar de nuevo', location.href, 'btn'));
    if (navigator.onLine) refresh();
  });
})();

