'use strict';

// La ausencia de una nueva captura nunca sobrescribe la posición guardada.
module.exports = function pharmacyCoordinates(body) {
  const pair = [body.latitude, body.longitude];
  if (pair.some(v => typeof v !== 'string' || !v.trim())) return null;
  const [latitude, longitude] = pair.map(Number);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 || Math.abs(longitude) > 180 ||
      (latitude === 0 && longitude === 0)) return null;
  return { latitude, longitude };
};
