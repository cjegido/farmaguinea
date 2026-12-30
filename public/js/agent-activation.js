'use strict';
const secret = document.getElementById('secret');
secret.value = location.hash.slice(1);
history.replaceState(null, '', location.pathname);
const form = secret.form;
if (!/^[a-f0-9]{64}$/.test(secret.value)) {
  form.textContent = 'Abre el enlace completo del último correo de invitación.';
} else {
  form.addEventListener('input', () => {
    const {password, confirm} = form.elements;
    confirm.setCustomValidity(password.value === confirm.value ? '' : 'Las contraseñas deben coincidir.');
    password.setCustomValidity(new TextEncoder().encode(password.value).length > 72 ? 'Utiliza una contraseña más corta.' : '');
  });
}
