/**
 * Own one transparent animation in the main image slot. SceneDirector owns the
 * cast and its stills; this class replaces only the settled centre image node.
 * The original remains detached, ready for inspection, pause or error recovery.
 */
class ProductMotion {
  /** Bind the viewer and media preference without fetching any motion asset. */
  constructor(root,reduced) {
    this.root=root;this.reduced=reduced;
    this.status=root.querySelector('#product-motion-status');
    this.current=null;this.handle=null;this.attempt=0;this.timer=0;
    this.ready=false;this.allowed=false;this.failed=false;
  }
  /** Indicate whether a motion asset is pending or currently installed. */
  get active() { return this.handle!==null; }
  /** Clear the prior holder before the director changes category or product. */
  select(id) {
    this.stop();
    this.current=typeof id==='string'&&/^[MLK]\d{2}$/.test(id)?id:null;
    this.ready=false;this.failed=false;
  }
  /** Ignore image settlement for a stale selection. */
  settled(id,ready) {
    if(this.current===id)this.ready=Boolean(ready);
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
    next.src='/product-showcase/alpha-motion/'+this.current+'.webp';
    next.decode().then(()=>{
      if(!same())return;
      if(!host.isConnected||original.parentNode!==host){this.stop();return;}
      window.clearTimeout(this.timer);this.timer=0;
      host.replaceChild(next,original);
      this.root.dataset.productFilm='playing';
    }).catch(fail);
  }
  /** Restore the exact still node and cancel obsolete media callbacks. */
  stop(message='') {
    const saved=this.handle;
    this.handle=null;this.attempt++;
    window.clearTimeout(this.timer);this.timer=0;
    delete this.root.dataset.productFilm;
    this.status.textContent=message;this.status.hidden=!message;
    if(saved) {
      const {host,original,next}=saved;
      if(next.parentNode===host)host.replaceChild(original,next);
      next.removeAttribute('src');
    }
  }
}
