'use strict';
// Datos sintéticos en memoria. No se sincronizan con el catálogo público.
const demoBata = (() => {
  const pharmacies = [
    { id:'ph_my4qyutx7uca', name:'Farmacia Silbia', city:'Bata', street:'Mondong' },
    { id:'ph_mxs31d49ymve', name:'Farmacia San Gabriel', city:'Bata', street:'Comandachina' }
  ];
  const rows = [
    ['Paracetamol','500 mg','20 comprimidos',1350,1600],
    ['Ibuprofeno','400 mg','20 comprimidos',1950,1750],
    ['Cetirizina','10 mg','20 comprimidos',2800,3200],
    ['Loratadina','10 mg','20 comprimidos',3100,2750],
    ['Omeprazol','20 mg','28 cápsulas',2350,2600],
    ['Aspirina','500 mg','20 comprimidos',3950,3600],
    ['Loperamida','2 mg','12 cápsulas',3250,3800],
    ['Vitamina C','1000 mg','20 comprimidos efervescentes',4400,3900],
    ['Suero oral','','5 sobres',2850,3150],
    ['Voltaren Emulgel','1 %','Tubo de 50 g',6200,6750]
  ];
  const medications = rows.map(([nombre_comercial,concentracion,presentacion],i) => ({
    id:'demo-'+i, nombre_comercial, concentracion, presentacion, activo:1
  }));
  const availability = medications.flatMap((m,i) => pharmacies.map((p,j) => ({
    farmacia_id:p.id, medicine_id:m.id, precio_xaf:rows[i][3+j], is_available:1, unidad_precio:'envase'
  })));
  return { pharmacies, medications, availability, symptoms:[], cities:[{name:'Bata',lat:1.863,lon:9.765}] };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = demoBata;
else {
  window.FarmaOffline = { loadWithMeta:async () => ({fresh:true,data:demoBata}) };
  document.addEventListener('DOMContentLoaded', () => {
    const output = document.querySelector('[data-public-results]');
    const input = document.getElementById('terms');
    const body = document.querySelector('tbody');
    const money = value => value.toLocaleString('fr-FR');
    function run() {
      const params = new URLSearchParams();
      input.value.split(/[;,+]/).map(t=>t.trim()).filter(Boolean).forEach(t=>params.append('q',t));
      if (!params.has('q')) { input.value = 'Paracetamol'; params.append('q',input.value); }
      if (params.getAll('q').length > window.FarmaSearch.MAX_SEARCH_TERMS) {
        output.textContent = 'Elige hasta cinco medicamentos por búsqueda.';
        return;
      }
      output.replaceChildren();
      window.FarmaOfflinePages.search(params);
      output.querySelectorAll('a').forEach(a=>a.removeAttribute('href'));
    }
    demoBata.medications.forEach((m,i) => {
      const row = body.insertRow();
      const button = document.createElement('button');
      button.textContent = [m.nombre_comercial,m.concentracion].join(' ');
      button.onclick = () => { input.value = button.textContent; run(); input.scrollIntoView({block:'center'}); };
      row.insertCell().appendChild(button);
      for (let j=0;j<2;j++) row.insertCell().textContent = money(demoBata.availability[i*2+j].precio_xaf);
    });
    document.querySelector('form').onsubmit = e => { e.preventDefault(); run(); };
    run();
  });
}
