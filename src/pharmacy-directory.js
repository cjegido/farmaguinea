'use strict';

const { normalize } = require('./search');

function resolveDirectoryCity(location, requestedCity, cities) {
  const locatedCity = cities.find((city) => location && city.name === location.city);
  if (locatedCity) return locatedCity.name;

  const requested = normalize(requestedCity);
  const match = cities.find((city) => normalize(city.name) === requested);
  return match ? match.name : '';
}

function filterByNeighborhood(pharmacies, requestedNeighborhood) {
  const neighborhoodsByName = new Map();
  for (const pharmacy of pharmacies) {
    const name = String(pharmacy.street || '').trim();
    const key = normalize(name);
    if (key && !neighborhoodsByName.has(key)) neighborhoodsByName.set(key, name);
  }
  const neighborhoods = [...neighborhoodsByName.values()]
    .sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
  const requested = normalize(requestedNeighborhood);
  const selectedNeighborhood = neighborhoods.find((name) => normalize(name) === requested) || '';

  return {
    neighborhoods,
    selectedNeighborhood,
    pharmacies: selectedNeighborhood
      ? pharmacies.filter((pharmacy) => normalize(pharmacy.street) === normalize(selectedNeighborhood))
      : pharmacies,
  };
}

module.exports = { resolveDirectoryCity, filterByNeighborhood };
