'use strict';

// Envía un correo de prueba para verificar la configuración SMTP del .env.
//   node scripts/test-mail.js destinatario@ejemplo.com
// Si no se indica destinatario, usa ADMIN_EMAIL.

require('dotenv').config();
const mail = require('../src/mail');

(async () => {
  const to = process.argv[2] || process.env.ADMIN_EMAIL;
  console.log('SMTP configurado:', mail.configured(), '| host:', process.env.SMTP_HOST, '| puerto:', process.env.SMTP_PORT);
  if (!to) { console.error('No hay destinatario (pásalo como argumento o define ADMIN_EMAIL).'); process.exit(1); }
  const ok = await mail.sendMail({
    to,
    subject: 'Prueba de correo · FarmaGuinea',
    html: '<p>Si lees esto, el envío de correos funciona correctamente. ✅</p>',
  });
  console.log(ok ? `✅ Enviado a ${to}` : '❌ No se pudo enviar (revisa el mensaje de error de arriba)');
  process.exit(ok ? 0 : 1);
})();
