(function () {
  'use strict';
  var shell = document.querySelector('[data-admin-shell]');
  if (!shell) return;
  var toggle = shell.querySelector('[data-admin-sidebar-toggle]');
  var collapsed = false;
  try { collapsed = localStorage.getItem('fg_admin_nav_collapsed') === '1'; } catch (error) {}
  function setCollapsed(value) {
    collapsed = value;
    shell.classList.toggle('is-collapsed', collapsed);
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(!collapsed));
      toggle.setAttribute('aria-label', collapsed ? 'Expandir menú' : 'Contraer menú');
    }
    try { localStorage.setItem('fg_admin_nav_collapsed', collapsed ? '1' : '0'); } catch (error) {}
  }
  setCollapsed(collapsed);
  if (window.matchMedia && window.matchMedia('(max-width: 760px)').matches && toggle) {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menú');
  }
  if (toggle) toggle.addEventListener('click', function () {
    if (window.matchMedia && window.matchMedia('(max-width: 760px)').matches) {
      var open = shell.classList.toggle('is-mobile-nav-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      return;
    }
    setCollapsed(!collapsed);
  });
  shell.addEventListener('click', function (event) {
    if (!shell.classList.contains('is-mobile-nav-open')) return;
    var sidebar = shell.querySelector('.admin-sidebar');
    if (sidebar && !sidebar.contains(event.target) && toggle && !toggle.contains(event.target)) {
      shell.classList.remove('is-mobile-nav-open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });

  var list = shell.querySelector('[data-admin-pharmacy-list]');
  if (!list) return;
  var cards = Array.prototype.slice.call(list.querySelectorAll('[data-admin-pharmacy-card]'));
  var search = shell.querySelector('[data-admin-search]');
  var city = shell.querySelector('[data-admin-city]');
  var status = shell.querySelector('[data-admin-status]');
  var sort = shell.querySelector('[data-admin-sort]');
  var size = shell.querySelector('[data-admin-page-size]');
  var pager = shell.querySelector('[data-admin-pagination]');
  var count = shell.querySelector('[data-admin-result-count]');
  var empty = shell.querySelector('[data-admin-no-results]');
  var exportButton = shell.querySelector('[data-admin-export]');
  var page = 1;
  var filtered = cards.slice();
  function normalize(value) {
    return String(value || '').trim().toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function priority(card) {
    if (card.dataset.status === 'pendiente' && card.dataset.licenseStatus === 'approved') return 0;
    if (card.dataset.licenseStatus === 'pending') return 1;
    if (card.dataset.status === 'pendiente') return 2;
    return 3;
  }
  function drawPager(pages) {
    pager.replaceChildren();
    if (pages < 2) return;
    var prev = document.createElement('button'); prev.type = 'button'; prev.textContent = 'Anterior'; prev.disabled = page <= 1;
    prev.addEventListener('click', function () { page -= 1; render(); }); pager.appendChild(prev);
    var label = document.createElement('span'); label.textContent = 'Página ' + page + ' de ' + pages; pager.appendChild(label);
    var next = document.createElement('button'); next.type = 'button'; next.textContent = 'Siguiente'; next.disabled = page >= pages;
    next.addEventListener('click', function () { page += 1; render(); }); pager.appendChild(next);
  }
  function render() {
    var term = normalize(search && search.value);
    var selectedCity = city && city.value;
    var selectedStatus = status && status.value;
    filtered = cards.filter(function (card) {
      var matchesText = !term || normalize(card.dataset.search + ' ' + card.textContent).includes(term);
      var matchesCity = !selectedCity || normalize(card.dataset.city) === normalize(selectedCity);
      var matchesStatus = !selectedStatus || (selectedStatus === 'permiso-pendiente'
        ? card.dataset.licenseStatus === 'pending'
        : card.dataset.status === selectedStatus);
      return matchesText && matchesCity && matchesStatus;
    });
    filtered.sort(function (a, b) {
      if (sort && sort.value === 'name') return normalize(a.dataset.name).localeCompare(normalize(b.dataset.name), 'es');
      if (sort && sort.value === 'city') return normalize(a.dataset.city).localeCompare(normalize(b.dataset.city), 'es') || normalize(a.dataset.name).localeCompare(normalize(b.dataset.name), 'es');
      if (sort && sort.value === 'newest') return Number(b.dataset.created || 0) - Number(a.dataset.created || 0);
      return priority(a) - priority(b) || normalize(a.dataset.name).localeCompare(normalize(b.dataset.name), 'es');
    });
    var pageSize = Number(size && size.value) || 12;
    var pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    page = Math.min(page, pages);
    cards.forEach(function (card) { card.hidden = true; });
    filtered.slice((page - 1) * pageSize, page * pageSize).forEach(function (card) { card.hidden = false; list.appendChild(card); });
    if (count) count.textContent = filtered.length + (filtered.length === 1 ? ' ficha' : ' fichas');
    if (empty) empty.hidden = filtered.length > 0;
    drawPager(pages);
  }
  [search, city, status, sort, size].forEach(function (control) {
    if (control) control.addEventListener(control === search ? 'input' : 'change', function () { page = 1; render(); });
  });
  var params = new URLSearchParams(window.location.search);
  if (status && params.has('estado')) status.value = params.get('estado');
  render();
  function csvCell(value) {
    var text = String(value == null ? '' : value);
    if (/^[\u0000-\u0020]*[=+\-@]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }
  if (exportButton) exportButton.addEventListener('click', function () {
    var rows = [['Farmacia', 'Ciudad', 'Estado', 'Autorización'], ...filtered.map(function (card) {
      return [card.dataset.name, card.dataset.city, card.dataset.status, card.dataset.license];
    })];
    var blob = new Blob(['\uFEFF' + rows.map(function (row) { return row.map(csvCell).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a'); link.href = url; link.download = 'farmaguinea-farmacias-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(link); link.click(); link.remove(); window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  });

  var drawer = shell.querySelector('[data-admin-drawer]');
  if (!drawer) return;
  var close = drawer.querySelector('[data-admin-close-drawer]');
  function setText(selector, value) {
    var node = drawer.querySelector(selector);
    if (node) node.textContent = value || '—';
  }
  shell.addEventListener('click', function (event) {
    var button = event.target.closest('[data-admin-open-drawer]');
    if (!button) return;
    setText('[data-drawer-name]', button.dataset.name);
    setText('[data-drawer-status]', button.dataset.status);
    setText('[data-drawer-owner]', button.dataset.owner);
    setText('[data-drawer-city]', button.dataset.city);
    setText('[data-drawer-street]', button.dataset.street);
    setText('[data-drawer-reference]', button.dataset.reference);
    setText('[data-drawer-phone]', button.dataset.phone);
    setText('[data-drawer-whatsapp]', button.dataset.whatsapp);
    setText('[data-drawer-email]', button.dataset.email);
    setText('[data-drawer-license]', button.dataset.license);
    setText('[data-drawer-license-status]', button.dataset.licenseStatus);
    setText('[data-drawer-reviewed-at]', button.dataset.reviewedAt);
    setText('[data-drawer-review-note]', button.dataset.reviewNote);
    var doc = drawer.querySelector('[data-drawer-doc]');
    doc.hidden = !button.dataset.doc; if (button.dataset.doc) doc.href = button.dataset.doc;
    var map = drawer.querySelector('[data-drawer-map]');
    map.textContent = button.dataset.source === 'neighborhood' ? 'Ver referencia aproximada del barrio' : 'Ver ubicación del local';
    map.hidden = !button.dataset.map; if (button.dataset.map) map.href = button.dataset.map;
    var source = button.closest('[data-admin-pharmacy-card]').querySelector('[data-admin-audit]');
    var audit = drawer.querySelector('[data-drawer-audit]');
    audit.replaceChildren();
    if (source && source.children.length) Array.prototype.forEach.call(source.children, function (entry) { audit.appendChild(entry.cloneNode(true)); });
    else { var none = document.createElement('p'); none.className = 'admin-empty-inline'; none.textContent = 'No hay acciones registradas.'; audit.appendChild(none); }
    drawer.showModal();
  });
  if (close) close.addEventListener('click', function () { drawer.close(); });
})();
