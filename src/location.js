'use strict';

const { normalize } = require('./search');

function decodeHeader(value) {
  const raw = String(value || '').trim().replace(/\+/g, ' ');
  try { return decodeURIComponent(raw); } catch (e) { return raw; }
}

function resolveLocation({ selectedCity, country, city }, cities) {
  const selected = cities.find((item) => item.name === selectedCity);
  if (selected) return { city: selected.name, source: 'manual' };

  if (String(country || '').toUpperCase() !== 'GQ') return null;
  const normalizedCity = normalize(decodeHeader(city));
  if (!normalizedCity) return null;

  const estimated = cities.find((item) => normalize(item.name) === normalizedCity);
  return estimated ? { city: estimated.name, source: 'ip' } : null;
}

module.exports = { resolveLocation };
