(function () {
  'use strict';
  const form = document.querySelector('[data-reset-form]');
  if (!form) return;
  const token = window.location.hash.slice(1);
  if (window.location.hash) history.replaceState(null, '', window.location.pathname);
  if (/^[a-f0-9]{64}$/.test(token)) form.elements.token.value = token;
  if (/^[a-f0-9]{64}$/.test(form.elements.token.value)) {
    form.querySelector('button[type="submit"]').disabled = false;
  } else {
    document.querySelector('[data-reset-message]').textContent = 'Abre el enlace recibido por correo o solicita uno nuevo.';
  }
})();
