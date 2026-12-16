'use strict';

function coordinate(value) {
  if (value == null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function distanceKm(origin, destination) {
  const lat1 = coordinate(origin && origin.latitude);
  const lon1 = coordinate(origin && origin.longitude);
  const lat2 = coordinate(destination && destination.latitude);
  const lon2 = coordinate(destination && destination.longitude);
  if ([lat1, lon1, lat2, lon2].some((value) => value === null)) return null;

  const radians = (degrees) => degrees * Math.PI / 180;
  const dLat = radians(lat2 - lat1);
  const dLon = radians(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function sortAvailability(rows, location) {
  return rows
    .map((row) => ({ ...row, distance_km: location ? distanceKm(location, row) : null }))
    .sort((a, b) => {
      const available = Number(b.is_available) - Number(a.is_available);
      if (available) return available;

      if (location) {
        const distanceA = a.distance_km == null ? Infinity : a.distance_km;
        const distanceB = b.distance_km == null ? Infinity : b.distance_km;
        if (distanceA !== distanceB) return distanceA - distanceB;
      }

      const demo = Number(a.is_demo) - Number(b.is_demo);
      if (demo) return demo;

      const priceA = a.precio_xaf == null ? Infinity : Number(a.precio_xaf);
      const priceB = b.precio_xaf == null ? Infinity : Number(b.precio_xaf);
      if (priceA !== priceB) return priceA - priceB;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
}

module.exports = { distanceKm, sortAvailability };
