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

// Guarda el propietario de una farmacia y, opcionalmente, la cuenta que la gestionara.
// - owner_name: nombre del propietario (el del formulario de registro). Obligatorio.
// - email: cuenta de acceso. Deja una solicitud "convertida" con ese correo y, al iniciar
//   sesion y entrar en "Mi farmacia", linkMyPharmacy vincula la cuenta con la farmacia.
// - move: si el correo ya gestiona otra farmacia, la pasa a esta.
// Solo administradores.
export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Solo administradores' }, { status: 403 });

    const { pharmacy_id, owner_name, email, send_email = true, move = false } = await req.json();
    const ownerName = String(owner_name || '').trim();
    const finalEmail = String(email || '').trim().toLowerCase();
    if (!pharmacy_id) return Response.json({ error: 'Falta la farmacia' }, { status: 400 });
    if (!ownerName) return Response.json({ error: 'Falta el nombre del propietario' }, { status: 400 });
    if (finalEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(finalEmail)) {
      return Response.json({ error: 'El correo no es válido' }, { status: 400 });
    }

    const db = base44.asServiceRole.entities;
    const pharmacy = await db.Pharmacy.get(pharmacy_id);
    if (!pharmacy) return Response.json({ error: 'Farmacia no encontrada' }, { status: 404 });

    // Solo el nombre: no se toca el acceso
    if (!finalEmail) {
      await db.Pharmacy.update(pharmacy_id, { owner_name: ownerName });
      return Response.json({ success: true, pharmacy_id, owner_name: ownerName, linked_email: null });
    }

    const leads = await db.PharmacyLead.filter({ email: finalEmail, status: 'convertido' });
    const own = leads.find((l: any) => l.pharmacy_id === pharmacy_id);
    const other = leads.find((l: any) => l.pharmacy_id && l.pharmacy_id !== pharmacy_id);

    if (other && !move) {
      const otherPharmacy = await db.Pharmacy.get(other.pharmacy_id).catch(() => null);
      return Response.json({
        error: `Ese correo ya gestiona ${otherPharmacy?.name || 'otra farmacia'}.`,
        conflict: true,
        conflict_pharmacy_name: otherPharmacy?.name || null,
      }, { status: 409 });
    }

    if (other && move) {
      // Pasa la cuenta a esta farmacia: se reutiliza la solicitud y se actualiza el usuario si ya existe
      await db.PharmacyLead.update(other.id, {
        pharmacy_id,
        pharmacy_name: pharmacy.name,
        full_name: ownerName,
        city: pharmacy.city || '',
        phone: pharmacy.phone || '',
      });
      try {
        const users = await db.User.filter({ email: finalEmail });
        for (const u of users) await db.User.update(u.id, { pharmacy_id });
      } catch {
        // Si no se puede tocar el usuario, se vinculara al entrar en "Mi farmacia" tras volver a iniciar sesion
      }
    } else if (own) {
      await db.PharmacyLead.update(own.id, { full_name: ownerName });
    } else {
      await db.PharmacyLead.create({
        full_name: ownerName,
        email: finalEmail,
        pharmacy_name: pharmacy.name,
        city: pharmacy.city || '',
        phone: pharmacy.phone || '',
        status: 'convertido',
        pharmacy_id,
      });
    }

    await db.Pharmacy.update(pharmacy_id, { owner_name: ownerName, email: pharmacy.email || finalEmail });

    let emailSent = false;
    let emailError = null;
    if (send_email) {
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
            html: buildActivationEmail(pharmacy.name),
          }),
        });
        emailSent = resendRes.ok;
        if (!resendRes.ok) emailError = await resendRes.text();
      } catch (err) {
        emailError = (err as Error).message || String(err);
      }
    }

    return Response.json({ success: true, pharmacy_id, owner_name: ownerName, linked_email: finalEmail, moved: !!other, emailSent, emailError });
  } catch (error) {
    return Response.json({ error: (error as Error).message || 'Error interno' }, { status: 500 });
  }
}
