# VESA Costing 360 - Build / Acceptance Log

## 2026-10-18 — G5-01 Costing short identity and seven actual section Chromium LIVE

At application source `4fbb7efa1f326c1e93c1bde798a63a5445a2484f`, the one shared VESA header remains while page-side titles read `Costing 360` without duplicate VESA 360 kicker. All original CostingEngine/margin/FOB/commission/import/saved copy/offline/Excel/PDF unchanged. [Feature full Node/Python Chromium + 19 opened-route suite #39111844125](https://github.com/venkatbangla-boop/vesahost/actions/runs/39111844125) SUCCESS: 19 routes, 38 sessions, 334 screenshots, 7 Costing opened tabs (390/1440), 0 issues. [Pages #39111979312](https://github.com/venkatbangla-boop/vesahost/actions/runs/39111979312), [public exact bytes #39111979159](https://github.com/venkatbangla-boop/vesahost/actions/runs/39111979159) SUCCESS. NEXT G5-02 Packing actual forms/reports/focus/mobile per [portfolio proof](../portfolio/25_G4_W4_COMPLETE_AND_G5_ACTIVE.md).

---



## LIVE DEMO ACCEPTED — 2026-10-15 (Bangladesh time)

**Status: `DEMO LIVE` — owner-authorized personal showcase only; not approved for live commercial SaaS, confidential records or production business transactions.** The earlier feature-branch-only and external release HOLD sections below are retained as historical checkpoints and continue to apply to **commercial** hosting and buyer/factory approval, not to this isolated personal demonstration.

- **Authorized path:** [Login](https://vesaent.com/login/) → [VESA App Centre](https://vesaent.com/apps/) → [Costing 360](https://vesaent.com/apps/costing/). App Centre has exactly one new Costing tile; AQL, PPM and TNA retain their existing routes. Application login is browser-local and is not server-side security.
- **Source promotion:** feature branch was fast-forwarded to public `main` at `c7455ad89b5ca2add7b35a0e323cdb207811bd05`, after source CI [38620428421](https://github.com/venkatbangla-boop/vesahost/actions/runs/38620428421) completed **SUCCESS**. Later main commits changed the live-smoke workflow only; application source code and frozen domain engines were unchanged.
- **Actual Pages deployment:** [Pages run 38620818355](https://github.com/venkatbangla-boop/vesahost/actions/runs/38620818355) completed **SUCCESS** for the promoted application source.
- **Live URL and exact version/byte verification:** [VESA Costing demo live smoke 38621067300](https://github.com/venkatbangla-boop/vesahost/actions/runs/38621067300) completed **SUCCESS**. Its actual runner fetched `https://vesaent.com/apps/costing/`, `/apps/`, versioned `/js/app-catalogue.js`, `/service-worker.js` and `/login/`. Exact Costing HTML, App Centre HTML, catalogue JS and worker JS bytes matched the checked-out `main` source (smoke checkout `9936c87db6a7f250391f8dfbbebd45c6bd5eeca3`). Login form and Costing registration were present; all AQL, PPM and TNA public routes returned success.
- **Prior browser acceptance:** Actual real-checkout source CI proved no-margin arithmetic, import rejection, saved-record recovery, real 7-sheet Excel, seven draft reports/A4 PDF, English/Bengali/Hindi/Tamil, dark/light and responsive/keyboard controls, root offline cache activation and offline Excel/report record reopening; cross-app source/browser regressions passed. Human real-device, factory, buyer and source-commercial approvals are not claimed.
- **Usage restriction:** Only fictional/demo records. Do not enter real buyer/factory/customer data, sensitive prices, orders, passwords or other confidential information. Browser-only records require deliberate downloaded backups. GitHub Pages terms still disallow using this deployment to run a commercial SaaS or other prohibited business hosting.
- **NEXT ACTION:** Portfolio item 1 has reached `DEMO LIVE` under this restricted scope. Begin item 2, TNA Garment Merchandising Rework, using its already recorded queue and existing TNA blueprint; audit the current TNA interface and preserve CPM, baselines, saved records and PPM/AQL contracts.


## 2026-10-15: owner-authorized **demo-only** promotion candidate

The owner expressly requested publishing the completed **personal VESA Costing 360 demo** from the verified feature branch to GitHub `main` under **Login → App Centre → Costing 360**. This is release authorization for **a static, non-commercial showcase/demo**, not authorization to offer paid/commercial SaaS or run real buyer/factory financial operations on GitHub Pages. Official hosting limitation: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits.

**Login and records:** Browser-local login is a UI convenience, not real server access control; the public repository/static pages can be fetched directly. Demo users must use fictional data only and must not enter confidential buyer, customer, factory or commercial rates. Records stay in the user's local browser; downloadable copies are required for recovery.

**Actual tested release candidate:** [GitHub Actions Costing run 38620428421](https://github.com/venkatbangla-boop/vesahost/actions/runs/38620428421) completed **SUCCESS** at `0ef5ddbfa29c9749006fcf87b8ad7e6724af3026`: pure domain and import checks, syntax, TNA date/storage, PPM 168-checkpoint baseline, AQL sampling/portable invariants, real login/App Centre/Costing, all seven report downloads/PDF, Excel file flows and offline asset recovery, four-language/theme/mobile/keyboard tests and cross-route browser checks. The root service-worker cache was versioned and App Centre scripts cache-busted; the previous three app engines, storage formats and acceptance rules remain unmodified. Later branch additions contain only this release record and the post-Pages static-integrity workflow.

**Pre-publication verdict:** `DEVELOPMENT VERIFIED` for the above tests; **DEMO NOT YET VERIFIED** until main fast-forwards, Pages finishes and the served URL/version matches source. Full human/physical buyer or factory acceptance is not being claimed. If hosting is used for commercial SaaS or real business operations, the prior Pages prohibition still applies and compliant hosting is required.

**NEXT ACTION:** Fast-forward `main` from the audited tested candidate with expected SHA guard; inspect Pages deployment and the public Costing/App Centre/Login routes before changing status to `DEMO LIVE`. Preserve this work item; next development application is TNA Garment Merchandising Rework.


**Source of requirements:** `VESA_COSTING_360_VSCODE_HANDOVER.zip` and its ten Costing blueprint documents. Separate 15-app master roadmap is a *planning reference*, not a claim that other applications are built.

**Historical status (2026-10-14):** `CONDITIONAL - FEATURE BRANCH ONLY`. The updated 2026-10-15 personal-demo acceptance above supersedes this **for non-commercial demo publication only**; human/factory/buyer approval is not claimed.

## Ownership and boundaries

- `apps/costing/index.html`: single HTML page containing Costing's pure calculations, local storage, report logic, UI and synthetic training fixture.
- `apps/costing/tests/costing.test.cjs`: deterministic contract tests.
- `js/app-catalogue.js`: one app descriptor for `/apps/costing/`.
- `js/preferences.js`: four language App Centre labels.
- Shared `js/vesa-workspace-shell.js`, `css/vesa-workspace.css`, auth and VESA UI contracts remain unchanged.
- Existing TNA, PPM and AQL data/calculations, CNAME, root service worker, homepage and login remain unchanged.

## Calculations and safeguards

- Cost line USD/pc = input quantity * (1+waste%) * input rate / input units per USD; PER_ORDER charges divide by order pieces.
- No-margin FOB policy, with explicit NONE / IN_FOB / SEPARATE commission.
- Invalid or missing rate, unit, quantity, FX, source or commission-policy evidence blocks complete user quote.
- Knit cut area × approved GSM / 1000; woven approved marker ÷ garments; documented waste/shrink, no fabricated consumption from GSM alone.
- Alternative sourced fabric offers, revision snapshots, browser-local saved copies, 7 synthetic draft report variants, and CSV/Excel flows.
- Evidence is self-entered and not independent buyer/factory certification. Demo fixtures contain no real names, rates or orders.
- A landed additional charge in alternative offers is shown for comparison but cannot be applied directly to replace the cost line; add separate sourced commercial/landed cost lines.
- Full workbook import/export requires the checked-in TNA local Excel vendor library; no runtime CDN or uploading data.

## Resume verification (2026-10-14, current session)

- GitHub branch `feature/costing-360` now contains the full 7-sheet template as embedded source in `apps/costing/index.html` and the licensed offline spreadsheet library at `js/vendor/xlsx.full.min.js` with `js/vendor/xlsx.LICENSE.txt`. Existing TNA vendor copy stays unchanged.
- **21/21** source ZIP tests PASS; **10/10** independent single-HTML domain tests PASS.
- Browser smoke in a **mocked shared-shell environment**: **15/15** checks PASS, not a substitute for real platform route testing.
- Browser workbook-template Download: original 7-sheet `VESA_COSTING_INPUT_TEMPLATE.xlsx` downloaded byte-for-byte; SHA256 `18fc62add140ef575cab8e48e49fad37288b7509902faf29d831acda1afcce7f`.
- New HTML/Excel/vendor assets committed to feature branch. Actual third-party XLSX library **runtime import/export of a populated workbook**, real VESA auth/shell, keyboard/zoom/theme, print reports and live deployment still need direct verification. These gates remain conditional, not accepted.
- User-approved queue changed: **after Costing, TNA garment-merchandiser rework**, then Packing & Container, Order & Commission and other applications. Canonical request: `docs/tna/GARMENT_MERCHANDISING_REWORK_QUEUE.md`.
- **Current release verdict: CONDITIONAL — DO NOT MARK DEMO LIVE.** No public URL or branch merge claim.

## Verified development evidence (2026-10-14)

- Supplied standalone costing source Node suite: **21 PASS / 0 FAIL**.
- Generated single-HTML Node domain, quote, provenance, import-schema, backup and reports suite: **10 PASS / 0 FAIL**.
- Browser rendered-content automation, with a minimal simulated VESA header/auth/preference environment: **15 PASS / 0 FAIL** including quote formulas, auto-save and reload, restore, source offers, revisions, report, calculation tool, EN/BN/TA, layout at 320/390/768/1280 and JS error console.
- This was **a simulated shared shell, not a fully verified login/App Centre/actual GitHub Pages environment**. It cannot count as shared-platform integration acceptance.
- C-G00–C-G09 core workflow coverage is conditional pending actual deployment/runtime and complete workbook import/export, theme/zoom/keyboard/reports checks. **C-G10 release gate not accepted**.
- Human UAT remains unperformed for new Costing app. Existing VESA human UAT status is not changed.

## Release conditions / Next exact action

1. Run `node --test apps/costing/tests/costing.test.cjs` on a fresh checkout and verify against the tested source candidate.
2. Run local HTTP browser login → App Centre → Costing with actual shared scripts and VESA theme controls. Confirm no duplicate nav, no overflow, native downloads and local offline recovery.
3. Validate workbook Excel input against supplied 7-sheet template and the bundled vendor library, including safe rejection of macros/formula-bearing inputs and invalid data.
4. Test real source-ledger/offer provenance, unapproved quote state, all 7 reports, 4 language menus and saved-copy failure paths.
5. Run focused TNA/PPM/AQL/shared-shell tests, security/source scan and full relevant cross-app regression on release candidate.
6. Only after acceptance, safely fast-forward or merge into main for personal non-commercial demo (if actual hosting terms permit), and verify live version/URL before marking `DEMO LIVE`.
7. Next application after Costing: **TNA 360 Garment Merchandising Rework** (see queued source request), then APP-01 Packing & Container 360.

**Rollback:** feature branch can be discarded without changing main; after publication revert the exact app/catalogue/locale commits without clearing any browser records.

## Continued focused verification — 2026-10-14

- Corrected the repository-relative Node test path and committed the 11th Excel no-margin / source-revision regression test; local command `node --test apps/costing/tests/costing.test.cjs` **11 PASS, 0 FAIL** (on the reconstructed Costing app source and tests).
- Strict browser fixture test **PASS**: saved-copy download/restore as a separate record; invalid 6% imported workbook margin rejected without changing prior records; valid 0%-margin workbook accepted with style `SOURCE-STYLE-25` and source revision `QUOTE-REV-06` preserved; missing commission policy evidence surfaced. Tests ran against synthetic records and a simulated VESA shared shell, **not** a complete fresh repository browser flow.
- Source audit confirms centralized VESA `js/vesa-workspace-shell.js`, catalog, preferences, auth and CSS are separately owned. No changes to TNA, PPM or AQL runtime files. `main` stays unchanged for this checkpoint.
- **Release verdict: CONDITIONAL**. Still requires full true HTTP route test using real shared assets, real XLSX vendor runtime round-trip, cross-app regression, and policy-compliant hosting/live verification. No `DEMO LIVE` claim.
- **NEXT ACTION:** obtain the actual complete repo as a runnable local checkout or supported Work cloud-computer runtime, run real Login -> App Centre -> Costing browser integration with the checked-in licensed XLSX bundle, remediate any failures, then execute release acceptance; after Costing, proceed to the queued TNA garment merchandising rework.

## Real repository CI acceptance — 2026-10-14

**Verified GitHub workflow:** [Costing real checkout / end-to-end PASS](https://github.com/venkatbangla-boop/vesahost/actions/runs/38615777595) (commit `3942a90b456001ea9488c45e38d872c75418162c`).

- **PASS:** 11/11 Node Costing pure-domain tests on a fresh actual GitHub checkout.
- **PASS:** `node --check` across shared preferences, catalogue, auth, and workspace shell. This uncovered and corrected a prior malformed multilingual `js/preferences.js` object; the fix remains restricted to the Costing feature branch.
- **PASS:** Existing shared shell contract, TNA g01 shell, and AQL sampling Node checks. This is focused smoke evidence **not** proof that PPM/AQL/TNA full regression suites were rerun.
- **PASS:** 34 real Playwright browser assertions with the actual VESA shared sources and licensed local `xlsx.full.min.js`: deep-link login, App Centre tile, one workspace header, ordered commands, seven-sheet input template download, real Excel import/export, rejection of nonzero margin without replacing saved records, preserved source revision, CR01–CR07 report actions, safe draft report, local saved-copy backup/restore into a new identity, BN/HI/TA/EN switching, document overflow at 320/390/768/1024/1280, zero external requests and zero uncaught page errors.
- **Verification scope:** synthetic browser-local records on a GitHub Actions disposable runner. No buyer/factory approval, real quotation/source verification, paid backend or secure server authentication claimed.
- **GO for Costing source / local browser demo verification. NO-GO for `DEMO LIVE` on current commercial-use GitHub Pages site:** live public URL and hosting eligibility have not been established. Do not silently move this feature branch to public `main` or change CNAME/DNS solely based on tests.
- **NEXT ACTION:** Resolve publication eligibility and owner release gate; verify exact public route/version if a permitted demo release is arranged. Then begin the separately approved TNA 360 garment-merchandising rework, without confusing its business process with this Costing feature.


## Connected GitHub Work verification checkpoint — 2026-10-15

- **Real runner evidence:** [GitHub Actions run 38618432331](https://github.com/venkatbangla-boop/vesahost/actions/runs/38618432331) completed **SUCCESS** for source/test commit `7383cb78c2618a60f02f2a993c1fa731bd052a92`. The `costing-real-checkout` job and all its listed steps concluded success.
- Focused deterministic Costing calculations/imports, shared JS syntax, shared-shell/TNA G01/AQL A-G03 smoke checks, and real Chromium Login -> App Centre -> Costing/Excel tests all ran on the actual checkout. The browser script now additionally exercises all CR01–CR07 downloadable draft identities/non-approval statements, A4 PDF rendering, invalid selected saved-copy immutability, actual light/dark Settings, keyboard Enter/Escape File dialog flow, 320/390/640/768/1024/1280 responsive widths, mobile menu aria state, and saved-record immutability after language/theme/reflow.
- **Verdict:** `DEVELOPMENT VERIFIED` for these specified local/CI test surfaces, **not** buyer approval, physical UAT, external Excel desktop-reader certification, full TNA/PPM/AQL regression, or public release. Source costing calculation/storage modules unchanged in this patch. Public Costing status remains `CONDITIONAL / DEMO NOT YET VERIFIED`.
- **NEXT ACTION:** Treat release as an independent policy/authorization block, not a gate preventing the approved TNA garment-merchandising rework. Audit its existing source and approved workflow requirements before changing any TNA code.

## 2026-11-30 — Mobile line edit candidate (App Centre item 7)

- Before SHA `4f6607f`. Actual 320/390 touch-browser reproduction: the editing region is 264/334 px across and the table is 1,677 px wide; rate has an initial x-coordinate of 816 px; source reference 1,148 px. The user must repeatedly pan between the rate and its source. Both fields still accept edits, so only the narrow layout needs repair.
- File-level boundary: `apps/costing/index.html` UI renders one set of controls, with translated labels and stacked fields on small phones; keep desktop table and the existing delegated UI → record → validation → save/report flow. Frozen: markup for other sections, data model, arithmetic, policy, Excel, schema, and shared UI/worker. `apps/costing/tests/costing_real_e2e.py` exercises phone geometry and the actual rate/source edit/save/reopen. Shared cache packaging is the coordinating release's responsibility. Rollback: revert only this app-owned commit, no storage migration.
- Verified: actual Chromium touch edits at 320/390 keep all Cost Lines fields and labels within the screen, without horizontal pan; rate and source reopen unchanged after Save and reload. At 1440 the original wide table remains; other tables and the commission dialog retain their scroll regions. Full Costing browser/workbook/offline route PASS, 12/12 deterministic Costing tests PASS, `git diff --check` PASS. Physical Android and the existing app-level Spanish coverage remain separate from the proven touch Chromium and EN/BN/HI/TA regressions.

## 2026-11-30 — Spanish workflow copy candidate

- Baseline `ed1bc76`. Real phone-width Login with Spanish selected carried that preference through App Centre to Costing (`lang=es`), but still showed “Costing 360”, “Cost Lines” and “Add Cost Line”; the consumption dialog also used misleading literal translations for garment counts and shrinkage.
- Scope: `apps/costing/index.html` existing T/EXTRA Spanish UI dictionaries and the Home/editor labels that bypassed them; `apps/costing/tests/costing_real_e2e.py` demonstrates locale choice on Login, App Centre navigation, and the actual Costing title, start/edit labels, and consumption dialog. No translation or change of entered values, calculation rules, evidence, file contracts, report templates, root cache, or shared preferences. Rollback is the app-only locale commit.
- Verified: `costing.test.cjs` 12/12 checks the Spanish key set against English and confirms the existing single-shell title; `costing_real_e2e.py` PASS including 390×844 Chromium touch Login → App Centre → Costeo 360, Spanish start/edit/source/garment inputs, unchanged synthetic record values, and the original XLSX/PDF/offline paths. The browser fixture waits for Settings' native close event before taking keyboard focus; no shared runtime was changed. Legacy inline offer/source notes, domain/import errors and print/export headings are outside T/EXTRA and still include English.

## 2026-11-30 — Actual CR01 PDF workflow audit

- Baseline `32a00c0`. 25 explicit prices and source references were entered via the user form and saved/reopened. The actual Print window showed all costs, but default portrait print split decimal values and labels across lines; the issue was repeatable on the live-source tree.
- Scoped to the Costing report content formatter/print CSS and corresponding unit test. Added explicit A4 margins, unbroken numeric cells, better CR01 column sizing, and repeated table headers. No calculation, policy, validation, input, record, or export schema changes. The final PDF kept draft and independent verification warnings.
- Compared actual two-page print: all 25 entered description/source pairs, first line 1.100000 USD/pc and remaining 24 lines at 2.000000 USD/pc, quantity 120, independently calculated no-margin FOB 49.100000 USD/pc and total 5,892.000000 USD. No remote, real customer record, or print device claim.
