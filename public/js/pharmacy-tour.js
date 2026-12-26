(function () {
  'use strict';
  const root = document.querySelector('[data-pharmacy-tour]');
  if (!root) return;
  const key = `fg-pharmacy-tour-v1:${root.dataset.tourKey || 'pharmacy'}`;
  try { if (localStorage.getItem(key)) return; } catch { return; }
  const steps = [
    ['welcome', 'Este es el inicio de tu panel. Desde aquí puedes abrir cada área de tu farmacia.'],
    ['profile', root.dataset.tourPermit === 'yes'
      ? 'En Perfil mantén tus datos al día y confirma cada mes las guardias que te corresponden.'
      : 'Empieza aquí: sube el permiso del Ministerio. Cuando lo recibamos, podrás gestionar stock y servicios.'],
    ['stock', root.dataset.tourPermit === 'yes'
      ? 'En Stock añade medicamentos del catálogo, registra su caducidad y actualiza cantidades y precios.'
      : 'Al subir el permiso sanitario desde Perfil, se habilitará aquí la gestión de medicamentos y productos.'],
    ['services', root.dataset.tourPermit === 'yes'
      ? 'En Servicios publica lo que ofrece tu farmacia y sus precios.'
      : 'Cuando subas el permiso, también podrás configurar aquí los servicios de tu farmacia.'],
  ];
  let index = 0;
  const overlay = document.createElement('div');
  overlay.className = 'pharmacy-tour-overlay';
  overlay.innerHTML = '<section class="pharmacy-tour-card" role="dialog" aria-modal="true" aria-labelledby="pharmacy-tour-title"><p class="pharmacy-tour-count"></p><h2 id="pharmacy-tour-title">Tu panel, paso a paso</h2><p class="pharmacy-tour-copy"></p><div class="pharmacy-tour-actions"><button type="button" class="pharmacy-tour-skip">Saltar</button><button type="button" class="pharmacy-tour-next"></button></div></section>';
  document.body.append(overlay);
  const card = overlay.querySelector('.pharmacy-tour-card');
  const count = overlay.querySelector('.pharmacy-tour-count');
  const copy = overlay.querySelector('.pharmacy-tour-copy');
  const next = overlay.querySelector('.pharmacy-tour-next');
  let target;
  function finish() {
    if (target) target.classList.remove('pharmacy-tour-highlight');
    try { localStorage.setItem(key, 'done'); } catch {}
    overlay.remove();
  }
  function render() {
    if (target) target.classList.remove('pharmacy-tour-highlight');
    const [name, message] = steps[index];
    target = root.querySelector(`[data-tour-target="${name}"]`);
    if (target) {
      target.classList.add('pharmacy-tour-highlight');
      target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    count.textContent = `Paso ${index + 1} de ${steps.length}`;
    copy.textContent = message;
    next.textContent = index === steps.length - 1 ? 'Terminar' : 'Siguiente';
  }
  next.addEventListener('click', () => { if (index === steps.length - 1) finish(); else { index += 1; render(); } });
  overlay.querySelector('.pharmacy-tour-skip').addEventListener('click', finish);
  overlay.addEventListener('keydown', (event) => { if (event.key === 'Escape') finish(); });
  window.setTimeout(() => { if (document.body.contains(root)) { render(); next.focus(); } }, 450);
})();
