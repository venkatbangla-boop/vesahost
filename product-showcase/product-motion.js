/**
 * ProductMotion owns one optional, same-origin garment film in a single viewer.
 * The settled photo remains authoritative. This owner never changes catalogue
 * selection or decorations; it merely overlays a successfully playing clip.
 * It allocates no video, media request or timer until the visitor asks to play.
 */
class ProductMotion {
  /** Bind inert controls and the viewer's current reduced-motion preference. */
  constructor(root,reduced,changed) {
    this.root=root; this.reduced=reduced; this.changed=changed;
    this.button=root.querySelector('#product-motion');
    this.label=this.button.querySelector('span');
    this.layer=root.querySelector('#product-film');
    this.status=root.querySelector('#product-motion-status');
    this.current=null; this.video=null; this.attempt=0; this.timer=0;
    this.ready=false; this.allowed=false;
    this.sync();
  }
  /** Return whether the slideshow or the original-image hit targets are held. */
  get active() { return this.video!==null; }
  /** Bind the current ID to the latest settled photograph only. */
  select(id,ready=false) {
    this.stop();
    this.current=typeof id==='string'&&/^[MLK]\d{2}$/.test(id)?id:null;
    this.ready=Boolean(ready);this.sync();
  }
  /** Ignore late readiness from any selection other than the current photograph. */
  settled(id,ready) {
    if(this.current!==id)return;
    this.ready=Boolean(ready);this.sync();
  }
  /** Discard the live handle when a parent, dialog or accessibility preference holds it. */
  setAllowed(value) {
    this.allowed=Boolean(value)&&!this.reduced.matches;
    if(!this.allowed&&this.active)this.stop();
    else this.sync();
  }
  /** Reflect the current media attempt without moving focus or displacing the product. */
  sync() {
    this.button.hidden=this.reduced.matches;
    this.button.disabled=!(this.current&&this.ready&&this.allowed);
    this.button.setAttribute('aria-pressed',String(this.active));
    this.label.textContent=this.active?'Back to photo':'View motion';
  }
  /** Start one subdued clip from an actual gesture; bail to the photo on failure. */
  toggle() {
    if(this.active){this.stop();return;}
    if(!this.current||!this.ready||!this.allowed||this.reduced.matches)return;
    const version=++this.attempt,video=document.createElement('video'),id=this.current;
    this.status.hidden=true;this.status.textContent='';
    video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=true;
    video.preload='none';video.tabIndex=-1;video.setAttribute('aria-hidden','true');
    const same=()=>this.attempt===version&&this.video===video&&this.current===id;
    const fail=()=>{if(same())this.stop('Motion unavailable. Showing the original photo.');};
    video.addEventListener('error',fail,{once:true});
    video.addEventListener('playing',()=>{
      if(!same())return;
      window.clearTimeout(this.timer);this.timer=0;
      this.layer.hidden=false;
      this.root.dataset.productFilm='playing';
      this.changed();
    },{once:true});
    this.video=video;this.layer.replaceChildren(video);
    this.root.dataset.productFilm='loading';
    this.sync();
    this.timer=window.setTimeout(fail,9000);
    // Windows/browser builds without a licensed H.264 decoder can use VP9.
    const format=video.canPlayType('video/mp4; codecs="avc1.64001e"')?'mp4':'webm';
    video.src='/product-showcase/motion/'+id+'.'+format;
    this.changed();
    try { const p=video.play(); if(p?.catch)p.catch(fail); }
    catch { fail(); }
  }
  /** Idempotently cancel timers, downloads and stale decoder events without losing the photo. */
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
    this.sync();
    if(video)this.changed();
  }
}
