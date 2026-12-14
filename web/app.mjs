import {shortYear,number,valid,percent,localized,years,owner,channel,passportRows,gap,index,find,resolve,address,historyRows,related,matchingSelection} from './model.mjs';

const $ = id=>document.getElementById(id);
const set = (id,value)=>$(id).textContent=value;
const make = (tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
const fr = ()=>$('lang').value==='fr';
const loc = pair=>localized(pair,fr());
const button = (label,fn,active)=>{
  const b=make('button',label);
  b.type='button';
  if(active!=null)b.setAttribute('aria-pressed',String(active));
  b.addEventListener('click',fn);
  return b;
};
function addLink(id,text,href){
  if(!href)return;
  const url=new URL(href,'https://coolcode.ca/');
  if(url.protocol!=='https:')return;
  const a=make('a',text);
  a.href=url.href;
  a.referrerPolicy='no-referrer';
  (typeof id==='string'?$(id):id).append(a);
}
async function load(file){
  const response=await fetch('./'+file+'.json');
  if(!response.ok)throw new Error('Download failed');
  return response.json();
}
let data, config, status, entries, current, matches=[], offset;
function organizations(){
  const selected=$('org').value, choices=new Map();
  for(const item of data)choices.set(owner(item),loc(item.years[years(item)[0]].org));
  $('org').replaceChildren(new Option('All departments',''));
  for(const [id,label] of [...choices].sort((a,b)=>a[1].localeCompare(b[1])))$('org').add(new Option(label,id));
  $('org').value=selected;
}
function renderPage(){
  const last=offset+config.resultsPerPage;
  for(const service of matches.slice(offset,last)){
    const item=service.years[years(service)[0]];
    const b=button(loc(item.name),()=>go(matchingSelection(service,$('query').value),true));
    b.append(make('small',loc(item.org)+' · '+service.key.split('.')[1]));
    $('list').append(b);
  }
  offset=Math.min(matches.length,last);
  $('more').hidden=offset===matches.length;
  set('found',matches.length?'Showing '+number(offset)+' of '+number(matches.length)+' matches':'No matches. Try another department, name or service ID.');
}
function search(){
  $('matches').hidden=false;
  $('detail').hidden=true;
  $('notice').hidden=true;
  set('browse','Close list');
  matches=find(entries,$('query').value,$('org').value,fr());
  offset=0;
  $('list').replaceChildren();
  renderPage();
}
function closeList(){
  $('matches').hidden=true;
  $('detail').hidden=!current;
  $('query').value='';
  $('org').value='';
  set('browse','Browse all');
}
function go(request,focus=false){
  const selection=resolve(data,request);
  if(!selection){
    search();
    $('notice').hidden=false;
    set('notice','That selection is unavailable in this edition. Choose another service.');
    set('found','That record is unavailable. Showing the service directory.');
    return;
  }
  const {service,year,row}=selection;
  const hash=address(service.key,year,row?.id,fr());
  if(hash!==location.hash)history.pushState(null,'',hash);
  display(selection);
  if(focus)$('name').focus();
}
function showHistory({service,year,row}){
  $('years').replaceChildren();
  let different=false;
  for(const point of historyRows(service,row.id)){
    const s=point.row;
    const b=button('',()=>go({service:service.key,year:point.year,standard:row.id}),point.year===year);
    b.append(make('span',shortYear(point.year)));
    const track=make('span');
    track.className='track';
    if(s){
      if(valid(s.actual)){
        const bar=make('i');bar.style.width=s.actual*100+'%';track.append(bar);
      }
      if(valid(s.target)){
        const tick=make('b');tick.style.left=s.target*100+'%';track.append(tick);
      }
      different ||= loc(s.text)!==loc(row.text)||s.channel!==row.channel;
      b.title=loc(s.text)+' · Target '+percent(s.target);
    }else b.disabled=true;
    b.append(track,make('strong',s?percent(s.actual):'No row'));
    b.setAttribute('aria-label',shortYear(point.year)+(s?', result '+percent(s.actual)+', target '+percent(s.target):', no matching standard'));
    $('years').append(b);
  }
  set('change','Scale 0–100% · Same standard ID.'+(different?' The wording or channel changes between years. Check both definitions before comparing.':''));
}
function showPassports({service,year,item,row}){
  const list=$('fast');
  list.replaceChildren();
  $('domestic').hidden=service.key!=='cic.SRV03049';
  if($('domestic').hidden)return;
  set('channelsYear',shortYear(year)+' · Use Fiscal year above to switch all three routes');
  for (const entry of passportRows(item,fr())){
    const {id,label,row:s,promise}=entry;
    const line=make('tr'), title=make('th');
    title.scope='row';
    line.append(title);
    list.append(line);
    if(!s){
      title.textContent=label;
      const missing=make('td','No record in this fiscal year');
      missing.colSpan=6;
      line.append(missing);
      continue;
    }
    const pick=button(label,()=>{
      go({service:service.key,year,standard:id});
      $('standard').focus();
    },row.id===id);
    title.append(pick);
    if(row.id===id)line.className='selected';
    const cell=(heading,text)=>{
      const td=make('td',text);
      td.dataset.label=heading;
      line.append(td);
      return td;
    };
    cell('Standard',promise).lang=fr()?'fr':'en';
    const volume=v=>v==null?'Missing':number(v);
    cell('Within time / total',volume(s.count)+' / '+volume(s.total));
    cell('Result',percent(s.actual));
    cell('Target',percent(s.target));
    cell('Gap',gap(s));
    const source=cell('Source','');
    addLink(source,id,config.sources.standards);
    source.append(make('br'));
    addLink(source,'IRCC',loc(s.url));
  }
}
function display(selection) {
  current=selection;
  const {service,year,item,row}=selection;
  closeList();
  $('notice').hidden=true;
  for(const id of ['name','department','standard','notes'])$(id).lang=fr()?'fr':'en';
  set('department',loc(item.org));
  set('name',loc(item.name));
  $('year').replaceChildren(...years(service).map(y=>new Option(shortYear(y),y)));
  $('year').value=year;
  $('links').replaceChildren();
  addLink('links','Official service',loc(item.url));
  if(!loc(item.url))$('links').append(make('span','No approved service URL in this record.'));
  const next=related(service.key,row?.id);
  if(next)addLink('links',...next);
  $('measures').hidden=!row;
  $('empty').hidden=!!row;
  $('evidence').replaceChildren(make('p',[year,owner(service),service.key.split('.')[1],row?.id].filter(Boolean).join(' · ')));
  addLink('evidence','Services CSV',config.sources.service);
  addLink('evidence','Standards CSV',config.sources.standards);
  $('permalink').href=address(service.key,year,row?.id,fr());
  for(const chip of $('examples').children)chip.setAttribute('aria-pressed',String(chip.dataset.key===service.key));
  if(!row)return;
  $('selector').replaceChildren(...item.standards.map((s,i)=>new Option((i+1)+' · '+channel(s.channel)+' · '+loc(s.text),s.id)));
  $('selector').value=row.id;
  showPassports(selection);
  set('channel',shortYear(year)+' · '+channel(row.channel));
  set('standard',loc(row.text)||'No wording supplied');
  set('result',percent(row.actual));
  set('target',percent(row.target));
  set('gap',gap(row));
  set('volume',row.total!=null&&row.count!=null?'Reported volume meeting the standard · '+number(row.count)+' of '+number(row.total):'Paired volumes unavailable');
  set('flag','Department status · '+({Y:'Target met',N:'Target missed',NA:'No assessment'})[row.met]);
  const notes=[loc(row.detail),loc(row.comments)];
  if(row.actual>1||row.target>1)notes.unshift('This row exceeds 100% in the source. Check the original values in the download.');
  set('notes',notes.filter(Boolean).join(' · '));
  showHistory(selection);
  addLink('evidence','Published standards',loc(row.url));
  if(loc(row.results)!==loc(row.url))addLink('evidence','Department reference',loc(row.results));
}
function restore(){
  const params=new URLSearchParams(location.hash.slice(1));
  if(location.hash==='#main' && current)return;
  $('org').value='';
  $('lang').value=params.get('lang')==='fr'?'fr':'en';
  organizations();
  if(params.has('q')){
    $('query').value=params.get('q').slice(0,200);
    search();
    return;
  }
  const input=params.has('service')?Object.fromEntries(params):config.examples[0];
  const selection=resolve(data,input);
  if(selection)display(selection);
  else go(input);
}
function download(){
  const {service,year,row}=current;
  const doc={source:'GC Service Inventory',sources:config.sources,status,selection:{service:service.key,year,standard:row?.id},service};
  const blob=new Blob([JSON.stringify(doc,null,2)],{type:'application/json'});
  const link=make('a');
  link.download='service-'+service.key+'-'+year+'.json';
  link.href=URL.createObjectURL(blob);
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),3000);
}
async function start(){
  [data,config,status]=await Promise.all(['inventory','config','status'].map(load));
  if(data.length!==status.services)throw new Error('Inconsistent data');
  entries=index(data);
  set('edition',number(status.services)+' services from '+number(status.organizations)+' organizations · '+number(status.standards)+' standard records · Checked '+status.checked_at.slice(0,10)+' UTC.');
  for(const sample of config.examples){
    if(!resolve(data,sample))continue;
    const b=button(sample.label,()=>go(sample),false);
    b.dataset.key=sample.service;
    $('examples').append(b);
  }
  for(const id of ['browse','query','org'])$(id).disabled=false;
  $('query').oninput=search;
  $('org').onchange=search;
  $('browse').onclick=()=>$('matches').hidden?search():current?closeList():go(config.examples[0]);
  $('more').onclick=renderPage;
  $('download').onclick=download;
  $('selector').onchange=()=>go({service:current.service.key,year:current.year,standard:$('selector').value});
  $('year').onchange=()=>{
    const {service,row}=current, year=$('year').value;
    const same=service.years[year].standards.some(x=>x.id===row?.id);
    go({service:service.key,year,standard:same?row.id:undefined});
    if(row&&!same){
      $('notice').hidden=false;
      set('notice','Previous standard absent in this year. Review the new selection.');
    }
  };
  $('lang').onchange=()=>{
    organizations();
    if(!$('matches').hidden)return search();
    go({service:current.service.key,year:current.year,standard:current.row?.id});
  };
  window.addEventListener('hashchange',restore);
  restore();
  $('loading').hidden=true;
}
start().catch(()=>set('loading','Could not load the saved files. Reload this page or follow the GC Service Inventory link below.'));
