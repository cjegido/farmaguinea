import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // Verificar autenticación y que sea admin
        const user = await base44.auth.me();
        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { leadId } = await req.json();

        if (!leadId) {
            return Response.json({ error: 'leadId is required' }, { status: 400 });
        }

        // Obtener el lead usando service role para asegurar acceso
        const leads = await base44.asServiceRole.entities.PharmacyLead.filter({ id: leadId });
        const lead = leads[0];

        if (!lead) {
            return Response.json({ error: 'Lead not found' }, { status: 404 });
        }

        // 1. Crear la farmacia
        const newPharmacy = await base44.asServiceRole.entities.Pharmacy.create({
            name: lead.pharmacy_name,
            address: "",
            city: "",
            phone: lead.phone || "",
            email: lead.email,
            verified: false
        });

        // 2. Buscar si existe un usuario con ese email
        let userFound = false;
        let needsInvitation = false;
        
        try {
            const users = await base44.asServiceRole.entities.User.list();
            const existingUser = users.find(u => u.email === lead.email);
            
            if (existingUser) {
                // Vincular la farmacia al usuario (actualizar datos adicionales)
                const currentData = existingUser.data || {};
                await base44.asServiceRole.entities.User.update(existingUser.id, { 
                    data: { ...currentData, pharmacy_id: newPharmacy.id }
                });
                userFound = true;
            } else {
                needsInvitation = true;
            }
        } catch (userError) {
            console.log("Error buscando/vinculando usuario:", userError);
            needsInvitation = true;
        }

        // 3. Marcar el lead como convertido
        await base44.asServiceRole.entities.PharmacyLead.update(lead.id, { 
            status: 'convertido' 
        });

        // 4. Enviar correo de bienvenida al propietario de la farmacia
        const onboardingUrl = `https://www.farmaguinea.com/MiFarmacia`;
        const welcomeMessage = needsInvitation
            ? `¡Hola ${lead.full_name}!

¡Enhorabuena! Tu farmacia "${lead.pharmacy_name}" ya forma parte de Farmaguinea 🎉

En los próximos minutos recibirás un correo electrónico aparte de Farmaguinea con un enlace para crear tu cuenta de acceso y establecer tu contraseña.

Una vez que configures tu acceso, podrás entrar aquí:
👉 ${onboardingUrl}

Ahí podrás actualizar productos, horarios, imágenes y toda la información que verán los usuarios.

¡Bienvenido!
Equipo Farmaguinea`
            : `¡Hola ${lead.full_name}!

¡Enhorabuena! Tu farmacia "${lead.pharmacy_name}" ya forma parte de Farmaguinea 🎉

Haz clic aquí para acceder a tu panel:
👉 ${onboardingUrl}

Ahora podrás actualizar productos, horarios, imágenes y toda la información que verán los usuarios.

¡Bienvenido!
Equipo Farmaguinea`;

        await base44.asServiceRole.integrations.Core.SendEmail({
            to: lead.email,
            subject: "🎉 ¡Bienvenido a Farmaguinea! Tu farmacia ha sido activada",
            body: welcomeMessage.trim()
        });

        // 5. Si el usuario no existe, notificar al administrador
        if (needsInvitation) {
            await base44.asServiceRole.integrations.Core.SendEmail({
                to: "shinafadambo@gmail.com",
                subject: "⚠️ Acción requerida: Invitar usuario a Farmaguinea",
                body: `
Hola,

Se ha activado una nueva farmacia pero el usuario aún no tiene cuenta en la plataforma.

📋 Datos:
- Nombre: ${lead.full_name}
- Farmacia: ${lead.pharmacy_name}
- Email: ${lead.email}
- Teléfono: ${lead.phone || "No proporcionado"}

⚡ ACCIÓN REQUERIDA:
Por favor, invita a este usuario desde el panel de administración de Base44 para que pueda acceder a su farmacia.

Una vez que el usuario cree su cuenta, la farmacia quedará automáticamente vinculada.

Saludos,
Sistema Farmaguinea
                `.trim()
            });
        }

        return Response.json({ 
            success: true,
            userFound,
            needsInvitation,
            pharmacyId: newPharmacy.id,
            message: userFound 
                ? "Farmacia activada y vinculada correctamente"
                : "Farmacia activada. Se requiere invitar al usuario manualmente desde el panel de Base44."
        });

    } catch (error) {
        console.error("Error activating pharmacy:", error);
        return Response.json({ 
            error: error.message || "Error al activar la farmacia" 
        }, { status: 500 });
    }
});