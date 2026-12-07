# Clean rewrite pilot

Not deployed. No existing routes, access behavior, saved-record formats, or legacy sources changed.

- Baseline: `667ef5b8e63c5a977ccc9eff7145f21f01b0d103` (verified main).
- Reference-only backup: `backup/vesa-pre-rewrite-2026-12-06` at `0d446ef971eff8594d3aede2a476857bf8863c83`.
- Signed-off public-safe contract: [22 blueprints](https://github.com/venkatbangla-boop/vesahost/blob/160d860be6e62cc1c5e2359ca77654ce9f9db886/docs/rewrite/CLEAN_REWRITE_CHECKPOINT.md).
- Test: `node --test rewrite-pilot/order/order.test.mjs`. Five checks passed locally on the initial synthetic domain code. This is not browser, report, agreement/approval, or release proof.
- Phone-first practice PO page now includes manual size entries, discrepancy results, a practice-only save/reopen key, and a separate factory print preview. This is a two-size fixture, not the full PO workflow. The existing account code, browser-local records, public website and production branch remain untouched.
- Browser check: start a local server on 127.0.0.1:8779 from the order folder and run `node browser-check.cjs` with Playwright and Chromium available (`CHROMIUM_PATH` can select a local binary). The initial launch hit a missing system Chromium binary; browser, screenshots and PDF readback are not yet verified. Next verify the page and report, then extend immutable PO revision data and connect draft references to T&A/PPM.
