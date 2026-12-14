import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {passportRows,find,index,resolve,gap,percent,address,historyRows,related,matchingSelection} from '../web/model.mjs';

const json=name=>JSON.parse(readFileSync(new URL('../web/'+name+'.json', import.meta.url)));
const data=json('inventory'), {examples}=json('config');

test('the introductory example reconciles to the three rounded IRCC figures',()=>{
  const {item,service,row}=resolve(data,examples[0]);
  assert.equal(row.id,'STAN00005628');
  assert.equal(matchingSelection(service,'stan00005623').standard,'STAN00005623');
  assert.equal(row.count,490138);
  assert.equal(row.total,758062);
  assert.equal(percent(row.actual),'64.66%');
  assert.equal(gap(row),'25.34 percentage points below target');
  const results=['STAN00005620','STAN00005621','STAN00005628'].map(id=>Math.round(item.standards.find(r=>r.id===id).actual*100));
  assert.deepEqual(results,[81,70,65]);
  assert.ok(historyRows(service,row.id).length>=3);
});

test('arbitrary services, including those without standards, remain selectable',()=>{
  const seen=new Set(examples.map(x=>x.service));
  for (const x of examples)assert.ok(resolve(data,x));
  const other=data.find(s=>!seen.has(s.key) && Object.values(s.years).every(x=>!x.standards.length));
  assert.equal(resolve(data,{service:other.key}).row,undefined);
  assert.ok(find(index(data),other.key,'',true).some(x=>x.key===other.key));
  assert.ok(find(index(data),'delivrance de passeports','cic',true).some(x=>x.key==='cic.SRV03049'));
  assert.equal(resolve(data,{service:other.key,year:'__proto__'}),null);
  assert.equal(resolve(data,{service:other.key,standard:'bad-key'}),null);
});

test('preserve missing and anomalous values',()=>{
  assert.equal(percent(0),'0%');
  assert.equal(percent(null),'Missing');
  assert.equal(percent(1.05),'Check source');
  assert.equal(gap({target:.90,actual:null}),'No comparable percentage');
  assert.equal(gap({target:.9,actual:.9}),'Exactly on target');
  assert.equal(gap({target:.9,actual:.90001}),'Under 0.01 percentage points above target');
});
test('identifiers and tool links are stable',()=>{
  assert.equal(address('cic.1428','2025-2026','1714',true),'#service=cic.1428&year=2025-2026&standard=1714&lang=fr');
  assert.equal(related('cic.1423','1713')[1],'/processinghistory/?program=supervisa');
  assert.equal(related('cra-arc.1107')[1],'/benefitcalendar/canada-child-benefit-dates/');
});

test('domestic passport table preserves year-specific promises, missing rows and changed definitions',()=>{
  const {item}=resolve(data,examples[0]);
  assert.deepEqual(passportRows(item).map(x=>x.promise),['10 business days','20 business days','20 business days']);
  assert.equal(passportRows(item,true)[0].promise,'10 jours ouvrables');
  const partial={standards:[{id:'STAN00005621',text:['Revised wording – 7 to 14 days','']}]};
  const rows=passportRows(partial);
  assert.equal(rows[0].row,undefined);
  assert.equal(rows[1].promise,partial.standards[0].text[0]);
  assert.equal(rows[2].row,undefined);
});
