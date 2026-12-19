'use strict';

const { normalize } = require('./search');
const { distanceKm } = require('./availability');

const nameCollator = new Intl.Collator('es', { sensitivity: 'base' });

function resolveDirectoryCity(location, requestedCity, cities) {
  const locatedCity = location && cities.find(
    (city) => city.name === location.city
  );

  if (locatedCity) return locatedCity.name;

  const requested = normalize(requestedCity);
  const match = cities.find((city) => normalize(city.name) === requested);

  return match ? match.name : '';
}

function sortByProximity(pharmacies, origin) {
  return pharmacies
    .map((pharmacy, index) => ({
      pharmacy,
      index,
      distance: origin ? distanceKm(origin, pharmacy) : null,
    }))
    .sort((a, b) => {
      const distanceA = a.distance ?? Infinity;
      const distanceB = b.distance ?? Infinity;

      if (distanceA !== distanceB) return distanceA - distanceB;

      const byName = nameCollator.compare(
        String(a.pharmacy.name || ''),
        String(b.pharmacy.name || '')
      );

      return byName || a.index - b.index;
    })
    .map(({ pharmacy, distance }) => ({
      ...pharmacy,
      distance_km: distance,
    }));
}

function filterByNeighborhood(pharmacies, requestedNeighborhood) {
  const neighborhoodsByName = new Map();
  const normalizedStreets = new Map();

  for (const pharmacy of pharmacies) {
    const name = String(pharmacy.street || '').trim();
    const key = normalize(name);

    normalizedStreets.set(pharmacy, key);

    if (key && !neighborhoodsByName.has(key)) {
      neighborhoodsByName.set(key, name);
    }
  }

  const neighborhoods = [...neighborhoodsByName.values()]
    .sort((a, b) => nameCollator.compare(a, b));

  const requested = normalize(requestedNeighborhood);
  const selectedNeighborhood = neighborhoodsByName.get(requested) || '';

  return {
    neighborhoods,
    selectedNeighborhood,
    pharmacies: selectedNeighborhood
      ? pharmacies.filter(
          (pharmacy) => normalizedStreets.get(pharmacy) === requested
        )
      : pharmacies,
  };
}

module.exports = {
  resolveDirectoryCity,
  sortByProximity,
  filterByNeighborhood,
};
