/**
 * Start Capacity Booking only after the common auth adapter has resolved the
 * current browser user. The app never opens another account's local ledger.
 */
(function start(root) {
  'use strict';
  const user = root.VesaAuth?.session?.();
  if (!user?.email) return; // Shared auth guard handles a logged-out route.
  new root.VesaCapacityWorkspace({root, user, ledger:root.VesaCapacityLedger,
    store:new root.VesaCapacityStore(root.VesaCapacityLedger,user.email), copy:root.VesaCapacityCopy}).start();
})(globalThis);
