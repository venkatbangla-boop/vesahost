/**
 * Own the animated centre media and its pause/fallback state. SceneDirector
 * presents motion as the first frame; this class adopts that already-mounted node
 * and manages explicit holds without introducing a still-first transition.
 */
class ProductMotion {
  /** Bind the viewer and media preference without fetching any motion asset. */
  constructor(root,reduced) {
    this.root=root;this.reduced=reduced;
    this.status=root.querySelector('#product-motion-status');
    this.current=null;this.handle=null;this.attempt=0;this.timer=0;
    this.ready=false;this.allowed=false;this.failed=false;
    this.still=null;this.primary=false;
  }
  /** Indicate whether a motion asset is pending or currently installed. */
  get active() { return this.handle!==null; }
  /**
   * Invalidate previous media ownership but keep its last cast intact while the
   * next product loads. The returned URL is the only normal first presentation.
   */
  select(id,still,allowed) {
    this.stop('',false);
    this.current=typeof id==='string'&&/^[MLK]\d{2}$/.test(id)?id:null;
    this.still=still;this.ready=false;this.failed=false;
    this.primary=Boolean(this.current&&allowed&&!this.reduced.matches);
    return this.primary?this.url:null;
  }
  /** Resolve the single same-origin animation URL for a validated catalogue ID. */
  get url() {
    // Only replacements reuse asset IDs; the query keeps older cached media from resurfacing.
    const version = ['K38','K48','K55','K58'].includes(this.current) ? '?v=20261201-human1' : '';
    return '/product-showcase/alpha-motion/' + this.current + '.webp' + version;
  }
  /** Adopt the first mounted motion or latch its failure without a delayed retry. */
  settled(id,ready) {
    if(this.current!==id)return;
    this.ready=Boolean(ready);
    if(!this.ready||!this.primary)return;
    const host=this.root.querySelector('.cast.active .hero');
    const next=host?.querySelector(':scope > img.product-motion-image');
    if(host?.dataset.id!==id||!next) {
      this.failed=true;
      this.status.textContent='Motion unavailable. Showing the original photo.';
      this.status.hidden=false;
      return;
    }
    const original=new Image();
    original.alt=next.alt;original.draggable=false;original.decoding='async';
    this.handle={host,original,next,source:this.still};
    this.root.dataset.productFilm='playing';
  }
  /** Start only for the current settled product and stop on parent holds. */
  setAllowed(value) {
    this.allowed=Boolean(value)&&!this.reduced.matches;
    if(!this.allowed&&this.active)this.stop();
    else if(this.allowed&&!this.active&&!this.failed&&this.ready&&this.current)this.start();
  }
  /** Load offstage, then swap the one existing image node; no overlay or boxes. */
  start() {
    const host=this.root.querySelector('.cast.active .hero');
    const original=host?.querySelector(':scope > img');
    if(!original||host.dataset.id!==this.current)return;
    const next=new Image(), version=++this.attempt;
    next.alt=original.alt;next.draggable=false;next.decoding='async';
    next.className='product-motion-image';
    this.handle={host,original,next};
    this.root.dataset.productFilm='loading';
    const same=()=>version===this.attempt&&this.handle?.next===next;
    const fail=()=>{
      if(!same())return;
      this.failed=true;
      this.stop('Motion unavailable. Showing the original photo.');
    };
    this.timer=window.setTimeout(fail,9000);
    next.src=this.url;
    next.decode().then(()=>{
      if(!same())return;
      if(!host.isConnected||original.parentNode!==host){this.stop();return;}
      window.clearTimeout(this.timer);this.timer=0;
      host.replaceChild(next,original);
      this.root.dataset.productFilm='playing';
    }).catch(fail);
  }
  /** Restore the exact still node and cancel obsolete media callbacks. */
  stop(message='',restore=true) {
    const saved=this.handle;
    this.handle=null;this.attempt++;
    window.clearTimeout(this.timer);this.timer=0;
    delete this.root.dataset.productFilm;
    this.status.textContent=message;this.status.hidden=!message;
    if(saved) {
      const {host,original,next,source}=saved;
      if(next.parentNode===host&&!restore)return; // Leave the outgoing product intact until the next cast.
      if(next.parentNode===host){
        if(source)original.src=source;
        host.replaceChild(original,next);
      }
      next.removeAttribute('src');
    }
  }
}
