import {titles,dateLabel,previous,span,parseView,fragment,compare,caution,calendarYears} from './incidents-model.mjs'

const get = id=>document.getElementById(id)
const el = (tag,text,cls)=>{
  const node=document.createElement(tag)
  if(text!==undefined) node.textContent=text
  if(cls) node.className=cls
  return node
}
const periods = ['Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar']

function tile(label,value,caption){
  const box=el('div')
  box.append(el('span',label),el('strong',value),el('small',caption))
  return box
}
function sourceDetails(metric,row){
  get('row-title').textContent='English CSV · Row '+row.row
  get('metric-label').textContent=metric.metric
  get('inspect').textContent='Inspect row '+row.row
  get('original').replaceChildren()
  for(const [label,value] of [
    ['Fiscal year',row.fiscalYear],['Fiscal period',row.fiscalPeriod],['Month',row.monthLabel],['Date',row.date],
    ['Monthly Value',row.rawMonthly],['Cumulative YTD',row.rawCumulative],['Target',metric.targetText]
  ]){
    const group=el('div')
    group.append(el('dt',label),el('dd',value))
    get('original').append(group)
  }
}
function renderCalendar(data,view,metric){
  const rate=metric.unit==='percent'
  const matrix=get('calendar')
  matrix.replaceChildren()
  const legend=get('legend')
  const states=rate ?
    [['reached',metric.threshold+'% or higher'],['lower','Below '+metric.threshold+'%']] :
    [['positive','Incidents reported'],['zero','Reported zero']]
  states.push(['none','N · Text only'],['gap','— · No row'])
  if(!rate && view.period==='cumulative') states.push(['unit','? · Unit conflict'],['warn','! · Totals disagree'])
  legend.replaceChildren(...states.map(([cls,text])=>el('span',text,cls)))
  const years=calendarYears(data,view.metric,view.period)
  const head=el('div',undefined,'cal-row months')
  head.append(el('span','Fiscal year'),...periods.map(m=>el('span',m)))
  head.setAttribute('aria-hidden','true')
  matrix.append(head)
  for(const [year,months] of years){
    const group=el('div',undefined,'cal-row')
    group.setAttribute('role','group')
    group.setAttribute('aria-label','Fiscal year '+year)
    group.append(el('b',year))
    for(const [i,item] of months.entries()){
      const absent=item.state==='gap'
      const mark=el(absent?'span':'a',undefined,'mark '+item.state)
      const name=span(item.month,view.period)+' · '+item.text+(item.conflict?' · Totals disagree':'')
      mark.setAttribute('aria-label',name)
      mark.title=name
      mark.append(el('small',periods[i]),el('span',item.short))
      if(!absent){
        mark.href=fragment({...view,month:item.month})
        mark.dataset.month=item.month
        if(item.month===view.month) mark.setAttribute('aria-current','true')
      } else mark.setAttribute('role','img')
      group.append(mark)
    }
    matrix.append(group)
  }
}
function draw(data,view){
  const {metric,row,now,before,comparison,target,reference}=compare(data,view)
  const rate=metric.unit==='percent'
  const monthly=view.period==='monthly'
  const keys=Object.keys(metric.rows).sort()
  get('alert').hidden=!view.invalid
  get('alert').textContent=view.invalid?'The link requested a missing month or indicator. Check the selection shown below.':''
  get('metric').value=view.metric
  get('month').replaceChildren(...keys.slice().reverse().map(key=>new Option(dateLabel(key),key)))
  get('month').value=view.month
  get('period').value=view.period
  get('scope').textContent={
    ssc:'Share of critical incidents under SSC control resolved within four hours. These figures cannot measure website uptime.',
    internet:'Share restored within four hours. The last reporting row for enterprise internet is May 2024.',
    restoration:'Share restored within 12 hours. This series has rows only in 2019–20 and April 2022.',
    email:'Critical incidents affecting legacy email systems. The limit applies to a full fiscal year.',
    centres:'Critical incidents affecting legacy data centre facilities. The limit applies to a full fiscal year.'
  }[view.metric]
  get('reading').textContent=span(view.month,view.period)
  const units=rate?'within '+metric.hours+' hours':'critical incidents'
  get('tiles').replaceChildren(
    tile(monthly?'Monthly result':'Fiscal year to date',now.text,
      now.n===undefined?'See source note below':units),
    tile(rate?'CSV reference':'Annual limit',target,rate?units:'incidents per year'),
    tile('One year earlier',before.text,span(previous(view.month),view.period))
  )
  get('contrast').textContent=[reference,comparison].filter(Boolean).join(' ')
  get('check').textContent=caution(metric,row,view.period)
  if(before.conflict) get('check').textContent+=' The earlier cumulative figure differs from its monthly sum. Select that year to inspect the source.'
  const annual = data.annualComparison.fiscalYearPercent[row.fiscalYear]
  if (view.metric==='ssc' && !monthly && view.month.endsWith('-03') && annual!==undefined && annual!==row.cumulative){
    const link=el('a','Table 4 of SSC’s annual report')
    link.href=data.annualComparison.url
    get('check').append('The CSV and annual report differ. ',link,' gives '+annual+'% for this fiscal year. The calendar retains the CSV value.')
  }
  get('check').hidden=!get('check').textContent
  get('permalink').href=fragment(view)
  get('calendar-heading').textContent=titles[view.metric]+' · '+(monthly?'monthly':'fiscal year to date')
  const numeric=keys.filter(m=>metric.rows[m][view.period+'State']==='number').length
  get('coverage').textContent=keys.length+' of '+data.months.length+' months have a row. '+numeric+' have numeric '+(monthly?'monthly':'cumulative')+' values. Select a cell to view its source.'
  sourceDetails(metric,row)
  renderCalendar(data,view,metric)
}

function start(data){
  let state
  for(const key of Object.keys(data.metrics)) get('metric').add(new Option(titles[key],key))
  function load(scroll=false){
    const view=parseView(data,location.hash)
    state=view
    draw(data,view)
    if(scroll){
      get('reading').focus({preventScroll:true})
      get('result-panel').scrollIntoView()
    }
  }
  get('reading').tabIndex=-1
  for(const id of ['metric','month','period']){
    get(id).onchange=()=>{
      const metric=get('metric').value
      const rows=data.metrics[metric].rows
      const month=Object.hasOwn(rows,get('month').value)?get('month').value:Object.keys(rows).sort().at(-1)
      const hash=fragment({metric,month,period:get('period').value})
      history.pushState(null,'',hash)
      load()
    }
  }
  for (const [id,destination] of [['inspect','row-title'],['source-link','source-title']]){
    get(id).onclick = event=>{
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
      event.preventDefault()
      get(destination).focus({preventScroll:true})
      get(destination).scrollIntoView()
    }
  }
  // In-page evidence links keep the selected record. User-triggered period links
  // return to the result even when a visitor selects the same cell twice.
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href^="#metric="]')
    if(!link || event.button!==0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    event.preventDefault()
    if(link.hash!==location.hash) history.pushState(null,'',link.hash)
    load(true)
  })
  window.addEventListener('hashchange',()=>{
    if(!location.hash || location.hash.startsWith('#metric=')) load()
  })
  get('save').onclick=()=>{
    const clean={source:data.source,columns:data.columns,selection:state,series:data.metrics[state.metric],
                 annualComparison:state.metric==='ssc'?data.annualComparison:undefined}
    const url=URL.createObjectURL(new Blob([JSON.stringify(clean,null,2)+'\n'],{type:'application/json'}))
    const a=el('a')
    a.href=url
    a.download='ssc-'+state.metric+'-'+data.source.edition+'.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  load()
  get('pending').hidden=true
  get('controls').hidden=get('result-panel').hidden=false
}
fetch('../editions/ssc-2026-10.json').then(r=>{
  if(!r.ok) throw new Error('Edition unavailable')
  return r.json()
}).then(start).catch(()=>{
  get('pending').hidden=false
  get('pending').textContent='Could not load the interactive comparison. Try reloading or use the archived CSV and source notes below.'
  get('controls').hidden=get('result-panel').hidden=true
})
