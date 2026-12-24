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

  function openSheet(formName) {
    const sheet = find('sheet');
    find('modify-chooser').hidden = formName !== 'modify-chooser';
    for (const name of ['manual-form', 'new-medicine-form', 'form', 'product-form']) find(name).hidden = name !== formName;
    if (!sheet.open) sheet.showModal();
  }

  function closeSheet() {
    const sheet = find('sheet');
    if (scanner) {
      const activeScanner = scanner;
      scanner = null;
      activeScanner.stop().catch(() => {});
    }
    find('catalog-reader').hidden = true;
    if (sheet.open) sheet.close();
    find('modify-chooser').hidden = true;
    for (const name of ['manual-form', 'new-medicine-form', 'form', 'product-form']) find(name).hidden = true;
  }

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

  async function submitMedicineSuggestion(payload) {
    return responseJson(await fetch('/api/panel/medicine-suggestions', {
      method: 'POST', credentials: 'same-origin', cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'X-Inventory-Token': token },
      body: JSON.stringify(payload),
    }));
  }

  function openModifyChooser(type) {
    const list = find('modify-chooser');
    list.replaceChildren();
    find('sheet-title').textContent = type === 'medicine' ? 'Modificar medicamento' : 'Modificar producto';
    const items = type === 'medicine' ? state.batches.filter((item) => Number(item.quantity) > 0) : state.goods;
    if (!items.length) {
      const empty = document.createElement('p');
      empty.className = 'inventory-empty';
      empty.textContent = type === 'medicine' ? 'No hay medicamentos para modificar.' : 'No hay productos para modificar.';
      list.append(empty);
    } else {
      for (const item of items) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'inventory-modify-option';
        button.textContent = type === 'medicine'
          ? `${item.medicine.label || item.medicine.name} · ${item.quantity} unid. · Caduca ${item.expiryDate}`
          : `${item.brand} · ${item.presentation}`;
        button.addEventListener('click', () => {
          if (type === 'medicine') item.kind === 'manual-medicine' ? openManualForm(item) : editBatch(item);
          else openProductForm(item);
        });
        list.append(button);
      }
    }
    openSheet('modify-chooser');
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
      manufacturer: batch.pharmacy_laboratory || '', expiryDate: batch.expiry_date,
      quantity: batch.stock_quantity, price: batch.unit_price_xaf,
      updatedAt: new Date(batch.client_updated_at).toISOString(), resolved: true, cataloged: true,
    };
  }

  function catalogLabel(item) {
    return [item.nombre_comercial, item.concentracion, item.forma, item.presentacion].filter(Boolean).join(' · ');
  }

  function catalogSnapshot(item) {
    return Object.fromEntries(['nombre_comercial', 'concentracion', 'forma', 'presentacion']
      .map((field) => [field, item[field] || '']));
  }

  function fromManualServer(batch) {
    return {
      kind: 'manual-medicine', id: batch.id, pharmacyId: state.pharmacyId, code: null,
      catalogId: batch.medication_id, medicine: { name: batch.commercial_name, label: catalogLabel({ ...batch, nombre_comercial: batch.commercial_name }) },
      manufacturer: batch.pharmacy_laboratory || '', expiryDate: batch.expiry_date,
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
    syncButton.textContent = pendingCount === 1 ? '1 cambio pendiente \u00b7 Tocar para reintentar' : pendingCount + ' cambios pendientes \u00b7 Tocar para reintentar';
    find('sync-ok').hidden = pendingCount > 0 || !navigator.onLine;
    const activeBatches = state.batches.filter((item) => Number(item.quantity) > 0);
    const refs = new Set(activeBatches.map((item) => item.catalogId || item.medicine.label || item.medicine.name));
    for (const item of state.goods.filter((entry) => Number(entry.quantity) > 0)) refs.add('product:' + item.id);
    const expiring = activeBatches.filter((item) => {
      const days = Math.floor((Date.parse(item.expiryDate + 'T00:00:00Z') - Date.parse(new Date().toISOString().slice(0, 10) + 'T00:00:00Z')) / 86400000);
      return days >= 0 && days <= 30;
    });
    const viewingProducts = find('show-products').getAttribute('aria-selected') === 'true';
    const productExpiring = state.goods.filter((item) => {
      if (!item.expiryDate) return false;
      const days = Math.floor((Date.parse(item.expiryDate + 'T00:00:00Z') - Date.parse(new Date().toISOString().slice(0, 10) + 'T00:00:00Z')) / 86400000);
      return days >= 0 && days <= 30;
    });
    const visibleStockCount = viewingProducts
      ? state.goods.filter((item) => Number(item.quantity) > 0).length
      : refs.size;
    const visibleExpiringCount = viewingProducts ? productExpiring.length : expiring.length;
    find('stock-count').textContent = String(visibleStockCount);
    find('expiry-count').textContent = String(visibleExpiringCount);
    find('alert-count').textContent = visibleExpiringCount ? String(visibleExpiringCount) : '';
    const list = find('list');
    list.replaceChildren();
    drawBatches(list);
    drawProducts();
    drawAlerts(expiring);
  }

  function drawBatches(list) {
    const groups = new Map();
    for (const batch of state.batches.filter((item) => Number(item.quantity) > 0)) {
      const key = batch.catalogId || batch.medicine.label || batch.medicine.name;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(batch);
    }
    if (!groups.size) list.append(makeEmpty('A\u00fan no hay medicamentos en el inventario.'));
    const pendingIds = new Set(state.pending.map((item) => item.id));
    for (const batches of groups.values()) {
      batches.sort((a, b) => String(a.expiryDate || '').localeCompare(String(b.expiryDate || '')));
      const first = batches[0];
      const card = document.createElement('article');
      card.className = 'inventory-stock-card';
      const icon = document.createElement('span');
      icon.className = 'inventory-stock-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = '\u25c7';
      const main = document.createElement('div');
      main.className = 'inventory-stock-main';
      const name = document.createElement('strong');
      name.textContent = first.medicine.label || first.medicine.name;
      const presentation = document.createElement('span');
      presentation.className = 'inventory-stock-presentation';
      presentation.textContent = first.medicine.dosage || '';
      const quantity = document.createElement('span');
      quantity.className = 'inventory-stock-quantity';
      quantity.textContent = batches.reduce((total, batch) => total + Number(batch.quantity || 0), 0) + ' disponibles';
      main.append(name);
      if (presentation.textContent) main.append(presentation);
      main.append(quantity);
      const action = document.createElement('details');
      action.className = 'inventory-stock-actions';
      const summary = document.createElement('summary');
      summary.textContent = '\u22ef';
      summary.setAttribute('aria-label', 'Acciones de ' + name.textContent);
      action.append(summary);
      const lotList = document.createElement('div');
      lotList.className = 'inventory-lot-menu';
      for (const batch of batches) {
        const row = document.createElement('div');
        row.className = 'inventory-lot-menu-row';
        const info = document.createElement('span');
        info.textContent = batch.quantity + ' unid. \u00b7 Caduca ' + batch.expiryDate;
        const edit = document.createElement('button');
        edit.type = 'button';
        edit.textContent = 'Editar';
        edit.addEventListener('click', () => { action.open = false; batch.kind === 'manual-medicine' ? openManualForm(batch) : editBatch(batch); });
        row.append(info, edit);
        if (pendingIds.has(batch.id)) {
          const discard = document.createElement('button');
          discard.type = 'button';
          discard.className = 'inventory-discard-pending';
          discard.textContent = 'Descartar cambio pendiente';
          discard.addEventListener('click', () => discardBatch(batch));
          row.append(discard);
        }
        lotList.append(row);
      }
      action.append(lotList);
      card.append(icon, main, action);
      list.append(card);
    }
  }

  function makeEmpty(message) {
    const empty = document.createElement('p');
    empty.className = 'inventory-empty';
    empty.textContent = message;
    return empty;
  }

  function drawAlerts(expiring) {
    const list = find('alert-list');
    list.replaceChildren();
    if (!expiring.length) { list.append(makeEmpty('No hay medicamentos próximos a caducar.')); return; }
    expiring.sort((a, b) => String(a.expiryDate).localeCompare(String(b.expiryDate)));
    for (const batch of expiring) {
      const row = document.createElement('div');
      row.className = 'inventory-alert-row';
      const label = document.createElement('span');
      label.textContent = (batch.medicine.label || batch.medicine.name) + ' \u00b7 Caduca ' + batch.expiryDate + ' \u00b7 ' + batch.quantity + ' unidades';
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.textContent = 'Revisar';
      edit.addEventListener('click', () => batch.kind === 'manual-medicine' ? openManualForm(batch) : editBatch(batch));
      row.append(label, edit);
      list.append(row);
    }
  }

  async function discardBatch(batch) {
    if (busy || !window.confirm('\u00bfDescartar este cambio pendiente?')) return;
    const previous = JSON.stringify(state);
    const server = (state.serverBatches || []).find((entry) => entry.id === batch.id);
    state.pending = state.pending.filter((item) => item.id !== batch.id);
    state.batches = state.batches.filter((item) => item.id !== batch.id);
    if (server) state.batches.push(server);
    try { await persist(); blocked = false; draw(); show('Cambio pendiente descartado.'); }
    catch (error) { state = JSON.parse(previous); show('No se pudo descartar: ' + error.message); }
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
      show('Con\u00e9ctate una vez para cargar las categor\u00edas de productos.');
      return;
    }
    const form = find('product-form');
    productDraft = product || { kind: 'product', id: crypto.randomUUID(), pharmacyId: state.pharmacyId };
    form.reset();
    form.elements.category.replaceChildren(new Option('Selecciona una categor\u00eda', ''));
    for (const category of state.productCategories) form.elements.category.add(new Option(category.name, category.id));
    form.elements.category.value = productDraft.category || '';
    form.elements.brand.value = productDraft.brand || '';
    form.elements.presentation.value = productDraft.presentation || '';
    form.elements.hasExpiry.value = product ? (product.hasExpiry ? 'yes' : 'no') : '';
    form.elements.expiryDate.value = productDraft.expiryDate || '';
    form.elements.quantity.value = productDraft.quantity == null ? '1' : productDraft.quantity;
    form.elements.price.value = productDraft.price == null ? '' : productDraft.price;
    updateProductExpiry();
    find('sheet-title').textContent = product ? 'Editar producto' : 'A\u00f1adir producto';
    openSheet('product-form');
  }

  function selectCatalog(selected, locked) {
    const select = find('form').elements.catalogId;
    select.replaceChildren(new Option('Selecciona una opci\u00f3n', ''), new Option('Registrar medicamento nuevo', 'new'));
    for (const item of state.meds) select.add(new Option(catalogLabel(item), item.id));
    select.value = selected || '';
    select.disabled = Boolean(locked);
    if (locked && !select.value) {
      select.add(new Option(selected, selected));
      select.value = selected;
    }
  }

  function updateScannedMedicineFields() {
    const form = find('form');
    const selectedId = form.elements.catalogId.value;
    const newMedicine = selectedId === 'new';
    const medicine = state.meds.find((item) => item.id === selectedId);
    const isExisting = Boolean(medicine || (draft && draft.cataloged));
    const details = find('scan-new-details');
    details.hidden = isExisting;
    details.open = !isExisting;
    form.elements.name.required = !isExisting;
    form.elements.ingredient.required = !isExisting;
    form.elements.dosage.required = !isExisting;
    form.elements.presentation.required = !isExisting;
    find('scan-manufacturer').hidden = false;
    form.elements.manufacturer.required = true;
    find('scan-stock-fields').hidden = newMedicine;
    form.elements.quantity.required = !newMedicine;
    form.elements.expiryDate.required = !newMedicine;
    form.elements.confirm.required = !newMedicine;
    find('scan-submit').textContent = newMedicine ? 'Enviar para validaci\u00f3n' : 'Guardar medicamento';
    if (medicine) {
      form.elements.name.value = medicine.nombre_comercial || '';
      form.elements.ingredient.value = (medicine.principio_activo || [])[0] || '';
      form.elements.dosage.value = medicine.concentracion || '';
      find('scan-medicine').textContent = catalogLabel(medicine);
      find('scan-status').textContent = 'Medicamento identificado';
    } else if (draft) {
      find('scan-medicine').textContent = draft.medicine.label || draft.medicine.name || 'Revisar medicamento';
      find('scan-status').textContent = isExisting ? 'Medicamento identificado' : 'Comprueba los datos del envase';
    }
  }

  function openForm(batch, locked, message) {
    const form = find('form');
    draft = batch;
    form.reset();
    for (const field of ['name', 'ingredient', 'dosage', 'presentation', 'imageUrl']) {
      if (form.elements[field]) {
        form.elements[field].value = batch.medicine[field] || '';
        form.elements[field].readOnly = Boolean(locked);
      }
    }
    form.elements.manufacturer.value = batch.manufacturer || '';
    form.elements.additionalIngredients.value = (batch.medicine.additionalIngredients || [])
      .map((item) => item.name + (item.dosage ? ' | ' + item.dosage : '')).join('\n');
    form.elements.additionalIngredients.readOnly = Boolean(locked);
    form.elements.expiryDate.value = batch.expiryDate || '';
    form.elements.quantity.value = batch.quantity == null ? '1' : batch.quantity;
    form.elements.price.value = batch.price == null ? '' : batch.price;
    selectCatalog(batch.catalogId || '', Boolean(batch.cataloged));
    find('source').textContent = message;
    find('sheet-title').textContent = 'Confirmar medicamento';
    updateScannedMedicineFields();
    openSheet('form');
    if (!batch.expiryDate) form.elements.expiryDate.focus();
  }

  function openManualForm(batch, medication) {
    const form = find('manual-form');
    manualDraft = batch || { kind: 'manual-medicine', id: crypto.randomUUID(), pharmacyId: state.pharmacyId, code: null };
    form.reset();
    const selected = medication || state.meds.find((item) => item.id === manualDraft.catalogId);
    const select = form.elements.catalogId;
    select.replaceChildren(new Option('Selecciona un medicamento', ''));
    for (const item of state.meds) select.add(new Option(catalogLabel(item), item.id));
    if (selected) select.value = selected.id;
    else if (manualDraft.catalogId) {
      select.add(new Option(manualDraft.medicine.label || manualDraft.medicine.name || 'Medicamento guardado', manualDraft.catalogId));
      select.value = manualDraft.catalogId;
    }
    find('manual-medicine').textContent = selected ? catalogLabel(selected) : (manualDraft.medicine && (manualDraft.medicine.label || manualDraft.medicine.name)) || 'Medicamento';
    const snapshot = selected ? catalogSnapshot(selected) : (manualDraft.catalogSnapshot || {});
    const ingredients = selected ? (Array.isArray(selected.principio_activo) ? selected.principio_activo : [selected.principio_activo]).filter(Boolean).join('; ') : '';
    form.elements.verifiedName.value = snapshot.nombre_comercial || manualDraft.medicine && manualDraft.medicine.name || '';
    form.elements.verifiedIngredients.value = ingredients || manualDraft.catalogSnapshot && manualDraft.catalogSnapshot.principio_activo || '';
    form.elements.verifiedConcentration.value = snapshot.concentracion || '';
    form.elements.verifiedForm.value = snapshot.form || '';
    form.elements.verifiedPresentation.value = snapshot.presentacion || '';
    form.elements.verifiedManufacturer.value = manualDraft.manufacturer || '';
    for (const name of ['verifiedName', 'verifiedIngredients', 'verifiedConcentration', 'verifiedForm', 'verifiedPresentation']) {
      form.elements[name].readOnly = Boolean(batch);
    }
    form.elements.verifiedManufacturer.readOnly = false;
    form.elements.expiryDate.value = manualDraft.expiryDate || '';
    form.elements.quantity.value = manualDraft.quantity == null ? '1' : manualDraft.quantity;
    form.elements.price.value = manualDraft.price == null ? '' : manualDraft.price;
    form.elements.confirmCatalog.checked = false;
    find('sheet-title').textContent = batch ? 'Editar medicamento' : 'A\u00f1adir medicamento';
    openSheet('manual-form');
    if (!batch) form.elements.quantity.focus();
  }

  function editBatch(batch) {
    openForm({ ...batch, medicine: { ...batch.medicine } }, Boolean(batch.resolved), 'Comprueba los datos antes de guardar. Para retirar el stock, indica cero unidades.');
    find('form').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function lookup(code) {
    let parsed;
    try { parsed = window.FarmaBarcode.parseScannedCode(code); }
    catch (error) { show(error.message); return; }
    let product = state.products[parsed.ean13];
    let result = null;
    let message = 'Datos guardados en este dispositivo. Comprueba el envase.';
    try {
      result = await responseJson(await fetch(`/api/scan/${encodeURIComponent(parsed.ean13)}`, { credentials: 'same-origin', cache: 'no-store' }));
      if (result.status === 'FOUND') {
        const ingredient = result.medicine.active_ingredients[0] || {};
        product = {
          name: result.medicine.commercial_name, ingredient: ingredient.name || '', dosage: ingredient.dosage || '', presentation: result.medicine.presentation || '', imageUrl: result.medicine.image_url || '',
          additionalIngredients: result.medicine.active_ingredients.slice(1).map((item) => ({ name: item.name, dosage: item.dosage || '' })),
          catalogId: result.catalogId, ingredients: result.medicine.active_ingredients.map((item) => [item.name, item.dosage].filter(Boolean).join(' · ')).join(', '),
        };
        state.products[parsed.ean13] = product;
        await persist();
        message = `Fuente: ${result.foundIn}${result.medicine.is_verified ? ' (coincidencia con CIMA)' : ' · datos sin verificación independiente'}. Principios activos: ${product.ingredients}. Verifica la presentación y la prescripción.`;
      } else {
        product = null;
        message = 'El código no identifica una ficha. Elige el medicamento correcto del catálogo o envía una propuesta para revisi\u00f3n.';
      }
    } catch (error) {
      message = product
        ? `No se pudo consultar la fuente (${error.message}). Se muestran los datos guardados; comprueba el envase.`
        : `No se pudo consultar el c\u00f3digo (${error.message}). Puedes buscar el medicamento en el cat\u00e1logo.`;
    }
    const linkedMedicine = product && state.meds.find((item) => item.id === product.catalogId);
    const searchCatalog = (query) => query && window.FarmaSearch
      ? window.FarmaSearch.searchMedicationSuggestions(state.meds, query, 1)[0]
      : null;
    const suggestedMedicine = linkedMedicine || (product && (searchCatalog(product.name) || searchCatalog(product.ingredient)));
    openForm({
      id: crypto.randomUUID(), pharmacyId: state.pharmacyId, code: parsed.ean13,
      medicine: product ? { name: product.name, ingredient: product.ingredient, dosage: product.dosage, imageUrl: product.imageUrl || '', additionalIngredients: product.additionalIngredients || [] } : { name: '', ingredient: '', dosage: '', imageUrl: '', additionalIngredients: [] },
      catalogId: suggestedMedicine ? suggestedMedicine.id : (product ? product.catalogId : null),
      resolved: Boolean(product),
      cataloged: Boolean(product && product.catalogId),
      expiryDate: parsed.expiryDate, batchNumber: parsed.batchNumber, quantity: null, price: null,
    }, Boolean(product && product.catalogId), message);
    show(suggestedMedicine && !linkedMedicine
      ? `Posible coincidencia: ${catalogLabel(suggestedMedicine)}. Comprueba que corresponde al envase.`
      : 'Comprueba el medicamento, el laboratorio y la caducidad antes de guardar.');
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

  function isBarcodeInput(value) {
    const code = String(value || '').trim().replace(/^\]d2/i, '').replace(/[\s-]/g, '');
    return /^(?:\d{8,14}|01\d{14,})$/.test(code);
  }

  function normalizeCatalogField(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function openSuggestionFields(prefill = {}) {
    const form = find('new-medicine-form');
    const fields = find('suggestion-fields');
    const query = form.elements.catalogQuery.value.trim();
    fields.hidden = false;
    for (const name of ['proposedName', 'activeIngredients', 'manufacturer', 'concentration', 'form', 'presentation', 'requestedQuantity', 'requestedExpiryDate', 'requestedConfirm']) {
      form.elements[name].required = ['proposedName', 'activeIngredients', 'manufacturer', 'requestedQuantity', 'requestedExpiryDate', 'requestedConfirm'].includes(name);
      if (prefill[name] != null) form.elements[name].value = prefill[name];
    }
    if (!form.elements.proposedName.value) form.elements.proposedName.value = query;
    find('propose-medicine').hidden = true;
    find('submit-suggestion').hidden = false;
    find('suggestion-note').hidden = false;
    find('catalog-empty').hidden = true;
    find('catalog-results').hidden = true;
    find('catalog-query').setAttribute('aria-expanded', 'false');
    form.elements.proposedName.focus();
  }

  function renderSearchResults() {
    const form = find('new-medicine-form');
    const input = form.elements.catalogQuery;
    const query = input.value.trim();
    const results = find('catalog-results');
    const empty = find('catalog-empty');
    const propose = find('propose-medicine');
    results.replaceChildren();
    empty.hidden = true;
    propose.hidden = true;
    if (query.length < 2 || !find('suggestion-fields').hidden) {
      results.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      return;
    }
    if (isBarcodeInput(query)) {
      results.hidden = true;
      empty.textContent = 'Pulsa Intro para consultar este c\u00f3digo de barras.';
      empty.hidden = false;
      input.setAttribute('aria-expanded', 'false');
      return;
    }
    const matches = window.FarmaSearch
      ? window.FarmaSearch.searchMedicationSuggestions(state.meds, query, 8)
      : [];
    if (!matches.length) {
      results.hidden = true;
      empty.textContent = 'No encontramos una ficha. Puedes proponerla para revisi\u00f3n.';
      empty.hidden = false;
      propose.hidden = false;
      input.setAttribute('aria-expanded', 'false');
      return;
    }
    results.hidden = false;
    propose.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    for (const medicine of matches) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'inventory-search-result';
      button.setAttribute('role', 'option');
      const title = document.createElement('strong');
      title.textContent = catalogLabel(medicine);
      const ingredient = document.createElement('small');
      ingredient.textContent = (medicine.principio_activo || []).join(' \u00b7 ');
      button.append(title);
      if (ingredient.textContent) button.append(ingredient);
      button.addEventListener('click', () => {
        results.hidden = true;
        input.value = '';
        openManualForm(null, medicine);
      });
      results.append(button);
    }
  }

  async function startCamera() {
    if (!window.Html5Qrcode || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      show('La cámara no está disponible. Escribe el código en el buscador.');
      find('catalog-query').focus();
      return;
    }
    if (scanner) {
      try {
        await scanner.stop();
        scanner = null;
        find('catalog-reader').hidden = true;
        find('catalog-camera').setAttribute('aria-label', 'Escanear código de barras');
        show('Cámara detenida.');
      }
      catch (error) { show(`No se pudo detener la cámara: ${error.message}`); }
      return;
    }
    try {
      const element = find('catalog-reader');
      element.hidden = false;
      element.id = 'inventory-reader';
      find('catalog-camera').setAttribute('aria-label', 'Cerrar escáner');
      scanner = new Html5Qrcode(element.id, { formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.ITF,
        Html5QrcodeSupportedFormats.CODE_128,
        Html5QrcodeSupportedFormats.DATA_MATRIX,
      ] });
      await scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 240, height: 180 } }, async (value) => {
        const current = scanner;
        if (!current) return;
        scanner = null;
        try { await current.stop(); }
        catch (error) { show(`No se pudo detener la cámara: ${error.message}`); return; }
        element.hidden = true;
        find('catalog-camera').setAttribute('aria-label', 'Escanear código de barras');
        find('catalog-query').value = value;
        await lookup(value);
      }, () => {});
      show('Apunta la cámara al código de la caja.');
    } catch (error) {
      scanner = null;
      find('catalog-reader').hidden = true;
      find('catalog-camera').setAttribute('aria-label', 'Escanear código de barras');
      find('catalog-query').focus();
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
      find('add-manual').addEventListener('click', () => {
        const form = find('new-medicine-form');
        form.reset();
        find('suggestion-fields').hidden = true;
        for (const name of ['proposedName', 'activeIngredients', 'manufacturer', 'concentration', 'form', 'presentation', 'requestedQuantity', 'requestedExpiryDate', 'requestedConfirm']) form.elements[name].required = false;
        find('submit-suggestion').hidden = true;
        find('suggestion-note').hidden = true;
        find('suggestion-note').hidden = true;
        find('propose-medicine').hidden = true;
        find('catalog-empty').hidden = true;
        find('catalog-results').hidden = true;
        find('catalog-reader').hidden = true;
        form.elements.catalogQuery.setAttribute('aria-expanded', 'false');
        find('sheet-title').textContent = 'A\u00f1adir medicamento';
        openSheet('new-medicine-form');
        form.elements.catalogQuery.focus();
      });
      find('modify-medicines').addEventListener('click', () => openModifyChooser('medicine'));
      find('modify-products').addEventListener('click', () => openModifyChooser('product'));
      find('catalog-query').addEventListener('input', renderSearchResults);
      find('catalog-camera').addEventListener('click', startCamera);
      find('propose-medicine').addEventListener('click', () => {
        const query = find('new-medicine-form').elements.catalogQuery.value.trim();
        openSuggestionFields({ proposedName: query });
      });
      find('new-medicine-form').addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        if (find('suggestion-fields').hidden) {
          const value = form.elements.catalogQuery.value.trim();
          if (isBarcodeInput(value)) await lookup(value);
          else renderSearchResults();
          return;
        }
        if (!form.reportValidity()) return;
        const normalizeName = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        const nameKey = normalizeName(form.elements.proposedName.value);
        const existing = state.meds.find((medicine) => normalizeName(medicine.nombre_comercial) === nameKey);
        if (existing) {
          openManualForm(null, existing);
          const manualForm = find('manual-form');
          if (form.elements.manufacturer.value.trim()) manualForm.elements.verifiedManufacturer.value = form.elements.manufacturer.value.trim();
          manualForm.elements.quantity.value = form.elements.requestedQuantity.value || '1';
          manualForm.elements.expiryDate.value = form.elements.requestedExpiryDate.value;
          manualForm.elements.price.value = form.elements.requestedPrice.value;
          show('Medicamento encontrado. Comprueba el laboratorio y registra la cantidad y caducidad.');
          return;
        }
        try {
          await submitMedicineSuggestion({
            proposedName: form.elements.proposedName.value.trim(),
            activeIngredients: form.elements.activeIngredients.value.trim(),
            manufacturer: form.elements.manufacturer.value.trim(),
            presentation: form.elements.presentation.value.trim(),
            concentration: form.elements.concentration.value.trim(),
            form: form.elements.form.value.trim(),
            requestedStock: {
              quantity: Number(form.elements.requestedQuantity.value),
              expiryDate: form.elements.requestedExpiryDate.value,
              batchNumber: null,
              price: form.elements.requestedPrice.value || null,
            },
          });
          closeSheet();
          show('Solicitud enviada. Si se aprueba, la ficha y el stock se a\u00f1adir\u00e1n a tu farmacia.');
        } catch (error) { show(error.message || 'No se pudo enviar el medicamento a validaci\u00f3n.'); }
      });
      find('sync').addEventListener('click', () => { blocked = false; synchronize(); });
      find('show-medicines').addEventListener('click', () => showType('medicines'));
      find('show-products').addEventListener('click', () => showType('products'));
      find('add-product').addEventListener('click', () => openProductForm(null));
      find('cancel-product').addEventListener('click', closeSheet);
      find('cancel-manual').addEventListener('click', closeSheet);
      find('cancel').addEventListener('click', closeSheet);
      find('close-sheet').addEventListener('click', closeSheet);
      find('sheet').addEventListener('click', (event) => { if (event.target === find('sheet')) closeSheet(); });
      find('form').elements.catalogId.addEventListener('change', updateScannedMedicineFields);
      root.querySelectorAll('[data-inventory-quantity-adjust]').forEach((button) => {
        button.addEventListener('click', () => {
          const input = button.parentElement.querySelector('input[name="quantity"]');
          input.value = String(Math.max(0, Number(input.value || 0) + Number(button.dataset.inventoryQuantityAdjust || 0)));
          input.dispatchEvent(new Event('input', { bubbles: true }));
        });
      });
      const alertNav = document.querySelector('[data-inventory-go-alerts]');
      if (alertNav) alertNav.addEventListener('click', (event) => {
        event.preventDefault();
        showType('medicines');
        find('alerts').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      find('manual-form').addEventListener('submit', async (event) => {
        event.preventDefault();
        if (busy) return;
        const scanAnother = Boolean(event.submitter && event.submitter.hasAttribute('data-inventory-scan-another'));
        const form = event.currentTarget;
        if (!form.reportValidity()) return;
        const catalogId = manualDraft.catalogId || form.elements.catalogId.value;
        const selected = state.meds.find((item) => item.id === catalogId);
        if (!selected && !manualDraft.catalogId) { show('Selecciona un medicamento de la lista.'); return; }
        const verified = {
          name: form.elements.verifiedName.value.trim(),
          ingredients: form.elements.verifiedIngredients.value.trim(),
          concentration: form.elements.verifiedConcentration.value.trim(),
          form: form.elements.verifiedForm.value.trim(),
          presentation: form.elements.verifiedPresentation.value.trim(),
          manufacturer: form.elements.verifiedManufacturer.value.trim(),
        };
        const canonicalIngredients = selected
          ? (Array.isArray(selected.principio_activo) ? selected.principio_activo : [selected.principio_activo]).filter(Boolean).join('; ')
          : '';
        const identityChanged = Boolean(selected && [
          [verified.name, selected.nombre_comercial],
          [verified.ingredients, canonicalIngredients],
          [verified.concentration, selected.concentracion],
          [verified.form, selected.form],
          [verified.presentation, selected.presentacion],
        ].some(([actual, canonical]) => normalizeCatalogField(actual) !== normalizeCatalogField(canonical)));
        if (identityChanged && !manualDraft.updatedAt) {
          try {
            await submitMedicineSuggestion({
              proposedName: verified.name,
              activeIngredients: verified.ingredients,
              concentration: verified.concentration,
              form: verified.form,
              presentation: verified.presentation,
              manufacturer: verified.manufacturer,
              requestedStock: {
                quantity: Number(form.elements.quantity.value),
                expiryDate: form.elements.expiryDate.value,
                manufacturer: verified.manufacturer,
                price: form.elements.price.value || null,
              },
            });
            closeSheet();
            show('Datos enviados a revisión. Si se aprueban, la ficha y el stock se añadirán a tu farmacia.');
          } catch (error) { show(error.message || 'No se pudo enviar la ficha a revisión.'); }
          return;
        }
        const updated = Math.max(Date.now(), manualDraft.updatedAt ? Date.parse(manualDraft.updatedAt) + 1 : 0);
        const item = {
          ...manualDraft, catalogId,
          medicine: selected ? { name: selected.nombre_comercial, label: catalogLabel(selected) } : manualDraft.medicine,
          catalogSnapshot: selected ? catalogSnapshot(selected) : manualDraft.catalogSnapshot,
          manufacturer: verified.manufacturer,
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
          closeSheet();
          draw();
          show('Medicamento guardado en este dispositivo y pendiente de sincronizar.');
          await synchronize();
          if (scanAnother) startCamera();
        } catch (error) {
          state = JSON.parse(previous);
          show(`No se guardó el medicamento: ${error.message}`);
        }
      });
      function showType(type) {
        const medicines = type === 'medicines';
        find('medicines').hidden = !medicines;
        find('goods').hidden = medicines;
        find('show-medicines').setAttribute('aria-selected', String(medicines));
        find('show-products').setAttribute('aria-selected', String(!medicines));
        draw();
        if (!medicines && scanner) startCamera();
      }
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
          closeSheet();
          draw();
          show('Producto guardado en este dispositivo y pendiente de sincronizar.');
          await synchronize();
        } catch (error) {
          state = JSON.parse(previous);
          show(`No se guardó el producto: ${error.message}`);
        }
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
        if (selected === 'new') {
          const activeIngredients = [
            [form.elements.ingredient.value.trim(), form.elements.dosage.value.trim()].filter(Boolean).join(' '),
            ...additional.map((item) => [item.name, item.dosage].filter(Boolean).join(' ')),
          ].filter(Boolean).join('; ');
          try {
            await submitMedicineSuggestion({
              proposedName: form.elements.name.value.trim(), activeIngredients,
              concentration: form.elements.dosage.value.trim(),
              presentation: form.elements.presentation.value.trim(),
              manufacturer: form.elements.manufacturer.value.trim(),
            });
            closeSheet();
            show('Ficha enviada a validaci\u00f3n. Tras su aprobaci\u00f3n podr\u00e1s registrar el stock y su caducidad.');
          } catch (error) { show(error.message || 'No se pudo enviar el medicamento a validaci\u00f3n.'); }
          return;
        }
        const item = {
          ...draft, medicine: {
            name: form.elements.name.value.trim(), ingredient: form.elements.ingredient.value.trim(), dosage: form.elements.dosage.value.trim(), presentation: form.elements.presentation.value.trim(), imageUrl: form.elements.imageUrl.value.trim(),
            additionalIngredients: additional.map(({ name, dosage }) => ({ name, dosage })),
          },
          catalogId: selected === 'new' ? null : selected,
          manufacturer: form.elements.manufacturer.value.trim(),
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
          closeSheet();
          draw();
          show('Medicamento guardado en este dispositivo y pendiente de sincronizar.');
          await synchronize();
        } catch (error) {
          state = JSON.parse(previous);
          show(`No se guardó el medicamento: ${error.message}`);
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
