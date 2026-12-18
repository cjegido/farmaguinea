'use strict';

const { normalize } = require('./search');

const CITY_COOKIE_NAME = 'fg_city';

function findCity(name, cities) {
  return cities.find((item) => item.name === name) || null;
}

function decodeHeader(value) {
  const raw = String(value || '').trim().replace(/\+/g, ' ');
  try { return decodeURIComponent(raw); } catch (e) { return raw; }
}

function cityFromCookie(header) {
  const prefix = `${CITY_COOKIE_NAME}=`;
  const entry = String(header || '').split(';').map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  if (!entry) return null;
  try { return decodeURIComponent(entry.slice(prefix.length)); } catch (e) { return null; }
}

function resolveLocation({ selectedCity, country, city }, cities) {
  const selected = findCity(selectedCity, cities);
  if (selected) return locationFromCity(selected, 'manual');

  if (String(country || '').toUpperCase() !== 'GQ') return null;
  const normalizedCity = normalize(decodeHeader(city));
  if (!normalizedCity) return null;

  const estimated = cities.find((item) => normalize(item.name) === normalizedCity);
  return estimated ? locationFromCity(estimated, 'ip') : null;
}

function locationFromCity(city, source) {
  return {
    city: city.name,
    source,
    latitude: city.lat == null ? null : Number(city.lat),
    longitude: city.lon == null ? null : Number(city.lon),
  };
}

module.exports = { CITY_COOKIE_NAME, cityFromCookie, findCity, resolveLocation };
