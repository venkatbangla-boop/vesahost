# Freight Quote & Booking 360

Browser-local, personal non-commercial demonstration. Enter only synthetic
freight and booking evidence. This app does not request rates, transmit a
booking, contact a carrier, convert currency, or change another app's record.

- Start a new freight record, optionally name the shipment source reference,
  enter quotes with written prices, sources, transit, validity and local cutoff
  plus its UTC offset, then compare before recording booking evidence.
- Comparisons never cross lane, transport mode, equipment, rate unit, declared
  service scope, or currency. Only two or more eligible quotes in a group
  can produce a lowest-total mark. Complete scope is explicit, and all six
  components are numeric. Do not enter a zero for any unknown cost: wait for
  a written value; the partial flag records limited scope but cannot rank.
- Total calculation uses scaled integers and each supported currency's
  display precision. An as-of local wall time and UTC offset fix the
  comparison; quote validity uses the displayed calendar date. Exact UTC
  cutoff minute and later are excluded. Validate scope and inclusions against
  written source documents before relying on a comparison.
- A request, confirmation or cancellation row is a local record of explicitly
  dated written evidence, never an action or authority. History is retained.
- Save Now checks a newer saved revision before replacing an existing record.
  Portable imports validate and save as independent copies. The browser is not
  a server or a secure multiuser store. No provider or browser-private state
  syncing is offered.
- The report and Excel use the same local projection and currency totals.
  The A4 print view retains source data and keeps normal quote detail together.
  Five languages follow the shared Settings owner; stored data stay unchanged.
- Browser fixture: synthetic user-origin input, typed Excel, actual Print
  action captured to PDF, same-account stale save rejection, backup recovery,
  source error recovery, and responsive checks. Physical device, carrier
  service and hold/capacity verification are outside this release scope.
