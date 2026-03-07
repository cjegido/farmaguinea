import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';

// Llamada desde MiFarmacia cuando un usuario tiene cuenta pero no tiene pharmacy_id.
// Busca un lead convertido con su email y vincula la farmacia automáticamente.
Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        if (user.pharmacy_id) {
            return Response.json({ pharmacy_id: user.pharmacy_id, alreadyLinked: true });
        }

        // Buscar lead convertido con el mismo email
        const leads = await base44.asServiceRole.entities.PharmacyLead.filter({ status: 'convertido' });
        const matchingLead = leads.find(l => l.email === user.email && l.pharmacy_id);

        if (!matchingLead) {
            return Response.json({ pharmacy_id: null, found: false });
        }

        // Vincular la farmacia al usuario
        await base44.asServiceRole.entities.User.update(user.id, {
            pharmacy_id: matchingLead.pharmacy_id
        });

        console.log(`✅ Auto-linked pharmacy ${matchingLead.pharmacy_id} to user ${user.email}`);

        return Response.json({ pharmacy_id: matchingLead.pharmacy_id, found: true });
    } catch (error) {
        console.error('Error in autoLinkPharmacy:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});