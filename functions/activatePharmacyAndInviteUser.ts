import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';
import { Resend } from 'npm:resend@4.0.0';

const resend = new Resend(Deno.env.get('RESEND_API'));

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);

        const user = await base44.auth.me();
        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { leadId } = await req.json();
        if (!leadId) {
            return Response.json({ error: 'leadId is required' }, { status: 400 });
        }

        // Obtener el lead
        const leads = await base44.asServiceRole.entities.PharmacyLead.filter({ id: leadId });
        const lead = leads[0];
        if (!lead) {
            return Response.json({ error: 'Lead not found' }, { status: 404 });
        }

        if (lead.status === 'convertido' && lead.pharmacy_id) {
            return Response.json({ success: true, alreadyActivated: true, pharmacyId: lead.pharmacy_id });
        }

        // 1. Crear la farmacia
        const newPharmacy = await base44.asServiceRole.entities.Pharmacy.create({
            name: lead.pharmacy_name,
            address: '',
            city: '',
            phone: lead.phone || '',
            email: lead.email,
            verified: false
        });

        // 2. Verificar si el usuario ya existe y vincular directamente
        let userAlreadyExists = false;
        try {
            const users = await base44.asServiceRole.entities.User.list();
            const existingUser = users.find(u => u.email === lead.email);
            if (existingUser) {
                await base44.asServiceRole.entities.User.update(existingUser.id, {
                    pharmacy_id: newPharmacy.id
                });
                userAlreadyExists = true;
            }
        } catch (err) {
            console.log('Error buscando usuario existente:', err);
        }

        // 3. Actualizar el lead: convertido + guardar pharmacy_id
        await base44.asServiceRole.entities.PharmacyLead.update(lead.id, {
            status: 'convertido',
            pharmacy_id: newPharmacy.id
        });

        // 4. Invitar al usuario si no existe (para que pueda crear contraseña)
        if (!userAlreadyExists) {
            try {
                await base44.asServiceRole.users.inviteUser(lead.email, 'user');
            } catch (inviteErr) {
                console.log('Invite skipped (user may already exist):', inviteErr.message);
            }
        }

        // 5. Enviar email de bienvenida unificado via Resend
        const loginUrl = 'https://www.farmaguinea.com';
        const panelUrl = 'https://www.farmaguinea.com/MiFarmacia';

        const welcomeHtml = userAlreadyExists
            ? `<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f9fafb;">
  <div style="background: linear-gradient(135deg, #059669, #2563eb); padding: 28px 24px; border-radius: 12px; text-align: center; margin-bottom: 24px;">
    <div style="font-size: 48px; margin-bottom: 8px;">🎉</div>
    <h1 style="color: white; margin: 0; font-size: 24px;">¡Tu farmacia está activa!</h1>
    <p style="color: rgba(255,255,255,0.85); margin: 8px 0 0; font-size: 14px;">Bienvenido a Farmaguinea</p>
  </div>
  <div style="background: white; border-radius: 10px; padding: 24px; box-shadow: 0 1px 4px rgba(0,0,0,0.07); margin-bottom: 20px;">
    <h2 style="color: #1f2937; margin-top: 0;">Hola, ${lead.full_name} 👋</h2>
    <p style="color: #4b5563; line-height: 1.7;">
      <strong>${lead.pharmacy_name}</strong> ya forma parte de la red de farmacias de Farmaguinea. Los pacientes ya pueden encontrarte en la plataforma.
    </p>
    <div style="text-align: center; margin: 28px 0;">
      <a href="${panelUrl}" style="background: linear-gradient(135deg, #059669, #2563eb); color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 16px; display: inline-block;">
        Acceder a Mi Panel →
      </a>
    </div>
    <p style="color: #6b7280; font-size: 14px; line-height: 1.6;">
      Desde tu panel puedes gestionar tu stock de medicamentos, actualizar tus horarios, subir tu permiso sanitario y mucho más.
    </p>
  </div>
  <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e5e7eb; text-align: center;">
    <p style="color: #9ca3af; font-size: 12px; margin: 0;">Farmaguinea · info@farmaguinea.com · www.farmaguinea.com</p>
  </div>
</body>
</html>`
            : `<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f9fafb;">
  <div style="background: linear-gradient(135deg, #059669, #2563eb); padding: 28px 24px; border-radius: 12px; text-align: center; margin-bottom: 24px;">
    <div style="font-size: 48px; margin-bottom: 8px;">🎉</div>
    <h1 style="color: white; margin: 0; font-size: 24px;">¡Tu farmacia ha sido activada!</h1>
    <p style="color: rgba(255,255,255,0.85); margin: 8px 0 0; font-size: 14px;">Bienvenido a Farmaguinea</p>
  </div>

  <div style="background: white; border-radius: 10px; padding: 24px; box-shadow: 0 1px 4px rgba(0,0,0,0.07); margin-bottom: 16px;">
    <h2 style="color: #1f2937; margin-top: 0;">Hola, ${lead.full_name} 👋</h2>
    <p style="color: #4b5563; line-height: 1.7;">
      ¡Enhorabuena! <strong>${lead.pharmacy_name}</strong> ya forma parte de la red de farmacias de Farmaguinea. 
      Los pacientes ya pueden encontrarte en la plataforma.
    </p>
  </div>

  <div style="background: #eff6ff; border: 2px solid #3b82f6; border-radius: 10px; padding: 24px; margin-bottom: 16px;">
    <h3 style="color: #1e40af; margin-top: 0; font-size: 18px;">🔑 Activa tu cuenta ahora</h3>
    <p style="color: #1e40af; font-size: 14px; line-height: 1.7; margin-bottom: 20px;">
      Para acceder a tu panel de gestión, sigue estos pasos:
    </p>
    <ol style="color: #1d4ed8; font-size: 14px; line-height: 2; margin: 0 0 20px; padding-left: 20px;">
      <li>Haz clic en el botón de abajo para ir a Farmaguinea</li>
      <li>Pulsa <strong>"Iniciar sesión"</strong></li>
      <li>Introduce tu email: <strong>${lead.email}</strong></li>
      <li>Recibirás un enlace mágico en tu correo — haz clic en él</li>
      <li>¡Ya estarás dentro de tu panel!</li>
    </ol>
    <div style="text-align: center;">
      <a href="${loginUrl}" style="background: #2563eb; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 16px; display: inline-block;">
        Activar mi cuenta →
      </a>
    </div>
  </div>

  <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 20px; margin-bottom: 20px;">
    <h3 style="color: #166534; margin-top: 0; font-size: 15px;">Una vez dentro podrás:</h3>
    <ul style="color: #15803d; font-size: 14px; line-height: 1.8; margin: 0; padding-left: 20px;">
      <li>Gestionar tu stock de medicamentos y precios</li>
      <li>Actualizar tus horarios y estado (abierto/guardia)</li>
      <li>Subir tu permiso sanitario para verificación</li>
      <li>Compartir tu código QR con los pacientes</li>
    </ul>
  </div>

  <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e5e7eb; text-align: center;">
    <p style="color: #9ca3af; font-size: 12px; margin: 0;">Farmaguinea · info@farmaguinea.com · www.farmaguinea.com</p>
    <p style="color: #d1d5db; font-size: 11px; margin: 4px 0 0;">Si no solicitaste este registro, ignora este correo.</p>
  </div>
</body>
</html>`;

        await resend.emails.send({
            from: 'Farmaguinea <no-reply@bayamselam.net>',
            to: lead.email,
            subject: '🎉 ¡Tu farmacia ha sido activada en Farmaguinea! Activa tu cuenta',
            html: welcomeHtml
        });

        return Response.json({
            success: true,
            userAlreadyExists,
            pharmacyId: newPharmacy.id
        });

    } catch (error) {
        console.error('Error activating pharmacy:', error);
        return Response.json({ error: error.message || 'Error al activar la farmacia' }, { status: 500 });
    }
});