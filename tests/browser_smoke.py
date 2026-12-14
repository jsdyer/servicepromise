"""Exercise the built service comparisons at the real project subpath."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
import tempfile
import threading
import json
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    shots = ROOT / 'browser-checks'
    shots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as folder:
        shutil.copytree(ROOT/'dist', Path(folder)/'servicepromise')
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=folder))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        base = f'http://127.0.0.1:{server.server_port}/servicepromise/'
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None)
            page = browser.new_page(viewport={'width':1280, 'height':1040})
            errors=[]
            page.on('pageerror',lambda err:errors.append(str(err)))
            page.route('**/assets/tool-metrics.js',lambda route:route.fulfill(body=''))
            page.goto(base)
            expect(page.locator('#result')).to_have_text('64.66%')
            expect(page.locator('#volume')).to_contain_text('490,138 of 758,062')
            expect(page.locator('#links a').first).to_have_attribute('href','https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-passports.html')
            page.screenshot(path=shots/'desktop.png',full_page=True)
            expect(page.locator('#fast tr')).to_have_count(3)
            expect(page.locator('#fast td').filter(has_text='20 business days')).to_have_count(2)
            expect(page.locator('#fast tr').last).to_contain_text('25.34 percentage points below')
            expect(page.locator('#fast tr').last.locator('a').first).to_have_text('STAN00005628')
            page.select_option('#year','2023-2024')
            expect(page.locator('#fast')).to_contain_text('587,144 / 654,809')
            page.select_option('#year','2024-2025')
            page.set_viewport_size({'width':320,'height':820})
            page.select_option('#lang','fr')
            expect(page.locator('#fast')).to_contain_text('20 jours ouvrables')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.select_option('#lang','en')
            page.set_viewport_size({'width':1280,'height':1040})
            page.locator('#fast button').first.click()
            expect(page.locator('#result')).to_have_text('80.53%')
            page.locator('#fast button').nth(1).click()
            expect(page.locator('#result')).to_have_text('70.3%')
            page.get_by_role('button',name='By mail', exact=True).click()
            page.locator('#years button').filter(has_text='2025–26').click()
            assert 'year=2025-2026' in page.url
            with page.expect_download() as file:
                page.locator('#download').click()
            saved=json.loads(file.value.path().read_text())
            assert saved['selection']['standard']=='STAN00005628'
            page.go_back()
            expect(page.locator('#year')).to_have_value('2024-2025')
            page.locator('#query').fill('passeports')
            expect(page.locator('#list button').first).to_be_visible()
            page.locator('#query').fill('<img src=bad onerror=alert()>')
            expect(page.locator('#found')).to_contain_text('No matches')
            page.locator('#browse').click()
            page.set_viewport_size({'width':375,'height':820})
            page.goto(base+'#service=cic.1428&standard=1714')
            expect(page.locator('#name')).to_have_text('Study Permit')
            expect(page.locator('#domestic')).to_be_hidden()
            expect(page.locator('#links a').last).to_have_attribute('href','https://coolcode.ca/processinghistory/?program=study')
            page.locator('#lang').select_option('fr')
            expect(page.locator('#name')).to_contain_text('études')
            page.screenshot(path=shots/'mobile.png',full_page=True)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.locator('#query').fill('1423')
            page.locator('#list button').first.click()
            page.locator('#selector').select_option('1713')
            expect(page.locator('#links a').last).to_have_attribute('href','https://coolcode.ca/processinghistory/?program=supervisa')
            page.goto(base+'#service=invalid')
            expect(page.locator('#notice')).to_be_visible()
            assert not errors, errors
            browser.close()
        server.shutdown()
        server.server_close()


if __name__ == '__main__':
    main()
