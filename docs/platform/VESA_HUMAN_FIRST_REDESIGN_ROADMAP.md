# VESA 360: Human-first redesign roadmap

## Objective and checkpoint

Make each app usable by a first-time operator without a guide or AI: identify the app visually, see one clear first action, finish the task, and find the result again. Review every registered app and its reachable screens, not just the landing page or happy path.

- **2026-12-02 · Current state:** plan and baseline review recorded; implementation is not yet verified or released.
- **Production baseline:** `1a2af2d001f0b7ac2c555079171ed58e79d9f35a`. Earlier mobile-header and AQL heading fixes are already released and are not part of this redesign.
- **Working branch:** `redesign/human-first-360`; do not equate a branch commit with a production release.
- **Next task:** Phase 0 inventory and direct source audit; then capture and test first-use flows for AQL, PPM and TNA against the locked baseline before changing code.
- **Authority:** [VESA unified UI contract](VESA_UNIFIED_UI_CONTRACT.md). Keep one common shell and Home / File / Edit / View / Tools / Help. Preserve existing locales and the choice across routes.

## Phase 0 · Inventory and shared design

- Reconcile registry, reachable routes, app states and overlays against the source. Account for all 22 apps and App Centre. Audit shared shell, touch targets, spacing/contrast, labels, icon placement, keyboard/screen-reader focus, empty/loading/error states and optional help. Test access-denied and offline states where applicable.
- Give each app a distinct recognizable icon and a plain-language label. Use diagrams only where they explain the work. Put Start/Resume and the next action above long instructions; put optional tips behind a contextual Help control, not an overlay over primary controls.
- Link real daily work through human terms, not developer/AI wording. Keep advanced settings, history and training accessible without competing with routine actions. Maintain record identity, draft status, destructive confirmations and warnings.

## Phase 1 · Core

### Quality Centre 360 — [open app](/apps/aql/)

**Icon:** Clipboard + magnifier. Start from PO and buyer criteria, then Plan, Inspect and Report. Show sample size and missing inputs above the long checklist. Use one progress strip across Setup, Samples, Inspect, Measure, Pack & Site and Review. Use a carton-to-piece sampling diagram and three clearly labelled defect counters. Put the guide at the exact field and keep calculated limits, locked reports and approvals unchanged.

**Status:** Not started.

### Pre-Production Meeting 360 — [open app](/apps/ppm/)

**Icon:** Checklist + people. Home: New Meeting, Resume, Practice. Inside: meeting details, readiness, findings and actions, then review/sign-off. Group the existing checklist by role, with a quick view of unresolved items. Use a readiness strip labelled Ready / Hold / Not checked, and show section completion with counts. Keep all 168 checks, evidence and sign-off rules.

**Status:** Not started.

### Time & Action 360 — [open app](/apps/tna/)

**Icon:** Calendar + critical-path bars. Order Master first, then Schedule, Operational Checks, Materials & Commercial, Approvals, Production & Capacity, Shipment & Readiness. Put Today, Overdue, and Next Due above the full calendar. Use a small critical-path timeline with a list view on a phone. Keep portfolio, version comparisons and recovery options separate from daily work. Preserve baseline, dependencies and dates.

**Status:** Not started.

## Phase 2 · Production and orders

### Factory Capacity Booking — [open app](/apps/factory-capacity/)

**Icon:** Factory + week grid. Add factory week, enter available and planned capacity, review exceptions, then save/reopen. Start with week, factory and line; separate evidence and secondary notes. Use a week grid and labelled available/booked balance bars. Do not turn local plans into actual reservations or validate unconfirmed capacity.

**Status:** Not started.

### Production Tracker — [open app](/apps/production-tracker/)

**Icon:** Production line + progress bars. Start or resume by PO and day. Enter planned and actual output, then show variance and WIP before references/history/reports. Use a daily stage strip and sortable variance list. Keep agreed cut, sew, finish and packed definitions separate.

**Status:** Not started.

### Purchase Order 360 — [open app](/apps/purchase-order/)

**Icon:** PO document + checkmark. Start with buyer, PO and item lines. Review confirmation, amendments and shipments before report. Open earlier versions from a compact revision list. Use a PO-to-shipment step diagram and visibly distinguish recorded versus confirmed. Keep order totals, confirmation status and change history.

**Status:** Not started.

### Packing & Container 360 — [open app](/apps/packing-container/)

**Icon:** Carton + container. PO → packs/ratio → cartons → container capacity → load and report. Put PO vs Packing List Check next to the relevant comparison step. Use a carton-to-container diagram and clear qty/CBM/weight totals. Preserve style × colour × size and discrepancy rules.

**Status:** Not started.

## Phase 3 · Commercial

### Order & Commission 360 — [open app](/apps/order-commission/)

**Icon:** Ledger + calculator. Show agreement basis first, then order lines and exclusions, earnings, invoice, receipt, adjustment and report. Put older revisions in History. Show gross → exclusions → commission → received → balance, with units. Never mix agreed, invoiced, paid and pending or change the formula.

**Status:** Not started.

### LC & Payment 360 — [open app](/apps/lc-payment/)

**Icon:** Bank document + clock. Capture LC terms, then milestones, amendments, obligations, documents, settlement and charges. Show incomplete evidence near the affected step, not as repeated opening guidance. Use a due-date ribbon and a simple evidence checklist. Keep draft, issued, and settlement states separate; never send or approve a payment.

**Status:** Not started.

### Costing 360 — [open app](/apps/costing/)

**Icon:** Price tag + calculator. Style and inputs first, then cost breakdown, commission, offer, sources/history and export. Show the unit and currency before any result. Use a unit-cost waterfall next to a clean editable table, not instead of it. Clearly distinguish quote, estimate and buyer approval.

**Status:** Not started.

### Buyer CRM 360 — [open app](/apps/buyer-crm/)

**Icon:** Contact card + pipeline. Buyer → contact → enquiry → opportunity → follow-up. Expose due follow-ups and owner before history, references and reports. Use stage counts and a dated next-action list. Retain contact permission and source notes; no automatic outreach.

**Status:** Not started.

## Phase 4 · Materials and development

### Fabric Supplier Comparison — [open app](/apps/fabric-supplier-comparison/)

**Icon:** Swatches + comparison columns. Record comparable offers first, then normalize specs, MOQ, lead time, price and evidence. Review scenarios, matrix and decisions before export. Use side-by-side cards with explicit unit, currency and missing evidence. Do not silently convert or equate different qualities.

**Status:** Not started.

### Fabric & Trims 360 — [open app](/apps/fabric-trims/)

**Icon:** Fabric roll + button. Materials → requirements → booking → receipt → allocation/reservation → exceptions/report. Start with what is short or waiting. Use a booked/received/allocated strip with text labels. Keep shade lots, units, and approved stock separate.

**Status:** Not started.

### Factory & Vendor 360 — [open app](/apps/factory-vendor/)

**Icon:** Factory + profile card. Find a factory, then site, capability, documents, onboarding, performance and history/report. Put document expiry and next action up top. Use a two-column capability/approval checklist and expiry flags. Separate declarations from verified evidence.

**Status:** Not started.

### Product Development 360 — [open app](/apps/product-development/)

**Icon:** Garment sketch + swatches. Open a style, then concept, colourways, tasks, boards, revisions and decisions. Start with current revision and next due approval. Use a revision timeline and small colour chips with names. Keep approved artwork and sample status explicit.

**Status:** Not started.

### Tech Pack & Spec 360 — [open app](/apps/tech-pack-spec/)

**Icon:** Garment outline + ruler. Style summary → measurement points → grading → BOM → revisions/report. Keep matrix editing full-width or horizontally scrollable inside the card. Use a POM garment diagram with numbered callouts and retain the numeric table. Keep tolerances and measurement units unchanged.

**Status:** Not started.

### Sampling & Approval 360 — [open app](/apps/sampling-approval/)

**Icon:** Sample hanger + approval stamp. Request sample, record round and decision, inspect revisions/exceptions, export. Show last buyer response and next due date immediately. Use a round timeline and evidence attachment marker. Preserve buyer disposition, revision and exceptions.

**Status:** Not started.

### Label & Artwork Approval — [open app](/apps/label-artwork-approval/)

**Icon:** Hangtag + thumbnail. Create record, review revisions, preview art, verify comments/approval and export. Pin active revision at the top of the preview. Use a label thumbnail and side-by-side revision comparisons where assets exist. Do not treat preview/scan as buyer approval.

**Status:** Not started.

## Phase 5 · Logistics and exceptions

### Shipment & Documentation 360 — [open app](/apps/shipment-documentation/)

**Icon:** Ship + document checklist. Invoice, packing list, dispatches, docs and transport grouped by shipment; then revisions and reports. Start with what is still missing or due. Use a dispatch timeline with a document checklist; explicitly distinguish prepared, submitted and verified.

**Status:** Not started.

### Freight Quote & Booking — [open app](/apps/freight-booking/)

**Icon:** Route pins + quote sheet. New record → enter shipment → compare quote options → recorded confirmation → export. Show transport assumptions and surcharge details only when relevant. Use a simple route diagram and like-for-like comparison cards. No automatic bookings; preserve the confirmation boundary.

**Status:** Not started.

### Claims & Disputes 360 — [open app](/apps/claims-disputes/)

**Icon:** Flag + evidence folder. Finding → evidence → response → agreement → settlement → close/report. Start with open issues, owner and next date; keep prior notes visible. Use a claim timeline and severity/decision labels; never infer liability or settlement from an attachment.

**Status:** Not started.

## Phase 6 · Chess

### Chess Beast 360 — [open app](/apps/chess-360/)

**Icon:** Knight + board grid. Phone: Start/Resume and board first; group settings, saved games, coaching and secondary controls under labelled sections. Desktop: retain usable board and side panels. Keep the board as the main visual; use icons with labels for undo, hint, turn and clock. Do not change rules, legal moves or saved games.

**Status:** Not started.

## Phase 7 · Whole-system proof and release

- For every registered app, exercise first-use without coaching, New/Resume, valid input, validation, save/reopen, result and export/PDF verification where available. Check transitions, shortcuts/menu access, permissions, locally supported offline modes, and backward compatibility with saved records. For Chess use a saved-game replay instead of a report.
- Check at 320/390 mobile and 1440 desktop, touch and keyboard, high-contrast text and focus, all registered languages, back/navigation and long labels. Record viewport, scenario, before/after, and pass/fail. Browser emulation and actual handset/human testing must be reported separately; never claim unperformed tests.
- Use synthetic test records only. Keep sampling or buyer criteria, calculations, document/report schemas, approval rules, local data, and logged-in boundaries unchanged unless separately authorized. AQL remains blocked when reference evidence is unresolved.
- Release in independently reversible milestones only after required checks pass. Review the exact diff and production head before promotion, retain rollback SHA and verify deployment plus live behavior afterward. Do not alter unrelated homepage/SEO, clinic, product showcase or schedules.
- Completion requires a result for every app, not a blanket pass. Keep explicit blockers and re-run failed checks before moving affected work to done.

## Resume protocol

1. Read this file from the working branch. Confirm the current GitHub production and branch heads, read the newest checkpoint and inspect actual workspace/run state. Do not restart something already running or replay completed phases.
2. Work one bounded patch group. Before editing, record exact paths, owner, dependencies/state, frozen contracts and rollback. Append progress after each independently verified increment. Checkpoint contains last healthy timestamp, current stage, exact commit, last completed scenario, next command or action, and any blocker. Use atomic branch updates and do not overwrite another run.
3. On interruption, recover the branch plus recorded test state, rerun the smallest incomplete verification, and continue from the next unchecked item. If a patch is unverified, resume it as unverified. Do not carry untracked runtime files as project state.
4. Repeat until the full verification matrix and live acceptance are complete. External access/authorization blockers stop only the affected step; continue independent work. Do not place credentials, private records, or real customer screenshots in this public repository.
