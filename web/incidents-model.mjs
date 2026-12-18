// Source fiscal years start in April. Never infer incident denominators from rounded rates.
export const titles = {
  ssc:'SSC resolution · 4 hours',
  email:'Legacy email · incidents',
  centres:'Data centre incidents',
  internet:'Internet restoration · 4 hours',
  restoration:'Data centres · 12 hours'
}
const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December']
export function dateLabel(key){
  return monthNames[Number(key.slice(5))-1]+' '+key.slice(0,4)
}
export function fiscalLabel(key){
  const first = Number(key.slice(0,4))-Number(key.slice(5)<'04')
  return first+'–'+String(first+1).slice(2)
}
export function previous(key){
  return String(Number(key.slice(0,4))-1)+key.slice(4)
}
export function span(key,period){
  const start = fiscalLabel(key).slice(0,4)
  return period === 'monthly' || key.endsWith('-04') ? dateLabel(key) : 'Apr '+start+' – '+dateLabel(key)
}
export function parseView(data,hash){
  const params = new URLSearchParams(hash.replace(/^#/,''))
  const requested = params.get('metric') || 'ssc'
  const metric = Object.hasOwn(data.metrics,requested) ? requested : 'ssc'
  const rows = data.metrics[metric].rows
  const last = Object.keys(rows).sort().at(-1)
  const month = Object.hasOwn(rows,params.get('month')) ? params.get('month') : last
  const period = params.get('period')==='cumulative'?'cumulative':'monthly'
  const invalid = metric!==requested || (params.has('month') && month!==params.get('month')) ||
    (params.has('period') && period!==params.get('period'))
  return {metric,month,period,invalid}
}
export function fragment({metric,month,period}){
  return '#'+new URLSearchParams({metric,month,period})
}
export function describe(metric,row,period){
  if(!row) return {state:'gap',short:'—',text:'No row'}
  const state = row[period+'State']
  if(state==='none') return {state,short:'N',text:'Text only'}
  if(state==='unit') return {state,short:'?',text:'Unit conflict'}
  const n = row[period]
  const rate = metric.unit==='percent'
  const text = rate ? n+'%' : String(n)
  const conflict = period==='cumulative' && Boolean(row.conflict)
  const tone = rate ? (n>=metric.threshold?'reached':'lower') : (n===0?'zero':'positive')
  return {state:tone,short:text+(conflict?'!':''),text,n,conflict}
}
function pointText(delta){
  const n = Number(Math.abs(delta).toFixed(2))
  return n+' percentage point'+(n===1?'':'s')
}
export function compare(data,{metric:key,month,period}){
  const metric = data.metrics[key]
  const row = metric.rows[month]
  const now = describe(metric,row,period)
  const before = describe(metric,metric.rows[previous(month)],period)
  const rate = metric.unit==='percent'
  const difference = now.n-before.n
  const comparison = !Number.isFinite(difference) ? 'No numeric comparison for this period.' :
    difference===0 ? 'Unchanged from the same period one year earlier.' :
    (rate?pointText(difference):Math.abs(difference)+(Math.abs(difference)===1?' incident':' incidents'))+
    (difference<0?' lower':' higher')+' than the same period one year earlier.'
  const target = rate ? metric.threshold+'%' : 'Under '+metric.threshold
  const gap = now.n-metric.threshold
  const reference = rate && Number.isFinite(gap) ?
    gap===0 ? 'Matches the CSV reference.' : pointText(gap)+(gap>0?' above':' below')+' the CSV reference.' : ''
  return {metric,row,now,before,comparison,target,reference}
}
export function caution(metric,row,period){
  const messages=[]
  if (row[period+'State']==='none') messages.push('The source uses the text “'+row[period==='monthly'?'rawMonthly':'rawCumulative'].trim()+'”. No numeric result is inferred.')
  if (row.cumulativeState==='unit') messages.push('The cumulative count is printed as “'+row.rawCumulative+'”. The unit conflicts with the indicator, so we leave it unconverted.')
  if (row.conflict) messages.push('Count conflict. SSC reports '+row.cumulative+' year to date. The monthly entries from April add to '+row.sumOfMonths+'. Both figures are preserved.')
  if (metric.unit==='count' && row.cumulativeState==='number' && row.sumOfMonths===undefined) messages.push('At least one month lacks a numeric count. We cannot verify this cumulative total.')
  return messages.join(' ')
}
export function calendarYears(data,key,period){
  const years = new Map()
  for(const month of data.months){
    const year=fiscalLabel(month)
    if(!years.has(year)) years.set(year,[])
    years.get(year).push({month,...describe(data.metrics[key],data.metrics[key].rows[month],period)})
  }
  return [...years.entries()].reverse()
}
