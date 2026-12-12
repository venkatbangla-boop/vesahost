/**
 * Chess Beast 360 app-scoped offline service worker.
 *
 * Ownership: only /apps/chess-360/. The main VESA 360 root worker continues
 * owning other applications; no cross-app cache deletion, auth, or remote data.
 * Cached assets contain no game records, user names or credentials.
 *
 * Lifecycle: install -> atomically pre-cache static Chess shell -> activate
 * -> claim Chess scope -> serve identical assets offline. Old Chess versions
 * alone are garbage collected; localStorage saved games are untouched.
 */
'use strict';
class ChessBeastOfflineCache {
  static VERSION='chess-beast-v2-20261212-replay-r15';
  static PREFIX='chess-beast-v2-';
  static VIVID_STATIC=['/css/vesa-app-vivid.css','/js/vesa-app-vivid.js','/assets/app-icons-3d/chess-360.webp'];
  static ASSETS=['./','./index.html','../../css/vesa-app-vivid.css?v=2','../../js/vesa-app-vivid.js?v=1','../../assets/app-icons-3d/chess-360.webp','./chess-beast.css','./chess-beast-ui.js','./chess-ai-worker.js','./chess-report.js','./chess-match-experience.css','./chess-orbit.js','./chess-pro-ux.css','./chess-panel-ui.css','./chess-panel-ui.js','./chess-casual-mobile.js','./chess-casual-mobile.css','./chess-real-3d-models.js','./chess-real-3d.js','./chess-real-3d.css','./chess-real-3d-studio.mjs','./vendor/three.module.js','./vendor/three.core.js','./vendor/GLTFLoader.js','./vendor/BufferGeometryUtils.js','./assets/real3d/chess_set_1k.gltf','./assets/real3d/chess_set.bin','./assets/real3d/textures/chess_set_pieces_white_nor_gl_1k.jpg','./assets/real3d/textures/chess_set_pieces_white_diff_1k.jpg','./assets/real3d/textures/chess_set_pieces_white_arm_1k.jpg','./assets/real3d/textures/chess_set_board_nor_gl_1k.jpg','./assets/real3d/textures/chess_set_board_diff_1k.jpg','./assets/real3d/textures/chess_set_board_arm_1k.jpg','./assets/real3d/textures/chess_set_pieces_black_nor_gl_1k.jpg','./assets/real3d/textures/chess_set_pieces_black_diff_1k.jpg','./assets/real3d/textures/chess_set_pieces_black_arm_1k.jpg'];
  static install(event) {
    event.waitUntil(
      caches.open(this.VERSION).then(cache=>cache.addAll(this.ASSETS.map(asset=>['./','./index.html','./chess-casual-mobile.css'].includes(asset)?new Request(asset,{cache:'reload'}):asset)))
        .then(()=>self.skipWaiting())
    );
  }
  static activate(event) {
    event.waitUntil(
      caches.keys().then(keys=>Promise.all(keys.filter(k=>
        k.startsWith(this.PREFIX)&&k!==this.VERSION).map(k=>caches.delete(k))
      )).then(()=>self.clients.claim())
    );
  }
  static fetch(event) {
    const request=event.request;
    if(request.method!=='GET')return;
    const url=new URL(request.url);
    // Include only this app's presentation dependencies, not other sites or app assets.
    const vivid=this.VIVID_STATIC.includes(url.pathname);
    if(url.origin!==self.location.origin||(!vivid&&!url.pathname.startsWith(new URL('./',self.registration.scope).pathname)))return;
    event.respondWith(
      caches.open(this.VERSION).then(async cache=>{
        const cached=await cache.match(request,{ignoreSearch:!vivid});
        if(cached)return cached;
        try{
          const response=await fetch(request);
          if(response.ok)await cache.put(request,response.clone());
          return response;
        }catch{
          if(request.mode==='navigate'){
            const fallback=await cache.match('./index.html');
            if(fallback)return fallback;
          }
          return new Response('Chess Beast is offline and this resource is not cached.',{
            status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}
          });
        }
      })
    );
  }
}
self.addEventListener('install',event=>ChessBeastOfflineCache.install(event));
self.addEventListener('activate',event=>ChessBeastOfflineCache.activate(event));
self.addEventListener('fetch',event=>ChessBeastOfflineCache.fetch(event));
