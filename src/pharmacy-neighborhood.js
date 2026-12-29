'use strict';
const areas = require('../public/js/areas');
const { normalize } = require('./search');

function clean(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
}

// Tanto el formulario como las búsquedas utilizan street como barrio.
module.exports = function neighborhood(city, body) {
  const custom = body.street === '__other__';
  const text = clean(custom ? body.other_street : body.street);
  if (!text || text.length > 255 || ['__other__', 'otro barrio'].includes(normalize(text))) return '';
  const options = areas.filter(a => a.ciudad === city);
  const match = options.find(a => normalize(a.barrio) === normalize(text));
  if (match) return match.barrio;
  return custom || !options.length ? text : '';
};
