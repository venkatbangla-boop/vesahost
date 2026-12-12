/**
 * Presentation adapter for the approved VESA app skin.
 * Each app opts in via this script's data attributes. The adapter decorates
 * existing controls and disambiguates AQL practice labels. Never attaches click
 * handlers, writes storage or reads user records. Unknown options are ignored.
 */
(function () {
  'use strict';

  const script = document.currentScript;
  const palettes = new Set(['planning', 'quality', 'product', 'shipping', 'game']);
  const appId = script?.dataset.vesaApp;
  if (!appId || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(appId) || !document.body) return;

  /**
   * Owns decoration across app rerenders. The existing app remains the sole
   * owner of layout, state, controls and focus. Only the previous and next
   * decoration targets are retained; child changes coalesce per frame.
   */
  class VesaAppPresentation {
    constructor(root, config) {
      this.root = root;
      this.config = config;
      this.title = null;
      this.primary = null;
      this.frame = 0;
      this.observer = new MutationObserver(() => this.schedule());
    }

    /** Enable the skin after app markup exists, then watch for app-owned rerenders. */
    mount() {
      this.root.dataset.vesaVivid = palettes.has(this.config.vesaPalette) ? this.config.vesaPalette : 'planning';
      this.root.style.setProperty('--vivid-art', 'url("/assets/app-icons-3d/' + appId + '.webp")');
      this.refresh();
      this.observer.observe(this.root, {childList:true, subtree:true, attributes:true, attributeFilter:['hidden','aria-hidden','class']});
    }

    /** Defer to the next frame so many app changes trigger one presentation pass. */
    schedule() {
      if (this.frame) return;
      this.frame = requestAnimationFrame(() => {
        this.frame = 0;
        this.refresh();
      });
    }

    /**
     * Find the first visible app-owned element matching the trusted static
     * selector. Invalid selectors disable just that accent without blocking UI.
     */
    visible(selector) {
      if (!selector) return null;
      try {
        for (const node of this.root.querySelectorAll(selector)) {
          if (node.closest('[hidden],[aria-hidden="true"],dialog:not([open])')) continue;
          if (node.getClientRects().length && getComputedStyle(node).visibility === 'visible') return node;
        }
      } catch { /* A stale selector is a visual no-op, not an app failure. */ }
      return null;
    }

    /** Move an accent after a rerender without modifying the borrowed element's content. */
    apply(previous, next, className) {
      if (previous !== next) previous?.classList.remove(className);
      if (next && !next.classList.contains(className)) next.classList.add(className);
      return next;
    }

    /** Reconcile just the two optional Home accents; non-Home screens retain the base skin. */
    refresh() {
      // The two AQL examples inherit the same display alias in legacy bundles.
      if (appId==='aql') {
        const language=document.documentElement.lang.split('-')[0];
        const labels=({ta:['ஆடை','நுகர்பொருள்'],bn:['পোশাক','ভোগ্যপণ্য'],
          hi:['परिधान','उपभोक्ता वस्तु'],es:['Prendas','Bienes de consumo']})[language]||['Apparel','Consumer goods'];
        for(const [i,key] of ['Apparel example','Consumer goods example'].entries()){
          const target=this.root.querySelector('[data-aql-ui="'+key+'"]')?.closest('button');
          if(!target)continue;
          let tag=target.querySelector('[data-example-kind]');
          if(!tag){tag=document.createElement('strong');tag.dataset.exampleKind='';target.prepend(tag);}
          if(tag.textContent!==labels[i])tag.textContent=labels[i];
        }
      }
      this.title = this.apply(this.title, this.visible(this.config.vesaHomeTitle), 'vivid-home-title');
      this.primary = this.apply(this.primary, this.visible(this.config.vesaPrimary), 'vivid-primary');
    }
  }

  new VesaAppPresentation(document.body, script.dataset).mount();
})();
