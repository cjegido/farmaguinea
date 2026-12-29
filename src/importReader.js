'use strict';
const { parentPort, workerData } = require('node:worker_threads');
const { parse } = require('csv-parse/sync');
const { readSheet } = require('read-excel-file/node');

async function read(data, excel) {
  let rows;
  if (excel) rows = await readSheet(Buffer.from(data));
  else {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(data);
    const header = text.split(/\r?\n/, 1)[0];
    const delimiter = header.includes('\t') ? '\t' : header.includes(';') ? ';' : ',';
    rows = parse(text, { delimiter, relax_column_count: true, max_record_size: 4096, to: 5002 });
  }
  if (rows.length > 5001 || rows.some(r => r.length > 7)) throw Error();
  return rows.map(row => row.map(v => v instanceof Date ? v.toISOString().slice(0,10) : String(v ?? '').trim()));
}
if (parentPort && workerData?.inventoryFile) {
  read(workerData.inventoryFile, workerData.excel).then(rows => parentPort.postMessage(rows), () => parentPort.postMessage(null));
}
module.exports = read;
