# VESA 360 redesign checkpoint

**2026-12-02 | Phase 0 started | Current production `1a2af2d001f0b7ac2c555079171ed58e79d9f35a` | Roadmap commit `900083dfd4bb22ec4c51bc33a258642689f16af6`**

Read [the roadmap](VESA_HUMAN_FIRST_REDESIGN_ROADMAP.md) and the [unified contract](VESA_UNIFIED_UI_CONTRACT.md). App inventory reconciled against all 22 enabled app IDs in `js/app-catalogue.js`. Existing App Centre already has useful task-first descriptions, category filters and localized search. Cards are visually similar and currently have no app-specific icon. Keep the task-first words and add a distinct visual cue; do not duplicate buttons.

## Patch H0-01 — App Centre discovery icons only

| Path | Ownership and intended impact |
| --- | --- |
| `js/vesa-app-centre.js` | Display-only explorer owns immutable app-ID-to-SVG-glyph mapping and renders it inside the existing native links. Inputs: trusted registered IDs, not query text. No new state, storage or navigation. Unknown future IDs get a generic icon. |
| `css/vesa-app-centre.css` | Catalogue-only style owns compact icon placement, theme colors and narrow width. No change to shared shell or task link structure. |
| `apps/index.html` | Keeps the existing shell and catalogue mounting flow; bumps only the two catalogue asset URLs so installed clients refresh. |
| `service-worker.js` | Root offline cache owns app shell assets; precache the exact new URLs and bump cache identity, keeping old aliases for upgrading tabs. No homepage bytes, routing, other app changes or data changes. |
| `tests/vesa-human-first-catalogue.cjs` | Candidate browser proof only, with synthetic demo session, never writes business data. |

Call flow: App Centre route -> registered catalogue -> existing explorer -> glyph and unchanged task link; root service worker caches the same versioned URLs. Validate 22 distinct glyphs and destinations, label and focus preservation, two phone widths and desktop, all five locales, task alias routing, and warm-cache/offline refresh. Compare before/after first-card and overall width; check representative existing operations. Roll back via the exact approved patch paths and a fresh cache ID. Frozen: registry IDs/URLs, auth, locale choice, app engines, records, reports, public pages/SEO and approval semantics.

**Next:** lock worker, complete clean checkout, measure baseline then implement H0-01 on the redesign branch. After candidate proof, record exact outcome, then audit first-use AQL, PPM and TNA. Nothing in this phase is live yet.

## 2026-12-02 · H0-01 verification update

- App Centre icon candidate verified: 22 distinct cards, five locales, 320/390/1440 widths, fresh offline reload and task-search integration. This is one shared App Centre improvement, not 22 completed app redesigns. Warm upgrade and production release still pending.
- AQL's existing stage and save/restore browser suites pass on unchanged app source. This is baseline proof, not a redesign release. AQL first-use redesign is next, then PPM and TNA. No complete app redesign released yet.

## 2026-12-02 · Staged H0-01 and release gate

- Exact staged implementation commit: `73d8bca1db668927915be42eb942d6c48ff014b8`. Same-origin Chromium warm upgrade from root cache v143 to v144 passed: existing 22 cards gain icons after update; all 22 icons remain on offline reload. Main and production remain unchanged.
- Product acceptance: feel like one premium app, not a collection of websites. A common compact application shell, purposeful app identities, action-first workspace, coherent state/controls and calm visual density. Icons pair with text, repeated guidance moves behind on-demand Help, motion is purposeful/reduced-motion friendly, and forms fit phone and desktop without harming access. No decorative content before the operator's core task. Use original brand, data and business gates.
- Next AQL: decide the UI change against the actual app entry and inspection flow screenshots; do not remove warning/approval text or change sampling. Then PPM, TNA and all other roadmap apps. Do not promote a partial milestone: owner requests two documented complete desktop/mobile verification passes across all 22 before going live.

## H1-01 · AQL entry staged, not live

- Commit `1b70175fb8b25372d447d8d0f4c3ae863f6eba2e`: primary action is 96 px higher at 320 and 58 px higher at 390. Desktop at 1440 unchanged, five commands stay put in the same reading order, and keyboard opens the real form.
- Passed AQL inspection/stage, save/restore and worker rollback/upgrade; shared-shell parity; 15 App Centre viewport and locale cases; PPM offline 168 checks; TNA 27-asset manifest and offline 32 assortments, save/reopen and XLSX. No engine/data changes.
- Next: PPM first-use home audit against real save/reopen, then TNA quick plan. Continue full roadmap; no partial production promotion.

## H2-01/H2-02 · PPM and TNA mobile entry staged, not live

- Exact commit `fc020db8c3b7b73e508406b24d65862e03695997`. At width 320, PPM New moves from y338 to y218 and TNA New from y387 to y310. At 390 the gains are 82px and 64px respectively; both remain unchanged at 1440px. Existing action order, training, local-storage guidance and keyboard activation remain.
- PPM Home new/save/reopen/Bengali and offline 168 checkpoints passed. TNA offline asset graph, Quick/Full drafts, 32 assortments, XLSX and Order Master save/reopen passed. These are entry-screen improvements, not completion of either deeper workflow or of the full suite.
- Next: compare first editable steps, useful input labels and unblock/recovery states in AQL/PPM/TNA before broadening to Phase 2. Retain human-first task sequence and final all-app two-pass release lock. Main untouched.

## H3-01 · PPM editor labels staged

- Commit `5e711fe49231d60b6de6f816ad6173214e80c7bd`. Linked 26 translated meeting-detail captions and four quick header captions to their actual controls. Native label activation focuses the underlying field. No rendering order, engine, data-bind, reports, locked state or workflow logic changed.
- Real Chromium comparisons at 320/390/1440 in English and Bengali verified all 30 associations and no layout overflow. PPM home save/reopen, 168-check workflow + blockers, 40 generated PDFs plus 12 language/theme/zoom checks, and offline focus/recovery all passed. Main not touched.
- Next H3-02: AQL Setup mobile evidence/criteria discoverability, preserving inspection and data/approval safeguards. Then TNA active Quick plan, then production/orders and later waves. Check two complete desktop/mobile passes before any production promotion.

## H3-02 · AQL active criteria access staged

- Commit `43f13dd95fbd6371baab187eb536566c53f7377f`. In a new synthetic Final Inspection, the criteria control is 56px sooner at 320 and 34px sooner at 390; desktop stays unchanged. Keyboard opens the real criteria dialog and all three existing companion actions and save warning stay visible. No sampling, status, data or approval behavior changed.
- Actual AQL stage, restore, worker rollback/upgrade, shared-shell and 15 App Centre language/width checks passed. Main unchanged.
- Next H3-03: active TNA Quick Plan, not the practice example. The synthetic real plan's order sheet begins at y707/611/510 at 320/390/1440; its first editable input is y1833/1532/1092. Compact active mobile identity/metrics and create an obvious route to real editable details while keeping order identity and unsaved indicator visible, preserving reading order, local storage and print behavior. Continue to Phase 2 after the core gate.

## H3-03 · TNA active Quick Plan on mobile

- At 320px/390px the Master Sheet starts at y446/y405, previously y707/y611; at 1440px y510 remains unchanged. The existing draft save warning, plan identity, metrics and their reading order stay visible. The first editable As Of Date filter is not the Order Master.
- Real synthetic Quick Draft screenshots at all three widths, same 27-asset offline graph, Quick/Full and 32 assortment rows, offline XLSX, sourced-date revisions, and browser save/reopen passed. Active mobile screen CSS and exact scoped cache updates only. No app logic, other apps, print styles or production changed.
- Next: review actual activity-edit affordance and baseline the Factory Capacity Booking and production/orders wave. Core improvements staged do not constitute full apps or release certification. Two full desktop/mobile passes remain required.

## H4-01 · Factory Capacity Booking first action

- At 320/390 widths, Add factory week moves from y241/y212 to y162/y142; desktop remains y129. The existing 44 px action, native focus on the factory field, and local-only and unconfirmed-capacity guidance are retained. Only narrow-screen app CSS and the root offline cache identity changed.
- Seven domain checks and real browser login, save/reopen, shortage blocking, hold/cancel, concurrent booking protection, copy, XLSX and printed PDF passed; five locales at seven widths had no overflow. App Centre's 15 layout/locale cases and fresh offline reload passed.
- TNA follow-up: the existing Edit Activity command opens and closes the real editor at all three widths, but its first row sits at y2212/y1805/y1426 after a Quick Draft. That is separate from the As Of Date filter; an earlier, accessible activity-edit path still needs work.
- Next: baseline Production Tracker and Purchase Order, then Packing Container. Continue full workflow and release gates; nothing promoted.

## H4-02 · Production Tracker entry and Purchase Order baseline

- Production Tracker's New Production Record rises from y446 to y319 at 320 and from y387 to y300 at 390; desktop remains y293. The 44 px target, editable PO focus on Enter, action order, and demo warning remain. Change is mobile Home CSS only plus the root cache identity.
- Production domain, saved copy and report/reference checks passed; Chromium confirmed daily/WIP corrections, reviewed PO/TNA guards, native XLSX/PDF, portable copy and keyboard interaction. App Centre fresh offline and 15 viewport/language cases passed.
- Purchase Order baseline: New is already at y209/y185/y178 at 320/390/1440, and Enter focuses PO Number. Unmodified PO logic passed Chromium source/line, acknowledgement, shipment, immutable revision, export and restore. Prioritize its active edit flow rather than recosmetizing the Home CTA.
- Next: audit the active PO first action and Packing Container. All 22 workflows and two full passes still gate production.

## H4-03 · Packing active workspace and Purchase Order edit audit

- Packing Add PO Line rises by 224 px at 320 and 164 px at 390, keeping the 44 px control and Style focus. Desktop and Home are unchanged. The two-column mobile toolbar retains every existing button, source and unsaved status, with the eight section tabs in the same order.
- Six Packing domain checks and three Chromium workflows passed: mixed cartons, immutable freeze, reload, XLSX, PDF, copy, eight sections, and local PO–packing check. App Centre fresh offline plus 15 configurations passed.
- The unchanged Purchase Order active Add Line is y1099/y965/y563 at 320/390/1440; the editor correctly focuses Style. Prioritize this screen next, preserving the draft and source warnings. No workflow has been promoted.

## H4-04 · Purchase Order active line entry

- In a real synthetic PO draft, Add Line moved 206 px earlier at 320 and 165 px earlier at 390. Desktop stayed y563 and Home stayed unchanged. Native 44 px targets, Style focus, all source/draft warnings and action/tab order were retained.
- Chromium source/order/line, acknowledgement, shipment, revision, XLSX/PDF and copy/restore passed. App Centre fresh offline and 15 locale/viewport cases passed; only active narrow-screen CSS and root cache identity changed.
- Next: Order & Commission agreement-to-line-entry workflow, then the rest of commercial tools. Completion still requires two all-app passes; no deployment.

## H5-01 · Order & Commission active agreement entry

- In a real synthetic order, Edit Agreement moves y960→802 at 320 and y831→768 at 390, with desktop steady at y581. The Summary agreement action rises equally. Home is unchanged; all sources, notices, control order, 44 px targets and native source-field focus remain.
- Domain and Chromium covered agreement, earning/invoice/receipt differences, amendments, exports and restore; guided workflow opened all ten actual sections at three widths without record writes. Fresh offline App Centre and 15 viewport/locale cases passed.
- Next: LC & Payment first sourced action, then Costing and Buyer CRM. Nothing live; two all-app release passes remain.

## H5-02 · LC & Payment mobile first actions

- New LC moves y522→360 at 320 and y464→341 at 390. Active Add Event moves y1109→896 and y921→822. Desktop stays y320 and y552. Warnings, 44 px actions and native Event Type focus remain.
- Domain and Chromium verified sourced LC dates, bank amendments, disputed documents, partial settlements and separate charges, XLSX/PDF, save/restore, corrupt-copy rejection, and four language/viewport checks. Fresh offline App Centre and 15 language/viewport checks passed. No live changes.
- Next: Costing and Buyer CRM. Two complete all-app passes still gate release.

## H5-03 · Costing editor first actions on mobile

- In a real new synthetic Costing draft, Style Number moves y1276→993 at 320 and y1159→945 at 390. Add Cost Line moves y1117→834 and y1000→786. Home and desktop are unchanged; the draft warning, command order, labels and 44 px action heights are retained. Style entry still requires scrolling.
- Domain and real Chromium verified source-backed rate edits, XLSX import/export, margin rejection, draft reports, saved records, locale and offline reload. Fresh App Centre offline and 15 locale/viewport checks passed. No live changes.
- Next: Buyer CRM first due action; the two full 22-app verification passes are still pending.

## H5-04 · Buyer CRM active contact and follow-up entry

- In a real synthetic buyer record, Add Contact rises y1096→819 at 320 and y1009→763 at 390. Add Follow-up rises y1130→845 and y1009→763; As-of moves earlier by the same amount. Home and desktop remain unchanged. Privacy/source warnings stay visible; order, 44 px targets and keyboard field focus are preserved.
- Three domain/restore/reference groups and Chromium passed contact privacy, duplicate prevention, sourced pipeline, local follow-ups and backup handling. Local-date checks passed yesterday/today/tomorrow and exported states. Fresh offline App Centre and 15 cases passed.
- Next: Materials and development, starting Fabric Supplier Comparison. Entire-suite verification and live release are still pending.

## H6-01 · Fabric Supplier Comparison first actions on phones

- A new sourced comparison brings Add Supplier Offer from y1154→831 at 320 and y947→725 at 390. Comparison As-of moves y1189→866 and y982→760. Desktop stays y562/y597; Home and 44 px action targets, full warnings and native field focus remain unchanged.
- Three Node suites and real Chromium covered sourced offers, incompatible GSM/specs, explicit landed charges, manual decisions, copy/restore, exports and four locales. Roomier desktop layout and the underlying evidence gates were not changed. Fresh offline App Centre plus 15 cases passed.
- Next: Fabric & Trims. No live changes; two all-app passes remain required.

## H6-02 · Fabric & Trims active material actions on phones

- In a new sourced register, Add Material moves from y1208→895 at 320 and y975→831 at 390. Add Booking moves y1244→931 and y975→831. Home and desktop stay unchanged. Full warning, source rules, control order, 44 px targets and native Material Type focus remain.
- Node and Chromium verified BOM, booking, receipt QC holds, lots, allocation, reservations, stale BOM rejection, XLSX/PDF, portable copy and reviewed local references. Four languages, fresh App Centre offline and 15 catalogue cases passed.
- Next: Factory & Vendor. Nothing live; two complete all-app verification passes remain required.

## H6-03 · Factory & Vendor certificate entry on phones

- Documents Add Factory Site moves y1185→825 at 320 and y904→746 at 390. Once a site exists, Add Certificate moves y1185→825 and y939→780. Desktop stays y577 and Home is unchanged. The full certification notice, site prerequisite, 44 px controls and native focus remain.
- Three Node suites and Chromium cover sourced declarations, date-only expiry, internal onboarding, reviewed reference, asymmetric authority, save/restore and XLSX/PDF. App Centre fresh offline and 15 language/viewport cases passed.
- Next: Product Development. Nothing published; two full all-app verification passes still gate release.

## H6-04 · Product Development colourway and task entry on phones

- A new sourced concept raises Add Colourway and Add Task from y1332→947 at 320 and y1134→837 at 390. Desktop stays y667 and Home is unchanged. Both full draft notices, command order, native input focus and 44 px controls are retained; 320 still requires scrolling.
- Domain and real Chromium verified draft colourways, tasks, image boards, immutable source revisions, decisions, safe copy/reopen and corruption rejection in four languages. Fresh offline App Centre and 15 viewport/locale checks passed.
- Next: Tech Pack & Spec. No live changes; two full all-app verification passes remain.

## H6-05 · Tech Pack & Spec first measurement actions on phones

- In a sourced synthetic tech pack, Add POM and Add Grade move y778→681 at 320 and y702→636 at 390. Desktop stays y505 and Home is unchanged. Status, 44 px controls, Code focus and all sources, units and approval gates remain.
- Domain and Chromium checked POMs, explicit grades/tolerances, source evidence, chart discovery, revisions, exports and restore. Fresh offline App Centre, four app languages and 15 catalogue cases passed.
- Next: Sampling & Approval. Include the owner-approved colorful 3D App Centre icon set as its own bounded patch in this same redesign before the two complete test passes. Nothing live.

## H6-06 · Sampling & Approval request entry on phones

- In a sourced synthetic request, Add Buyer Category and Add Sample Round both move y1143→868 at 320 and y922→786 at 390. Desktop stays y559 and Home is unchanged. The full notice, keyboard order, first fields and 44 px controls are retained; the 320 px view still needs scrolling.
- Domain and real Chromium cover dispatch and receipt, rejection/resubmission, immutable records and source revisions, reviewed references, XLSX/PDF, copy/reopen and four languages. Fresh App Centre offline and 15 catalogue cases passed.
- Next: Label & Artwork Approval. Nothing live; approved icon integration and two full all-app verification passes remain.

## H6-07 · Label & Artwork Approval actions on phones

- Summary Add Revision moves y1434→1108 at 320 and y1272→990 at 390. Reviews Add Decision moves y1101→868 and y969→826. Home and desktop screenshots are unchanged. These actions still require some scrolling. The full notice, separate preview/version/review, controls at least 44 px, native focus and buyer evidence gate are retained.
- All three Node suites and real Chromium cover immutable revisions, stale approvals, barcode notices, ephemeral preview, local restore and reviewed references. Fresh App Centre offline and 15 catalogue cases passed.
- Next: Shipment & Documentation. Staged only; approved icon integration and both all-app QA passes remain.

## H6-08 · Shipment & Documentation entry on phones

- In a sourced synthetic shipment, Add Invoice Line moves y1124→909 at 320 and y899→787 at 390; Add Document moves y1160→945 and y899→787. Desktop stays y561 and Home is unchanged. The notice, native field focus, order and 44 px targets remain. 320 px still needs scrolling.
- Domain and real Chromium covered invoice, carton/CBM, partial dispatch, documentary evidence and acknowledgement, immutable history, XLSX/PDF, reviewed references, corrupted copies and four languages; 15 App Centre checks and fresh offline passed.
- Next: Freight Quote & Booking. Staged only; both full passes and approved icon patch remain before release.

## H6-09 · Freight Quote & Booking actions on phones

- In a sourced local demo, Add Quote moves y456→353 at 320 and y427→311 at 390; Record Booking Evidence moves y560→403 and y531→361. Compare submit moves y1295→1093 and y1133→1022, so still needs scrolling. Home and desktop are unchanged. The full no-contact warning, 44 px minimum, native focus and offer prerequisite remain.
- Node, real Chromium and five locales verified typed XLSX, PDF, match/currency/cutoff gates, evidence, restore and stale revisions. Fresh App Centre offline and 15 catalogue cases passed.
- Next: Claims & Disputes. Freight is staged only; icons and two complete QA passes remain.

## H6-10 · Claims & Disputes actions on phones

- Add Finding moves y1389→1009 at 320 and y1107→911 at 390; Add Source Evidence moves y1389→1009 and y1142→946. Desktop stays y677 and Home is unchanged. Narrow screens still require some scrolling. Both notices, native focus, action order and 44 px targets remain.
- Three Node suites and real Chromium verified separate allegations, documentary evidence, signed-source agreements, receipts, partial balances, case decisions, save/reopen, exports and four languages. Fresh offline App Centre and all 15 catalogue checks passed.
- Next: Chess. No production change; approved 3D icons and two full QA rounds remain.

## H6-11 · Chess Beast board-first touch controls

- Phone Start/New, More tools, review, 3D, and Save now have at least 44 × 44 px targets. Board size remains 276/346 px on 320/390 px screens, and start position moves only 16 px lower. Desktop screenshot is unchanged. No rules, AI, camera, clock or saved-game changes.
- Touch gameplay, translations, replay and save verified at four phone sizes. Rules/worker parity, native 2D and real-3D offline restore, and 15 App Centre cases plus fresh offline passed. This is browser emulation, not physical handset UAT.
- All 22 apps now have staged improvements; this is not full acceptance. Next: approved colorful 3D App Centre icons, then two documented all-app mobile and desktop QA passes before release.

## H7-01 · Approved colorful 3D App Centre icons

- Added 22 individually packaged, distinct transparent WebP icons from the two approved preview boards. All 22 total 92,806 bytes; native cards render them at 44 px on phones and 54 px on desktop. Existing link names, all catalogue destinations and app toolbar icons remain.
- Actual Chromium decoded and verified all icons in 15 light locale/viewport cases, two dark cases at 390/1440, and App Centre cold offline. Verified unique image hashes, 44 px minimum links and no page overflow. Visually reviewed all 22 packaged subjects and both themes.
- Staged only. Next: two documented full mobile and desktop QA passes on the complete release candidate. Physical handset/operator acceptance is separate from browser emulation.

### H8-02 · TNA print header and scoped cache

- Round 1 found that the screen's sticky TNA Master Sheet header overlapped rows in actual multi-page A4 landscape output. Print-only header positioning now flows with each repeated header, while screen stickiness stays unchanged.
- Verified synthetic workbook and report identities, 101 activity rows, local save/reopen, Chromium 320/390 and desktop workflows, and nine-page generated PDFs with repeated headings separated from the activity rows. No changes to planning data, formulas, output schema, approvals or online access.
- Version-matched TNA's scoped offline bundle and root cache. Verified that the actual new stylesheet is available after disconnected reload and that offline XLSX, edit/save/reopen and neighbouring app caches still work. App Centre icon and offline checks passed.
- This correction is staging only; complete the whole-system release gate before any production promotion.

### H8-05 · Reach PPM's two everyday checklist jumps

- Next Unreviewed and Open Actions move out of the finalization footer into Meeting Mode next to filters and search. On a 320px browser they now start at y642 rather than y9404. All 168 checkpoints, existing destinations, approval/sign-off and print/export controls are unchanged.
- Verified both commands with actual Chromium touch or click at 320/390/1440 in two settings languages. PPM workflow, report, mobile focus and disconnected offline bundle passed, as did adjacent AQL/TNA contract checks. Not a production release or physical-device sign-off.

### H8-06 · TNA distinguishes reference-date counts from today

- The Action view names its reference date and source before showing counts. It no longer calls a historical order start “today.” Order confirmation still takes priority over PO received; without either date, the date-relative counts show dashes.
- Verified exact counts, authored labels in five interface languages, native save/reopen, workbook/PDF and disconnected app-scoped caching. No date or scheduling semantics changed, and no production or physical-device sign-off.

### H8-07 · Shipment entry and dark-mode contrast

- Keeps the entire personal-demo/commercial-use notice and all original actions. At 320px, New Shipment File moved from y522 to y428 in English and from y556 to y424 in Tamil. Desktop geometry and opened-record layout stay unchanged.
- Uses the existing theme contrast tokens for notice text and selected actions. Browser measurements for Midnight Mono achieved 13.11:1 on the notice and 16.04:1 on the New action. The target stays at least 44px.
- Verified 320/390/1440, all five interface languages and two themes, New/escape/focus return, immutable source and shipment history, spreadsheet/report/recovery, neighbouring Purchase Order workflow, App Centre icons and actual root-cache upgrade into a disconnected new tab. No engine, input, data, route or print changes. Staging only; real-device/operator and release sign-off remain separate.

### H8-08 · Fabric & Trims entry readability

- The full non-commercial notice remains readable while taking less space on phones. English New Material Register moved from y466 to y380 at 320px; desktop and opened-record geometry stay unchanged. Primary actions and evidence notices use the existing theme contrast colors without affecting print.
- Verified three viewport widths, all five interface languages and three themes. Native browser tests cover booking, receipt QC, allocations, reservations, revisions, report and save/reopen. Neighbouring Sampling, all App Centre icons and the upgrade to exact new cached CSS in a disconnected tab passed.
- Staging only. Other low-contrast entry screens found in the wider review remain separate verification items.

### H8-09 · Costing warnings stay readable in dark themes

- The same draft/not-buyer-approved warning and empty-list message now use the existing theme foreground. Verified warning ratios increased from 1.36:1 to 13.00:1 in Midnight Mono and from 1.11:1 to 10.84:1 in Forest Yellow. On a 320px English screen, New Costing moved from y406 to y382 without hiding warnings. The already compact editor and desktop geometry stay unchanged.
- Verified Home and Practice at three viewport sizes, all five languages and three themes. Existing calculator, workbook, report, record/recovery and App Centre acceptance passed. The original root worker upgraded to the exact new inline Costing HTML, and a new disconnected tab could open Practice. No calculations, actual approvals, print rules or persistence changed.
- Staging only. This does not replace the final all-app release checks or physical-device acceptance.

### H8-10 · Chess inline Save is readable

- The original green Review-strip Save button uses Chess's dark action ink, improving text contrast from 2.41:1 to 6.16:1. No change to its size, text, keyboard focus, gameplay, Vault format or mobile review controls.
- Verified a desktop keyboard save of two real moves, restoration of the same board, and continuation. Mobile touch, four phone layouts, rules, worker execution, offline 3D and upgrade from the previous app cache retaining the original Vault item passed. The root App Centre cache and catalogue passed too.
- Staging only; physical-device and final-release checks remain separate.

### H8-11 · Purchase Order actions and evidence notices stay readable

- A screen-only color change makes primary controls and the original evidence notices readable in the dark themes. Midnight Mono measures 16.04:1 for New PO and 13.11:1 for the notice. Layout, wording, keyboard/touch behavior and print rules are unchanged.
- Verified five interface languages at three widths and in three themes, plus actual PO edit and reopen, acknowledgement, history, workbook/PDF, and adjoining Shipment workflow. The root worker upgraded and served the exact new PO page to a disconnected tab, where the existing dialog opened.
- Staging only; final system/device and live checks remain separate.

### H8-12 · LC & Payment dark-theme readability

- The original primary actions and evidence notices now use the existing theme foreground. In Midnight Mono the New LC action measures 16.04:1 and the notice 13.11:1. Geometry, wording, focus and printed colors are unchanged.
- Verified five languages, three widths and three themes. Synthetic mobile/desktop workflow tests covered source terms, due dates, amendments, disputed documents, settlement records, fees, workbook/report and reopening. No banking action occurred. Neighbouring PO, App Centre and root-cache upgrade to the exact LC page in a disconnected tab passed.
- Staging only; device and release verification remain separate.

### H8-13 · Sampling & Approval is easier to read and start

- The full synthetic-use notice and original actions remain. On a 320px English screen New Sample Request moved from y471 to y356. Midnight Mono notice and action contrast improved from 1.37:1 and 1.12:1 to 13.11:1 and 16.04:1. Opened-record and desktop geometry, keyboard focus, print and business logic stay unchanged.
- Verified 45 real opening cases across five languages, three widths and three themes, plus seven read-only practice sections and native synthetic category, dispatch, rejection/resubmission, approval, history, workbook/PDF and recovery flows. Catalogue and previous-worker upgrade to the exact CSS in a new disconnected tab passed.
- Staging only; physical-phone and final release checks remain separate.

### H8-14 · Packing & Container primary actions stay readable

- The original New Plan and other primary controls use the existing theme action ink on screen. No change to layout, labels, source disclosures, print, loading calculations or saved records.
- Verified 45 real opening cases across five languages, three widths and three themes. Native PO, carton, freeze, load, report and recovery, all eight discoverable sections, independent PO workbook checks, App Centre and prior-worker upgrade to the exact page in a new disconnected tab passed.
- Staging only; final system and physical-phone checks remain separate.

### H8-15 · Tech Pack & Spec evidence and actions stay readable

- The expandable draft notice, existing Size Chart Lab caption and primary actions now use the theme's screen foregrounds. In Midnight Mono the notice and caption improved from 1.37:1 to 13.11:1, and New Tech Pack from 1.12:1 to 16.04:1. No change to disclosure wording or state, layout, POM/grading, revision, saved records or print.
- Verified 45 real cases across five languages, three viewport widths and three themes, and native synthetic POMs, grading, tolerances, BOM, workbook/PDF and saved-copy recovery. Six actual practice sections, App Centre and the old root worker upgrade to the exact new HTML in a newly disconnected tab also passed.
- Staging only; final all-app and physical-device verification remain separate.

### H8-16 · Order & Commission notices and actions stay readable

- The expandable synthetic-use notice, primary actions and selected tabs now use the existing screen theme foregrounds. Workflows, dimensions, focus and notice text remain unchanged, as do calculation rules, records and print.
- Verified 45 real cases across five languages, three widths and three themes. The native synthetic financial workflow, all ten practice links, workbook/PDF and saved-copy recovery passed, as did App Centre and the previous-worker upgrade to the exact new HTML in a freshly disconnected tab. No actual payments or settlement actions.
- Staging only; final all-app and physical-device verification remain separate.

### H8-17 · Production Tracker evidence notices stay readable

- The existing notice now reads 13.11:1 in Midnight Mono, up from 1.37:1. Neither the wording nor layout, actions, work-in-progress figures, records, print or reports changed.
- Verified 45 real cases across five languages, three widths and three themes. Native local production corrections, reviewed PO/TNA references, Excel/PDF, recovery, catalogue and the original root worker upgrade to exact versioned CSS in a disconnected tab passed.
- Staging only; final portfolio and physical-device checks remain separate.

### H8-18 · Factory & Vendor evidence notices stay readable

- The original evidence notice uses the theme's screen foreground. Midnight Mono now measures 13.11:1, up from 1.37:1. Wording, layout, actions, capacity, source gates, print and stored vendor profiles remain unchanged.
- Verified 45 real cases across five languages, three widths and three themes. Original synthetic onboarding, certificates, reviewed PO references, invalid-source rejection, report/workbook and saved-copy reopen passed, along with the catalogue and previous-worker upgrade to exact CSS in a newly disconnected browser tab.
- Staging only; final portfolio and physical-device checks remain separate.

### H8-19 · Label & Artwork evidence notices stay readable

- The original locally sourced evidence notice is readable in dark themes without changing language, position, source handling, approval decisions, artwork, barcode, print or saved records.
- Verified 45 browser cases across three viewport widths, five languages and three themes. The native artwork revision, source-link and preview flows, tamper guards, reports/recovery, catalogue and previous root-cache upgrade to exact CSS in a disconnected tab passed.
- Staging only; final portfolio and physical-device checks remain separate.

### H8-20 · Buyer CRM notices stay readable

- Existing evidence notices use the theme's screen foreground. The original warnings, actions, dimensions, print, privacy and retained records are unchanged.
- Verified 45 browser cases across five languages, three widths and three themes. Original synthetic organization, contact and consent, opportunity history, local date handling, workbook/PDF and save/reopen passed, along with App Centre and exact disconnected CSS after root-worker upgrade.
- Staging only; final all-app and physical-device verification remain separate.

### H8-21 · Fabric Supplier Comparison evidence notices stay readable

- The original evidence notice uses the existing screen palette. In Midnight Mono it now reads 13.11:1 rather than 1.37:1. Position, labels, quote-comparison rules, history, export and printed reports are unchanged.
- Verified 45 paired cases across five languages, three widths and three themes. Native sourcing, quote mismatch, charges, workbook/report, local restore, catalogue and the previous worker upgrading to exact CSS in a newly disconnected tab all passed.
- Staging only; final portfolio and physical-device checks remain separate.

### H8-22 · Claims & Disputes evidence notices stay readable

- Existing app and dialog warnings use the screen theme foreground. The original text, actions, case evidence, decision authority, local records, geometry and print presentation are unchanged.
- Verified 45 real cases across five languages, three viewport widths and three themes. Native synthetic evidence, review authority and case history, reports, local restore, App Centre and previous-worker upgrade to exact disconnected CSS passed.
- Staging only; final portfolio and physical-device checks remain separate.

### H8-23 · Product Development evidence notices stay readable

- App and dialog warnings use the current screen foreground. The wording, layout, original concept and colourway workflows, source review, stored records and print presentation stay unchanged.
- Verified 45 real cases across three viewport widths, five languages and three themes. Native synthetic concept, colourway, board, revisions, proposal and recovery, catalogue and the previous root worker upgrading to exact CSS in a disconnected tab passed.
- Staging only; final portfolio and physical-device checks remain separate.

### H8-24 · Factory Capacity starting guidance and controls stay readable

- App-local screen colors only: dark starting guidance and theme-compatible primary text. All wording, geometry, ledger rules, records and print output stay unchanged.
- 45 paired Chromium cases across five languages, three themes and 320/390/1440. Minimum measured contrast 6.64:1. Existing Login/App Centre, booking/shortage/cancel, concurrent edit handling, copy restore, XLSX/PDF and upgraded offline workflow passed.
- Staging only; final portfolio and physical-device checks remain separate.

### H8-25 · Freight Booking text and noncommercial notice stay readable

- Dark themes now use the correct screen colors for starting guidance and empty-record text. The full noncommercial notice stays visible with the same wording and position, without changing quote workflows or print.
- 45 paired Chromium cases across five languages, three themes and 320/390/1440. Create and modal keyboard/touch, actual quote/currency/cutoff gates, saved-copy restore, PDF/XLSX, catalogue and exact offline worker upgrade passed.
- Staging only; final portfolio and physical-device checks remain separate.

### H8-26 · PPM Fast and 360 selected modes stay readable

- Selected mode adopts the existing theme foreground for its accent. Inactive states, size, wording, mode behavior, all 168 checks, sign-off, local records, and reports stay unchanged.
- Verified 45 paired Chromium cases at 320/390/1440 in five languages and three themes, with real keyboard and touch mode switching. Existing 168-checkpoint workflow, 40 PDF cases, mobile saved-state flows, editor, catalogue and exact previous/new offline worker CSS passed.
- Staging only. Next: re-audit exact visual/active-screen coverage across the portfolio; record remaining workflow gaps before the two release passes. App Centre AQL transfer and physical testing remain open.

### H8-27 · Packing saved-plan empty text stays readable

- Scoped dark screen foreground for the existing empty saved-plan paragraph. Its text, position, record handling and printed outputs are unchanged.
- 45 paired browser cases across five languages, three themes and 320/390/1440. Existing real packing workflows, workbook comparison, PDF/XLSX, save-copy restore and previous worker upgrade with exact disconnected HTML passed.
- Repeated 150 measured entry-screen cases across 22 apps and Login, App Centre and Admin. No page errors, page overflow, or below-threshold opaque text in the measured viewport; this is not complete active-screen or handset coverage. Nothing live.

### H8-28 · TNA active orders can reach Actions & timeline in one tap

- Added a localized shortcut near the active order heading. It focuses the existing Action view and a return control restores focus to the shortcut. No duplicate dashboard, calculation, record, report or route changes.
- Original Action view was 15,342 px down at 320 px. The new shortcut is visible 378–397 px from the top at that width; all 45 browser cases (five languages, three themes, 320/390/1440) passed touch/key, focus, and unchanged 1/0/5 counts and records.
- Original sheet, sourced edits, save/reopen, exports and native offline flows passed. Verified the exact previous scoped worker upgrades, retained the saved order, and loaded the revised HTML/CSS/controller in a new fully disconnected tab.
- Staging only. Continue remaining active-screen and roadmap reconciliation before integrated release tests.

### H8-29 · PPM readiness and recorded release are visible together

- Added a compact read-only status strip near the top of a meeting. It separates readiness for review from the recorded release, so a meeting can be eligible for GO review and still show a recorded HOLD.
- 45 browser cases at 320/390/1440 in five languages and three themes. Existing action shortcuts, 168 checks, decision rules, sign-off and stored meeting data remain unchanged. The strip is not part of print or PDF output.
- Native decision/applicability, 40 report cases, mobile workflow and exact previous scoped worker upgrade passed. Underlying role assignments have not been invented or changed.
- Staging only; continue the per-app active workflow review and final whole-portfolio checks.

### H8-30 · Quality Centre Plan and Inspect staged together

- Plan shows a localized carton-to-piece trail with existing recorded counts and a 44 px shortcut to the original Carton Selection dialog. Inspect shows Critical / Major / Minor separately from the existing evaluator, with its approved count basis unchanged.
- 320/390/1440, five locales, non-mutating register view, distinct workmanship/measurement-only counts and unchanged Ac/Re, 7,560 direct-cell checks, 13 report routes, offline worker upgrade and cross-app boundaries passed. Public AQL calculator untouched.
- The all-22-app preflight completed 32/32 suites on this exact application content. It was a private integration rehearsal, not either required final release pass. Continue active-screen reconciliation and then run the two documented desktop/mobile passes on the frozen staged build. Nothing live.
