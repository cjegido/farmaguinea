(function () {
  'use strict';
  const root = document.querySelector('[data-inventory-app]');
  if (!root) return;

  let state, scope, token, lastEnvelope, legacyEnvelope, database, busy = false, syncAgain = false, blocked = false, accessRevoked = false, scanner, draft, manualDraft, productDraft;
  const bytes = new TextEncoder();
  const text = new TextDecoder();
  const decode = (value) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
  const storageKey = () => `v2:${scope}`;
  const find = (name) => root.querySelector(`[data-inventory-${name}]`);
  const show = (message) => { find('status').textContent = message; };

  async function responseJson(response) {
    let result;
    try { result = await response.json(); }
    catch { throw new Error('El servidor no devolvió una respuesta válida.'); }
    if (!response.ok) {
      const error = new Error(result.error || `Error del servidor (${response.status}).`);
      error.status = response.status;
      error.code = result.code;
      throw error;
    }
    return result;
  }

  function requireSameScope(info) {
    if (`${info.userId}.${info.pharmacyId}` !== scope) {
      const error = new Error('La cuenta ha cambiado. Inicia sesión con la cuenta correcta y recarga el inventario.');
      error.code = 'SESSION_CHANGED';
      throw error;
    }
  }

  async function deriveKey(passphrase, keySalt) {
    const material = await crypto.subtle.importKey('raw', bytes.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: keySalt, iterations: 310000, hash: 'SHA-256' },
      material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
    );
  }

  function openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('farmaguinea-inventory', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('vaults');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('No se pudo abrir el almacenamiento local.'));
      request.onblocked = () => reject(new Error('Cierra otras pestañas de inventario y vuelve a intentarlo.'));
    });
  }

  function readEnvelope(entryKey) {
    return new Promise((resolve, reject) => {
      const transaction = database.transaction('vaults', 'readonly');
      const request = transaction.objectStore('vaults').get(entryKey);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(new Error('No se pudo leer el inventario local.'));
    });
  }

  async function persist() {
    const expected = lastEnvelope;
    const envelope = JSON.stringify(state);
    await new Promise((resolve, reject) => {
      const transaction = database.transaction('vaults', 'readwrite');
      const store = transaction.objectStore('vaults');
      const request = store.get(storageKey());
      let conflict = false;
      request.onsuccess = () => {
        if ((request.result || null) !== expected) { conflict = true; transaction.abort(); }
        else store.put(envelope, storageKey());
      };
      transaction.oncomplete = () => { lastEnvelope = envelope; resolve(); };
      transaction.onabort = () => reject(new Error(conflict
        ? 'El inventario cambió en otra pestaña. Recarga antes de continuar.'
        : 'No se pudo guardar el inventario local. Comprueba el espacio disponible.'));
    });
  }

  async function transferLegacy() {
    const expected = lastEnvelope;
    const envelope = JSON.stringify(state);
    await new Promise((resolve, reject) => {
      const transaction = database.transaction('vaults', 'readwrite');
      const store = transaction.objectStore('vaults');
      const current = store.get(storageKey());
      let conflict = false;
      current.onsuccess = () => {
        if ((current.result || null) !== expected) { conflict = true; transaction.abort(); return; }
        const previous = store.get(scope);
        previous.onsuccess = () => {
          if ((previous.result || null) !== legacyEnvelope) { conflict = true; transaction.abort(); return; }
          store.put(envelope, storageKey());
          store.delete(scope);
        };
      };
      transaction.oncomplete = () => { lastEnvelope = envelope; legacyEnvelope = null; resolve(); };
      transaction.onabort = () => reject(new Error(conflict
        ? 'El inventario cambió en otra pestaña. Recarga antes de recuperar la copia.'
        : 'No se pudo recuperar la copia local. Comprueba el espacio disponible.'));
    });
  }

  function fromServer(batch) {
    const ingredients = typeof batch.active_ingredients === 'string'
      ? JSON.parse(batch.active_ingredients) : batch.active_ingredients;
    const ingredient = ingredients[0] || {};
    return {
      id: batch.id, pharmacyId: state.pharmacyId, code: batch.ean13,
      catalogId: batch.medication_id,       medicine: {
        name: batch.commercial_name, ingredient: ingredient.name || '', dosage: ingredient.dosage || '', imageUrl: batch.image_url || '',
        additionalIngredients: ingredients.slice(1).map((item) => ({ name: item.name, dosage: item.dosage || '' })),
      },
      batchNumber: batch.batch_number, expiryDate: batch.expiry_date,
      quantity: batch.stock_quantity, price: batch.unit_price_xaf,
      updatedAt: new Date(batch.client_updated_at).toISOString(), resolved: true, cataloged: true,
    };
  }

  function catalogLabel(item) {
    return [item.nombre_comercial, item.concentracion, item.forma, item.presentacion, item.laboratorio].filter(Boolean).join(' · ');
  }

  function catalogSnapshot(item) {
    return Object.fromEntries(['nombre_comercial', 'concentracion', 'forma', 'presentacion', 'laboratorio']
      .map((field) => [field, item[field] || '']));
  }

  function fromManualServer(batch) {
    return {
      kind: 'manual-medicine', id: batch.id, pharmacyId: state.pharmacyId, code: null,
      catalogId: batch.medication_id, medicine: { name: batch.commercial_name, label: catalogLabel({ ...batch, nombre_comercial: batch.commercial_name }) },
      batchNumber: batch.batch_number, expiryDate: batch.expiry_date,
      quantity: batch.stock_quantity, price: batch.unit_price_xaf,
      updatedAt: new Date(batch.client_updated_at).toISOString(),
    };
  }

  function mergeRemote(info) {
    state.meds = info.meds;
    state.productCategories = info.productCategories;
    const pending = new Map(state.pending.filter((item) => item.kind !== 'product').map((item) => [item.id, item]));
    state.serverBatches = [...info.batches.map(fromServer), ...info.manualBatches.map(fromManualServer)];
    state.batches = [...state.serverBatches];
    for (const batch of state.batches) {
      if (batch.code) {
        state.products[batch.code] = {
          ...state.products[batch.code], ...batch.medicine, catalogId: batch.catalogId,
        };
      }
    }
    for (const [id, item] of pending) {
      const position = state.batches.findIndex((entry) => entry.id === id);
      if (position < 0) state.batches.push(item);
      else state.batches[position] = item;
    }
    state.serverGoods = info.products.map((item) => ({
      kind: 'product', id: item.id, pharmacyId: state.pharmacyId, category: item.category,
      brand: item.brand, presentation: item.presentation, hasExpiry: item.expiry_date !== null,
      expiryDate: item.expiry_date, quantity: item.stock_quantity, price: item.unit_price_xaf,
      updatedAt: new Date(item.client_updated_at).toISOString(),
    }));
    state.goods = [...state.serverGoods];
    for (const item of state.pending.filter((entry) => entry.kind === 'product')) {
      const position = state.goods.findIndex((entry) => entry.id === item.id);
      if (position < 0) state.goods.push(item);
      else state.goods[position] = item;
    }
  }

  function draw() {
    const syncButton = find('sync');
    const pendingCount = state.pending.length;
    syncButton.hidden = pendingCount === 0;
    syncButton.textContent = pendingCount === 1
      ? 'Sincronizar 1 cambio pendiente'
      : `Sincronizar ${pendingCount} cambios pendientes`;
    const list = find('list');
    list.replaceChildren();
    if (!state.batches.length) {
      list.textContent = 'Todavía no hay lotes registrados.';
    } else {
      drawBatches(list);
    }
    drawProducts();
  }

  function drawBatches(list) {
    const pendingIds = new Set(state.pending.map((item) => item.id));
    for (const batch of state.batches) {
      const card = document.createElement('div');
      card.className = 'row-item';
      const info = document.createElement('div');
      const name = document.createElement('strong');
      name.textContent = batch.medicine.label || batch.medicine.name;
      const details = document.createElement('div');
      details.className = 'muted small';
      details.textContent = `Lote ${batch.batchNumber || 'sin indicar'} · Caduca ${batch.expiryDate} · ${batch.quantity} unidades${pendingIds.has(batch.id) ? ' · Pendiente de sincronizar' : ''}`;
      info.append(name, details);
      const server = (state.serverBatches || []).find((item) => item.id === batch.id);
      const differs = server && (server.batchNumber !== batch.batchNumber || server.expiryDate !== batch.expiryDate ||
        server.quantity !== batch.quantity || String(server.price || '') !== String(batch.price || ''));
      if (pendingIds.has(batch.id) && server && differs && Date.parse(server.updatedAt) >= Date.parse(batch.updatedAt)) {
        const conflict = document.createElement('p');
        conflict.className = 'note';
        conflict.textContent = `Conflicto: el servidor tiene lote ${server.batchNumber || 'sin indicar'}, caducidad ${server.expiryDate}, ${server.quantity} unidades y precio ${server.price == null ? 'no indicado' : `${server.price} XAF`}. Compara ambas versiones antes de editar.`;
        info.append(conflict);
      }
      if (pendingIds.has(batch.id)) {
        const discard = document.createElement('button');
        discard.type = 'button';
        discard.className = 'btn ghost';
        discard.textContent = 'Descartar cambio pendiente';
        discard.addEventListener('click', async () => {
          if (busy) return;
          if (!window.confirm('¿Descartar este cambio pendiente? No se modificará lo guardado en el servidor.')) return;
          const previous = JSON.stringify(state);
          state.pending = state.pending.filter((item) => item.id !== batch.id);
          state.batches = state.batches.filter((item) => item.id !== batch.id);
          if (server) state.batches.push(server);
          try { await persist(); blocked = false; draw(); show('Cambio pendiente descartado.'); }
          catch (error) { state = JSON.parse(previous); show(`No se pudo descartar el cambio: ${error.message}`); }
        });
        info.append(discard);
      }
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'btn ghost';
      edit.textContent = 'Editar';
      edit.addEventListener('click', () => batch.kind === 'manual-medicine' ? openManualForm(batch) : editBatch(batch));
      card.append(info, edit);
      list.append(card);
    }
  }

  function drawProducts() {
    const list = find('product-list');
    list.replaceChildren();
    if (!state.goods.length) {
      list.textContent = 'Todavía no hay productos registrados.';
      return;
    }
    for (const product of state.goods) {
      const category = (state.productCategories || []).find((item) => item.id === product.category);
      const pending = state.pending.some((item) => item.kind === 'product' && item.id === product.id);
      const server = (state.serverGoods || []).find((item) => item.id === product.id);
      const card = document.createElement('div');
      card.className = 'row-item';
      const info = document.createElement('div');
      const name = document.createElement('strong');
      name.textContent = `${category ? category.name : product.category} · ${product.brand} · ${product.presentation}`;
      const details = document.createElement('div');
      details.className = 'muted small';
      details.textContent = `${product.expiryDate ? `Caduca ${product.expiryDate}` : 'Sin caducidad indicada'} · ${product.quantity} unidades · ${product.price == null ? 'Precio no indicado' : `${product.price} XAF`}${pending ? ' · Pendiente de sincronizar' : ''}`;
      info.append(name, details);
      if (pending && server && Date.parse(server.updatedAt) >= Date.parse(product.updatedAt)) {
        const conflict = document.createElement('p');
        conflict.className = 'note';
        const serverCategory = (state.productCategories || []).find((item) => item.id === server.category);
        conflict.textContent = `Conflicto: el servidor tiene ${serverCategory ? serverCategory.name : server.category} · ${server.brand} · ${server.presentation}, ${server.expiryDate ? `caducidad ${server.expiryDate}` : 'sin caducidad indicada'}, ${server.quantity} unidades y precio ${server.price == null ? 'no indicado' : `${server.price} XAF`}. Compara ambas versiones antes de editar.`;
        info.append(conflict);
      }
      if (pending) {
        const discard = document.createElement('button');
        discard.type = 'button';
        discard.className = 'btn ghost';
        discard.textContent = 'Descartar cambio pendiente';
        discard.addEventListener('click', async () => {
          if (busy || !window.confirm('¿Descartar este cambio pendiente? No se modificará lo guardado en el servidor.')) return;
          const previous = JSON.stringify(state);
          state.pending = state.pending.filter((item) => !(item.kind === 'product' && item.id === product.id));
          state.goods = state.goods.filter((item) => item.id !== product.id);
          if (server) state.goods.push(server);
          try { await persist(); blocked = false; draw(); show('Cambio pendiente descartado.'); }
          catch (error) { state = JSON.parse(previous); show(`No se pudo descartar el cambio: ${error.message}`); }
        });
        info.append(discard);
      }
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'btn ghost';
      edit.textContent = 'Editar';
      edit.addEventListener('click', () => openProductForm(product));
      card.append(info, edit);
      list.append(card);
    }
  }

  function updateProductExpiry() {
    const form = find('product-form');
    const category = (state.productCategories || []).find((item) => item.id === form.elements.category.value);
    const mustExpire = Boolean(category && category.expiryRequired);
    const noOption = form.elements.hasExpiry.querySelector('option[value="no"]');
    noOption.disabled = mustExpire;
    if (mustExpire) form.elements.hasExpiry.value = 'yes';
    const hasExpiry = form.elements.hasExpiry.value === 'yes';
    find('product-expiry-label').hidden = !hasExpiry;
    form.elements.expiryDate.required = hasExpiry;
    if (!hasExpiry) form.elements.expiryDate.value = '';
  }

  function openProductForm(product) {
    if (!state.productCategories || !state.productCategories.length) {
      show('Conéctate y sincroniza una vez para cargar las categorías de productos.');
      return;
    }
    const form = find('product-form');
    productDraft = product || { kind: 'product', id: crypto.randomUUID(), pharmacyId: state.pharmacyId };
    form.reset();
    form.elements.category.replaceChildren(new Option('Selecciona una categoría', ''));
    for (const category of state.productCategories) form.elements.category.add(new Option(category.name, category.id));
    form.elements.category.value = productDraft.category || '';
    form.elements.brand.value = productDraft.brand || '';
    form.elements.presentation.value = productDraft.presentation || '';
    form.elements.hasExpiry.value = product ? (product.hasExpiry ? 'yes' : 'no') : '';
    form.elements.expiryDate.value = productDraft.expiryDate || '';
    form.elements.quantity.value = productDraft.quantity == null ? '' : productDraft.quantity;
    form.elements.price.value = productDraft.price == null ? '' : productDraft.price;
    updateProductExpiry();
    form.hidden = false;
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function selectCatalog(selected, locked) {
    const select = find('form').elements.catalogId;
    select.replaceChildren();
    const add = (value, label) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      select.append(option);
    };
    add('', 'Selecciona una opci\u00f3n...');
    add('new', 'Registrar medicamento nuevo');
    for (const item of state.meds) add(item.id, `${item.nombre_comercial}${item.concentracion ? ` · ${item.concentracion}` : ''}`);
    select.value = selected || '';
    select.disabled = Boolean(locked);
    if (locked && !select.value) {
      add(selected, 'Medicamento ya registrado');
      select.value = selected;
    }
  }

  function openForm(batch, locked, message) {
    const form = find('form');
    find('manual-form').hidden = true;
    draft = batch;
    form.reset();
    for (const field of ['name', 'ingredient', 'dosage', 'imageUrl']) {
      form.elements[field].value = batch.medicine[field] || '';
      form.elements[field].readOnly = Boolean(locked);
    }
    form.elements.additionalIngredients.value = (batch.medicine.additionalIngredients || [])
      .map((item) => `${item.name}${item.dosage ? ` | ${item.dosage}` : ''}`).join('\n');
    form.elements.additionalIngredients.readOnly = Boolean(locked);
    form.elements.batchNumber.value = batch.batchNumber || '';
    form.elements.expiryDate.value = batch.expiryDate || '';
    form.elements.quantity.value = batch.quantity == null ? '' : batch.quantity;
    form.elements.price.value = batch.price == null ? '' : batch.price;
    selectCatalog(batch.catalogId || '', Boolean(batch.cataloged));
    find('source').textContent = message;
    form.hidden = false;
    if (!batch.expiryDate) form.elements.expiryDate.focus();
  }

  function manualOptions(selected, locked) {
    const select = find('manual-form').elements.catalogId;
    const query = find('manual-search').value.trim();
    let matches = state.meds;
    if (query && window.FarmaSearch) matches = window.FarmaSearch.searchMedications(state.meds, query);
    else if (query) {
      const normalized = query.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      matches = state.meds.filter((item) => [catalogLabel(item), ...(item.principio_activo || []), ...(item.sinonimos || [])]
        .join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(normalized));
    }
    const suggestionPanel = find('suggestion-panel');
    const canSuggest = query.length >= 2 && matches.length === 0;
    suggestionPanel.hidden = query.length < 2;
    suggestionPanel.open = canSuggest;
    if (query.length >= 2) find('suggestion-name').value = query;
    select.replaceChildren(new Option('Selecciona un medicamento', ''));
    for (const item of matches) select.add(new Option(catalogLabel(item), item.id));
    select.value = selected || '';
    if (locked && !select.value) {
      select.add(new Option(manualDraft.medicine.label || manualDraft.medicine.name, selected));
      select.value = selected;
    }
    select.disabled = Boolean(locked);
  }

  function openManualForm(batch) {
    const form = find('manual-form');
    find('form').hidden = true;
    manualDraft = batch || { kind: 'manual-medicine', id: crypto.randomUUID(), pharmacyId: state.pharmacyId, code: null };
    form.reset();
    find('manual-search').value = '';
    find('manual-search-label').hidden = Boolean(batch);
    manualOptions(batch ? batch.catalogId : '', Boolean(batch));
    form.elements.batchNumber.value = manualDraft.batchNumber || '';
    form.elements.expiryDate.value = manualDraft.expiryDate || '';
    form.elements.quantity.value = manualDraft.quantity == null ? '' : manualDraft.quantity;
    form.elements.price.value = manualDraft.price == null ? '' : manualDraft.price;
    form.hidden = false;
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (!batch) find('manual-search').focus();
  }

  function editBatch(batch) {
    find('code').value = batch.code;
    openForm({ ...batch, medicine: { ...batch.medicine } }, Boolean(batch.resolved), 'Comprueba los datos antes de guardar. Para retirar el stock, indica cero unidades.');
    find('form').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function lookup(code) {
    let parsed;
    try { parsed = window.FarmaBarcode.parseScannedCode(code); }
    catch (error) { show(error.message); return; }
    let product = state.products[parsed.ean13];
    let message = 'Datos guardados en este dispositivo. Comprueba el envase.';
    try {
      const result = await responseJson(await fetch(`/api/scan/${encodeURIComponent(parsed.ean13)}`, { credentials: 'same-origin', cache: 'no-store' }));
      if (result.status === 'FOUND') {
        const ingredient = result.medicine.active_ingredients[0] || {};
        product = {
          name: result.medicine.commercial_name, ingredient: ingredient.name || '', dosage: ingredient.dosage || '', imageUrl: result.medicine.image_url || '',
          additionalIngredients: result.medicine.active_ingredients.slice(1).map((item) => ({ name: item.name, dosage: item.dosage || '' })),
          catalogId: result.catalogId, ingredients: result.medicine.active_ingredients.map((item) => [item.name, item.dosage].filter(Boolean).join(' · ')).join(', '),
        };
        state.products[parsed.ean13] = product;
        await persist();
        message = `Fuente: ${result.foundIn}${result.medicine.is_verified ? ' (coincidencia con CIMA)' : ' · datos sin verificación independiente'}. Principios activos: ${product.ingredients}. Verifica la presentación y la prescripción.`;
      } else {
        product = null;
        message = 'No se encontró el código. Introduce los datos del envase para crear una ficha sin verificar.';
      }
    } catch (error) {
      message = product
        ? `No se pudo consultar la fuente (${error.message}). Se muestran los datos guardados; comprueba el envase.`
        : `No se pudo consultar la fuente (${error.message}). Puedes introducir el medicamento sin verificar.`;
    }
    openForm({
      id: crypto.randomUUID(), pharmacyId: state.pharmacyId, code: parsed.ean13,
      medicine: product ? { name: product.name, ingredient: product.ingredient, dosage: product.dosage, imageUrl: product.imageUrl || '', additionalIngredients: product.additionalIngredients || [] } : { name: '', ingredient: '', dosage: '', imageUrl: '', additionalIngredients: [] },
      catalogId: product ? product.catalogId : null,
      resolved: Boolean(product),
      cataloged: Boolean(product && product.catalogId),
      expiryDate: parsed.expiryDate, batchNumber: parsed.batchNumber, quantity: null, price: null,
    }, Boolean(product), message);
    show('Comprueba los datos antes de guardar el lote.');
  }

  async function synchronize() {
    if (accessRevoked) return;
    if (busy) { syncAgain = true; return; }
    busy = true;
    try {
      const info = await responseJson(await fetch('/api/panel/inventory', { credentials: 'same-origin', cache: 'no-store' }));
      requireSameScope(info);
      token = info.token;
      mergeRemote(info);
      await persist();
      while (state.pending.length) {
        const item = state.pending[0];
        await responseJson(await fetch(item.kind === 'product' ? '/api/panel/inventory/products' : '/api/panel/inventory/batches', {
          method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'X-Inventory-Token': token },
          body: JSON.stringify(item),
        }));
        state.pending.shift();
        try { await persist(); }
        catch (error) { state.pending.unshift(item); throw error; }
      }
      const refreshed = await responseJson(await fetch('/api/panel/inventory', { credentials: 'same-origin', cache: 'no-store' }));
      requireSameScope(refreshed);
      mergeRemote(refreshed);
      await persist();
      show('Inventario sincronizado.');
    } catch (error) {
      blocked = error.status >= 400 && error.status < 500 && error.status !== 429;
      if (error.status === 401 || error.status === 403 || error.code === 'SESSION_CHANGED') {
        accessRevoked = true;
        blocked = true;
        find('content').hidden = true;
      }
      show(`${error.message} ${state.pending.length ? `${state.pending.length} cambio(s) siguen pendientes en este dispositivo.` : ''}`);
    } finally {
      busy = false;
      draw();
      if (syncAgain && !accessRevoked) { syncAgain = false; synchronize(); }
    }
  }

  async function recoverLegacy() {
    if (busy || accessRevoked) return;
    if (state.pending.length) {
      show('Sincroniza primero los cambios pendientes antes de recuperar la copia anterior.');
      return;
    }
    const passphrase = find('legacy-passphrase').value;
    if (!passphrase) { show('Introduce la clave de la copia anterior.'); return; }
    busy = true;
    const previousState = JSON.stringify(state);
    let recovered = false;
    try {
      const info = await responseJson(await fetch('/api/panel/inventory', { credentials: 'same-origin', cache: 'no-store' }));
      requireSameScope(info);
      const envelope = JSON.parse(legacyEnvelope);
      const key = await deriveKey(passphrase, decode(envelope.salt));
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: decode(envelope.iv) }, key, decode(envelope.data));
      const old = JSON.parse(text.decode(plain));
      if (`${old.userId}.${old.pharmacyId}` !== scope || !Array.isArray(old.pending)) {
        throw new Error('La copia anterior no pertenece a esta cuenta o está dañada.');
      }
      state.products = { ...old.products, ...state.products };
      state.pending = old.pending;
      mergeRemote(info);
      await transferLegacy();
      recovered = true;
      blocked = false;
      find('legacy').hidden = true;
      show('Copia anterior recuperada. Se sincronizarán sus cambios pendientes.');
    } catch (error) {
      state = JSON.parse(previousState);
      if (error.status === 401 || error.status === 403 || error.code === 'SESSION_CHANGED') {
        accessRevoked = true;
        blocked = true;
        find('content').hidden = true;
      }
      show(error.name === 'OperationError' ? 'La clave de la copia anterior no es correcta.' : error.message);
    } finally {
      find('legacy-passphrase').value = '';
      busy = false;
      draw();
    }
    if (recovered && !accessRevoked) await synchronize();
  }

  async function startCamera() {
    if (!window.Html5Qrcode || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      show('La cámara no está disponible. Escribe el código manualmente o usa HTTPS.');
      find('code-fallback').open = true;
      return;
    }
    if (scanner) {
      try {
        await scanner.stop();
        scanner = null;
        find('reader').hidden = true;
        find('camera').textContent = 'Escanear código';
        show('Cámara detenida.');
      }
      catch (error) { show(`No se pudo detener la cámara: ${error.message}`); }
      return;
    }
    try {
      const element = find('reader');
      element.hidden = false;
      element.id = 'inventory-reader';
      find('camera').textContent = 'Cerrar escáner';
      scanner = new Html5Qrcode(element.id, { formatsToSupport: [Html5QrcodeSupportedFormats.EAN_13, Html5QrcodeSupportedFormats.DATA_MATRIX] });
      await scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 240, height: 180 } }, async (value) => {
        const current = scanner;
        if (!current) return;
        scanner = null;
        try { await current.stop(); }
        catch (error) { show(`No se pudo detener la cámara: ${error.message}`); return; }
        element.hidden = true;
        find('camera').textContent = 'Escanear código';
        find('code').value = value;
        await lookup(value);
      }, () => {});
      show('Apunta la cámara al código de la caja.');
    } catch (error) {
      scanner = null;
      find('reader').hidden = true;
      find('camera').textContent = 'Escanear código';
      find('code-fallback').open = true;
      show(`No se pudo abrir la cámara: ${error.message || error}. Comprueba los permisos o escribe el código.`);
    }
  }

  async function init() {
    try {
      if (!window.isSecureContext || !crypto.subtle || !crypto.randomUUID) throw new Error('El inventario necesita HTTPS y un navegador compatible.');
      if (!window.indexedDB) throw new Error('El navegador no permite guardar el inventario local.');
      const widget = await fetch('/inventory-widget.html?v=4');
      if (!widget.ok) throw new Error('No se pudo cargar el inventario.');
      root.innerHTML = await widget.text();
      let remote;
      try {
        remote = await responseJson(await fetch('/api/panel/inventory', { credentials: 'same-origin', cache: 'no-store' }));
      } catch (error) {
        if (error.status) throw error;
        throw new Error('Necesitas conexión e iniciar sesión para abrir el inventario. Los cambios pendientes permanecen en este dispositivo.');
      }
      scope = `${remote.userId}.${remote.pharmacyId}`;
      database = await openDatabase();
      lastEnvelope = await readEnvelope(storageKey());
      legacyEnvelope = await readEnvelope(scope);
      if (lastEnvelope) {
        state = JSON.parse(lastEnvelope);
        if (`${state.userId}.${state.pharmacyId}` !== scope || !Array.isArray(state.pending)) {
          throw new Error('La copia local pertenece a otra cuenta o está dañada.');
        }
      } else {
        state = { userId: remote.userId, pharmacyId: remote.pharmacyId, meds: [], batches: [], pending: [], products: {}, goods: [], serverGoods: [], productCategories: [] };
      }
      mergeRemote(remote);
      await persist();
      find('legacy').hidden = !legacyEnvelope;
      find('content').hidden = false;
      find('legacy-recover').addEventListener('click', recoverLegacy);
      find('camera').addEventListener('click', startCamera);
      find('add-manual').addEventListener('click', async () => {
        if (scanner) await startCamera();
        if (scanner) return;
        if (!state.meds.length) { show('No hay medicamentos para buscar. Con\u00e9ctate y vuelve a intentarlo.'); return; }
        openManualForm(null);
      });
      find('manual-search').addEventListener('input', () => manualOptions('', false));
      find('cancel-manual').addEventListener('click', () => { find('manual-form').hidden = true; });
      find('suggestion-form').addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        if (!form.reportValidity()) return;
        const fields = form.elements;
        const payload = {
          proposedName: fields.proposedName.value.trim(),
          activeIngredients: fields.activeIngredients.value.trim(),
          concentration: fields.concentration.value.trim(),
          form: fields.dosageForm.value.trim(),
          presentation: fields.presentation.value.trim(),
          manufacturer: fields.manufacturer.value.trim(),
        };
        try {
          await responseJson(await fetch('/api/panel/medicine-suggestions', {
            method: 'POST', credentials: 'same-origin', cache: 'no-store',
            headers: { 'Content-Type': 'application/json', 'X-Inventory-Token': token },
            body: JSON.stringify(payload),
          }));
          form.reset();
          find('suggestion-panel').open = false;
          find('suggestion-panel').hidden = true;
          show('Sugerencia enviada. Se activar\u00e1 en la b\u00fasqueda global si el equipo la aprueba.');
        } catch (error) { show(error.message || 'No se pudo enviar la sugerencia.'); }
      });
      find('manual-form').addEventListener('submit', async (event) => {
        event.preventDefault();
        if (busy) return;
        const form = event.currentTarget;
        if (!form.reportValidity()) return;
        const catalogId = manualDraft.catalogId || form.elements.catalogId.value;
        const selected = state.meds.find((item) => item.id === catalogId);
        if (!selected && !manualDraft.catalogId) { show('Selecciona un medicamento de la lista.'); return; }
        const updated = Math.max(Date.now(), manualDraft.updatedAt ? Date.parse(manualDraft.updatedAt) + 1 : 0);
        const item = {
          ...manualDraft, catalogId,
          medicine: selected ? { name: selected.nombre_comercial, label: catalogLabel(selected) } : manualDraft.medicine,
          catalogSnapshot: selected ? catalogSnapshot(selected) : manualDraft.catalogSnapshot,
          batchNumber: form.elements.batchNumber.value.trim() || null,
          expiryDate: form.elements.expiryDate.value, quantity: Number(form.elements.quantity.value),
          price: form.elements.price.value || null, updatedAt: new Date(updated).toISOString(),
        };
        if (item.price !== null && !/^\d{1,8}(?:\.\d{1,2})?$/.test(item.price)) {
          show('Introduce un precio válido en XAF.'); return;
        }
        const previous = JSON.stringify(state);
        state.pending = state.pending.filter((entry) => entry.id !== item.id);
        state.pending.push(item);
        state.batches = state.batches.filter((entry) => entry.id !== item.id);
        state.batches.push(item);
        try {
          await persist();
          blocked = false;
          form.hidden = true;
          draw();
          show('Lote guardado en este dispositivo y pendiente de sincronizar.');
          await synchronize();
        } catch (error) {
          state = JSON.parse(previous);
          show(`No se guardó el lote: ${error.message}`);
        }
      });
      find('sync').addEventListener('click', () => { blocked = false; synchronize(); });
      function showType(type) {
        const medicines = type === 'medicines';
        find('medicines').hidden = !medicines;
        find('goods').hidden = medicines;
        find('show-medicines').setAttribute('aria-pressed', String(medicines));
        find('show-products').setAttribute('aria-pressed', String(!medicines));
        if (!medicines && scanner) startCamera();
      }
      find('show-medicines').addEventListener('click', () => showType('medicines'));
      find('show-products').addEventListener('click', () => showType('products'));
      find('add-product').addEventListener('click', () => openProductForm(null));
      find('cancel-product').addEventListener('click', () => { find('product-form').hidden = true; });
      find('product-form').elements.category.addEventListener('change', updateProductExpiry);
      find('product-form').elements.hasExpiry.addEventListener('change', updateProductExpiry);
      find('product-form').addEventListener('submit', async (event) => {
        event.preventDefault();
        if (busy) return;
        const form = event.currentTarget;
        if (!form.reportValidity()) return;
        const updated = Math.max(Date.now(), productDraft.updatedAt ? Date.parse(productDraft.updatedAt) + 1 : 0);
        const item = {
          ...productDraft, kind: 'product', category: form.elements.category.value,
          brand: form.elements.brand.value.trim(), presentation: form.elements.presentation.value.trim(),
          hasExpiry: form.elements.hasExpiry.value === 'yes',
          expiryDate: form.elements.hasExpiry.value === 'yes' ? form.elements.expiryDate.value : null,
          quantity: Number(form.elements.quantity.value), price: form.elements.price.value || null,
          updatedAt: new Date(updated).toISOString(),
        };
        if (!item.brand || !item.presentation) { show('Indica la marca y la presentación.'); return; }
        const category = state.productCategories.find((entry) => entry.id === item.category);
        if (!category || `${category.name} · ${item.brand} · ${item.presentation}`.length > 255) {
          show('La marca y la presentación son demasiado largas.'); return;
        }
        if (item.price !== null && !/^\d{1,8}(?:\.\d{1,2})?$/.test(item.price)) {
          show('Introduce un precio válido en XAF.'); return;
        }
        const previous = JSON.stringify(state);
        state.pending = state.pending.filter((entry) => !(entry.kind === 'product' && entry.id === item.id));
        state.pending.push(item);
        state.goods = state.goods.filter((entry) => entry.id !== item.id);
        state.goods.push(item);
        try {
          await persist();
          blocked = false;
          form.hidden = true;
          draw();
          show('Producto guardado en este dispositivo y pendiente de sincronizar.');
          await synchronize();
        } catch (error) {
          state = JSON.parse(previous);
          show(`No se guardó el producto: ${error.message}`);
        }
      });
      find('cancel').addEventListener('click', () => { find('form').hidden = true; });
      find('lookup').addEventListener('submit', (event) => {
        event.preventDefault();
        lookup(find('code').value);
      });
      find('form').addEventListener('submit', async (event) => {
        event.preventDefault();
        if (busy) return;
        const form = event.currentTarget;
        if (!form.reportValidity()) return;
        const selected = form.elements.catalogId.value;
        if (!selected) { show('Selecciona una coincidencia o registra un medicamento nuevo.'); return; }
        const quantity = Number(form.elements.quantity.value);
        const updated = Math.max(Date.now(), draft.updatedAt ? Date.parse(draft.updatedAt) + 1 : 0);
        const additional = form.elements.additionalIngredients.value.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
          const parts = line.split('|');
          return { name: (parts[0] || '').trim(), dosage: (parts[1] || '').trim(), valid: parts.length <= 2 };
        });
        if (additional.length > 20 || additional.some((item) => !item.valid || !item.name || item.name.length > 255 || item.dosage.length > 255)) {
          show('Revisa los principios activos adicionales: usa una línea por cada nombre y dosis.');
          return;
        }
        const item = {
          ...draft, medicine: {
            name: form.elements.name.value.trim(), ingredient: form.elements.ingredient.value.trim(), dosage: form.elements.dosage.value.trim(), imageUrl: form.elements.imageUrl.value.trim(),
            additionalIngredients: additional.map(({ name, dosage }) => ({ name, dosage })),
          },
          catalogId: selected === 'new' ? null : selected,
          batchNumber: form.elements.batchNumber.value.trim() || null,
          expiryDate: form.elements.expiryDate.value, quantity,
          price: form.elements.price.value || null, updatedAt: new Date(updated).toISOString(),
        };
        const previous = JSON.stringify(state);
        state.pending = state.pending.filter((entry) => entry.id !== item.id);
        state.pending.push(item);
        state.batches = state.batches.filter((entry) => entry.id !== item.id);
        state.batches.push(item);
        try {
          await persist();
          blocked = false;
          form.hidden = true;
          draw();
          show('Lote guardado en este dispositivo y pendiente de sincronizar.');
          await synchronize();
        } catch (error) {
          state = JSON.parse(previous);
          show(`No se guardó el lote: ${error.message}`);
        }
      });
      window.addEventListener('online', () => { if (state) synchronize(); });
      window.addEventListener('pageshow', (event) => { if (event.persisted && state) synchronize(); });
      window.addEventListener('focus', () => { if (state && navigator.onLine) synchronize(); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden && state && navigator.onLine) synchronize(); });
      window.setInterval(() => { if (state && state.pending.length && navigator.onLine && !busy && !blocked) synchronize(); }, 15000);
      draw();
      await synchronize();
    } catch (error) {
      root.textContent = `No se pudo abrir el inventario: ${error.message}`;
    }
  }

  init();
})();
