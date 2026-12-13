import { base44 } from '@/api/base44Client';

// Envia solicitudes de alta al catalogo para medicamentos que no se encontraron.
export async function enviarSolicitudesAlta(pharmacyId, filas, nota) {
  const lista = (filas || []).slice(0, 40).filter((f) => f?.nombre);
  if (!lista.length) return 0;
  const user = await base44.auth.me().catch(() => null);
  await base44.entities.SolicitudMedicamento.bulkCreate(lista.map((f) => ({
    farmacia_id: pharmacyId,
    solicitante_email: user?.email || '',
    nombre_comercial: f.nombre,
    principio_activo: f.principio_activo || '',
    concentracion: f.concentracion || '',
    forma: f.forma || 'otro',
    notas: nota || '',
    estado: 'pendiente',
  })));
  return lista.length;
}