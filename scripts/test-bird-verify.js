'use strict';

require('dotenv').config();

async function main() {
  const apiKey = String(process.env.BIRD_API_KEY || '').trim();
  const recipient = String(process.env.BIRD_VERIFY_TEST_EMAIL || '').trim();
  const code = String(process.env.BIRD_VERIFY_CODE || '').trim();
  if (!apiKey) throw new Error('Define BIRD_API_KEY en las variables de entorno.');
  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    throw new Error('Define BIRD_VERIFY_TEST_EMAIL con una dirección de correo válida.');
  }

  const region = apiKey.match(/^bk_([a-z0-9]+)_/i);
  const baseUrl = String(process.env.BIRD_API_BASE_URL || (region && `https://${region[1]}.platform.bird.com`)).replace(/\/$/, '');
  if (!baseUrl) throw new Error('No se pudo determinar la región de Bird desde la clave.');

  const response = await fetch(`${baseUrl}/v1/verify/verifications${code ? '/check' : ''}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(code ? { to: { email: recipient }, code } : { to: { email: recipient } }),
    signal: AbortSignal.timeout(20000),
  });
  let result = {};
  try { result = await response.json(); } catch (error) {}
  if (!response.ok) {
    const detail = typeof result.message === 'string' ? result.message : `HTTP ${response.status}`;
    throw new Error(`Bird rechazó la verificación: ${detail}${result.request_id ? ` (solicitud ${result.request_id})` : ''}`);
  }
  if (code) {
    console.log(`Código ${result.success ? 'correcto' : 'no válido'}${result.reason ? ` · ${result.reason}` : ''}.`);
    return;
  }
  if (!result.id) throw new Error('Bird respondió sin un identificador de verificación.');
  console.log(`Verificación creada: ${result.id} · estado: ${result.status || 'desconocido'}`);
  console.log('Bird envía el código al correo. Ejecuta el mismo comando con BIRD_VERIFY_CODE para validarlo.');
}

main().catch((error) => {
  console.error(error.message || 'No se pudo iniciar la verificación de Bird.');
  process.exitCode = 1;
});
