import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';

// Esta función es llamada por una automation cuando se crea un nuevo usuario.
// Busca si hay un lead convertido con el mismo email y vincula la farmacia.
Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const payload = await req.json();

        const entityId = payload?.event?.entity_id;
        let userData = payload?.data;

        // Si el payload es demasiado grande, obtener el usuario manualmente
        if (!userData && entityId) {
            const users = await base44.asServiceRole.entities.User.filter({ id: entityId });
            userData = users[0];
        }

        if (!userData?.email) {
            console.log('No email found in user data, skipping.');
            return Response.json({ message: 'No email found' });
        }

        console.log(`Checking pharmacy link for new user: ${userData.email}`);

        // Buscar leads convertidos para este email
        const allLeads = await base44.asServiceRole.entities.PharmacyLead.filter({ status: 'convertido' });
        const matchingLead = allLeads.find(l => l.email === userData.email && l.pharmacy_id);

        if (matchingLead) {
            const currentData = userData.data || {};
            await base44.asServiceRole.entities.User.update(userData.id, {
                data: { ...currentData, pharmacy_id: matchingLead.pharmacy_id }
            });
            console.log(`✅ Linked pharmacy ${matchingLead.pharmacy_id} to user ${userData.email}`);
        } else {
            console.log(`No convertido lead found for ${userData.email}, nothing to link.`);
        }

        return Response.json({ success: true });
    } catch (error) {
        console.error('Error in linkPharmacyToNewUser:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});