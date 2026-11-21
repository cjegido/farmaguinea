// Verificacion de administrador compartida por las funciones de gestion.
export async function requireAdmin(base44) {
  const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
  if (!user) return { error: Response.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (user.role !== 'admin') return { error: Response.json({ error: 'Forbidden' }, { status: 403 }) };
  return { user };
}