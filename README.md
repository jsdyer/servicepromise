# Service Promise

[Compare federal service standards](https://coolcode.ca/servicepromise/) · [Federal IT incidents](https://coolcode.ca/servicepromise/incidents/)

<!-- coolcode:guide -->
Choose Passports, By mail and 2024–25 to compare 64.66% within 20 business days with a 90% target. Search in English or French. In Federal IT incidents, compare October 2026 with October 2025, then switch to fiscal year to date. The resolution percentages cannot measure website uptime.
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

## Historical federal IT incidents

The separate [Federal IT incidents dashboard](https://coolcode.ca/servicepromise/incidents/) compares five indicators reported by Shared Services Canada (SSC). It uses the [Critical Incidents catalogue](https://open.canada.ca/data/en/dataset/62f76982-ee86-43f5-90d5-146d9eeeded1), published March 18, 2020. The catalogue offers one rolling CSV in each official language. Their rows describe the same indicators. The October 2026 files were updated November 25, the metadata November 27 and downloaded December 18, 2026. Only the [English resource](https://open.canada.ca/data/dataset/62f76982-ee86-43f5-90d5-146d9eeeded1/resource/63ad98ed-d163-4834-a532-29307e99da24/download/critical-incident-report-en-october-2026.csv) supplies the figures. The [French resource](https://open.canada.ca/data/dataset/62f76982-ee86-43f5-90d5-146d9eeeded1/resource/2d0032c2-1791-495d-82d7-c9af2ef201d7/download/critical-incident-report-fr-octobre-2026.csv) contains contradictory labels, including an October percentage associated with a legacy email count.

[Check October 2026](https://coolcode.ca/servicepromise/incidents/#metric=ssc&month=2026-10&period=monthly). In English CSV row 349, SSC reported resolving 44.44% of critical incidents under its control within four hours, 15.56 percentage points below the CSV reference of 60%. October 2025 was 81.82%, a difference of 37.38 points. Choose Fiscal year to date to compare the publisher’s April–October values (53.19% in 2026 and 56.72% in 2025). Underlying volumes are unavailable. Do not average the monthly percentages or infer how long any online service was unavailable.

| Dashboard key | CSV measure | Rows | Observed months | CSV target |
| --- | --- | ---: | --- | --- |
| ssc | Resolution of SSC-controlled critical incidents | 91 | Apr 2019–Oct 2026 | 60% within 4 hours |
| email | Critical incidents affecting legacy email | 91 | Apr 2019–Oct 2026 | Under 90 per year |
| centres | Critical incidents affecting legacy data centres | 91 | Apr 2019–Oct 2026 | Under 20 per year |
| internet | Restoration of critical enterprise internet outages | 62 | Apr 2019–May 2024 | 99.5% within 4 hours |
| restoration | Restoration of critical incidents affecting legacy data centres | 13 | Apr 2019–Mar 2020 and Apr 2022 only | 50% within 12 hours |

The catalogue links no separate data dictionary. The [DataStore schema](https://open.canada.ca/data/api/3/action/datastore_search?resource_id=63ad98ed-d163-4834-a532-29307e99da24&limit=1) types all nine source columns as text. The metric and target columns define the comparison in this specific release. We also checked [Table 4 in SSC’s 2025–26 Departmental Results Report](https://www.canada.ca/en/shared-services/corporate/about-us/transparency/departmental-results-reports/2025-26/departmental-results-report-2025-26.html#fn8-rf), published November 6, 2026. Its annual figures for the same labelled indicator are 56.04%, 55.04% and 54.81% for 2023–24 through 2025–26 respectively. The March CSV fiscal-to-date values are 55.80%, 55.04% and 57.81%. The sources do not explain the discrepancies. The tool displays the annual report alongside the CSV without replacing either value.

- The [archived CSV](https://coolcode.ca/servicepromise/editions/ssc-2026-10.csv) preserves the publisher’s exact bytes. The [normalized JSON](https://coolcode.ca/servicepromise/editions/ssc-2026-10.json) retains dataset and resource IDs, dates, URLs, SHA-256, source row numbers including the header, unmodified labels and source values. There are no individual incident IDs. Use Metric + Fiscal Year + Fiscal Period as the observation key. The fiscal year starts in April.
- The source changes date order and percentage punctuation. Month labels include spelling variants. The importer checks the month against both date formats and keeps the original Date and Month. Dates identify the reporting period, not the day of an outage. Percentages use percentage units whether the percent sign appears or not.
- “No Critical Incidents” and its spelling variants, including “No Critical”, remain text-only observations. [A reported zero](https://coolcode.ca/servicepromise/incidents/#metric=internet&month=2019-08) is numeric. A missing observation has no row. We do not interpolate, combine series or infer a service was discontinued.
- The two count series contain percentages in their April 2022 cumulative fields. We keep those strings without converting units. When all months from April contain numeric counts, the tool compares their sum with the stated cumulative count. It flags 10 data centre and 6 email discrepancies. In [October 2026](https://coolcode.ca/servicepromise/incidents/#metric=centres&month=2026-10&period=cumulative), seven monthly data centre counts total zero, but SSC reports one year to date. These differences are unresolved.
- The dashboard loads one local file. Filters run in the browser. Share links encode the key, month and column in a fragment. The selected-series download contains the full history for that one indicator and the source details.

Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). The licence permits retaining and adapting the released indicators with attribution. This independent presentation makes no claim of endorsement.

## Link to another tool

The fragment accepts service=DEPARTMENT.SERVICE_ID, optional year=YYYY-YYYY, standard=STANDARD_ID and lang=fr. Missing year selects that service's newest period. An unavailable explicit record shows a notice. An inbound q parameter opens search for a public term, for example [search study permits](https://coolcode.ca/servicepromise/#q=study%20permit).

- [Study permits](https://coolcode.ca/servicepromise/#service=cic.1428&standard=1714), [visitor visas](https://coolcode.ca/servicepromise/#service=cic.1423&standard=1712), [Super Visas](https://coolcode.ca/servicepromise/#service=cic.1423&standard=1713) and [work permits](https://coolcode.ca/servicepromise/#service=cic.SRV03051) pass the correct program to IRCC Processing Time History. Pick a country there to see estimates.
- [EI](https://coolcode.ca/servicepromise/#service=esdc-edsc.1003&standard=931) links to EI Desk. [Child benefit](https://coolcode.ca/servicepromise/#service=cra-arc.1107) links to the benefit-specific payment calendar.

## Expand or customize

Edit web/config.json. Add an object in examples with label and service, optionally year and standard. For example, add {"label":"Work permits","service":"cic.SRV03051"}. The first entry opens on a fresh visit. Any valid identifier in the two files is searchable regardless of the examples. Adjust resultsPerPage with a positive integer. Review sample-specific browser tests if changing the default. To add a cross-tool route edit related() in web/model.mjs and test the receiving tool.

If the publisher changes resource IDs, update both sources URLs and validate headers and channel codes before publication. The minimumServices and minimumStandards checks guard against truncated files. A disappearing year or loss of more than 10% of standards also blocks refresh. Review a schema change before accepting it. Source check time is UTC and separate from fiscal coverage. Git history retains earlier accepted snapshots.

### Update the separate IT edition

Run `python3 scripts/ssc.py` to look up the public catalogue and check the English CSV against the reviewed snapshot. This optional read-only command checks resource identity, licence, byte length, structure, coverage, units, thresholds and digest. It never replaces a file. The monthly Service Inventory workflow continues to update only annual service standards. The historical IT edition requires human review because of the coverage changes, mixed units, label discrepancies and conflicting cumulative totals.

For a new edition, retrieve the English CSV via the resource URL returned by the [catalogue API](https://open.canada.ca/data/api/3/action/package_show?id=62f76982-ee86-43f5-90d5-146d9eeeded1). Save its original bytes under a new dated filename in `web/editions/`. Preserve the prior file. Check against the French edition and DataStore results. Review the source metadata, digest, expected coverage, original labels and units in `scripts/ssc.py` before updating them. Keep old JSON downloads reproducible by retaining the preceding normalized edition under its dated filename when advancing the builder. Update the edition and caveats in `common-pages/`, the dated fetch and labels in `web/incidents.mjs`, the calculations and tests, this guide and `tool.json` together. Keep the incident path and source row links distinct from annual inventory IDs.

Run the offline checks below. Open the built `incidents/` route at desktop and phone widths. Verify the monthly and fiscal comparisons, source row links, downloadable files, coverage gaps and retained historical editions against upstream data. Publish through the existing Pages workflow. Synchronize the catalogue, README and incident use case in the hub and repeat browser checks on the deployed site.

### Test and publish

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
