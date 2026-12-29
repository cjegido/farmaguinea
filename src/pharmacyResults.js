'use strict';

// Rows are already ordered by distance. Stable sorting keeps proximity as the tie-breaker.
module.exports = function pharmacyResults(rows, medicines, groups, status) {
  const matches = new Map(medicines.map((medicine, order) =>
    [String(medicine.id), { medicine, order, terms: [] }]));
  groups.forEach((group, i) => {
    for (const med of group) matches.get(String(med.id))?.terms.push(i);
  });
  const pharmacies = new Map();
  for (const stock of rows) {
    if (Number(stock.is_available) !== 1 || Number(stock.is_demo) === 1 || stock.pharmacy_estado === 'demo') continue;
    const match = matches.get(String(stock.medicine_id));
    if (!match) continue;
    const id = String(stock.farmacia_id);
    if (!pharmacies.has(id)) {
      pharmacies.set(id, {
        id, name: stock.name, street: stock.street, city: stock.city, latitude:stock.latitude, longitude:stock.longitude, distance: stock.distance_km, locationSource:stock.locationSource,
        estadoCalc: status(stock), total: groups.length, covered: new Set(), price: null, medicines: []
      });
    }
    const pharmacy = pharmacies.get(id);
    match.terms.forEach(i => pharmacy.covered.add(i));
    pharmacy.count = pharmacy.covered.size;
    const price = Number(stock.precio_xaf);
    if (stock.precio_xaf != null && Number.isFinite(price) && (pharmacy.price == null || price < pharmacy.price))
      pharmacy.price = price;
    pharmacy.medicines.push({ medicine: match.medicine, order: match.order, stock });
  }
  const results = [...pharmacies.values()];
  for (const pharmacy of results) pharmacy.medicines.sort((a,b) => a.order - b.order);
  return results.sort((a,b) => b.count - a.count);
};
