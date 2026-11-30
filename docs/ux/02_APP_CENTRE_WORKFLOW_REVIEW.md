# VESA App Centre: workflow review and remaining work

Checkpoint: 30 November 2026, Bangladesh. Review branch: `feature/app-centre-task-first`. This document records candidate evidence; a public release requires the separate exact-byte deployment check below. The baseline was public `main` at `9b79fba599473b9db99f785c7d70c6f35b7539d9`. All browser runs used isolated, fictional records. A touch-enabled Chromium viewport is not a physical Android device or operator acceptance.

## What changed

| Area | Before | Candidate |
| --- | --- | --- |
| App Centre (390 × 844) | No complete card on first screen; first Open control was below the fold at y=923 | Four complete cards; first full-card link begins at y=349. Choose a task, tap anywhere on its row. |
| Search and categories | Categories came first; previous category could silently hide search results. Filter redraw lost keyboard focus. | One visible search, optional categories. Typing searches all apps; category activation retains focus. |
| TNA Home | Two substantial intro panels pushed New TNA below the first phone screen. | Compacted guidance and direct 44px actions. First tap opens the same quick wizard; storage, 8 active-order commands and offline evidence preserved. |
| Costing Home | Six separate action cards repeated headings and local-storage copy. | Six original buttons fit at 320/390px; New is primary. Existing saved work, approval warning and workflow unchanged. |
| Packing (Spanish) | An order quantity in pieces was labelled “pies” (feet). Two container field labels were misleading. | Correct piece quantity, verified payload and approved space margin labels. No unit or formula change. |

## Application inventory

**Evidence** is representative functional coverage, not every field or combination. **Next review** is a design/QA target, not a confirmed bug unless explicitly called out. No business engine was added or replaced.

| App | Verified scenario | Next review |
| --- | --- | --- |
| AQL inspection | New stage form, carton selection, imported/legacy restore and report | Candidate presents one New Inspection action. Touch Chromium verified stage flow, linked inspection and photo saved/reopened with exact bytes. Native camera/gallery acceptance stays open. |
| PPM | New meeting, mobile one-section view, all 168 entries preserved | Find the first required incomplete checkpoint and check how operators reach it. |
| TNA | New wizard, worksheet, Save/Open and disconnected XLSX | Confirm first-time quick plan and long-order navigation with an operator. |
| Costing | New editor, garment FOB, Save/Resume, copy, Excel and offline | Check actual costing-line editing on a small phone without compromising needed columns. |
| Packing & Container | PO pieces, mixed cartons, CBM, loading, reports and copy | See whether users can distinguish carton setup, packing and actual loading without training. |
| Order & Commission | Sourced agreement, earnings/receipts, revisions and reports | Validate easy navigation from agreement to receipts without hiding source requirements. |
| Tech Pack & Spec | Measurements/grades/BOM, revisions, Excel and copy | Verify easy movement from size chart to tolerances and sample evidence on a phone. |
| Purchase Order | New PO, lines, acknowledgement, shipment ledger and export | Make the minimal first inputs clearer; separate optional metadata from verification. |
| LC & Payment | LC dates, amendments, discrepancies, separate settlements and export | Clarify first registration and next action while preserving warnings and documentary boundaries. |
| Sampling & Approval | Request, round, dispatch, rejection/resubmission and evidence | Check round/status labels and next action for returned samples. |
| Fabric & Trims | BOM to booking/receipt and pending-QC/stock controls | Clarify “received” versus “available” and practical shortage follow-up. |
| Shipment Documentation | PO-backed invoice/cartons, versions, independent dispatch and reports | Clarify how to go from draft packing check to evidence and documents without implying release. |
| Production Tracker | Daily record, WIP corrections and PO/TNA source references | Check quick daily entry, correction history and naming. |
| Factory & Vendor | Vendor records, dated certificates and internal onboarding | Check expired or missing certificate labels and where to verify documents. |
| Label & Artwork | Revisions, review, preview, barcode warning and stale result handling | Check that artwork upload, version and buyer-approval evidence are easy to distinguish. |
| Buyer CRM | Buyer/contact, enquiry, stages, follow-up, restore and privacy | Check the fastest route from a buyer record to today's follow-ups. |
| Fabric Supplier Comparison | Dated offers, comparability, explicit landed scenarios and restore | Clarify which inputs prevent a valid comparison. |
| Claims & Disputes | Claim evidence, sourced decisions, agreement and separate receipts | Make the evidence → response path obvious; keep agreements and payment claims distinct. |
| Product Development | Concept, colourway/board, task, version, export and restore | Verify the first concept-to-board workflow with a real device and fictional product. |
| Chess | Phone-touch opening, legal moves, rewind and local save | Separate recreational app from garment workflows; no deeper chess rework indicated by this pass. |

## Test coverage

The final candidate's Chromium suite checked 38 desktop/phone sessions for 19 apparel apps and captured 334 screens. Every phone session followed the corresponding App Centre link and verified the actual first New action (dialog, PPM checkpoints, or Costing editor), then tested the original practice and section navigation. Chess was separately tested with touch. Previous public baseline [20-app GitHub workflow](https://github.com/venkatbangla-boop/vesahost/actions/runs/46320729638) passed all six jobs, including published route bytes, synthetic business workflows and language/access testing. Candidate and baseline are distinct. Human use, all data variants, and exhaustive wording review remain pending.

## Approved task list and release candidate

The owner approved completing this list and publishing the verified App Centre update to the existing public personal demo. This does not certify commercial readiness or broaden data collection. Isolated synthetic sessions never contain real buyer, factory, or bank material.

| # | App / area | Candidate result and verification |
| --- | --- | --- |
| 1 | App Centre | Typed Tamil/English aliases return the correct existing route for packing lists, order dates and carton planning. Category focus/reset/navigation preserved. |
| 2 | PPM | Fast OK/N/A reveals the next section before scrolling. 390px touch, one review count increment, 168 source checkpoints retained, save/reopen and offline upgrade proved. |
| 3 | LC & Payment | Phone-visible discrepancy reason/next action and separate sourced document-only date/clause amendment. Approval requires dated evidence; amount, original terms, maturity and settlements do not change. |
| 4 | Buyer CRM | Initial As of uses the device's calendar day. Dhaka midnight touch, manual historical override, and matching XLSX verified. |
| 5 | AQL | One New Inspection action; 390px stage switching, owned photo file and linked inspection, portable restore, all 13 stage report paths, carton and offline cache proof. |
| 6 | TNA | New wizard visible first; Quick and Full Plan with 32 colour/size rows and 100+ activities; real disconnected reload/save/reopen, revision and XLSX. |
| 7 | Costing | Editable rates, sources and labels fit 320/390px without horizontal panning; Save/Resume, FOB, XLSX, and offline continue working. |
| 8 | Packing & Container | PO pieces → cartons → packs → balances → container comparison → actual loading; real source-led browser and domain workflows passed. |
| 9 | Purchase Order | Required first fields and explicit source rounding are visible; optional metadata folds away on New but remains accessible. |
| 10 | Shipment Documentation | Draft reconciliation, existing reviewed snapshot and shipping documents have distinct paths. No automatic release. |
| 11 | Sampling & Approval | A rejected sample visibly leads to revision and another round; original decision stays intact. |
| 12 | Fabric & Trims | Receipt, QC status, usable stock and shortages remain distinct and link to the relevant work. |
| 13 | Production Tracker | Direct daily entry and visible corrections without overwriting earlier records. |
| 14 | Order & Commission | Agreement → earnings → receipts, with recorded evidence distinct from taking payment. |
| 15 | Tech Pack & Spec | Phone-friendly target/tolerance range and source/sample evidence shortcuts; no approval inference. |
| 16 | Factory & Vendor | Missing and expired certificates, issuer source and received evidence shown independently. |
| 17 | Label & Artwork | Temporary preview, saved revision and buyer-review evidence clearly separated. |
| 18 | Fabric Supplier Comparison | Missing quote and landed-cost inputs visible before the wide matrix. |
| 19 | Claims & Disputes | Evidence → response → sourced decision → agreement → actual receipts. No new approval or payment automation. |
| 20 | Product Development | Concept colours → boards → draft reports; touch workflow and Excel verified. |
| 21 | Chess | Already separate under Games. Gameplay, rewind and save remain unchanged; primary match-action text follows the selected language. |

**Cross-app browser acceptance:** 20 app entries, 19 apparel first-touch flows, Chess match interaction, official domain and browser journeys, access/keyboard regression, and 100 rendered entry checks from five real Login language choices. This is not a check of every legacy sentence or field.

**Physical Android acceptance is outstanding.** No handset or native picker was connected to this run. With a synthetic record on an actual Android handset: open Login, choose a language, enter App Centre, and verify tap/navigation, keyboard and Save/Open/Report in each work area. Specifically use PPM and AQL Camera/Gallery to select one disposable JPEG, save, close, reopen and confirm the correct attachment is retained. Test offline with a synthetic copy only. Do not infer handset acceptance from browser touch emulation or file-input injection.

**Release proof:** Compare the verified candidate tree to the exact public HTTPS bytes after GitHub Pages publishes. A change in the root cache invalidates old App Centre and workspace presentation assets, not the local record database. AQL, PPM and TNA keep their scoped caches. Rollback uses the prior released source with a newer cache namespace so previously opened devices can recover cleanly.
