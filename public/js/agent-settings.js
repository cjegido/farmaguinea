'use strict';
function openAgentSettings() {
  if (location.hash === '#acceso') document.getElementById('acceso').open = true;
}
openAgentSettings();
window.addEventListener('hashchange',openAgentSettings);
