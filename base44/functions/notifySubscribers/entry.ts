import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

// Avisa a los suscriptores de una farmacia de que tiene un medicamento nuevo.
// La llama el panel de la farmacia al dar de alta un medicamento que no tenia.
// Solo el farmaceutico de esa farmacia (o un administrador) puede lanzarla, y solo
// se avisa si de verdad es el primer lote de ese medicamento con unidades disponibles.
export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });

    const { medicine_id, pharmacy_id: requestedPharmacyId } = await req.json();
    if (!medicine_id) return Response.json({ error: 'Falta el medicamento' }, { status: 400 });

    const isAdmin = user.role === 'admin';
    const pharmacyId = isAdmin ? (requestedPharmacyId || user.data?.pharmacy_id) : (user.data?.pharmacy_id || user.pharmacy_id);
    if (!pharmacyId) return Response.json({ error: 'La cuenta no tiene farmacia asociada' }, { status: 403 });

    const db = base44.asServiceRole.entities;

    // Es nuevo si solo hay un lote de ese medicamento en la farmacia
    const lots = await db.StockItem.filter({ pharmacy_id: pharmacyId, medicine_id });
    const available = lots.filter((l: any) => Number(l.quantity) > 0);
    if (lots.length !== 1 || available.length !== 1) {
      return Response.json({ notified: 0, reason: 'No es un medicamento nuevo para esta farmacia' });
    }

    const [pharmacy, medicine] = await Promise.all([
      db.Pharmacy.get(pharmacyId),
      db.Medicine.get(medicine_id),
    ]);
    if (!pharmacy || !medicine) return Response.json({ error: 'Farmacia o medicamento no encontrado' }, { status: 404 });

    const subs = await db.PharmacySubscription.filter({ pharmacy_id: pharmacyId });
    const recipients = [...new Set(
      subs.filter((s: any) => s.notify_new_medicines !== false && s.user_email).map((s: any) => s.user_email)
    )];

    for (const email of recipients) {
      await db.Notification.create({
        user_email: email,
        type: 'new_medicine',
        title: `${pharmacy.name} tiene ${medicine.name}`,
        body: `${medicine.name}${medicine.concentration ? ` ${medicine.concentration}` : ''} ya está disponible en ${pharmacy.name}.`,
        link: `/pharmacy/${pharmacyId}?med=${medicine_id}`,
        pharmacy_id: pharmacyId,
        medicine_id,
        read: false,
      });
    }

    return Response.json({ notified: recipients.length });
  } catch (error) {
    return Response.json({ error: (error as Error).message || 'Error interno' }, { status: 500 });
  }
}
