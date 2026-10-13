// El catalogo puede tener registros repetidos del mismo medicamento (mismo nombre y
// concentracion creados mas de una vez, normalmente sin codigo de barras). Aqui se
// agrupan para que la busqueda muestre una sola tarjeta por medicamento, con la
// disponibilidad y el precio sumados de todo el grupo.

const normalize = (value) =>
  (value || '')
    .toString()
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export function medicineGroupKey(medicine) {
  return `${normalize(medicine?.name)}|${normalize(medicine?.concentration)}`;
}

function mergeStats(members) {
  let count = 0;
  let min = Infinity;
  let max = 0;

  members.forEach(({ stats }) => {
    if (!stats || !stats.count) return;
    count += stats.count;
    if (stats.min < min) min = stats.min;
    if (stats.max > max) max = stats.max;
  });

  if (count === 0) return { count: 0, min: 0, max: 0 };
  return { count, min: isFinite(min) ? min : 0, max };
}

/**
 * Consolida los medicamentos duplicados en una entrada por medicamento.
 * Devuelve [{ key, medicine, stats }] donde `medicine` es el registro con existencias
 * (o el primero del grupo si ninguno las tiene) y `stats` la disponibilidad agregada.
 */
export function consolidateMedicines(medicines, stats = {}, selectedIds = []) {
  const groups = new Map();

  (medicines || []).forEach((medicine) => {
    const key = medicineGroupKey(medicine);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ medicine, stats: stats[medicine.id] });
  });

  const consolidated = [];

  groups.forEach((members, key) => {
    // Si cualquiera de los duplicados ya esta en la lista, el medicamento no vuelve a aparecer.
    if (members.some(({ medicine }) => selectedIds.includes(medicine.id))) return;

    const best = members.reduce((a, b) =>
      (b.stats?.count || 0) > (a.stats?.count || 0) ? b : a
    );

    consolidated.push({ key, medicine: best.medicine, stats: mergeStats(members) });
  });

  return consolidated;
}