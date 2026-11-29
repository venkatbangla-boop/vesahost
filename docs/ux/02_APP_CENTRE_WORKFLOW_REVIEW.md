# VESA App Centre: workflow review and remaining work

Checkpoint: 30 November 2026, Bangladesh. Review branch: `feature/app-centre-task-first`. This is a candidate, **not live**. The baseline was public `main` at `9b79fba599473b9db99f785c7d70c6f35b7539d9`. All browser runs used isolated, fictional records. A touch-enabled Chromium viewport is not a physical Android device or operator acceptance.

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
| AQL inspection | New stage form, carton selection, imported/legacy restore and report | Consolidate competing Home entry points. Re-check stage switching, photos, and touch on a device. |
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

## Release blockers and next order

1. Keep production unchanged pending release direction. Preview branch is reversible by individual commits; no data migration.
2. On a physical Android device, repeat Login → App Centre → first task, advanced forms, navigation back, keyboard visibility, and portable save/restore. Test iOS if in use. Do not treat a synthetic pass as release authorization or buyer/factory certification.
3. AQL has competing Home entry points. Next audit exact rendering owners, one primary inspection task, preserved all tools/workflows, and verified carton, stage, save safety and report regressions.
4. Review actual PO, LC, and remaining first forms with task-based scenarios. Do not replace checked calculations, local records, approval boundaries, language selection or role rules. Treat generic opening/section tests separately from deeper branch verification and full translations.
