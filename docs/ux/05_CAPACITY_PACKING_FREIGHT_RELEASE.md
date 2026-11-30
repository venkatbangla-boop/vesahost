# VESA App Centre: Capacity, Packing List and Freight

## Objective and isolation

Add three owner-approved task flows to the existing browser-local App Centre:
new Factory Capacity Booking and Freight Quote & Booking workspaces, and a
PO vs Packing List tool inside Packing & Container. No new shared storage,
remote contacts or transactions, buyer or factory approval engine, homepage
change, AQL verdict change, or cross-app mutations.

| Workflow | Owns | Does not own |
| --- | --- | --- |
| Factory Capacity Booking | Local dated factory/week evidence and planning reservations | Factory/vendor master, live factory calendar, production actuals, delivery commitment |
| PO vs Packing List | Review of two template-compatible Excel sources by style, colour and size | AQL acceptance, Packing plan edits, Purchase Order or Shipment records |
| Freight Quote & Booking | Like-for-like freight quote comparisons and locally recorded written booking evidence | Carrier booking, payment, FX or shipment release |

All examples are fictional. The preserved public Pages scope is a personal
demo, not a secure multi-user operational deployment.

## Pre-release acceptance

- Factory capacity: 50,000 pieces reviewed and 35,000 booked; another
  20,000 cannot be confirmed (5,000 short). Hold, cancel, simultaneous
  attempt, blocked unknown-capacity booking, local Dhaka date, backup
  isolation and exact reopened XLSX and printed A4 PDF verified.
- Packing List Check: both workbooks selected and parsed locally; duplicate
  or malformed inputs rejected with row-level feedback. Equal 174-piece
  grand totals did not obscure 24 pieces short and 24 pieces excess at
  individual style/colour/size level. Explicit sourced tolerances, long
  multi-page PDF, and numeric Excel output verified. No source records
  changed.
- Freight: compared itemized decimal rates only within equivalent
  lane, equipment, rate unit, scope and currency. Expired, incomplete,
  and cutoff-passed offers excluded from the lowest-eligible claim.
  Booking evidence, concurrent stale-copy rejection, save/reopen, portable
  copy and Excel/PDF output verified. No carrier or forwarder contacted.
- Shared: 22 apps (two new entries and the Packing in-app task), all five
  Login languages across 22 routes on touch Chromium, 15 real Login/search/
  task-opening journeys, site references, existing 20 app smoke/regression,
  and offline cache upgrade with local record retention and all three
  workspace routes available offline.

Tests use fictional data on desktop and touch-enabled Chromium. No physical
Android handset, actual printer, or commercial booking was involved.

## Release and rollback

Freeze the complete reviewed tree before publishing. Apply to the verified
main parent without force, then check the public Pages deployment, all 22
entrypoints, App Centre, and the SHA-256 of each changed runtime file.
Revert only this grouped release if necessary; use a new cache namespace
during rollback so previously opened devices retire the outgoing release.
Never delete local user records as part of a rollout or rollback.
