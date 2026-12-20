'use strict';

const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

const GREEN = '#07865f';
const NAVY = '#0f1729';
const MUTED = '#64748b';

function collectPdf(doc) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });
}

async function createPharmacyBadgePdf(pharmacy) {
  const url = `https://farmaguinea.com/farmacias/${encodeURIComponent(String(pharmacy.id))}?badge=1`;
  const qr = await QRCode.toBuffer(url, {
    type: 'png',
    width: 1800,
    margin: 4,
    errorCorrectionLevel: 'H',
    color: { dark: NAVY, light: '#ffffff' },
  });

  const doc = new PDFDocument({
    size: 'A5',
    margin: 0,
    compress: true,
    info: {
      Title: `Distintivo Farmacia Verificada y Destacada · ${pharmacy.name}`,
      Author: 'FarmaGuinea',
      Subject: 'Distintivo QR de farmacia verificada',
    },
  });

  doc.rect(0, 0, 419.53, 595.28).fill('#ffffff');
  doc.roundedRect(12, 12, 395.53, 571.28, 18).lineWidth(2).stroke(GREEN);

  // FarmaGuinea brand mark, drawn as vector shapes for crisp print output.
  doc.roundedRect(45, 34, 38, 38, 10).fill(GREEN);
  doc.rect(61, 42, 6, 22).fill('#ffffff');
  doc.rect(53, 50, 22, 6).fill('#ffffff');
  doc.font('Helvetica-Bold').fontSize(22).fillColor(NAVY).text('Farma', 94, 41, { continued: true });
  doc.fillColor(GREEN).text('Guinea');

  doc.font('Helvetica-Bold').fontSize(15).fillColor(GREEN)
    .text('FARMACIA VERIFICADA', 30, 95, { align: 'center', characterSpacing: 1.1 });
  doc.font('Helvetica-Bold').fontSize(9).fillColor(MUTED)
    .text('PERFIL DESTACADO EN FARMAGUINEA', 30, 115, { align: 'center', characterSpacing: 0.7 });
  doc.moveTo(55, 135).lineTo(364.5, 135).lineWidth(1).stroke('#d9eee6');

  doc.font('Helvetica-Bold').fontSize(18).fillColor(NAVY)
    .text(String(pharmacy.name || 'Farmacia').trim(), 34, 151, {
      width: 351.53,
      align: 'center',
      lineBreak: true,
      height: 46,
      ellipsis: true,
    });
  if (pharmacy.city) {
      doc.font('Helvetica').fontSize(11).fillColor(MUTED)
      .text(String(pharmacy.city).trim(), 34, 198, { width: 351.53, align: 'center', ellipsis: true });
  }

  const qrSize = 292;
  const qrX = (419.53 - qrSize) / 2;
  const qrY = 214;
  doc.roundedRect(qrX - 9, qrY - 9, qrSize + 18, qrSize + 18, 12)
    .lineWidth(1).stroke('#d9eee6');
  doc.image(qr, qrX, qrY, { width: qrSize, height: qrSize });

  doc.font('Helvetica-Bold').fontSize(12).fillColor(NAVY)
    .text('Escanea para consultar la ficha oficial', 30, 528, { width: 359.53, align: 'center' });
  doc.font('Helvetica').fontSize(8.5).fillColor(MUTED)
    .text('La disponibilidad y los precios pueden cambiar. Confírmalos directamente con la farmacia.', 42, 550, {
      width: 335.53,
      align: 'center',
      lineGap: 2,
    });

  return collectPdf(doc);
}

module.exports = { createPharmacyBadgePdf };
