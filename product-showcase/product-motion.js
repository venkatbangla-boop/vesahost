/**
 * Owns the single inline film for the selected, settled garment. The experience
 * supplies permission to play; neither catalogue state nor slideshow clocks live
 * here. Keep the original photo visible until playback starts and on any failure.
 */
class ProductMotion {
  /** Bind the viewer layer and motion preference without starting a download. */
  constructor(root,reduced) {
    this.root=root; this.reduced=reduced;
    this.layer=root.querySelector('#product-film');
    this.status=root.querySelector('#product-motion-status');
    this.current=null; this.video=null; this.attempt=0; this.timer=0;
    this.ready=false; this.allowed=false; this.failed=false;
  }
  /** Report whether a film owns the current presentation, including startup. */
  get active() { return this.video!==null; }
  /** Cancel the old clip and wait for the newly selected look's photo to settle. */
  select(id) {
    this.stop();
    this.current=typeof id==='string'&&/^[MLK]\d{2}$/.test(id)?id:null;
    this.ready=false;this.failed=false;
  }
  /** Ignore late readiness associated with a different look. */
  settled(id,ready) {
    if(this.current!==id)return;
    this.ready=Boolean(ready);
  }
  /** Reconcile without churning the decoder; failure stays latched per selection. */
  setAllowed(value) {
    this.allowed=Boolean(value)&&!this.reduced.matches;
    if(!this.allowed&&this.active)this.stop();
    else if(this.allowed&&!this.active&&!this.failed&&this.ready&&this.current)this.start();
  }
  /** Attempt muted inline playback. Late events cannot replace a newer look. */
  start() {
    const version=++this.attempt,video=document.createElement('video'),id=this.current;
    this.status.hidden=true;this.status.textContent='';
    video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=true;
    video.preload='none';video.tabIndex=-1;video.setAttribute('aria-hidden','true');
    const same=()=>this.attempt===version&&this.video===video&&this.current===id;
    const fail=()=>{if(same()){this.failed=true;this.stop('Motion unavailable. Showing the original photo.');}};
    video.addEventListener('error',fail,{once:true});
    video.addEventListener('playing',()=>{
      if(!same())return;
      window.clearTimeout(this.timer);this.timer=0;
      this.layer.hidden=false;
      this.root.dataset.productFilm='playing';
    },{once:true});
    this.video=video;this.layer.replaceChildren(video);
    this.root.dataset.productFilm='loading';
    this.timer=window.setTimeout(fail,9000);
    // Preserve the existing VP9 alternative for browsers without H.264.
    const format=video.canPlayType('video/mp4; codecs="avc1.64001e"')?'mp4':'webm';
    video.src='/product-showcase/motion/'+id+'.'+format;
    try { const p=video.play(); if(p?.catch)p.catch(fail); }
    catch { fail(); }
  }
  /** Release the decoder and restore the still without changing selection. */
  stop(message='') {
    const video=this.video;
    this.attempt++;this.video=null;
    window.clearTimeout(this.timer);this.timer=0;
    this.layer.hidden=true;
    this.layer.replaceChildren();
    delete this.root.dataset.productFilm;
    this.status.textContent=message;this.status.hidden=!message;
    if(video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
  }
}
