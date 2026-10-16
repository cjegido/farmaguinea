import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

const APP_URL = 'https://farmaguinea.com';
const RESEND_FROM = 'Farmaguinea <no-reply@inntech.gq>';
const ACTIVATION_SUBJECT = 'Su cuenta se ha activado correctamente en Farmaguinea';

function buildActivationEmail(pharmacyName: string): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${ACTIVATION_SUBJECT}</title>
</head>
<body style="margin:0;padding:0;background-color:#090e1a;font-family:'Inter',Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#090e1a;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background-color:#090e1a;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background-color:#8fa2bc;padding:24px 32px;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;">
                <tr>
                  <td style="vertical-align:middle;">
                    <img src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/44be66915_1000015088.png" alt="Farmaguinea" width="40" height="40" style="display:inline-block;vertical-align:middle;border-radius:8px;" />
                    <span style="vertical-align:middle;margin-left:12px;font-size:20px;font-weight:800;color:#000000;letter-spacing:-0.02em;">FARMAGUINEA</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:40px 32px 24px 32px;">
              <h1 style="margin:0 0 16px 0;font-size:24px;font-weight:800;color:#f8fafc;letter-spacing:-0.02em;line-height:1.3;">
                Tu cuenta se ha activado correctamente
              </h1>
              <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#f8fafc;">
                Tu solicitud para <strong style="color:#f8fafc;">${pharmacyName}</strong> ha sido aprobada. Ya puedes empezar a configurar el perfil de tu farmacia, gestionar tu inventario de medicamentos y ofrecer tus servicios a los ciudadanos de Guinea Ecuatorial.
              </p>
              <p style="margin:0 0 28px 0;font-size:15px;line-height:1.6;color:#8fa2bc;">
                Pulsa el boton para crear tu cuenta y acceder al panel de tu farmacia.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px 36px 32px;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;">
                <tr>
                  <td align="center">
                    <a href="${APP_URL}/mi-farmacia" target="_blank" style="display:inline-block;background-color:#8fa2bc;color:#000000;font-size:15px;font-weight:700;text-decoration:none;padding:14px 32px;border-radius:12px;font-family:'Inter',Arial,Helvetica,sans-serif;">
                      Crear mi cuenta y empezar
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px 32px 32px;border-top:1px solid #e5e7eb;">
              <p style="margin:20px 0 8px 0;font-size:13px;line-height:1.5;color:#8fa2bc;">
                Si no esperabas este correo, puedes ignorarlo.
              </p>
              <p style="margin:0;font-size:13px;line-height:1.5;color:#8fa2bc;">
                El equipo de Farmaguinea<br />
                <a href="${APP_URL}" style="color:#8fa2bc;text-decoration:underline;">farmaguinea.com</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Solo administradores pueden gestionar solicitudes' }, { status: 403 });

    const body = await req.json();
    const { lead_id, action, email } = body;

    if (!lead_id) return Response.json({ error: 'Falta el ID de la solicitud' }, { status: 400 });
    if (!action || !['approve', 'reject'].includes(action)) {
      return Response.json({ error: 'Acción no valida' }, { status: 400 });
    }

    const lead = await base44.asServiceRole.entities.PharmacyLead.get(lead_id);
    if (!lead) return Response.json({ error: 'Solicitud no encontrada' }, { status: 404 });

    // RECHAZAR
    if (action === 'reject') {
      await base44.asServiceRole.entities.PharmacyLead.update(lead_id, { status: 'rechazado' });
      return Response.json({ success: true, status: 'rechazado' });
    }

    // APROBAR — idempotencia: si ya fue convertida, no duplicar
    if (lead.status === 'convertido' && lead.pharmacy_id) {
      return Response.json({ success: true, already_converted: true, pharmacy_id: lead.pharmacy_id });
    }

    // Validar email (obligatorio para aprobar)
    const finalEmail = (email || lead.email || '').trim().toLowerCase();
    if (!finalEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(finalEmail)) {
      return Response.json({ error: 'Se requiere un email valido para aprobar la solicitud' }, { status: 400 });
    }

    // Crear el perfil publico de la farmacia
    const pharmacy = await base44.asServiceRole.entities.Pharmacy.create({
      name: lead.pharmacy_name,
      owner_name: lead.full_name || '',
      address: lead.city || 'Direccion por completar',
      city: lead.city,
      phone: lead.phone,
      email: finalEmail,
      health_permit_url: lead.health_permit_url || '',
      verified: false,
    });

    // Enviar correo de activacion via Resend (asunto y diseno personalizados)
    let emailSent = false;
    let emailError = null;
    try {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.RESEND_API}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: RESEND_FROM,
          to: finalEmail,
          subject: ACTIVATION_SUBJECT,
          html: buildActivationEmail(lead.pharmacy_name),
        }),
      });
      emailSent = resendRes.ok;
      if (!resendRes.ok) {
        emailError = await resendRes.text();
      }
    } catch (err) {
      emailError = err.message || String(err);
    }

    // Marcar la solicitud como convertida con el ID de la farmacia creada
    await base44.asServiceRole.entities.PharmacyLead.update(lead_id, {
      status: 'convertido',
      pharmacy_id: pharmacy.id,
      email: finalEmail,
    });

    return Response.json({
      success: true,
      pharmacy_id: pharmacy.id,
      emailSent,
      emailError,
    });
  } catch (error) {
    return Response.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}