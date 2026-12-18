import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {titles,parseView,fragment,fiscalLabel,previous,calendarYears,compare,caution} from '../web/incidents-model.mjs'

// Exercise the same offline normalizer used to build the public release.
const data = JSON.parse(execFileSync('python3',['-c',`import json
from scripts.ssc import normalized
print(json.dumps(normalized(open("web/editions/ssc-2026-10.csv","rb").read())))`],{cwd:fileURLToPath(new URL('../',import.meta.url))}))

test('month and cumulative figures use the publisher columns and percentage point differences',()=>{
  const s=parseView(data,'')
  assert.equal(s.metric,'ssc')
  assert.equal(s.month,'2026-10')
  const result=compare(data,s)
  assert.equal(result.now.n,44.44)
  assert.equal(result.before.n,81.82)
  assert.equal(result.target,'60%')
  assert.match(result.reference,/15.56 percentage points below/)
  assert.match(result.comparison,/37.38 percentage points lower/)
  const ytd=compare(data,{...s,period:'cumulative'})
  assert.equal(ytd.now.n,53.19)
  assert.equal(ytd.before.n,56.72)
  assert.match(ytd.comparison,/3.53 percentage points lower/)
})
test('coverage gaps, zeros, absent numeric results and conflicting units stay distinct',()=>{
  const pick=hash=>compare(data,parseView(data,hash))
  assert.equal(pick('#metric=internet&month=2019-08').now.n,0)
  assert.equal(pick('#metric=internet&month=2019-04').now.n,undefined)
  assert.equal(pick('#metric=internet&month=2019-04').now.state,'none')
  assert.equal(pick('#metric=restoration&month=2022-04').before.state,'gap')
  assert.equal(pick('#metric=email&month=2022-04&period=cumulative').now.state,'unit')
  const centres=pick('#metric=centres&month=2026-10&period=cumulative')
  assert.equal(centres.now.short,'1!')
  assert.match(caution(centres.metric,centres.row,'cumulative'),/add to 0/)
  assert.equal(centres.reference,'')
  assert.equal(pick('#metric=centres&month=2026-10').now.n,0)
})
test('all 696 indicator, month and column combinations round-trip and align with the calendar',()=>{
  let checked=0
  for(const metric of Object.keys(titles)) for (const period of ['monthly','cumulative']){
    const grid=calendarYears(data,metric,period)
    assert.equal(grid.length,8)
    assert.equal(grid[0][1].length,7)
    const items=grid.flatMap(([_,cells])=>cells)
    assert.equal(items.length,91)
    for(const [month,r] of Object.entries(data.metrics[metric].rows)){
      checked++
      const s={metric,month,period}
      assert.deepEqual(parseView(data,fragment(s)),{...s,invalid:false})
      assert.equal(items.find(c=>c.month===month).n,r[period]??undefined)
      assert.equal(compare(data,s).now.n,r[period]??undefined)
      assert.equal(compare(data,s).before.n,data.metrics[metric].rows[previous(month)]?.[period]??undefined)
    }
  }
  assert.equal(checked,696)
  assert.equal(fiscalLabel('2023-03'),'2022–23')
  assert.equal(fiscalLabel('2023-04'),'2023–24')
})
test('unavailable dates and unrecognised views give an explicit fallback',()=>{
  for (const hash of ['#metric=__proto__','#metric=constructor','#metric=restoration&month=2021-01',
                       '#month=2019-03','#period=total']) assert.equal(parseView(data,hash).invalid,true)
  assert.equal(parseView(data,'#metric=internet&month=2026-03').month,'2024-05')
})
