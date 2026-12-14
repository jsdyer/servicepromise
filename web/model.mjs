export const shortYear = key => key.slice(0, 4) + '–' + key.slice(-2);
export const number = value => value.toLocaleString('en-CA');
export const valid = n => Number.isFinite(n) && n >= 0 && n <= 1;
export const percent = n => valid(n) ? (100*n).toLocaleString('en-CA', {maximumFractionDigits:2})+'%' : n==null ? 'Missing' : 'Check source';
export const localized = (pair, fr) => (fr ? pair?.[1] : pair?.[0]) || pair?.[0] || pair?.[1] || '';
export const normalize = text => text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export const years = item => Object.keys(item.years).sort().reverse();
export const owner = item => item.key.split('.')[0];
export const channel = code => ({POST:'Mail',PERSON:'In person',EML:'Email',ONL:'Online',TEL:'Telephone',FAX:'Fax',OTH:'Other'})[code] || code;
export const domestic = new Map([['STAN00005620','Passport office'],['STAN00005621','Service Canada Centre'],['STAN00005628','By mail']]);

// Keep an absent channel in view. A department may change the wording or omit
// a standard for one year, so never borrow a duration or result from another.
export function passportRows(item, fr=false) {
  return Array.from(domestic, ([id,label])=>{
    const row=item.standards.find(s=>s.id===id);
    const wording=localized(row?.text,fr);
    const duration=wording.match(/[-–—]\s*(\d+ (?:business days?|jours? ouvrables?))\.?\s*$/i);
    return {id,label,row,promise:duration?.[1]||wording||'Missing'};
  });
}

export function gap({actual,target}) {
  if (!valid(actual) || !valid(target)) return 'No comparable percentage';
  const n=Math.abs((actual-target)*100);
  if (n===0) return 'Exactly on target';
  const value=n<.01 ? 'Under 0.01' : n.toLocaleString('en-CA',{maximumFractionDigits:2});
  return value+' percentage '+(value==='1'?'point':'points')+(actual>target?' above':' below')+' target';
}

export function index(data) {
  return data.map(service => ({service, words:normalize([service.key,...Object.values(service.years).flatMap(y=>[...y.name,...y.org,...y.standards.map(s=>s.id)])].join(' '))}));
}
export function find(entries, query, org, fr) {
  const tokens = normalize(query).split(' ').filter(Boolean);
  return entries.filter(x=>(!org || owner(x.service)===org) && tokens.every(t=>x.words.includes(t))).map(x=>x.service)
    .sort((a,b)=>localized(a.years[years(a)[0]].name,fr).localeCompare(localized(b.years[years(b)[0]].name,fr)));
}
export function resolve(data, request) {
  const service = data.find(x=>x.key===request.service);
  if (!service) return null;
  const year = request.year || years(service)[0];
  if (!Object.hasOwn(service.years,year)) return null;
  const item=service.years[year];
  const row=request.standard ? item.standards.find(s=>s.id===request.standard) : item.standards[0];
  if (request.standard && !row) return null;
  return {service,year,item,row};
}
export function address(key, year, id, fr) {
  const params=new URLSearchParams({service:key,year});
  if(id)params.set('standard',id);
  if(fr)params.set('lang','fr');
  return '#'+params;
}
export function historyRows(service, id) {
  return years(service).map(year=>({year, row:service.years[year].standards.find(s=>s.id===id)}));
}
export function related(key, id){
  const paths={
    'cic.SRV03049':['Find an official passport office','https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-passports/passport-travel-document-location.html'],
    'cra-arc.1107':['See Canada Child Benefit payment dates','/benefitcalendar/canada-child-benefit-dates/'],
    'esdc-edsc.1003':['Compare regional EI hours and weeks','/eidesk/'],
    'cic.1428':['See study permit estimates by country','/processinghistory/?program=study'],
    'cic.SRV03051':['See work permit estimates by country','/processinghistory/?program=work'],
    'cic.1423':id==='1713'?['See Super Visa estimates','/processinghistory/?program=supervisa']:['See visitor visa estimates','/processinghistory/?program=visitor-outside-canada']
  };
  return paths[key];
}

// A direct standard-ID search should open that standard, even if it is historical.
export function matchingSelection(service, query) {
  const id=query.trim().toLowerCase();
  if(id)for(const year of years(service)){
    const row=service.years[year].standards.find(s=>s.id.toLowerCase()===id);
    if(row)return {service:service.key,year,standard:row.id};
  }
  return {service:service.key};
}
