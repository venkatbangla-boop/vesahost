# Factory Capacity Booking 360

## Scope and ownership

- Route: `/apps/factory-capacity/`. Separate from Factory & Vendor, Purchase Order, TNA and Production Tracker; does not change or pull values from them. The App Centre catalogue, common shell, preferences and precache are platform-owned.
- Browser-only personal demo: use synthetic data unless and until a secure production-auth/data setup is reviewed. Records stay under the active browser account in IndexedDB. The app cannot notify a factory, approve a buyer PO, or certify evidence. A downloaded file contains entered values; treat it as private if those values are private.
- `src/domain/capacity-ledger.js` owns the factory + Monday key, dated evidence, quantities, PO states, and allocation math. `src/data/capacity-store.js` owns serialized account-local persistence and validated, collision-free saved-copy imports. The UI controller owns task flow, projection and XLSX/PDF output, and binds the common shell. Language copy is separate and never changes entered values.
- Create a factory week and optionally enter the capacity and source reference. Mark dated evidence reviewed only after checking it. No guessed or future evidence is treated as confirmed. An unreviewed week shows unknown availability, not zero. Save a PO hold or locally confirm a booking only with sufficient reviewed capacity after other holds and bookings. Cancelled rows remain visible but release the quantity. Corrections to confirmed evidence preserve original booking quantities and surface a shortage.
- A hold can exceed the available balance, but the shortage is immediately visible and overbooked quantities cannot be confirmed. “Booked” is an internal recorded planning state, not an external commitment. One PO row per normalized PO reference per factory + week prevents accidental duplication; no automatic replication across weeks or factories.
- File actions reload, download a backup, and restore only nonconflicting factory weeks. The selected week supports report preview, native Print / Save PDF, and Excel workbook export. Export does not contain a master list of all factories; the backup does.

## Verification

From repository root:

```sh
node --test apps/factory-capacity/tests/domain.test.cjs
CHROMIUM_PATH=/path/to/chromium node apps/factory-capacity/tests/browser-workflow.cjs
```

Browser verification uses Playwright and Poppler (`pdftotext`, `pdfinfo`). It starts a local HTTP server and uses only generated test entries. Optional `CAPACITY_OUTPUT_DIR` saves synthetic screenshots, workbook, backup and one-page PDF. Separate Chrome tabs validate that only one concurrent claim can consume the remaining capacity. Local/simulated touch tests do not constitute physical-device, print-hardware, or external user acceptance. Removal from the catalogue or source rollback must not delete the user's browser ledger.

## Workflow example

50,000 confirmed weekly pieces less 35,000 booked leaves 15,000 available. A new 20,000-piece confirmation is rejected with a 5,000-piece shortage and no record mutation. If the operator deliberately records it as provisional, the held 20,000 pieces and 5,000-piece shortage appear. Cancelling that hold restores the 15,000-piece availability.
