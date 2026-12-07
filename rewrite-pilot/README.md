# Clean rewrite pilot

Not deployed. No existing routes, access behavior, saved-record formats, or legacy sources changed.

- Baseline: `667ef5b8e63c5a977ccc9eff7145f21f01b0d103` (verified main).
- Reference-only backup: `backup/vesa-pre-rewrite-2026-12-06` at `0d446ef971eff8594d3aede2a476857bf8863c83`.
- Signed-off public-safe contract: [22 blueprints](https://github.com/venkatbangla-boop/vesahost/blob/160d860be6e62cc1c5e2359ca77654ce9f9db886/docs/rewrite/CLEAN_REWRITE_CHECKPOINT.md).
- Domain: run `node --test rewrite-pilot/order/order.test.mjs rewrite-pilot/order/snapshot.test.mjs` from repo root. Eight tests pass for reconciliation, factory projection, versioned copies and draft references.
- Browser: serve the order directory at 127.0.0.1:8779; run `node browser-check.cjs` from that directory with Playwright and Chromium installed. `CHROMIUM_PATH` can select a local binary. Chromium 158 verified at widths 320, 390 and 1440: mismatch visible, corrected check, stale acknowledgment, save/reopen, preview, no horizontal overflow or uncaught page errors. At 390: historical copy cannot print; Print invokes the browser print action; a separately generated PDF was reopened and text checked. It had two 30-piece rows with no staff acknowledgment or private commercial fields. Screenshots at 390 and 1440 were reviewed. Native Android, file import, independent factory authority and complete PO release are unverified.
- Next: integrate the draft reference into a clean T&A plan, then link to PPM. Add mobile workflow, broader order input, XLSX and adoption/rollback proof before any release. No existing route, account code, saved record or production branch changed.
