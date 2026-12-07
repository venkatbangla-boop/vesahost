// Rollback cache version must supersede all previously installed 21-23 app caches.
// Keep legacy rollback acceptance marker vesa-v116-rollback20-cache-refresh; login GIF rollout advances the cache.
// Previous verified cache: vesa-v117-login-gif-spanish. Login frame-only refresh.
// Preserve the verified vesa-v119-login-gif-fit release when the five-language branch is integrated.
// Release freshly scoped layout assets without changing any offline routes.
const CACHE='vesa-v189-direct-app-centre';
// Reload both vendored workbook assets when installing an updated release.
const FRESH_WORKBOOK_ASSETS=new Set(['./js/vendor/xlsx.full.min.js','./apps/tna/vendor/xlsx.full.min.js']);
const FRESH_ACCESS_ASSETS=/^\.\/(?:login(?:\/index\.html)?\/?$|js\/(?:auth|vesa-workspace-shell)\.js(?:\?|$)|apps\/(?:factory-capacity|freight-booking)\/src\/bootstrap\.js$)/;
const ASSETS=[
  './',
  './index.html',
  './privacy.html',
  './terms.html',
  './login/',
  './login/index.html',
  './assets/vesa-login-intro-loop.gif',
  './css/vesa-login.css?v=20261125-login-gif-fit',
  './css/vesa-admin.css?v=20261018-admin-r1',
  './apps/',
  './apps/index.html',
  './apps/chess-360/',
  './apps/chess-360/index.html',
  './apps/chess-360/chess-ai-worker.js',
  './apps/chess-360/chess-beast-ui.js',
  './apps/chess-360/chess-beast.css',
  './apps/costing/',
  './apps/costing/index.html',
  './apps/packing-container/',
  './apps/packing-container/index.html',
  './apps/factory-capacity/',
  './apps/factory-capacity/index.html',
  './apps/factory-capacity/assets/capacity.css',
  './apps/factory-capacity/assets/capacity.css?v=20261206-capacity-week',
  './apps/factory-capacity/assets/capacity.css?v=20261203-capacity-contrast',
  './apps/factory-capacity/src/domain/capacity-ledger.js',
  './apps/factory-capacity/src/data/capacity-store.js',
  './apps/factory-capacity/src/i18n/capacity-copy.js',
  './apps/factory-capacity/src/application/capacity-workspace.js',
  './apps/factory-capacity/src/application/capacity-workspace.js?v=20261206-capacity-week',
  './apps/factory-capacity/src/bootstrap.js',
  './apps/freight-booking/',
  './apps/freight-booking/index.html',
  './apps/freight-booking/assets/freight-booking.css',
  './apps/freight-booking/assets/freight-booking.css?v=20261206-freight-home',
  './apps/freight-booking/assets/freight-booking.css?v=20261203-freight-contrast',
  './apps/freight-booking/src/i18n.js',
  './apps/freight-booking/src/domain/quote-book.js',
  './apps/freight-booking/src/data/local-port.js',
  './apps/freight-booking/src/reports/report-view.js',
  './apps/freight-booking/src/application/workspace.js',
  './apps/freight-booking/src/bootstrap.js',
  './apps/packing-container/po-packing-check.js',
  './apps/packing-container/po-packing-check.js?v=compact-results-1',
  './apps/packing-container/po-packing-check-locale.js',
  './apps/packing-container/po-packing-check.css',
  './apps/order-commission/',
  './apps/order-commission/index.html',
  './apps/tech-pack-spec/',
  './apps/tech-pack-spec/index.html',
  './apps/purchase-order/',
  './apps/purchase-order/index.html',
  './apps/lc-payment/',
  './apps/lc-payment/index.html',
  './apps/sampling-approval/',
  './apps/sampling-approval/index.html',
  './apps/sampling-approval/assets/sampling-approval.css',
  './apps/sampling-approval/assets/sampling-approval.css?v=20261206-sampling-practice',
  './apps/sampling-approval/assets/sampling-approval.css?v=20261203-sampling-readability',
  './apps/sampling-approval/src/bootstrap.js',
  './apps/sampling-approval/src/domain/sampling-engine.js',
  './apps/sampling-approval/src/data/local-record-port.js',
  './apps/sampling-approval/src/reports/report-model.js',
  './apps/sampling-approval/src/i18n/app-copy.js',
  './apps/sampling-approval/src/i18n/app-copy.js?v=20261206-sampling-practice',
  './apps/sampling-approval/src/application/workspace-controller.js',
  './apps/sampling-approval/src/application/workspace-controller.js?v=20261206-sampling-practice',
  './apps/fabric-trims/',
  './apps/fabric-trims/index.html',
  './apps/fabric-trims/assets/fabric-trims.css',
  './apps/fabric-trims/assets/fabric-trims.css?v=20261206-fabric-practice',
  './apps/fabric-trims/assets/fabric-trims.css?v=20261203-fabric-mobile-notice',
  './apps/fabric-trims/src/bootstrap.js',
  './apps/fabric-trims/src/domain/material-engine.js',
  './apps/fabric-trims/src/data/local-record-port.js',
  './apps/fabric-trims/src/reports/report-model.js',
  './apps/fabric-trims/src/i18n/app-copy.js',
  './apps/fabric-trims/src/i18n/app-copy.js?v=20261206-fabric-practice',
  './apps/fabric-trims/src/application/workspace-controller.js',
  './apps/fabric-trims/src/application/workspace-controller.js?v=20261206-fabric-practice',
  './apps/shipment-documentation/',
  './apps/shipment-documentation/index.html',
  './apps/shipment-documentation/assets/shipment-documentation.css',
  './apps/shipment-documentation/assets/shipment-documentation.css?v=20261206-compact-home',
  './apps/shipment-documentation/assets/shipment-documentation.css?v=20261203-ship-mobile-notice',
  './apps/shipment-documentation/src/bootstrap.js',
  './apps/shipment-documentation/src/domain/shipment-engine.js',
  './apps/shipment-documentation/src/data/local-record-port.js',
  './apps/shipment-documentation/src/reports/report-model.js',
  './apps/shipment-documentation/src/i18n/app-copy.js',
  './apps/shipment-documentation/src/application/workspace-controller.js',
  './apps/shipment-documentation/src/application/workspace-controller.js?v=20261206-compact-home',
  './apps/production-tracker/',
  './apps/production-tracker/index.html',
  './apps/production-tracker/assets/production-tracker.css',
  './apps/production-tracker/assets/production-tracker.css?v=20261206-compact-home',
  './apps/production-tracker/assets/production-tracker.css?v=20261203-production-notice',
  './apps/production-tracker/src/bootstrap.js',
  './apps/production-tracker/src/domain/stage-flow.js',
  './apps/production-tracker/src/domain/wip-balance.js',
  './apps/production-tracker/src/domain/reviewed-reference.js',
  './apps/production-tracker/src/domain/daily-output-ledger.js',
  './apps/production-tracker/src/data/saved-copy-codec.js',
  './apps/production-tracker/src/data/local-record-port.js',
  './apps/production-tracker/src/reports/report-model.js',
  './apps/production-tracker/src/i18n/app-copy.js',
  './apps/production-tracker/src/application/workspace-controller.js',
  './apps/production-tracker/src/application/workspace-controller.js?v=20261206-compact-home',
  './apps/factory-vendor/',
  './apps/factory-vendor/index.html',
  './apps/factory-vendor/assets/factory-vendor.css',
  './apps/factory-vendor/assets/factory-vendor.css?v=20261206-vendor-practice',
  './apps/factory-vendor/assets/factory-vendor.css?v=20261203-vendor-notice',
  './apps/factory-vendor/src/bootstrap.js',
  './apps/factory-vendor/src/domain/vendor-profile.js',
  './apps/factory-vendor/src/domain/certification-evidence.js',
  './apps/factory-vendor/src/domain/capability-matcher.js',
  './apps/factory-vendor/src/domain/reviewed-reference.js',
  './apps/factory-vendor/src/data/saved-copy-codec.js',
  './apps/factory-vendor/src/data/local-record-port.js',
  './apps/factory-vendor/src/reports/report-model.js',
  './apps/factory-vendor/src/i18n/app-copy.js',
  './apps/factory-vendor/src/i18n/app-copy.js?v=20261206-vendor-practice',
  './apps/factory-vendor/src/application/workspace-controller.js',
  './apps/factory-vendor/src/application/workspace-controller.js?v=20261206-vendor-practice',
  './apps/label-artwork-approval/',
  './apps/label-artwork-approval/index.html',
  './apps/label-artwork-approval/assets/label-artwork-approval.css',
  './apps/label-artwork-approval/assets/label-artwork-approval.css?v=20261206-label-practice',
  './apps/label-artwork-approval/assets/label-artwork-approval.css?v=20261203-label-notice',
  './apps/label-artwork-approval/src/bootstrap.js',
  './apps/label-artwork-approval/src/domain/label-spec.js',
  './apps/label-artwork-approval/src/domain/artwork-revision.js',
  './apps/label-artwork-approval/src/domain/review-state.js',
  './apps/label-artwork-approval/src/domain/reviewed-reference.js',
  './apps/label-artwork-approval/src/data/saved-copy-codec.js',
  './apps/label-artwork-approval/src/data/local-record-port.js',
  './apps/label-artwork-approval/src/reports/report-model.js',
  './apps/label-artwork-approval/src/i18n/app-copy.js',
  './apps/label-artwork-approval/src/i18n/app-copy.js?v=20261206-label-practice',
  './apps/label-artwork-approval/src/application/workspace-controller.js',
  './apps/label-artwork-approval/src/application/workspace-controller.js?v=20261206-label-practice',
  './apps/buyer-crm/',
  './apps/buyer-crm/index.html',
  './apps/buyer-crm/assets/buyer-crm.css',
  './apps/buyer-crm/assets/buyer-crm.css?v=20261206-crm-practice',
  './apps/buyer-crm/assets/buyer-crm.css?v=20261203-crm-notice',
  './apps/buyer-crm/src/bootstrap.js',
  './apps/buyer-crm/src/domain/buyer-directory.js',
  './apps/buyer-crm/src/domain/opportunity-state.js',
  './apps/buyer-crm/src/domain/followup-scheduler.js',
  './apps/buyer-crm/src/domain/reviewed-reference.js',
  './apps/buyer-crm/src/data/saved-copy-codec.js',
  './apps/buyer-crm/src/data/local-record-port.js',
  './apps/buyer-crm/src/reports/report-model.js',
  './apps/buyer-crm/src/i18n/app-copy.js',
  './apps/buyer-crm/src/i18n/app-copy.js?v=20261206-crm-practice',
  './apps/buyer-crm/src/application/workspace-controller.js',
  './apps/buyer-crm/src/application/workspace-controller.js?v=20261206-crm-practice',
  './apps/fabric-supplier-comparison/',
  './apps/fabric-supplier-comparison/index.html',
  './apps/fabric-supplier-comparison/assets/fabric-supplier-comparison.css',
  './apps/fabric-supplier-comparison/assets/fabric-supplier-comparison.css?v=20261206-supplier-practice',
  './apps/fabric-supplier-comparison/assets/fabric-supplier-comparison.css?v=20261203-supplier-notice',
  './apps/fabric-supplier-comparison/src/bootstrap.js',
  './apps/fabric-supplier-comparison/src/domain/quote-normalization.js',
  './apps/fabric-supplier-comparison/src/domain/comparability-gate.js',
  './apps/fabric-supplier-comparison/src/domain/landed-scenario.js',
  './apps/fabric-supplier-comparison/src/domain/reviewed-reference.js',
  './apps/fabric-supplier-comparison/src/data/saved-copy-codec.js',
  './apps/fabric-supplier-comparison/src/data/local-record-port.js',
  './apps/fabric-supplier-comparison/src/reports/report-model.js',
  './apps/fabric-supplier-comparison/src/i18n/app-copy.js',
  './apps/fabric-supplier-comparison/src/i18n/app-copy.js?v=20261206-supplier-practice',
  './apps/fabric-supplier-comparison/src/application/workspace-controller.js',
  './apps/fabric-supplier-comparison/src/application/workspace-controller.js?v=20261206-supplier-practice',
  './apps/product-development/',
  './apps/product-development/index.html',
  './apps/product-development/assets/product-development.css',
  './apps/product-development/assets/product-development.css?v=20261206-product-practice',
  './apps/product-development/assets/product-development.css?v=20261203-product-notice',
  './apps/product-development/src/bootstrap.js',
  './apps/product-development/src/domain/concept-register.js',
  './apps/product-development/src/domain/board-layout.js',
  './apps/product-development/src/domain/revision-history.js',
  './apps/product-development/src/domain/reviewed-reference.js',
  './apps/product-development/src/data/saved-copy-codec.js',
  './apps/product-development/src/data/local-record-port.js',
  './apps/product-development/src/reports/report-model.js',
  './apps/product-development/src/i18n/app-copy.js',
  './apps/product-development/src/i18n/app-copy.js?v=20261206-product-practice',
  './apps/product-development/src/application/workspace-controller.js',
  './apps/product-development/src/application/workspace-controller.js?v=20261206-product-practice',
  './apps/claims-disputes/',
  './apps/claims-disputes/index.html',
  './apps/claims-disputes/assets/claims-disputes.css',
  './apps/claims-disputes/assets/claims-disputes.css?v=20261206-claims-practice',
  './apps/claims-disputes/assets/claims-disputes.css?v=20261203-claims-notice',
  './apps/claims-disputes/src/bootstrap.js',
  './apps/claims-disputes/src/domain/claim-register.js',
  './apps/claims-disputes/src/domain/exposure-ledger.js',
  './apps/claims-disputes/src/domain/settlement-history.js',
  './apps/claims-disputes/src/domain/reviewed-reference.js',
  './apps/claims-disputes/src/data/saved-copy-codec.js',
  './apps/claims-disputes/src/data/local-record-port.js',
  './apps/claims-disputes/src/reports/report-model.js',
  './apps/claims-disputes/src/i18n/app-copy.js',
  './apps/claims-disputes/src/i18n/app-copy.js?v=20261206-claims-practice',
  './apps/claims-disputes/src/application/workspace-controller.js',
  './apps/claims-disputes/src/application/workspace-controller.js?v=20261206-claims-practice',
  './apps/tna/',
  './apps/tna/index.html',
  './apps/tna/assets/tna.css',
  './apps/tna/src/domain.js',
  './apps/tna/src/scheduling.js',
  './apps/tna/src/operations.js',
  './apps/tna/vendor/xlsx.full.min.js',
  './apps/tna/vendor/xlsx.LICENSE.txt',
  './apps/tna/src/cloud-contracts.js',
  './apps/tna/src/integration-references.js',
  './apps/tna/src/notification-rules.js',
  './apps/tna/src/storage.js',
  './apps/tna/src/reports.js',
  './apps/tna/src/scenarios.js',
  './apps/tna/src/remote-api.js',
  './apps/tna/src/bootstrap.js',
  './admin/',
  './admin/index.html',
  './llms.txt',
  './css/style.css',
  './css/style.css?v=20261129-home-globe',
  './css/vesa-app-centre.css?v=20261018-u02',
  './css/vesa-app-centre.css?v=20261130-task-search',
  './css/vesa-app-centre.css?v=20261202-approved-3d-icons',
  './css/vesa-workspace.css?v=20261013-platform-g09',
  './css/vesa-workspace.css',
  './js/main.js',
  './js/auth.js',
  './js/preferences.js',
  './js/preferences.js?v=20261015-costing-demo',
  './js/preferences.js?v=20261015-costing-demo&release=20261130-operations-v1',
  './js/vesa-workspace-shell.js?v=20261013-platform-g09',
  './js/vesa-workspace-shell.js',
  './js/vesa-app-centre.js?v=20261018-u03',
  './js/vesa-app-centre.js?v=20261130-task-search',
  './js/vesa-app-centre.js?v=20261130-operations-v1',
  './js/vesa-app-centre.js?v=20261202-approved-3d-icons',
  './assets/app-icons-3d/aql.webp',
  './assets/app-icons-3d/ppm.webp',
  './assets/app-icons-3d/tna.webp',
  './assets/app-icons-3d/costing.webp',
  './assets/app-icons-3d/packing-container.webp',
  './assets/app-icons-3d/order-commission.webp',
  './assets/app-icons-3d/tech-pack-spec.webp',
  './assets/app-icons-3d/purchase-order.webp',
  './assets/app-icons-3d/lc-payment.webp',
  './assets/app-icons-3d/sampling-approval.webp',
  './assets/app-icons-3d/fabric-trims.webp',
  './assets/app-icons-3d/shipment-documentation.webp',
  './assets/app-icons-3d/production-tracker.webp',
  './assets/app-icons-3d/factory-vendor.webp',
  './assets/app-icons-3d/label-artwork-approval.webp',
  './assets/app-icons-3d/buyer-crm.webp',
  './assets/app-icons-3d/fabric-supplier-comparison.webp',
  './assets/app-icons-3d/claims-disputes.webp',
  './assets/app-icons-3d/product-development.webp',
  './assets/app-icons-3d/factory-capacity.webp',
  './assets/app-icons-3d/freight-booking.webp',
  './assets/app-icons-3d/chess-360.webp',
  './js/vesa-app-centre.js?v=20261018-egenva-v2',
  './js/vesa-app-centre.js?v=20261018-egenva-v2&rollback=20261019-20',
  './js/app-catalogue.js',
  './js/app-catalogue.js?v=20261015-costing-demo',
  './js/app-catalogue.js?v=20261018-egenva-v2',
  './js/app-catalogue.js?v=20261018-egenva-v2&rollback=20261019-20',
  './js/app-catalogue.js?v=20261018-egenva-v2&rollback=20261019-20&release=20261130-operations-v1',
  './js/vendor/xlsx.full.min.js',
  './manifest.webmanifest',
  './favicon.ico',
  './favicon-32x32.png',
  './favicon-48x48.png',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './css/vesa-home-intro.css?v=3',
  './js/vesa-home-intro.js?v=4',
  './assets/hero-video-poster.jpg',
  './assets/hero-background-globe-360.mp4',
  './assets/hero-background-globe-360.webm',
  './assets/hero-cinematic.jpg',
  './assets/vesa-logo.png',
  './assets/vesa-logo-black.png',
  './assets/vesa-logo-white.png',
  './assets/egenva-icon.png',
  './assets/egenva-logo-white.png',
  './assets/founder-venkatesh.jpg',
  './assets/portfolio-men.jpg',
  './assets/portfolio-ladies.jpg',
  './assets/portfolio-kids.jpg',
  './assets/service-factory.jpg',
  './assets/service-qc.jpg',
  './assets/insight-sourcing.jpg',
  './assets/insight-product.jpg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/favicon.png'
];

// Inline app styles need current bytes at both entry aliases on install.
const REFRESH_INLINE_HTML = new Set([
  './apps/costing/', './apps/costing/index.html',
  './apps/chess-360/', './apps/chess-360/index.html',
  './apps/purchase-order/', './apps/purchase-order/index.html',
  './apps/lc-payment/', './apps/lc-payment/index.html',
  './apps/sampling-approval/', './apps/sampling-approval/index.html',
  './apps/packing-container/', './apps/packing-container/index.html',
  './apps/tech-pack-spec/', './apps/tech-pack-spec/index.html',
  './apps/order-commission/', './apps/order-commission/index.html',
  './apps/production-tracker/', './apps/production-tracker/index.html',
  './apps/factory-vendor/', './apps/factory-vendor/index.html',
  './apps/label-artwork-approval/', './apps/label-artwork-approval/index.html',
  './apps/buyer-crm/', './apps/buyer-crm/index.html',
  './apps/fabric-supplier-comparison/', './apps/fabric-supplier-comparison/index.html',
  './apps/claims-disputes/', './apps/claims-disputes/index.html',
  './apps/product-development/', './apps/product-development/index.html',
  './apps/factory-capacity/', './apps/factory-capacity/index.html',
  './apps/freight-booking/', './apps/freight-booking/index.html'
]);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(asset=>(asset.startsWith('./css/vesa-workspace.css') || REFRESH_INLINE_HTML.has(asset) || FRESH_WORKBOOK_ASSETS.has(asset) || FRESH_ACCESS_ASSETS.test(asset)) ? new Request(asset,{cache:'reload'}) : asset))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.map(key => /^vesa-v\d+-/.test(key) && key !== CACHE ? caches.delete(key) : null))).then(() => self.clients.claim()));
});
// App Centre and its discovery scripts always try the current Pages deployment first.
// This also defeats old HTTP and CacheStorage copies from the removed 3 apps.
const ROLLBACK_DISCOVERY_PATHS = new Set([
  '/apps', '/apps/', '/apps/index.html', '/login', '/login/', '/login/index.html',
  '/js/auth.js', '/js/vesa-workspace-shell.js', '/js/app-catalogue.js', '/js/vesa-app-centre.js'
]);
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;
  // Updated or retired practice URLs must not fall back to old app or homepage HTML.
  if (path === '/rewrite-pilot' || path.startsWith('/rewrite-pilot/')) {
    event.respondWith(fetch(event.request, {cache:'no-store'}).catch(() =>
      new Response('Practice preview unavailable offline.', {
        status:503, headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}
      })));
    return;
  }
  // Keep per-look animated photos on demand and out of the offline app cache.
  if (/^\/product-showcase\/alpha-motion\/[MLK]\d{2}\.webp$/.test(path)) return;
  // Product films stay on-demand; CacheStorage cannot preserve partial Range responses.
  if (/^\/product-showcase\/motion\/[MLK]\d{2}\.(?:mp4|webm)$/.test(path)) return;
  // Let the origin serve byte ranges for the homepage video; CacheStorage has full files only.
  if ((path === '/assets/hero-background-globe-360.mp4' ||
       path === '/assets/hero-background-globe-360.webm') && event.request.headers.has('Range')) return;
  // The original garment applications keep their own offline/caching behavior.
  if (path.startsWith('/apps/ppm') || path.startsWith('/apps/aql') || path.startsWith('/apps/tna')) return;
  // Revalidate the public homepage and standalone calculator only; app cache rules stay unchanged.
  const isNavigation = event.request.mode === 'navigate';
  const isHomeNavigation = isNavigation && (path === '/' || path === '/index.html');
  const isPublicAqlNavigation = isNavigation && (path === '/aql-table' || path === '/aql-table/' || path === '/aql-table/index.html');
  // The Purchase Order UI is inline; favor current HTML while retaining its offline entry.
  const isPurchaseOrderNavigation = isNavigation && (path === '/apps/purchase-order' ||
    path === '/apps/purchase-order/' || path === '/apps/purchase-order/index.html');
  const isPackingNavigation = isNavigation && (path === '/apps/packing-container' ||
    path === '/apps/packing-container/' || path === '/apps/packing-container/index.html');
  const isShipmentNavigation = isNavigation && (path === '/apps/shipment-documentation' ||
    path === '/apps/shipment-documentation/' || path === '/apps/shipment-documentation/index.html');
  const isProductionNavigation = isNavigation && (path === '/apps/production-tracker' ||
    path === '/apps/production-tracker/' || path === '/apps/production-tracker/index.html');
  const isCapacityNavigation = isNavigation && (path === '/apps/factory-capacity' ||
    path === '/apps/factory-capacity/' || path === '/apps/factory-capacity/index.html');
  const isCostingNavigation = isNavigation && (path === '/apps/costing' ||
    path === '/apps/costing/' || path === '/apps/costing/index.html');
  const isCommissionNavigation = isNavigation && (path === '/apps/order-commission' ||
    path === '/apps/order-commission/' || path === '/apps/order-commission/index.html');
  const isLcNavigation = isNavigation && (path === '/apps/lc-payment' ||
    path === '/apps/lc-payment/' || path === '/apps/lc-payment/index.html');
  const isProductDevelopmentNavigation = isNavigation && (path === '/apps/product-development' ||
    path === '/apps/product-development/' || path === '/apps/product-development/index.html');
  const isTechPackNavigation = isNavigation && (path === '/apps/tech-pack-spec' ||
    path === '/apps/tech-pack-spec/' || path === '/apps/tech-pack-spec/index.html');
  const isSamplingNavigation = isNavigation && (path === '/apps/sampling-approval' ||
    path === '/apps/sampling-approval/' || path === '/apps/sampling-approval/index.html');
  const isFabricTrimsNavigation = isNavigation && (path === '/apps/fabric-trims' ||
    path === '/apps/fabric-trims/' || path === '/apps/fabric-trims/index.html');
  const isLabelNavigation = isNavigation && (path === '/apps/label-artwork-approval' ||
    path === '/apps/label-artwork-approval/' || path === '/apps/label-artwork-approval/index.html');
  const isSupplierComparisonNavigation = isNavigation && (path === '/apps/fabric-supplier-comparison' ||
    path === '/apps/fabric-supplier-comparison/' || path === '/apps/fabric-supplier-comparison/index.html');
  const isFreightNavigation = isNavigation && (path === '/apps/freight-booking' ||
    path === '/apps/freight-booking/' || path === '/apps/freight-booking/index.html');
  const isClaimsNavigation = isNavigation && (path === '/apps/claims-disputes' ||
    path === '/apps/claims-disputes/' || path === '/apps/claims-disputes/index.html');
  const isBuyerCrmNavigation = isNavigation && (path === '/apps/buyer-crm' ||
    path === '/apps/buyer-crm/' || path === '/apps/buyer-crm/index.html');
  const isVendorNavigation = isNavigation && (path === '/apps/factory-vendor' ||
    path === '/apps/factory-vendor/' || path === '/apps/factory-vendor/index.html');
  if (isHomeNavigation || isPublicAqlNavigation || isPurchaseOrderNavigation || isPackingNavigation || isShipmentNavigation || isProductionNavigation || isCapacityNavigation || isCostingNavigation || isCommissionNavigation || isLcNavigation || isProductDevelopmentNavigation || isTechPackNavigation || isSamplingNavigation || isFabricTrimsNavigation || isLabelNavigation || isSupplierComparisonNavigation || isFreightNavigation || isClaimsNavigation || isBuyerCrmNavigation || isVendorNavigation || ROLLBACK_DISCOVERY_PATHS.has(path)) {
    event.respondWith(
      fetch(event.request, {cache:'no-store'}).then(response => {
        if (!response.ok) throw new Error('Fresh VESA page unavailable');
        const copy=response.clone();
        event.waitUntil(caches.open(CACHE).then(cache=>cache.put(event.request,copy)));
        return response;
      }).catch(async () => {
        // Do not fall back to v113-v115 caches containing the removed apps.
        const cache=await caches.open(CACHE);
        return (await cache.match(event.request)) || (isHomeNavigation && await cache.match('./index.html')) ||
          (isPublicAqlNavigation && await cache.match('/aql-table/')) ||
          (isPurchaseOrderNavigation && await cache.match('/apps/purchase-order/')) ||
          (isPackingNavigation && await cache.match('/apps/packing-container/')) ||
          (isShipmentNavigation && await cache.match('/apps/shipment-documentation/')) ||
          (isProductionNavigation && await cache.match('/apps/production-tracker/')) ||
          (isCapacityNavigation && await cache.match('/apps/factory-capacity/')) ||
          (isCostingNavigation && await cache.match('/apps/costing/')) ||
          (isCommissionNavigation && await cache.match('/apps/order-commission/')) ||
          (isLcNavigation && await cache.match('/apps/lc-payment/')) ||
          (isProductDevelopmentNavigation && await cache.match('/apps/product-development/')) ||
          (isTechPackNavigation && await cache.match('/apps/tech-pack-spec/')) ||
          (isSamplingNavigation && await cache.match('/apps/sampling-approval/')) ||
          (isFabricTrimsNavigation && await cache.match('/apps/fabric-trims/')) ||
          (isLabelNavigation && await cache.match('/apps/label-artwork-approval/')) ||
          (isSupplierComparisonNavigation && await cache.match('/apps/fabric-supplier-comparison/')) ||
          (isFreightNavigation && await cache.match('/apps/freight-booking/')) ||
          (isClaimsNavigation && await cache.match('/apps/claims-disputes/')) ||
          (isBuyerCrmNavigation && await cache.match('/apps/buyer-crm/')) ||
          (isVendorNavigation && await cache.match('/apps/factory-vendor/')) || Response.error();
      })
    );
    return;
  }
  event.respondWith(
    // Use this release for shared shell CSS and SheetJS, not any older app cache.
    ((path === '/css/vesa-workspace.css' || path === '/js/vendor/xlsx.full.min.js') ? caches.open(CACHE).then(cache=>cache.match(event.request)) : caches.match(event.request)).then(cached => cached || fetch(event.request).then(response => {
      const copy = response.clone();
      if (response.ok) {
        event.waitUntil(caches.open(CACHE).then(cache => cache.put(event.request, copy)));
      }
      return response;
    }).catch(() => caches.match('./index.html')))
  );
});
