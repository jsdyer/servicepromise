"""Build a reproducible, dated Shared Services Canada snapshot. No live probes."""
import calendar
import csv
from datetime import datetime
from hashlib import sha256
from html import escape
import io
import json
import re
from urllib.error import HTTPError
from urllib.request import HTTPRedirectHandler, Request, build_opener
from time import sleep

PACKAGE = '62f76982-ee86-43f5-90d5-146d9eeeded1'
BASE = 'https://open.canada.ca/data'
CATALOGUE = f'{BASE}/en/dataset/{PACKAGE}'
LOOKUP = f'{BASE}/api/3/action/package_show?id={PACKAGE}'
LICENCE = 'https://open.canada.ca/en/open-government-licence-canada'
RESOURCE = '63ad98ed-d163-4834-a532-29307e99da24'
FRENCH = '2d0032c2-1791-495d-82d7-c9af2ef201d7'
DIGEST = 'f797b4890aa39adf95468de50489b7ddfdd0a94266fad7e1e1405f1d1eacddd3'
EDITION = '2026-10'
STEM = f'ssc-{EDITION}'
SOURCE = {
    'publisher': 'Shared Services Canada',
    'name': 'Critical Incidents',
    'catalogue': CATALOGUE,
    'packageId': PACKAGE,
    'published': '2020-03-18',
    'catalogueModified': '2026-11-27',
    'resourceId': RESOURCE,
    'fileModified': '2026-11-25',
    'edition': EDITION,
    'retrieved': '2026-12-18',
    'url': f'{BASE}/dataset/{PACKAGE}/resource/{RESOURCE}/download/critical-incident-report-en-october-2026.csv',
    'sha256': DIGEST,
    'alternateFrenchId': FRENCH,
    'alternateFrenchUrl': f'{BASE}/dataset/{PACKAGE}/resource/{FRENCH}/download/critical-incident-report-fr-octobre-2026.csv',
    'licence': LICENCE,
    'attribution': 'Contains information licensed under the Open Government Licence – Canada.',
}
# A separate annual publication. Do not merge its figures into the CSV.
REPORT = {
    'name': 'Shared Services Canada 2025–26 Departmental Results Report',
    'published': '2026-11-06',
    'retrieved': '2026-12-18',
    'table': 4,
    'metric': 'ssc',
    'url': ('https://www.canada.ca/en/shared-services/corporate/about-us/transparency/'
            'departmental-results-reports/2025-26/departmental-results-report-2025-26.html#fn8-rf'),
    'fiscalYearPercent': {'2023-2024':56.04, '2024-2025':55.04, '2025-2026':54.81},
}
HEADERS = ['Fiscal Year', 'Fiscal Period', 'Month', 'Date', 'Metric', 'Value Type',
           'Monthly Value', 'Cumulative YTD', 'Target']
# Key by the complete metric, never by row position or target alone.
DEFINITIONS = {
    'ssc': ('% of critical incidents under SSC control resolved within established service level standards',
            '60% Critical Incidents resolved within target (4 hrs)', 60, 4),
    'email': ('# of critical incidents impacting legacy email systems',
              '< 90 Critical Incidents per year', 90, None),
    'centres': ('# of critical incidents impacting legacy data centre facilities',
                '< 20 Critical Incidents per year', 20, None),
    'internet': ('% of time critical enterprise internet outages are restored within established service level standards',
                 '99.5% Critical Inicdents resolved within target (4 hrs)', 99.5, 4),
    'restoration': ('% of time critical incidents in legacy data centre facilities are restored within established service level standards',
                    '50% Critical Incidents resolved within target (12 hrs)', 50, 12),
}
BY_METRIC = {values[0]: k for k,values in DEFINITIONS.items()}


def require(condition, message):
    if not condition:
        raise ValueError('SSC incidents · ' + message)


def month_key(year, period):
    require(re.fullmatch(r'20[0-9]{2}-20[0-9]{2}', year) and period.isdigit(), 'check fiscal key')
    start, end = map(int, year.split('-'))
    p = int(period)
    require(end == start + 1 and 1 <= p <= 12, 'invalid fiscal year or period')
    return f'{start if p <= 9 else end}-{(p + 2) % 12 + 1:02d}'


def cross_check(key, month, date):
    # Source mixes m/d/y and d/m/y and not all dates fall on the last day.
    expected = calendar.month_name[int(key[-2:])].lower()
    name = month.lower()
    require({'febuary':'february', 'septembre':'september'}.get(name, name) == expected, 'check month name')
    for fmt in ('%m/%d/%Y', '%d/%m/%Y'):
        try:
            check = datetime.strptime(date, fmt)
        except ValueError:
            continue
        if check.strftime('%Y-%m') == key:
            return
    raise ValueError('SSC incidents · date outside fiscal month')


def number(text, percent, cumulative=False):
    value = text.strip()
    if value.lower() in {'no critical incidents', 'no critical indicents', 'no critical'}:
        return None, 'none'
    if not percent:
        if cumulative and value in {'1.00%', '0.00%'}:
            return None, 'unit'
        require(re.fullmatch(r'\d+', value), 'check count')
        return int(value), 'number'
    require(re.fullmatch(r'\d+(?:[.,]\d+)?%?', value), 'check percentage')
    n = float(value.rstrip('%').replace(',', '.'))
    require(0 <= n <= 100, 'percentage outside range')
    return n, 'number'


def review(raw):
    rows = csv.reader(io.StringIO(raw.decode('utf-8-sig'), newline=''), strict=True)
    require(next(rows, None) == HEADERS, 'column names changed')
    series = {k: {} for k in DEFINITIONS}
    for line, r in enumerate(rows, 2):
        require(len(r) == len(HEADERS), 'wrong number of fields')
        fy, p, name, date, metric, kind, value, ytd, target = r
        key = month_key(fy, p)
        cross_check(key, name, date)
        k = BY_METRIC.get(metric)
        require(k is not None and key not in series[k], 'new or repeated metric and month')
        _, expected, _, hours = DEFINITIONS[k]
        require(target == expected and kind == ('Percentage' if hours else 'Numeric'),
                'target or unit changed')
        monthly, ms = number(value, bool(hours))
        cumulative, ys = number(ytd, bool(hours), cumulative=True)
        series[k][key] = dict(row=line, fiscalYear=fy, fiscalPeriod=int(p), monthLabel=name,
                              date=date, monthly=monthly, monthlyState=ms, cumulative=cumulative,
                              cumulativeState=ys, rawMonthly=value, rawCumulative=ytd)
    for k, records in series.items():
        # Compare only complete, unambiguous numeric count sequences, in fiscal order.
        if DEFINITIONS[k][-1]:
            continue
        for key, item in records.items():
            prior = [records.get(month_key(item['fiscalYear'], str(p)))
                     for p in range(1, item['fiscalPeriod']+1)]
            if all(x and x['monthlyState'] == 'number' for x in prior):
                item['sumOfMonths'] = sum(x['monthly'] for x in prior)
                if item['cumulativeState'] == 'number' and item['sumOfMonths'] != item['cumulative']:
                    item['conflict'] = True
    return {k:dict(sorted(items.items())) for k,items in series.items()}


def normalized(raw):
    series = review(raw)
    months = [f'{idx // 12}-{idx % 12 + 1:02}' for idx in range(2019*12+3, 2026*12+10)]
    coverage = {'ssc':months, 'email':months, 'centres':months,
                'internet':months[:62], 'restoration':months[:12]+['2022-04']}
    require(all(list(rows) == coverage[k] for k,rows in series.items()), 'coverage or edition changed')
    require(sha256(raw).hexdigest() == DIGEST, 'review revised source before replacing this edition')
    metrics = {k:dict(metric=label, targetText=title, threshold=threshold, hours=hours,
                      unit='percent' if hours else 'count', rows=series[k])
               for k,(label,title,threshold,hours) in DEFINITIONS.items()}
    return dict(source=SOURCE, columns=HEADERS, months=months, metrics=metrics, annualComparison=REPORT)


def build_incidents(stage, page):
    data = normalized((stage/'editions'/f'{STEM}.csv').read_bytes())
    (stage/'editions'/f'{STEM}.json').write_text(
        json.dumps(data, ensure_ascii=False, separators=(',',':'))+'\n', encoding='utf-8')

    cells = []
    for fy, annual in REPORT['fiscalYearPercent'].items():
        end = fy[-4:] + '-03'
        row = data['metrics']['ssc']['rows'][end]
        require(row['fiscalYear'] == fy and row['cumulativeState'] == 'number', 'year-end comparison')
        href = f'#metric=ssc&amp;month={end}&amp;period=cumulative'
        cells.append(f'<tr><th scope="row">{fy[:4]}–{fy[-2:]}</th>'
                     f'<td><a href="{href}">{row["cumulative"]:.2f}%</a></td><td>{annual:.2f}%</td></tr>')
    return page.replace('<!-- annual-rows -->',''.join(cells)).replace('SSC_REPORT_URL', escape(REPORT['url']))


class OfficialHost(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        require(newurl.startswith(('https://open.canada.ca/', 'https://opencanada.blob.core.windows.net/')),
                'unexpected redirect host')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(url):
    req = Request(url, headers={'User-Agent':'CoolCode Service Promise edition review'})
    for attempt in range(2):
        try:
            with build_opener(OfficialHost).open(req, timeout=45) as response:
                raw = response.read(2_000_001)
                require(len(raw) <= 2_000_000, 'check response size')
                return raw
        except HTTPError as error:
            if attempt or error.code not in (502, 503, 504) or error.headers.get('Retry-After'):
                raise
            sleep(2)


def check_latest():
    meta = json.loads(fetch(LOOKUP))['result']
    require(meta['id'] == PACKAGE and meta['license_id'] == 'ca-ogl-lgo', 'review licence and record')
    en, = [r for r in meta['resources'] if r['id']==RESOURCE and r['language']==['en'] and r['format']=='CSV']
    require(en['url'].startswith(f'{BASE}/dataset/{PACKAGE}/resource/{RESOURCE}/download/'), 'changed download path')
    raw = fetch(en['url'])
    require(len(raw) == en['size'], 'incomplete publisher download')
    parsed = review(raw)
    print('English resource', en['url'], en['last_modified'], sha256(raw).hexdigest())
    for k,v in parsed.items():
        print(k, len(v), min(v), max(v), sum(x.get('conflict', False) for x in v.values()), 'count conflicts')
    normalized(raw)
    print('Identical to the pinned release. No files changed.')


if __name__ == '__main__':
    check_latest()
