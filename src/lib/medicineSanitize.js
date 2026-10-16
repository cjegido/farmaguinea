// El principio activo debe ser la sustancia (o sustancias) activa, no la composicion
// completa del envase. Algunas identificaciones automaticas (sobre todo de complementos)
// devuelven la lista entera de ingredientes y excipientes en ese campo.

const MAX_INGREDIENTS = 3;
const MAX_LENGTH = 80;

function splitIngredients(text) {
  return String(text || '')
    .split(/[,;]|\s+y\s+/i)
    .map(s => s.trim())
    .filter(Boolean);
}

export function looksLikeComposition(text) {
  if (!text) return false;
  return text.length > MAX_LENGTH || splitIngredients(text).length > MAX_INGREDIENTS;
}

// Antes de guardar: si es una composicion, se mueve a la descripcion y el principio activo queda vacio.
export function sanitizeMedicine(med) {
  if (!med || !looksLikeComposition(med.active_ingredient)) return med;
  const composition = `Composición: ${med.active_ingredient.trim()}`;
  return {
    ...med,
    active_ingredient: '',
    description: med.description ? `${med.description}\n${composition}` : composition,
  };
}

// Para mostrar registros ya guardados: los dos primeros ingredientes y un resumen.
export function displayIngredient(text) {
  if (!text) return '';
  if (!looksLikeComposition(text)) return text;
  const parts = splitIngredients(text);
  return `${parts.slice(0, 2).join(', ')} y ${parts.length - 2} más`;
}

// "Paracetamol · 500 mg" con el principio activo ya acortado
export function medicineSubtitle(m) {
  return [displayIngredient(m?.active_ingredient), m?.concentration].filter(Boolean).join(' · ');
}
