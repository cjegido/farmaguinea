(() => {
  const root = document.querySelector('.stock-import');
  const get = selector => root.querySelector(selector);
  const source = get('#source'), upload = get('input[type=file]'), paste = get('textarea');
  const review = get('#review'), save = get('#save'), message = get('#message');
  const all = get('#all'), lines = get('#lines'), catalog = get('#catalog');
  let file, busy = false;
  const selected = new Map();
  function count() {
    save.disabled = busy || !selected.size;
    save.textContent = 'Guardar selección (' + selected.size + ')';
  }
  source.oninput = e => {
    review.hidden = true;
    if (e.target === paste) upload.value = '';
    else paste.value = '';
    message.textContent = '';
  };
  function append(parent, tag, text) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  }
  function render(data) {
    selected.clear();
    lines.replaceChildren();
    catalog.replaceChildren();
    const labels = new Map(data.catalog);
    const options = new Map();
    if (data.list.some(r => r.review)) {
      for (const [id,name] of labels) {
        const label = name + ' [' + id + ']';
        options.set(label,id);
        append(catalog,'option').value = label;
      }
    }
    const checks = [];
    for (const r of data.list) {
      const item = append(lines,'article');
      append(item,'strong','Fila ' + r.line + ' · ' + r.cells.slice(0,3).join(' · '));
      const [,,,qty,date,price,code] = r.cells;
      append(item,'span',[qty + ' uds.',date,price ? price + ' XAF' : 'Sin precio',code].filter(Boolean).join(' · '));
      if (r.error) { append(item,'small',r.error); continue; }
      if (r.review) {
        append(item,'small',r.review + '. Selecciona una ficha exacta para incluir la fila.');
        const input = append(item,'input');
        input.setAttribute('list','catalog');
        input.placeholder = 'Buscar en el catálogo';
        input.setAttribute('aria-label','Ficha para la fila ' + r.line);
        input.oninput = () => {
          const id = options.get(input.value);
          if (id) selected.set(r.line,id);
          else selected.delete(r.line);
          count();
        };
      } else {
        const label = append(item,'label');
        const check = append(label,'input');
        check.type = 'checkbox';
        check.checked = true;
        label.append(' ' + labels.get(r.id));
        checks.push(check);
        selected.set(r.line,r.id);
        check.onchange = () => {
          if (check.checked) selected.set(r.line,r.id);
          else selected.delete(r.line);
          count();
        };
      }
    }
    all.checked = true;
    all.onchange = () => {
      for (const check of checks) { check.checked = all.checked; check.onchange(); }
    };
    message.textContent = data.list.length + ' filas · ' + checks.length + ' coincidencias · ' +
      data.list.filter(r => r.review).length + ' por revisar · ' + data.list.filter(r => r.error).length + ' bloqueadas';
    review.hidden = false;
  }
  async function send(commit) {
    if (busy) return;
    if (!commit) {
      review.hidden = true;
      file = upload.files[0] || (paste.value.trim() && new File([paste.value],'datos.csv'));
      if (!file || file.size > 3145728) { message.textContent = 'Elige un archivo o pega los datos (máximo 3 MB).'; return; }
    }
    const body = new FormData();
    body.append('file',file);
    if (commit) body.append('selected',JSON.stringify(Object.fromEntries(selected)));
    busy = true;
    count();
    for (const el of root.querySelectorAll('input, textarea, button')) el.disabled = true;
    message.textContent = commit ? 'Guardando…' : 'Revisando…';
    message.scrollIntoView({block:'center'});
    try {
      const response = await fetch(location.pathname,{method:'POST',headers:{'X-Inventory-Token':root.dataset.token},body});
      const data = await response.json();
      if (!response.ok) message.textContent = data.error || 'Revisa los datos.';
      else if (commit) {
        review.hidden = true;
        source.reset();
        message.textContent = data.saved + ' lotes guardados. Vuelve al panel para consultar el inventario.';
      } else render(data);
    } catch {
      message.textContent = 'No se pudo confirmar la operación. Comprueba la conexión y revisa el inventario.';
    } finally {
      busy = false;
      for (const el of root.querySelectorAll('input, textarea, button')) el.disabled = false;
      count();
    }
  }
  source.onsubmit = e => { e.preventDefault(); send(false); };
  save.onclick = () => send(true);
})();
