import csv
import io
import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from build import build
import ssc


class IncidentTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = (ROOT / 'web/editions/ssc-2026-10.csv').read_bytes()
        cls.data = ssc.normalized(cls.source)
        cls.metrics = cls.data['metrics']

    def test_coverage_and_provenance(self):
        self.assertEqual(len(self.data['months']),91)
        self.assertEqual({k:len(v['rows']) for k,v in self.metrics.items()},
                         dict(ssc=91,email=91,centres=91,internet=62,restoration=13))
        self.assertEqual(max(self.metrics['internet']['rows']),'2024-05')
        self.assertEqual(max(self.metrics['restoration']['rows']),'2022-04')
        self.assertNotIn('2021-01',self.metrics['restoration']['rows'])
        lines=list(csv.reader(io.StringIO(self.source.decode())))
        numbers=set()
        for k,m in self.metrics.items():
            for month,row in m['rows'].items():
                numbers.add(row['row'])
                self.assertEqual(lines[row['row']-1],[
                    row['fiscalYear'],str(row['fiscalPeriod']),row['monthLabel'],row['date'],
                    m['metric'],'Numeric' if m['unit']=='count' else 'Percentage',
                    row['rawMonthly'],row['rawCumulative'],m['targetText']])
        self.assertEqual(numbers,set(range(2,350)))
        self.assertIn(ssc.RESOURCE, self.data['source']['url'])
        self.assertIn(ssc.PACKAGE, self.data['source']['url'])

    def test_non_numeric_gaps_dates_and_conflicts(self):
        rows=self.metrics['ssc']['rows']
        self.assertEqual(rows['2026-10']['monthly'],44.44)
        self.assertEqual(rows['2026-10']['cumulative'],53.19)
        self.assertEqual(rows['2025-10']['monthly'],81.82)
        self.assertEqual(rows['2025-04']['monthly'],57.14)
        self.assertEqual(rows['2019-04']['monthly'],61.54)
        self.assertIsNone(rows['2019-05']['monthly'])
        self.assertEqual(self.metrics['internet']['rows']['2019-08']['monthly'],0)
        self.assertEqual(self.metrics['internet']['rows']['2021-02']['date'],'2/8/2021')
        self.assertEqual(self.metrics['email']['rows']['2022-04']['cumulativeState'],'unit')
        self.assertIsNone(self.metrics['centres']['rows']['2022-04']['cumulative'])
        self.assertNotIn('sumOfMonths',self.metrics['email']['rows']['2019-06'])
        for k,n in [('centres',10),('email',6)]:
            self.assertEqual(sum(r.get('conflict',False) for r in self.metrics[k]['rows'].values()),n)
        last=self.metrics['centres']['rows']['2026-10']
        self.assertEqual((last['monthly'],last['sumOfMonths'],last['cumulative']),(0,0,1))
        self.assertTrue(last['conflict'])

    def test_reordered_input_preserves_calculations_and_changes_source_row(self):
        lines=self.source.splitlines(keepends=True)
        reverse=lines[0]+b''.join(reversed(lines[1:]))
        parsed=ssc.review(reverse)
        for k,records in parsed.items():
            for m,r in records.items():
                expected=self.metrics[k]['rows'][m]
                self.assertEqual(r,dict(expected,row=351-expected['row']))
        with self.assertRaisesRegex(ValueError,'revised source'):
            ssc.normalized(reverse)

    def test_fail_closed(self):
        lines=self.source.splitlines(keepends=True)
        for bad in (self.source+b''.join(lines[-1:]),b''.join(lines[:-1]),
                    self.source.replace(b'44.44%',b'101%'),self.source.replace(b'44.44%',b'45.44%'),
                    self.source.replace(b'61.54',b'NA'),self.source.replace(b'< 90',b'< 75'),
                    self.source.replace(b'Fiscal Year',b'Year'),self.source.replace(b'31/10/2026',b'31/12/2026'),
                    self.source.replace(b'2019-2020,1,April',b'2019-2020,3,April')):
            with self.assertRaises(ValueError):
                ssc.normalized(bad)

    def test_build_preserves_previous_release_on_invalid_edition(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)
            for item in ('web','common-pages'):
                shutil.copytree(ROOT/item,root/item)
            for item in ('tool.json','README.md'):
                shutil.copyfile(ROOT/item,root/item)
            build(root)
            page=(root/'dist/incidents/index.html').read_text()
            self.assertIn('href="./incidents/"',(root/'dist/index.html').read_text())
            self.assertIn('href="https://coolcode.ca/servicepromise/incidents/"',page)
            self.assertEqual(page.count('data-coolcode-commitments'),1)
            self.assertIn('src="../incidents.mjs"',page)
            data=root/'dist/editions/ssc-2026-10.json'
            self.assertEqual(json.loads(data.read_bytes()),self.data)
            (root/'web/editions/ssc-2026-10.csv').write_bytes(self.source[:150])
            with self.assertRaises(ValueError):
                build(root)
            self.assertEqual(json.loads(data.read_bytes()),self.data)


if __name__=='__main__':
    unittest.main()
