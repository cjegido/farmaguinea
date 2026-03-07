import { Resend } from 'npm:resend@4.0.0';

const resend = new Resend(Deno.env.get('RESEND_API'));

Deno.serve(async (req) => {
    try {
        const { leadData } = await req.json();

        await resend.emails.send({
            from: 'Farmaguinea <no-reply@farmaguinea.com>',
            to: 'shinafadambo@gmail.com',
            subject: '🆕 Nueva farmacia registrada en Farmaguinea',
            html: `
<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f9fafb;">
  <div style="background: linear-gradient(135deg, #059669, #2563eb); padding: 28px 24px; border-radius: 12px; text-align: center; margin-bottom: 24px;">
    <h1 style="color: white; margin: 0; font-size: 22px;">🆕 Nuevo Lead Registrado</h1>
    <p style="color: rgba(255,255,255,0.85); margin: 8px 0 0; font-size: 14px;">Panel de Administración · Farmaguinea</p>
  </div>

  <div style="background: white; border-radius: 10px; padding: 24px; box-shadow: 0 1px 4px rgba(0,0,0,0.07);">
    <h2 style="color: #1f2937; margin-top: 0; font-size: 18px;">Datos del contacto</h2>
    <table style="width: 100%; border-collapse: collapse;">
      <tr>
        <td style="padding: 10px 0; color: #6b7280; font-size: 14px; border-bottom: 1px solid #f3f4f6; width: 35%;">Nombre</td>
        <td style="padding: 10px 0; color: #111827; font-weight: 600; font-size: 14px; border-bottom: 1px solid #f3f4f6;">${leadData.full_name}</td>
      </tr>
      <tr>
        <td style="padding: 10px 0; color: #6b7280; font-size: 14px; border-bottom: 1px solid #f3f4f6;">Farmacia</td>
        <td style="padding: 10px 0; color: #111827; font-weight: 600; font-size: 14px; border-bottom: 1px solid #f3f4f6;">${leadData.pharmacy_name}</td>
      </tr>
      <tr>
        <td style="padding: 10px 0; color: #6b7280; font-size: 14px; border-bottom: 1px solid #f3f4f6;">Email</td>
        <td style="padding: 10px 0; color: #2563eb; font-size: 14px; border-bottom: 1px solid #f3f4f6;"><a href="mailto:${leadData.email}" style="color: #2563eb;">${leadData.email}</a></td>
      </tr>
      <tr>
        <td style="padding: 10px 0; color: #6b7280; font-size: 14px;">Teléfono</td>
        <td style="padding: 10px 0; color: #111827; font-size: 14px;">${leadData.phone || '—'}</td>
      </tr>
    </table>
  </div>

  <div style="margin-top: 20px; text-align: center;">
    <p style="color: #6b7280; font-size: 13px;">Accede al panel para gestionar este lead y activar la farmacia cuando estés listo.</p>
  </div>

  <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e5e7eb; text-align: center;">
    <p style="color: #9ca3af; font-size: 12px; margin: 0;">Farmaguinea · info@farmaguinea.com</p>
  </div>
</body>
</html>
            `.trim()
        });

        return Response.json({ success: true });
    } catch (error) {
        console.error('Error sending notification:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});