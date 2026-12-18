(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FarmaBarcode = factory();
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  class BarcodeError extends Error {
    constructor(code, message, cause) {
      super(message, cause ? { cause } : undefined);
      this.name = 'BarcodeError';
      this.code = code;
    }
  }

  function validGtin(value) {
    if (!/^(?:\d{13}|\d{14})$/.test(value)) return false;
    let sum = 0;
    for (let i = value.length - 2, position = 0; i >= 0; i--, position++) {
      sum += Number(value[i]) * (position % 2 === 0 ? 3 : 1);
    }
    return (10 - sum % 10) % 10 === Number(value[value.length - 1]);
  }

  function expiryFromGs1(value, referenceYear = new Date().getUTCFullYear()) {
    if (!/^\d{6}$/.test(value)) throw new BarcodeError('INVALID_GS1', 'La caducidad GS1 no es válida.');
    const yy = Number(value.slice(0, 2));
    const start = referenceYear - 49;
    const year = start + ((yy - start % 100 + 100) % 100);
    const month = Number(value.slice(2, 4));
    let day = Number(value.slice(4, 6));
    if (month < 1 || month > 12) throw new BarcodeError('INVALID_GS1', 'La caducidad GS1 no es válida.');
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    if (day === 0) day = lastDay;
    if (day > lastDay) throw new BarcodeError('INVALID_GS1', 'La caducidad GS1 no es válida.');
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  function parseScannedCode(rawScannedCode) {
    if (typeof rawScannedCode !== 'string' || rawScannedCode.length > 200) {
      throw new BarcodeError('INVALID_BARCODE', 'Introduce un código válido.');
    }
    const code = rawScannedCode.trim().replace(/^\]d2/i, '');
    let gtin = code;
    let expiryDate = null;
    let batchNumber = null;
    if (/^01\d{14}/.test(code) && code.length >= 16) {
      gtin = code.slice(2, 16);
      let remaining = code.slice(16);
      const seen = new Set();
      while (remaining) {
        if (remaining[0] === '\x1d') { remaining = remaining.slice(1); continue; }
        const ai = remaining.slice(0, 2);
        if (seen.has(ai)) throw new BarcodeError('INVALID_GS1', `Identificador GS1 repetido: ${ai}.`);
        seen.add(ai);
        if (['11', '13', '15', '16', '17'].includes(ai)) {
          const value = remaining.slice(2, 8);
          if (!/^\d{6}$/.test(value)) throw new BarcodeError('INVALID_GS1', 'Fecha GS1 incompleta.');
          if (ai === '17') expiryDate = expiryFromGs1(value);
          remaining = remaining.slice(8);
        } else if (ai === '10' || ai === '21') {
          const separator = remaining.indexOf('\x1d', 2);
          const value = remaining.slice(2, separator < 0 ? undefined : separator);
          if (!/^[\x21-\x7e]{1,20}$/.test(value)) throw new BarcodeError('INVALID_GS1', 'Lote o número de serie GS1 no válido.');
          if (ai === '10') batchNumber = value;
          remaining = separator < 0 ? '' : remaining.slice(separator + 1);
        } else {
          throw new BarcodeError('UNSUPPORTED_GS1', `Identificador GS1 no compatible: ${ai}.`);
        }
      }
    }
    if (!validGtin(gtin)) throw new BarcodeError('INVALID_BARCODE', 'El código o su dígito de control no son válidos.');
    return { ean13: gtin.length === 14 && gtin.startsWith('0') ? gtin.slice(1) : gtin, expiryDate, batchNumber };
  }

  return { BarcodeError, parseScannedCode };
});
