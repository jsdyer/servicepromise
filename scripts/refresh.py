"""Refresh the GC Service Inventory. Only publish a complete, validated pair of CSVs."""
import csv
import hashlib
import io
import json
import math
import re
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen, Request

WEB = Path(__file__).resolve().parents[1] / 'web'
LIMIT = 40_000_000
BILINGUAL = ('en', 'fr')


def download(url):
    request = Request(url, headers={'User-Agent': 'CoolCode Service Promise (https://coolcode.ca/servicepromise/)'})
    for attempt in range(3):
        try:
            with urlopen(request, timeout=70) as response:
                result = response.read(LIMIT + 1)
            if len(result) > LIMIT:
                raise ValueError('CSV exceeds size limit')
            return result
        except OSError:
            if attempt == 2:
                raise
            time.sleep(2 ** (attempt + 1))


def rows(raw):
    for item in csv.DictReader(io.StringIO(raw.decode('utf-8-sig'), newline=''), strict=True):
        if None in item or None in item.values():
            raise ValueError('Malformed row')
        yield {k: ' '.join(v.split()) for k, v in item.items()}


def link(value):
    try:
        u = urlsplit(value)
        if u.scheme=='https' and u.hostname and (
            u.hostname.endswith(('.gc.ca', '.canada.ca')) or u.hostname=='canada.ca'):
            if not u.username and not u.password and not any(ch in value for ch in (' ', '\\')):
                return value
    except ValueError:
        pass
    return ''


def pair(row, prop, fn=str):
    return [fn(row[prop+'_'+lang]) for lang in BILINGUAL]


def number(text, as_int=False):
    if not text:
        return None
    value = (int if as_int else float)(text)
    if not math.isfinite(value) or value < 0:
        raise ValueError('Invalid number')
    return value


def identity(row):
    owner, sid, year = (row[k] for k in ('owner_org', 'service_id', 'fiscal_yr'))
    if not (re.fullmatch(r'[\w-]+', owner) and re.fullmatch(r'[\w-]+', sid) and
            re.fullmatch(r'\d{4}-\d{4}', year) and int(year[:4])+1 == int(year[-4:])):
        raise ValueError('Check service keys')
    return owner+'.'+sid, year


def compile_data(services, standards):
    grouped = {}
    for row in services:
        key, year = identity(row)
        service = grouped.setdefault(key, {'key': key, 'years': {}})
        if year in service['years']:
            raise ValueError('Duplicate service')
        service['years'][year] = {
            'name':pair(row,'service_name'), 'org':row['owner_org_title'].split(' | ', 1),
            'url':pair(row,'service_uri',link), 'standards':[],
        }
    seen = set()
    for row in standards:
        key, year = identity(row)
        sid = row['service_standard_id']
        if not sid or (key,year,sid) in seen:
            raise ValueError('Missing or repeated standard')
        seen.add((key,year,sid))
        if key not in grouped or year not in grouped[key]['years']:
            raise ValueError('Standard missing matching service')
        if row['target_met'] not in ('Y','N','NA'):
            raise ValueError('Unknown result code')
        standard = {
            'id':sid, 'text':pair(row,'service_standard'), 'channel':row['channel'],
            'target':number(row['target']), 'actual':number(row['performance']), 'met':row['target_met'],
            'count':number(row['volume_meeting_target'], True), 'total':number(row['total_volume'], True),
            'url':pair(row,'standards_targets_uri',link), 'results':pair(row,'performance_results_uri',link),
        }
        for field, name in [('comments','comments'),('channel_comments','detail')]:
            vals = pair(row, field)
            if any(vals):
                standard[name] = vals
        grouped[key]['years'][year]['standards'].append(standard)
    for service in grouped.values():
        for item in service['years'].values():
            item['standards'].sort(key=lambda v: v['id'])
    return grouped


def save(downloads, config, web=WEB):
    grouped = compile_data(rows(downloads['service']), rows(downloads['standards']))
    years = [k for item in grouped.values() for k in item['years']]
    count = sum(len(y['standards']) for s in grouped.values() for y in s['years'].values())
    if count < config['minimumStandards'] or len(grouped) < config['minimumServices']:
        raise ValueError('Source counts too low')
    previous = web/'status.json'
    if previous.exists():
        old = json.loads(previous.read_text())
        if not set(old['years']) <= set(years) or count < old['standards'] * .9:
            raise ValueError('A period disappeared or many standards were removed. Review the source.')
    checked = datetime.now(timezone.utc).isoformat(timespec='seconds').replace('+00:00','Z')
    status = {
        'checked_at':checked, 'years':sorted(set(years)), 'services':len(grouped),
        'service_years':len(years), 'standards':count, 'organizations':len({k.split('.')[0] for k in grouped}),
        'sha256':{k:hashlib.sha256(v).hexdigest() for k, v in downloads.items()},
    }
    # One service per line keeps monthly file changes reviewable.
    payload = ',\n'.join(json.dumps(grouped[k], ensure_ascii=False, separators=(',',':')) for k in sorted(grouped))
    with tempfile.TemporaryDirectory(dir=web) as temporary:
        tmp = Path(temporary)
        (tmp/'inventory.json').write_text('[\n'+payload+'\n]\n', encoding='utf-8')
        (tmp/'status.json').write_text(json.dumps(status, indent=2)+'\n', encoding='utf-8')
        for file in ('inventory.json', 'status.json'):
            (tmp/file).replace(web/file)
    return status


if __name__ == '__main__':
    config = json.loads((WEB/'config.json').read_text())
    print(save({key:download(url) for key,url in config['sources'].items()}, config))
