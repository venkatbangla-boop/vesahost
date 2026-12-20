# VESA Garment Studio — public test preview (Blender Edition)
**Route proposed and authorized for temporary user testing:** /apps/garment-studio-test/

## Scope and ownership
Original 30 Blender 4.3.2 garment models (8 garment families, 206 independently editable UV / colour zones, 983,072 exported triangles), matching rendered thumbnails and the dependency-free local GLB editor. No personal or customer data, paid providers, backend, project sync, login enforcement, live quotations or order submission. Personal non-commercial test preview; noindex. This is deliberately NOT registered in the App Centre until the owner decides the permanent location. It mounts the existing VESA shared workspace header and local preferences; the test editor content is English. Existing root/homepage, catalogue, shared shell, service worker, calculators and app contracts are untouched. This URL is not access control.

## User workflow
Choose a style; customize garment panel colour, fabric visual finish, artwork, font, X/Y position, scale, rotation, opacity; inspect front/back/side, 360 rotation, and UV placement; edit local product targets and sample RFQ notes. File menu downloads portable saved copy, garment PNG, selected panel PNG, printable design specification, or local sample RFQ. A saved copy can reopen on this page. The current active draft autosaves in a dedicated localStorage key; preserve a portable copy before switching styles, devices or clearing browser data.

## Limits
Fabric targets, appearance and fit scaling are indicative design-development settings. UV shapes are not factory-approved cutting CAD; no sewing/cloth simulation, grade rules or real physical sample validation is claimed. No real commercial or personal data should be used in this publicly retrievable test. Parent site preferences and shared shell are reused; full multilingual/theme/native device/assistive technology acceptance is not claimed.

## QA
- All 30 Blender masters reopened and geometry exports previously verified.
- node qa-models.cjs verifies every exported GLB, triangle count, UV material keys and thumbnail presence using the actual web loader.
- Local browser checked the shared header, style selection, recolouring and all-panel application, text, serif selection, keyboard X/Y placement, live product facts and GSM edits, saved-copy actual download, reload/recovery, switching style and actual downloaded saved-copy reimport, printable-specification download.
- qa-browser.cjs is an optional local Playwright viewport regression test; local executable launch was unavailable in this workspace. Run it in development with a real compatible Chromium (set CHROMIUM) and VESA_PREVIEW_URL. Native mobile QA remains outstanding.
- asset-integrity.json records content Git hashes and SHA-256 for every GLB / thumbnail.

## Deploy and rollback
GitHub Pages existing main root. Only this app-specific directory is added; no root, catalogue or service-worker changes. Use an ordinary non-force Git commit on a feature branch, then fast-forward main when authorized. For rollback, revert the specific introducing commit or remove only this preview directory via a new commit; do not reset, force-push or change any other app. Keep the route isolated until the owner's decision. Check subsequent Pages deployment and the actual HTTPS route before reporting live.
