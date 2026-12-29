'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {readFile,review,run} = require('../src/inventoryImport');
const template = ext => readFile({originalname:'file.'+ext,buffer:fs.readFileSync('public/plantillas/FarmaGuinea.'+ext)});
const med = {id:'m1',nombre_comercial:'Ejemplo',concentracion:'5 mg',presentacion:'Caja'};
const row = ['Ejemplo 5 mg','Caja','Lab','4','2029-01-01','100,50',''];
test('Plantillas y datos pegados',async () => {
  const [head] = await template('xlsx');
  assert.deepEqual(await template('csv'),[head]);
  const rows = await readFile({originalname:'paste.csv',buffer:Buffer.from([head,row].map(r=>r.join('\t')).join('\n'))});
  const [r] = review(rows,'p',[med],[],[]);
  assert.equal(r.batch.price,'100.50');
  assert.equal(r.batch.quantity,4);
});
test('Fechas, cantidades y duplicados',async () => {
  const result = review([...await template('csv'),row,row,row.with(4,'2029-02-29'),row.with(3,'-1')],'p',[med],[],[]);
  assert.equal(result.filter(r=>r.error).length,3);
  assert.match(review([...await template('csv'),row],'p',[med],[],[{medication_id:'m1',lab:'LAB',expiry:row[4]}])[0].error,/duplicado/);
});
test('Ambigüedad, elección explícita y código vinculado',async () => {
  const catalog = [med,{...med,id:'m2'}];
  const rows = [...await template('csv'),row];
  assert.ok(review(rows,'p',catalog,[],[])[0].review);
  assert.equal(review(rows,'p',catalog,[],[],{2:'m2'})[0].batch.catalogId,'m2');
  assert.ok(review(rows,'p',catalog,[],[],{2:'otro'})[0].error);
  row[6]='4006381333931';
  assert.equal(review(rows,'p',catalog,[{ean13:row[6],medication_id:'m2'}],[])[0].batch.catalogId,'m2');
  row[6]='';
});
test('Vista previa sin escritura, inserción y reversión ante errores', async () => {
  const rows = [...await template('csv'),row];
  let inserts=0, rollback=false, fail=false;
  const conn = {beginTransaction(){},commit(){},release(){},rollback(){rollback=true;},
    async query(sql,args){
      if(sql.includes('FROM pharmacies')) return [[{license_doc:'doc'}]];
      if(sql.includes('FROM medications')) return [[med]];
      if(sql.startsWith('INSERT')) {
        assert.equal(args[0][0][1],'p');
        inserts++;
        if(fail) throw Error('SQL');
      }
      return [[]];
    }};
  const pool = {getConnection:()=>conn};
  await run(pool,'p',rows,null);
  assert.equal(inserts,0);
  assert.deepEqual(await run(pool,'p',rows,{2:'m1'}),{saved:1});
  assert.equal(inserts,1);
  fail=true;
  await assert.rejects(run(pool,'p',rows,{2:'m1'}),/SQL/);
  assert.ok(rollback);
});
