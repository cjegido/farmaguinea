// Normalización de dosis: "1 g" = "1000 mg", "20/120mg" = "20 mg / 120 mg",
// "0,5 g" = "500 mg". Devuelve la lista de dosis por componente, ordenada.
const UNIDADES = {
  g: ['mg', 1000],
  mg: ['mg', 1],
  mcg: ['mcg', 1],
  ug: ['mcg', 1],
  ui: ['ui', 1],
  ml: ['ml', 1],
  '%': ['%', 1],
};

export function dosisDe(med) {
  const texto = String(
    med?.concentration || med?.concentracion || med?.name || med?.nombre_comercial || ''
  )
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/(\d)\s*,\s*(\d)/g, '$1.$2');

  const unidadGlobal = (texto.match(/(mg|mcg|ug|g|ml|ui|%)/g) || []).pop() || '';
  const grupos = texto.split(/\s*\/\s*|\s*\+\s*/).map((g) => g.trim()).filter(Boolean);
  const salida = [];

  grupos.forEach((grupo) => {
    const m = grupo.match(/(\d+(?:\.\d+)?)\s*(mg|mcg|ug|g|ml|ui|%)?/);
    if (!m) return;
    const unidad = m[2] || unidadGlobal;
    const def = UNIDADES[unidad];
    if (!def) return;
    const valor = Number((Number(m[1]) * def[1]).toFixed(4));
    salida.push(`${valor}${def[0]}`);
  });

  return salida.sort();
}