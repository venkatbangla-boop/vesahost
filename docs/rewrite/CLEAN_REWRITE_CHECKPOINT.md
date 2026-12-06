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
