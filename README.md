# Service Promise

[Compare federal service standards](https://coolcode.ca/servicepromise/)

<!-- coolcode:guide -->
Choose Passports, By mail and 2024–25. IRCC reported processing 490,138 of 758,062 applications within 20 business days, or 64.66% against a 90% target. Switch the fiscal year to compare all three domestic routes side by side. Select a route to review its wording and history. Search either official language by service name, department or ID. Open a study permit result to check processing estimates by country. A past result cannot predict an individual wait.
<!-- /coolcode:guide -->

The first view uses the [IRCC passport mail record](https://coolcode.ca/servicepromise/#service=cic.SRV03049&year=2024-2025&standard=STAN00005628).
The 2024–25 passport applications in person (passport office and Service Canada Centre) and by mail have standard IDs STAN00005620, STAN00005621 and STAN00005628 respectively. Compare the rounded rates 81%, 70% and 65% with the [IRCC service standards report](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/service-declaration/service-standards.html). The comparison uses each year’s own wording and results. The standard ID in each row links to the inventory CSV. Match the ID and fiscal year there, or follow IRCC to the department’s published standards. The table shows a short duration only when it ends the source text after a dash. Other departments may group channels differently. The official passport office finder opens directly at IRCC.

## Data and interpretation

The [Treasury Board Secretariat GC Service Inventory](https://open.canada.ca/data/en/dataset/3ac0d080-6149-499a-8b06-7ce5f00ec56c) supplies the bilingual current-format service (service.csv) and performance (service-std.csv) files. This tool starts with 2023–24. It excludes the separate 2018–2023 schema. A fiscal year begins April 1. Coverage can change as departments submit revised or incomplete records. A new year can contain a handful of records. Select a service to see its years.

- The collector joins on owner_org, service_id and fiscal_yr, retaining service_standard_id. It preserves IDs as strings and rejects unmatched standards and duplicate compound keys. A service without a reported standard stays searchable.
- Select a year on the chart to see the wording, service channel, standard ID and two original CSVs. The matching ID can have different definitions in different years. A missing standard breaks the history. A different year in the dropdown can switch to the first available standard with a notice.
- Percentages use the performance and target fractions. The gap in percentage points is 100 × (performance − target), rounded to two decimals for display. The publisher's target_met code is shown independently. Volume fields are volume_meeting_target and total_volume, with units defined by the service. Missing results remain missing. Percentages above 100% are flagged for review and retained as supplied in the download.
- The application links to HTTPS pages on Canada.ca and gc.ca hosts when provided. Some rows lack safe links. Visit the inventory for the original fields. French selection changes publisher fields. Interface labels stay in English.
- Search compares both sets of names, department names, and service and standard IDs after removing accents. The tab loads the same saved dataset for every selection. Typed text stays local. Download selected data saves the chosen service's dated history, selected IDs, source URLs and check metadata. The app does not store searches or require an account. The shared CoolCode header supplies navigation and aggregate page metrics.

Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). The transformed records are an independent presentation. Department pages control current application instructions and eligibility.

## Link to another tool

The fragment accepts service=DEPARTMENT.SERVICE_ID, optional year=YYYY-YYYY, standard=STANDARD_ID and lang=fr. Missing year selects that service's newest period. An unavailable explicit record shows a notice. An inbound q parameter opens search for a public term, for example [search study permits](https://coolcode.ca/servicepromise/#q=study%20permit).

- [Study permits](https://coolcode.ca/servicepromise/#service=cic.1428&standard=1714), [visitor visas](https://coolcode.ca/servicepromise/#service=cic.1423&standard=1712), [Super Visas](https://coolcode.ca/servicepromise/#service=cic.1423&standard=1713) and [work permits](https://coolcode.ca/servicepromise/#service=cic.SRV03051) pass the correct program to IRCC Processing Time History. Pick a country there to see estimates.
- [EI](https://coolcode.ca/servicepromise/#service=esdc-edsc.1003&standard=931) links to EI Desk. [Child benefit](https://coolcode.ca/servicepromise/#service=cra-arc.1107) links to the benefit-specific payment calendar.

## Expand or customize

Edit web/config.json. Add an object in examples with label and service, optionally year and standard. For example, add {"label":"Work permits","service":"cic.SRV03051"}. The first entry opens on a fresh visit. Any valid identifier in the two files is searchable regardless of the examples. Adjust resultsPerPage with a positive integer. Review sample-specific browser tests if changing the default. To add a cross-tool route edit related() in web/model.mjs and test the receiving tool.

If the publisher changes resource IDs, update both sources URLs and validate headers and channel codes before publication. The minimumServices and minimumStandards checks guard against truncated files. A disappearing year or loss of more than 10% of standards also blocks refresh. Review a schema change before accepting it. Source check time is UTC and separate from fiscal coverage. Git history retains earlier accepted snapshots.

Run these commands with Python 3.12 and Node 24 from the repository root.

```sh
# Optional live update, no key required
python3 scripts/refresh.py
# Offline checks and build
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
python3 -m http.server --directory dist 8000
```

CHROMIUM_PATH can select an existing Chromium executable. The smoke test serves dist/ at /servicepromise/. The build adds shared metadata, then the final site navigation pass. Keep dist/ out of Git.

The Pages workflow checks and deploys pushes to main. Pull requests test only. A scheduled run at 09:41 UTC on the fifth of the month, or a manual workflow dispatch on main, downloads both files and runs the checks before the bot persists web/inventory.json and web/status.json and deploys. A failed check leaves the previous publication in place. The separate schedule guard covers pages.yml and itself. Recreate it after renaming the workflow with `python3 scripts/add_schedule_guard.py --repository jsdyer/servicepromise .github/workflows/pages.yml`. Keep the hub catalogue, guide, visitor registration and watchdog probe for status.json checked_at in sync.
