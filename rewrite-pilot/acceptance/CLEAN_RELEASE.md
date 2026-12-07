# Clean release gate

Source of truth: the finalized High Thinking blueprint for each app. Test the new build only. Exclude previous-app migration and comparison, legacy test harnesses, and the root-worker experiment from a proposed release artifact. No old route, code, data, assets, backup or account behavior changes. Use a separately verified release boundary; if the available deployment cannot isolate this build, stop before publishing.

Complete one linked group at a time, PO → T&A → PPM first.

| New screen or state | Must exercise before acceptance | Evidence to retain |
|---|---|---|
| App Centre | Every card in release scope, search/no result/clear, filters, Settings, return navigation and slow/error load | Actual mobile and desktop screenshots; destination and focus checks |
| PO inputs | Manual size rows, file chooser/cancel, valid preview and Apply, invalid/mismatched/duplicate files, explicitly mapped ratios, changed values and revisions | Same-total variant mismatch must remain visible; verify no output before current checks |
| PO outputs and saved copies | Save/reopen, a separate copy, bad copy, stale revision, print, quantity-only Excel and T&A handoff | Independently reopened PDF and workbook; exact draft version and no private price fields |
| T&A inputs and milestones | Required fields, missing rate, parallel branches, dates and calendar, working closures, baseline versus forecast, actual correction, back/refresh | Recompute a synthetic fixture from dates and dependencies; compare with visible result |
| T&A recovery and outputs | Expired/unconfirmed dates, provisional capacity scenarios, source/expiry warnings, save/reopen, PDF, current PPM handoff | Forecast and verified facts kept separate; read actual reopened PDF, no unapproved commitment |
| PPM scope, controls and decisions | Initial checklist, GO/HOLD/Conditional GO, reasons, quantity limit and expiry, change to stale PO or criteria | Same shown decision on screen and PDF, effective readiness separate, no operational release |
| PPM history and outputs | Save/reopen, amend, remove/cancel, stale window, repeat/open, popup cancellation and print | Saved version immutable; no revival; read actual PDF and check stale state |
| Release boundary | Verify active build at exact preview URL in fresh/returning desktop and mobile browsers, update, offline and retirement/reversion | Confirm version, navigation, previous live entry unchanged, expected fallback and no mixed assets |

For each app, enumerate every screen, dialog, tab, button and link before sign-off. Check keyboard focus, keyboard and pointer activation, horizontal layout, short labels, interaction, empty, error, saved and print states. Use synthetic data. Record what was personally visually reviewed, the viewport/device, expected and observed result, and any untested case. A few passing smoke tests are not full acceptance. Do not mark any row passed without direct evidence. Actual Android hardware must be marked unverified unless used.
