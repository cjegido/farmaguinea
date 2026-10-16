// Mensaje legible de un error de base44 (las funciones devuelven { error } en el cuerpo).
export function apiErrorMessage(err, fallback = 'Algo ha fallado. Inténtalo de nuevo.') {
  const data = err?.response?.data ?? err?.data;
  if (typeof data?.error === 'string') return data.error;
  if (typeof data?.message === 'string') return data.message;
  if (typeof data?.detail === 'string') return data.detail;
  if (err?.message && !/^Request failed with status code/.test(err.message)) return err.message;
  return fallback;
}

export function apiErrorData(err) {
  return err?.response?.data ?? err?.data ?? null;
}
