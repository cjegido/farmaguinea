'use strict';
const areas = require('../public/js/areas');
const { normalize } = require('./search');
const coordinates = require('./pharmacy-coordinates');
const key = (city,street) => JSON.stringify([normalize(city),normalize(street)]);
const references = new Map(areas.map(area => [key(area.ciudad,area.barrio),area]));

// Keep the DB columns for captured coordinates. Resolve the current reference on every read.
module.exports = function resolveLocation(row) {
  const gps = row.locationSource !== 'neighborhood' && coordinates({
    latitude: String(row.latitude ?? ''), longitude: String(row.longitude ?? '')
  });
  if (gps) return {...row, ...gps, locationSource:'gps'};
  const street = String(row.street || '').trim() || row.address;
  const area = references.get(key(row.city,street));
  if (area) return {...row, street:area.barrio, latitude:area.lat, longitude:area.lng, locationSource:'neighborhood'};
  return {...row, latitude:null, longitude:null, locationSource:null};
};
