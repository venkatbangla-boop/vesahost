# App Centre: form-to-PDF end-to-end audit

**Date:** 30 November 2026. **Baseline inspected:** public VESA personal demo at `4874b187bc7528cde7d8f990876b9d433776e3e6`. **Status:** review candidate, not a deploy. Existing public access, buyer approval safeguards and storage owners are unchanged.

This audit used isolated Chromium sessions on the cloud machine. The tester entered fictional records using the same menus, fields, file pickers and controls as an operator, recovered from a mistake where exercised, saved and reopened, then used the app's actual Print button or native PDF download. For browser-print flows Chromium replaced only the OS print destination to save the emitted report. Each produced sample was read page by page. This covers the checked scenario and listed outputs, not every combination, physical Android, paper printing, or approval of real orders.

## Human action and machine checks

| App | Human check and correction | Verified output example |
| --- | --- | --- |
| AQL | Recovered from missing stage selection. Loading report now fits clean margins in two pages and preserves its real verification identity. | 100 expected / 97 loaded cartons; 1,200 / 1,164 pieces; non-conformance and the correct report ID/revision. |
| PPM | Verified report picker, saved meeting and selected output. Changing report type cannot download the old preview. Buyer Summary prints on one page. Draft photo cannot look approved. | Meeting date, Approval evidence and incomplete status, action ownership, continuation labels and chosen report type. |
| TNA | Corrected missing quantity and updated target from evidence. Printing no longer hides a closed assortment section. | All 101 activity IDs; four colour/size rows 300 + 300 + 250 + 350 = 1,200 pieces. |
| Costing | Missing quote is actionable; added source and recovered. Portrait PDF keeps figures and units together. | All 25 entered line-to-source pairs; USD 49.10 × 120 = USD 5,892.00. |
| Packing & Container | PO → cartons → pack → balance → scenario → loading. Net weight visible without implying a partial-carton value or physical fit. | 40 M + 20 L, IDs 0001 and 0002, 0.144 m³, 20 kg gross and 18 kg net for sourced full cartons. |
| Order & Commission | Terms, evidence and actual receipts separate. Removed distracting workspace chrome; preserve exact cents. | USD 2,500 × 3% = 75.00 expected; 50.00 earned, 40.00 issued, 20.00 received, 5.00 credit, 25.00 outstanding. |
| Tech Pack & Spec | Direct phone shortcut to edit the correct measurement; PDF shows revision values rather than raw data blocks. | CHEST 48/50/52/54/56 cm, each with −1/+1.5 cm bounds; old and new seam descriptions retained. |
| Purchase Order | Required fields before optional material, keyboard-accessible disclosure. PDF now opens on actual order data with concise revision comparison. | 40 × 2.50 + 20 × 3.25 = USD 165.00; 60 pieces ordered, 48 unshipped; acknowledgement is not approval. |
| LC & Payment | Report omits duplicate workspace chrome; discrepancy and next action visible; source PO printed as labelled fields. | USD 10,000→11,000 only via money amendment; documentary change separate; USD 5,000 less net 1,300 = 3,700, fee separate. |
| Sampling & Approval | Rejected sample leads to next revision; wide PDF split by record with artwork and tech evidence visible. | Two two-piece rounds; current approved 0; one stale approval after revision and two unresolved records. |
| Fabric & Trims | Pending QC cannot allocate; excess reservation rejected. Readable status and shortage page. | 400 received −10 rejected = 390 approved; 390−300−80 = 10 kg available; 560−300 = 260 kg short. |
| Shipment Documentation | Incorrect carton proof rejected without overwrite. Draft carton source is readable; older report used a near-empty first page. | 50 × USD 2.50 = USD 125; 50 packed, 20 dispatched, 30 remaining; 0.110 m³, 19 kg net, 20.8 kg gross; draft. |
| Production Tracker | Direct daily entry and append-only correction; duplicate date/shift rejected. | Output correction 20→15 with reason/source; WIP 0+25−15−1 = 9 and 50−15 = 35 remaining. |
| Factory & Vendor | Missing site originally led to a dead-end certificate intake; now offers Add Site first. | 100,000 declared capacity, MOQ 5,000, lead 60, 8/10 = 0.8; expired certificate does not imply certification. |
| Label & Artwork | Preview, sourced revision and buyer decision remain separate. Dense artwork PDF split into readable sections. | V1 4×5 cm, V2 42×55 mm; invalid barcode and stale buyer evidence do not approve V2. |
| Buyer CRM | Duplicate contact rejected without changing records; real As of date used; clear white page, tables and headings. | USD 1,250.50 pipeline marked not revenue/not order; overdue follow-up and source-only PO link. |
| Fabric Supplier Comparison | Mismatch now leads directly to the genuine Add Offer form. Rows printed as labelled values, not tightly compressed columns. | USD 1.20 + 0.40 = 1.60/yd; 180 vs 210 GSM excluded; no automatic supplier approval. |
| Claims & Disputes | Source correction does not silently change agreements or receipts. Print strengthened separation and legibility. | USD 125.50 alleged; USD 80 agreed −30 received = 50 outstanding; USD 20 draft credit excluded from receipts. |
| Product Development | Rejected corrupt picture without replacing good data; approved source and image survive reopen; print is clearly marked draft. | Original/revised brief, reviewed source, embedded 64×36 test image and not-approved marking. |
| Chess | Actual touch match, result download, Resume and byte-identical second PDF. Repaired invisible headings, participant mode and extra footer-only page. | 0–1 checkmate, four plies and exact final FEN; alternate eight-turn game captures all sixteen plies in one page. |

**Still outside this audit:** native Android file picking, paper/printer behavior, large or unusual real-world records, all printers/OS/font and language combinations, and commercial certification. Native PPM PDFs are raster pages by design; visual/OCR comparison is used rather than assuming selectable text. Use the indexed synthetic PDF bundle to inspect these samples; do not issue it to a customer.
