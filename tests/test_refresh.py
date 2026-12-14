import json
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from refresh import WEB, compile_data, link, number, save


class DataTests(unittest.TestCase):
    def test_metadata(self):
        services=json.loads((WEB/'inventory.json').read_text())
        meta=json.loads((WEB/'status.json').read_text())
        self.assertEqual(len({s['key'] for s in services}),meta['services'])
        self.assertEqual(sum(len(y['standards']) for s in services for y in s['years'].values()),meta['standards'])
        self.assertEqual(sum(len(s['years']) for s in services),meta['service_years'])
        self.assertEqual(len({s['key'].split('.')[0] for s in services}),meta['organizations'])

    def test_duplicate_year_rejected(self):
        s={'fiscal_yr':'2024-2025','service_id':'045','owner_org':'g','owner_org_title':'GC | GC',
           'service_name_en':'A','service_name_fr':'B','service_uri_en':'','service_uri_fr':''}
        with self.assertRaisesRegex(ValueError,'Duplicate'):
            compile_data([s,s],[])
        with self.assertRaisesRegex(ValueError,'missing matching service'):
            compile_data([s],[dict(s,fiscal_yr='2025-2026',service_standard_id='2')])

    def test_fail_closed(self):
        with TemporaryDirectory() as directory:
            web=Path(directory)
            before=web/'inventory.json'
            before.write_text('old')
            with self.assertRaises(ValueError):
                save(dict(service=b'empty',standards=b'empty'),json.loads((WEB/'config.json').read_text()),web)
            self.assertEqual(before.read_text(),'old')

    def test_safety(self):
        self.assertEqual(number('0'),0)
        self.assertIsNone(number(''))
        with self.assertRaises(ValueError):
            number('NaN')
        self.assertEqual(link('https://www.canada.ca/a'),'https://www.canada.ca/a')
        for url in ['http://www.canada.ca/a','https://example.org/', 'javascript:void(0)','https://www.canada.ca@evil.example/']:
            self.assertEqual(link(url),'')
