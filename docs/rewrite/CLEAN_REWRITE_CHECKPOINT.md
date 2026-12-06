# VESA App Centre | clean rewrite checkpoint

**Status:** research and release preparation. No application implementation or production cutover in this checkpoint.

## Scope and rollback
- Rebuild the post-login App Centre and the 21 in-scope apps with new app, shared UI and calculation code. Do not copy, import or bundle the legacy implementation. The public App Centre opens without login from either homepage entry. Do not expand Admin or Commission access; the rest of the public homepage is outside the rewrite.
- Reference/rollback snapshot: branch `backup/vesa-pre-rewrite-2026-12-06`, verified at `0d446ef971eff8594d3aede2a476857bf8863c83`. This snapshots Git-tracked source only, not browser-local records or account data.
- Keep private research transcripts and real records out of this public repository. Use approved research, synthetic fixtures and published implementation contracts only. Preserve saved records and their decision history; verify reversible migration or import into versioned storage before cutover. Do not erase legacy storage.

## Research to build
| Deliverable | Evidence now | Next evidence |
| --- | --- | --- |
| T&A | Five research rounds. Synthetic case separates plan, actual, recovery, verified evidence and release authority. | Resolve capacity/rebooking fallbacks, signed-in workflow, and source of final release authority. |
| App Centre | Three rounds. Pinned existing matcher misses ordinary EN/Tamil task phrases. | Verify actual carton and inspection-report destinations, then test search and return navigation. |
| PPM, AQL, PO and Packing | Earlier draft reports available; reopened for verification. | Revalidate rules, real workflow and cross-app contracts in sequence. |
| Remaining 16 apps | Not signed off in this reset. | Complete research one by one, including source-backed rules, output and tests. |

All 22 research reports must be ready before implementation. A verified rule or an existing record format can be specified and preserved without reusing its implementation. Don't infer any approval, access permission, inspection pass, or actual departure from a screen label.

## Before live
- Compact mobile-first UI with plain language, meaningful visuals, and visible next actions. Test what users see and can tap on mobile and desktop; do not count viewport emulation as a physical Android run.
- For each app, run the shortest real input-to-result path and the relevant save/reopen, print or export, stale/offline and denied-action cases with synthetic records. For T&A, test PO-to-port milestones, dependencies, revised forecasts and evidence-backed actuals.
- Confirm logged-out App Centre routes, restricted Admin/Commission, existing records, rollback and unrelated public pages. Keep production unchanged until staged gates pass, then verify the exact published version.
- Ten-minute checkpoint checks the actual branch, test evidence and blocker; resume from the last completed step rather than repeating it.

## App Centre launcher menu decision
The screenshot shows the expanded Android menu pushing the first app row below most of the first screen. Pinned production source `667ef5b8`, `apps/index.html` line 48 onward, shows Home and Help both scroll to the heading, File/View/non-admin Tools all target the app catalogue, and Edit opens the same Settings dialog as Settings. Admin Tools is the exception and must keep its verified access path outside the public launcher. The previous launcher research covered finding apps but did not resolve the six shell commands item by item.

- Public launcher: remove all six workspace commands from this page only. Keep the logo linked to the homepage, one directly reachable Settings control for language and appearance, Search, category filters, and the app grid. No empty Help placeholder or extra Home button. Put any useful guidance next to its task if research finds a real need.
- Signed-in sessions: keep one compact account control containing sign-out and, for already authorized users only, Admin. Do not show account or storage labels to guests. Explain browser-only saving where a user actually saves. Commission remains excluded.
- Inside each app: retain working workspace actions and test the individual callbacks; do not remove the suite's file/report actions as a side effect. Clarify the launcher-only exception in the unified UI contract when implementing.
- Acceptance: at 320/390/1440 px show one obvious Settings control, no duplicate commands and useful app tiles near the top; test keyboard/touch, language persistence into a launched app, Back to the prior search/category, and signed-out versus authorized account visibility. This is a research decision, not a production change.

## Launcher navigation and recovery evidence
- On the pinned direct-entry release `667ef5b8`, local fresh Chromium at 320/390/1440 px opened the real PO vs Packing List Check from its App Centre search link. Browser Back lost the query and returned to all 21 apps in these controlled runs. Desktop T&A breadcrumb also opened the default catalogue; this breadcrumb was hidden at 320/390 px. Physical Android Back behavior is not verified.
- In guest mobile emulation at 320/390 px, opening Menu grew the header from 63 to 307 px and moved the catalogue top down 244 px (368 to 612); no horizontal overflow. This supports a single settings control and visible app-to-centre return on mobile without changing in-app command scope.
- T&A recovery: the separate in-memory replay showed a capacity conflict warning is not an apply gate. Round 7 compares trade-offs only after buyer, carrier and actual capacity allow the option. App Centre round 5 uses the measured route/Back evidence; no report is finalized solely because a research round finished.

## Evidence handoff: continue with PPM
- T&A: seven research rounds consolidated. The existing report language, cross-app reference, reviewed PO revision and Chromium merchandising-sheet suites passed; this shows local editing/save/open at 320–1440 px but not current buyer authorization, verified shipment, native Android, or all report equivalence. The split-versus-wait comparison is synthetic and neither choice is presently executable. Preserve proven rules, not old code.
- App Centre: five rounds, design recommendation bounded; physical Android, owner access and rewritten search/return checks remain open. This is not release sign-off.
- PPM: reopened after three baseline suites passed (decision gate, reference round-trip, handoff); next trace whether record-level decision and notes can establish a quantity-limited scope or expiry with save/reopen. Preserve all existing validation outcomes. No new implementation or live changes.

## PPM evidence round 2
- The pinned 390px amendment browser suite passed confirmation, preserved the finalized parent, cleared child release/signoff, and retained history after save/reopen.
- A separate synthetic codec test confirmed the current portable release projection keeps decision and notes only; structured lot scope, quantity cap and expiry are not retained. This does not establish actual approval or release.
- Next: map persisted decisions and readiness after import, unlock, Undo, and evidence changes; distinguish local documentation from authoritative scoped release. No app changes or release.

### PPM reopen evidence (02:06 Dhaka)
A synthetic PPM seeded through the local repository with recorded GO and a required Pending approval was saved, browser reloaded, and reopened through the existing controller at 390px. Recorded decision remained GO; recalculated GO and CONDITIONAL GO were both false. This proves the distinction in local record state, not the exact rendered PDF or authorization. Next isolate report wording and Undo. No real records or live site changes.

### PPM release PDF evidence (02:16 Dhaka)
On an isolated 390px Chromium replay of the synthetic reopened record, the actual PR07 PDF renderer emitted `Decision: GO`, `Draft`, `None recorded` for signers, and an authentication note, while current computed GO and conditional readiness were false. It did not emit a separate effective HOLD row. The PDF blob was valid and the record remained unchanged. Round 3 submitted to define separate historical, readiness and authority fields; no deployment.

## AQL handoff and final sign-off rules
- Each of the 22 blueprints uses its own High Thinking research chat. Question count is evidence-led, not the sign-off criterion. Track research specification, evidence, any owner decision, implementation and live acceptance separately.
- PPM round 3 finished the decision contract: historical GO, current readiness and effective permission must be distinct. Approval of business authority and acceptance across remaining paths are open.
- AQL round 1 reopened in High Thinking. Pinned baseline sampling test passed 7,560 internal comparisons; carton test passed selection and replacement provenance checks. This is not independent edition/licensing parity. Next compare public calculator against inspection at the same inputs and verify fail-closed behavior.
- Returning-device QA: in isolated PPM Chromium at 390px, a saved meeting and recovery snapshot were invisible in the guest view after an accelerated eight-hour expiration. Both reappeared after signing back into the same synthetic demo identity via the reserved sign-in. This is not verification on the owner's actual Android, nor on T&A or Shipment. No data was migrated or deleted.

### AQL browser parity evidence (02:36 Dhaka)
In isolated 390px Chromium on the pinned release, public UI versus internal runtime disagreed in both directions: quantity 50 / Level I / 2.5 and 2.5 returned public limits but internal unsupported; quantity 70 / Level II / 2.5 and 4.0 withheld public limits but internal returned limits without an issue when called in historical mode. This was not a reverse mismatch for new plans. Quantity 10,000 / Level I / 2.5 and 4.0 returned plans in both. This is a cross-path test, not authorized licensed-table validation or proof of inspection results. Round 2 submitted to bound the parity audit. Keep release gated.

### AQL active-versus-historical correction (02:46 Dhaka)
The internal browser probe passed `historical=true`; therefore its 70-piece legacy limits do not describe new inspections. A read-only pinned-source replay at 31 representative lot cases, all seven levels and 36 severity selections (7,812 cases) found 5,599 both review, 2,131 both ready with matching plans, and 82 public-ready/internal-active-review cases across three severity-pair combinations. No active reverse mismatch appeared in this sample. At lot 70 the active paths both withhold; retain the historical result only for the appropriate saved revision. At lot 50 new-plan disagreement remains. This is internal comparison, not independent licensed parity; no app changes.

### Purchase Order baseline: equal totals are not release authority
- At pinned production source `667ef5b8`, the unmodified PO domain suite passed. Separate in-memory synthetic replay: R1 M40/L20 at $2.5000 each; working copy M45/L15. Header reconciles to 60 pieces/$150.00, while comparison retains M +5 and L -5. Reviewed handoff remains frozen to R1 and marks external acceptance unverified. No application write or real PO.
- Generic workbook projection contains unit FOB. This is a legitimate internal report, not a factory-safe projection. Verify buyer/factory outputs independently (including non-visible workbook/PDF content) before claiming separation. Factory statement is a separate aggregate record; assess scoped revision and acknowledgment staleness rather than inferring release from matching totals.
- Research handoff: PO evidence ready for its private High Thinking follow-up. AQL corrected active-vs-historical evidence is pinned above; the private chat history currently exposes only the first reset round. Do not mark either signed off or post without the requested High Thinking context.

### PO stale factory evidence replay
At pinned `667ef5b8`, an in-memory synthetic buyer R2 for 62 pieces/$170 reconciled, while the factory statement still referred to F1/R1 and 60 pieces. A locally reviewed R2 reference carried both 62 pieces and the old factory evidence, plus an explicit flag that external acceptance was not verified. That is a valid historical reference, not an accepted factory release. Rewrite acceptance: reflect the stale acknowledgment visibly and bind any operational authorization to exact buyer revision, factory release, scope and acknowledgment; prove hold behavior in UI, export and downstream consumer. No production or app changes.

### Packing baseline: unknown payload is not an eligibility pass
At pinned `667ef5b8`, the existing unmodified Packing domain suite passed. New source-only synthetic composite: seven cartons at 0.504 m³ with the partial carton gross weight missing show volume and door checks true, weight unknown and the generic “Mathematical checks only — physical fit not verified” summary. Set the missing value to 4.5 kg: total 70.5 kg against a synthetic 70 kg payload fails weight despite volume/door passing. A separate narrow-door case passes volume and weight but fails door. The calculation's `ok` flag remained true in all three cases; it does not establish loading readiness. Rewrite: surface the exact unresolved check (including missing gross weight) before export, retain independent dimensional/payload/evidence gates and keep any seal or verified gross mass state separate. No physical validation, approval, or change to app code.

### Shipment baseline: revised documents and unchanged carton totals
At pinned `667ef5b8`, the existing Shipment domain suite passed. New in-memory composite: change one carton ID without changing contents, weights or totals; retain recorded dispatch of 20, keep invoice v1 acknowledgment as history, and add unacknowledged invoice v2. Packing still reconciles but current packing is not reviewed; frozen original remains unchanged; latest invoice is v2 with acknowledgment false. The reviewed reference retains the reported 20 while status remains DRAFT / NEEDS INFORMATION and not customs release. Rewrite must keep document acceptance, carton review, reported dispatch, actual departure and customs clearance distinct. Current test did not prove physical cargo, loading, seal/VGM lifecycle, or any actual authority. No app changes.

### Production Tracker baseline: stage review is not transfer reconciliation
At pinned `667ef5b8`, the unmodified domain suite passed. New in-memory synthetic observation for one lot with known zero openings and the same written handoff: cutting recorded verified out 15, sewing verified in/out 20. Both stage groups validated locally with closing WIP 0, yet transfer out/in differs by 5. Current output remains draft and explicitly not an approved shipment. Rewrite: make transferred quantities and source identities reconcile independently of local stage arithmetic. Show the 5-piece discrepancy, keep local records and their corrections as history, and require a reviewed split, merge, documented alternative source, or correction before treating the transfer as matched. No production changes.

### Factory Capacity baseline: isolated local reservations
At pinned `667ef5b8`, seven existing domain tests passed. Two independent synthetic snapshots of the same 50,000-piece factory/week each accepted a different 30,000-piece local booking and reported 20,000 remaining. Applying the second to the first snapshot correctly rejected it with a 10,000 shortage. A manually combined test record reports 60,000 booked and 10,000 shortage while remaining structurally readable, useful for preserving conflicting history. No actual multi-user merge or factory booking occurred. Rewrite: label offline holds/drafts, scope shared authority by factory/week and constraint pool, then recheck atomically against the current revision at confirmation. Keep conflicts and earlier commitments visible rather than silently dropping one or promising simultaneous available capacity.

### Fabric and Trims baseline: zero shortages is not material release
At pinned `667ef5b8`, the existing unmodified domain suite passed. A new synthetic composite reduced the approved requirement to the locally allocated 300 kg while moving the current reference to BOM V2 and retaining V1 on the requirement. The engine recorded no quantity shortages but correctly marked the requirement review-needed (including separate consumption-estimate mismatch). The reviewed material handoff retained that distinction and explicitly did not grant PPM GO or authenticate external QA release. Rewrite acceptance should prove zero shortage plus a stale BOM never becomes a ready badge or downstream authorization; keep calculated demand, approved requirement, approved stock, allocated available stock, and lot/shade evidence distinct. No live changes.

### Sampling baseline: approval chronology
At pinned `667ef5b8`, the existing domain suite passed. Independent synthetic tests then found that the 14 Oct as-of projection showed approval dated 15 Oct; separately, entering approval dated 12 Oct with sourced receipt still dated 13 Oct passed validation and showed Approved. Current as-of input affects overdue, not the event cutoff. Rewrite: distinguish present view from historical as-of reconstruction, require physical sample receipt before applicable approval unless a separately modeled authorized review route applies, and handle conflicting or undated authority as review-needed. Reconcile out-of-order event entry without overwriting history. No real approval or app change.

### Tech Pack source audit: output provenance and row coverage
A read-only source trace at pinned `667ef5b8` shows the normal workbook uses the working draft projection; the measurement worksheet has no dedicated draft/revision banner, although a separate history worksheet records declared revisions. Print HTML labels the report DRAFT but limits each section to the first 1,500 data rows without a displayed truncation warning at that renderer. This is source evidence, not a browser/export replay. Rewrite acceptance: visibly identify selected revision, working draft status, unit/basis and issued row count in the report itself and exported worksheet; keep a frozen approved source separate from a working 51 cm edit to an earlier 50 cm size target. For large supported inputs either paginate all rows with matching totals or block export with a clear remedy; never silently omit rows. No files, UI or live deployment changed.
