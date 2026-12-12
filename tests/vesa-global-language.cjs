/**
 * Read-only VESA global-language release gate.
 *
 * Owns verification that one App Centre Settings choice reaches all 22 registered routes,
 * remains the same across browser navigation, and does not rewrite user records.
 * Access: node tests/vesa-global-language.cjs [--browser [--touch-matrix]].
 * Dependencies: on-disk GitHub Actions checkout; Playwright only in --browser mode.
 * Failure: fail closed on missing Spanish dictionaries or reverted four-language
 * preference behavior. All test sessions are synthetic and browser-local.
 */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const vm=require('node:vm');

class VesaGlobalLanguageProof {
 static ROOT=path.resolve(__dirname,'..');
 static APPS=Object.freeze([
  'aql','buyer-crm','chess-360','claims-disputes','costing',
  'fabric-supplier-comparison','fabric-trims','factory-vendor',
  'label-artwork-approval','lc-payment','order-commission',
  'packing-container','ppm','product-development','production-tracker',
  'purchase-order','sampling-approval','shipment-documentation',
  'tech-pack-spec','tna','factory-capacity','freight-booking'
 ]);
 static OPERATIONS_LOCALES=Object.freeze({
  'factory-capacity':'apps/factory-capacity/src/i18n/capacity-copy.js',
  'freight-booking':'apps/freight-booking/src/i18n.js',
  'packing-container':'apps/packing-container/po-packing-check-locale.js'
 });
 static VISIBLE=Object.freeze(this.APPS.filter(id=>id!=='order-commission'));
 static FIVE=Object.freeze(['en','bn','hi','ta','es']);
 static MODULAR=Object.freeze([
  'buyer-crm','claims-disputes','fabric-supplier-comparison','fabric-trims',
  'factory-vendor','label-artwork-approval','product-development',
  'production-tracker','sampling-approval','shipment-documentation'
 ]);
 static SINGLE=Object.freeze([
  'costing','lc-payment','order-commission','packing-container','purchase-order','tech-pack-spec'
 ]);
 static source(p){return fs.readFileSync(path.join(this.ROOT,p),'utf8');}
 static staticProof(){
  const prefs=this.source('js/preferences.js');
  const login=this.source('login/index.html');
  assert.ok(prefs.includes("LANG_KEYS.forEach(k=>setItem(k,s.language))"),
   'Login preference shared unchanged to legacy app-language keys');
  assert.ok(!prefs.includes("s.language==='es'?'en'"),'No English shadow language for Spanish');
  assert.ok(prefs.includes("function setLanguage(language)"),
   'One shared language action for Login and app Settings');
  for(const lang of this.FIVE)
   assert.ok(prefs.includes('<option value="'+lang+'">'),lang+' appears in shared language choices');
  assert.match(login,/http-equiv="refresh" content="0;url=\/apps\/"/,'Legacy Login redirects to App Centre');
  for(const app of this.MODULAR){
   const file=this.source('apps/'+app+'/src/i18n/app-copy.js');
   assert.ok(file.includes('es:{')||file.includes('es: {'),
    app+' has its own authored Spanish dictionary (not just a shared dropdown)');
  }
  const operationalTitles={
   'factory-capacity':sandbox=>lang=>sandbox.VesaCapacityCopy.t('title',undefined,lang),
   'freight-booking':sandbox=>lang=>sandbox.VesaFreightCopy.get('title',lang),
   'packing-container':sandbox=>lang=>sandbox.VesaPackingCheckLocale.get('title',lang),
  };
  for(const [app,localeSource] of Object.entries(this.OPERATIONS_LOCALES)){
   const sandbox={};
   vm.runInNewContext(this.source(localeSource),sandbox);
   const titles=this.FIVE.map(operationalTitles[app](sandbox));
   assert.equal(new Set(titles).size,this.FIVE.length,app+' must resolve a distinct title from each authored locale');
   for(const title of titles)assert.ok(typeof title==='string'&&title.length>8&&title!=='title');
  }
  for(const app of this.SINGLE){
   const file=this.source('apps/'+app+'/index.html');
   assert.ok(file.includes('es:{')||file.includes('es: {'),
    app+' contains localized static presentation copy');
  }
  const tna=this.source('apps/tna/src/bootstrap.js');
  assert.ok(tna.includes("SUPPORTED_LANGUAGES=['en','bn','hi','ta','es']"),
   'TNA has English/Bengali/Hindi/Tamil/Spanish');
  assert.ok(tna.includes('es:{')||tna.includes('es: {'),'TNA Spanish UI');
  const ppm=this.source('apps/ppm/languages.js');
  assert.ok(ppm.includes('PPM_ES_TEXT=Object.freeze('),'PPM Spanish sentence dictionary');
  assert.ok(ppm.includes("PPM_ES_TEXT[english]"),'PPM translates source-authored UI sentences');
  assert.ok(ppm.includes("VesaPrefs?.read?.().language"),'PPM reads shared Login preference first');
  const aql=this.source('apps/aql/index.html');
  assert.ok(aql.includes("['es','Español']"),'AQL Spanish language choice');
  assert.ok(aql.includes('static REPORT_LANG=Object.freeze({'),'AQL authored report wording exists');
  assert.ok(aql.includes('es:{')||aql.includes('es: {'),'AQL Spanish report/guide locale');
  const chess=this.source('apps/chess-360/index.html');
  assert.ok(chess.includes('<option value="bn"'),'Chess has Bengali as fifth locale');
  assert.ok(chess.includes('<option value="es"'),'Chess has Spanish locale');
  assert.ok(chess.includes('VesaPrefs.setLanguage('),'Chess changes shared locale, not game state');
  assert.ok(chess.includes("'/js/preferences.js'")||chess.includes('src="/js/preferences.js"'),
   'Chess reads the same global language owner');
  const tmpl=this.source('templates/vesa-next-app/ACCEPTANCE.md');
  assert.ok(tmpl.includes('EN/BN/HI/TA/ES'),'New apps cannot ship with four-language-only labels');
  const cat=this.source('js/app-catalogue.js');
  const apps=this.APPS.filter(a=>cat.includes("id:'"+a+"'")||cat.includes('id:"'+a+'"'));
  const allRegistered=[...cat.matchAll(/\bid:['"]([^'"]+)['"]/g)].map(m=>m[1]);
  assert.match(cat,/\{id:'order-commission'[^\n]*enabled:false/,'Commission remains hidden in App Centre');
  assert.equal(apps.length,22,'Both new operations apps and all 20 original apps remain inside language gate');
  assert.deepEqual(allRegistered.slice().sort(),this.APPS.slice().sort(),
   'Future apps must be explicitly added to the five-language release gate');
  console.log('VESA_GLOBAL_LANGUAGE_STATIC_PASS 22 apps x 5 supported language routes; future-app contract');
 }
 static platformProof(){
  const vm=require('node:vm');
  const store=new Map();
  const events=[];const sandbox={location:{pathname:'/login/'},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},document:{readyState:'loading',documentElement:{dataset:{},style:{setProperty(){}}},querySelector(){return null;},querySelectorAll(){return [];},addEventListener(){}},addEventListener(){},dispatchEvent:e=>events.push(e),CustomEvent:class{constructor(type,init){this.type=type;this.detail=init.detail;}}};
  sandbox.window=sandbox;
  vm.runInNewContext(this.source('js/preferences.js'),sandbox);
  const prefs=sandbox.VesaPrefs;
  const aqlKey='vesa360-personal-appearance-v1';
  prefs.write({...prefs.read(),theme:'midnight-mono'});
  const appearance=JSON.parse(store.get(aqlKey));appearance.settings.reportStyle='review';appearance.settings.layout='compact';store.set(aqlKey,JSON.stringify(appearance));
  const appearanceBefore=store.get(aqlKey);
  for(const lang of this.FIVE){
   sandbox.location.pathname='/login/';
   prefs.setLanguage(lang);
   assert.equal(prefs.read().language,lang);
   assert.ok(!prefs.controls().includes('data-pref-language disabled'));
   sandbox.location.pathname='/apps/';
   store.set('vesa.app.language',lang==='en'?'es':'en');
   assert.equal(prefs.read().language,lang,'canonical choice outranks stale compatibility key');
   const next=lang==='en'?'es':'en';
   prefs.setLanguage(next);
   assert.equal(prefs.read().language,next,'app Settings must update the canonical locale');
   assert.equal(events.at(-1).detail.language,next,'app adapter gets actual language event');
   assert.ok(!prefs.controls().includes('data-pref-language disabled'));
   assert.equal(store.get(aqlKey),appearanceBefore,'locale does not rewrite AQL appearance');
   prefs.setLanguage(lang);
   assert.ok(lang==='en'||prefs.ui('Settings')!=='Settings');
   assert.ok(lang==='en'||prefs.ui('User Access')!=='User Access');
   for(const [name,key] of [['Factory Capacity Booking 360','openFactoryCapacity'],['VESA Freight Quote & Booking 360','openFreightBooking']]){
    assert.equal(prefs.ui(name)===name,lang==='en','new shell name uses '+lang);
    assert.notEqual(prefs.label(key),key,'new app has a shared open label in '+lang);
   }
  }
  console.log('VESA_PLATFORM_LOCALE_OWNER_PASS five languages, in-app switching, appearance preservation and shared Settings labels');
 }
 static server(){
  const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css',
   '.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json',
   '.woff2':'font/woff2','.gif':'image/gif','.ico':'image/x-icon','.webp':'image/webp'};
  return http.createServer((req,res)=>{
   try{
    const pathname=decodeURIComponent(new URL(req.url,'http://local').pathname);
    let target=path.resolve(this.ROOT,'.'+pathname);
    if(target!==this.ROOT&&!target.startsWith(this.ROOT+path.sep))return res.writeHead(403).end();
    if(fs.statSync(target).isDirectory())target=path.join(target,'index.html');
    const info=fs.statSync(target);
    res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream',
      'Content-Length':info.size,'Cache-Control':'no-store'});
    fs.createReadStream(target).pipe(res);
   }catch{return res.writeHead(404).end();}
  });
 }
 /**
  * Open the actual shared Settings dialog without leaving the current app.
  * Returns its language control and the dialog for render/persistence checks.
  */
 static async openSettings(page){
  const trigger=page.locator('[data-vesa-user]');
  await trigger.waitFor({state:'attached',timeout:25000});
  if(!await trigger.isVisible())await page.locator('[data-vesa-mobile-menu]').click();
  await trigger.click();
  const dialog=page.locator('dialog[data-vesa-settings]');
  await dialog.waitFor();
  return {dialog,choice:dialog.locator('[data-pref-language]')};
 }
 /**
  * Open all registered routes after each App Centre Settings choice at 390 px.
  * Isolated synthetic sessions share only a browser, not storage. Verify the
  * rendered Home command (Chess has a separate UI; verify its main game action).
  * This does not certify every field translation or physical handset behavior.
  */
 static async touchMatrix(browser,base){
  const home={en:'Home',bn:'হোম',hi:'होम',ta:'முகப்பு',es:'Inicio'};
  const chessStart={en:'Start Game',bn:'খেলা শুরু করুন',hi:'खेल शुरू करें',ta:'ஆட்டத்தைத் தொடங்கு',es:'Iniciar'};
  const results=await Promise.allSettled(this.FIVE.map(async lang=>{
   const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,
    serviceWorkers:'block',reducedMotion:'reduce'});
   try{
    const page=await context.newPage();
    await page.goto(base+'/apps/',{waitUntil:'domcontentloaded'});
    const {choice}=await this.openSettings(page);
    await choice.selectOption(lang);
    await page.waitForFunction(code=>document.documentElement.lang===code,lang);
    // Hidden Commission is guarded for guests, so its locale dictionaries are
    // covered statically and its visibility is verified in the App Centre.
    assert.equal(await page.locator('#appCatalogue a[href="/apps/order-commission/"]').count(),0);
    for(const app of this.VISIBLE){
     const response=await page.goto(base+'/apps/'+app+'/',{waitUntil:'domcontentloaded',timeout:40000});
     assert.equal(response.status(),200,lang+' '+app+' route status');
     const selector=app==='chess-360'?'#topStartPauseText':'[data-vesa-menu="Home"]';
     const label=app==='chess-360'?chessStart[lang]:home[lang];
     try{
      await page.waitForFunction(({lang,selector,label})=>
       window.VesaPrefs?.read?.().language===lang&&document.documentElement.lang===lang&&
       document.querySelector(selector)?.textContent.trim()===label,{lang,selector,label},{timeout:8000});
     }catch(error){
      const actual=await page.evaluate(selector=>({pref:window.VesaPrefs?.read?.().language,
       html:document.documentElement.lang,label:document.querySelector(selector)?.textContent.trim(),path:location.pathname}),selector);
      throw new Error(lang+' '+app+' expected '+label+' got '+JSON.stringify(actual),{cause:error});
     }
    }
    console.log('VESA_LANGUAGE_TOUCH_MATRIX_PASS '+lang+' '+this.VISIBLE.length+' rendered public app entries');
   }finally{await context.close();}
  }));
  const failures=results.filter(result=>result.status==='rejected').map(result=>result.reason);
  if(failures.length)throw new AggregateError(failures,'Touch locale failures (exact route and label below)');
 }
 static async browserProof(){
  const {chromium}=require('playwright');
  const server=this.server();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{
   for(const width of [390,1440]){
    const ctx=await browser.newContext({viewport:{width,height:920},
       serviceWorkers:'block',reducedMotion:'reduce'});
    const page=await ctx.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+'/apps/',{waitUntil:'domcontentloaded'});
    const initial=await this.openSettings(page);
    await initial.choice.selectOption('es');
    await page.waitForFunction(()=>document.documentElement.lang==='es');
    await page.locator('#centreTitle').waitFor();
    assert.match(await page.locator('#centreTitle').textContent(),/^Centro de aplicaciones$/i,
      'App Centre translated into Spanish');
    let total=0;
    for(const app of this.VISIBLE){
      const response=await page.goto(base+'/apps/'+app+'/',{waitUntil:'domcontentloaded',
        timeout:40000});
      assert.equal(response.status(),200,app+' app serves');
      // The shared preference contract is the release safety gate; app-authored
      // static dictionaries are checked independently above, not user data.
      const locale=await page.evaluate(()=>window.VesaPrefs?.read?.().language||
        JSON.parse(localStorage.getItem('vesa.app.preferences.v1')||'null')?.settings?.language);
      assert.equal(locale,'es',app+' selected Settings language preserved');
      total++;
    }
    await page.goto(base+'/apps/aql/',{waitUntil:'domcontentloaded'});
    const settingsButton=page.locator('[data-vesa-user]');
    await settingsButton.waitFor({state:'attached',timeout:25000});
    if(!await settingsButton.isVisible())await page.locator('[data-vesa-mobile-menu]').click();
    await settingsButton.click();
    const settings=page.locator('dialog[data-vesa-settings]');
    await settings.waitFor();
    const choice=settings.locator('[data-pref-language]');
    const savedTheme=await page.evaluate(()=>VesaPrefs.read().theme);
    for(const [locale,menu,title] of [['ta','முகப்பு','அமைப்புகள்'],['bn','হোম','সেটিংস'],['hi','होम','सेटिंग्स'],['en','Home','Settings'],['es','Inicio','Configuración']]){
      await choice.selectOption(locale);
      assert.equal(await page.evaluate(()=>VesaPrefs.read().language),locale,'live app settings preference');
      assert.equal(await page.locator('[data-vesa-menu="Home"]').textContent(),menu,'live rendered shell menu');
      assert.equal(await settings.locator('#vesaSettingsTitle').textContent(),title,'live rendered Settings dialog');
      assert.equal(await page.evaluate(()=>VesaPrefs.read().theme),savedTheme,'theme unchanged by locale');
    }
    await settings.locator('footer button').click();
    console.log('VESA_APP_SETTINGS_LIVE_PASS AQL five languages, menu and Settings, viewport='+width);
    await page.goto(base+'/apps/',{waitUntil:'domcontentloaded'});
    const reopened=await this.openSettings(page);
    assert.equal(await reopened.choice.inputValue(),'es','AQL preference persists in App Centre');
    await reopened.choice.selectOption('ta');
    await page.goto(base+'/apps/tna/',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.VesaPrefs?.read?.().language==='ta'&&document.documentElement.lang==='ta');
    assert.equal(total,21,'All 21 public app routes covered');
    if(errors.length)console.log('VESA_LANGUAGE_BROWSER_SCRIPT_WARN '+width+' '+JSON.stringify(errors.slice(0,15)));
    console.log('VESA_LANGUAGE_BROWSER_PASS viewport='+width+' Spanish to 21 public apps; return App Centre/Tamil');
    await ctx.close();
   }
   if(process.argv.includes('--touch-matrix'))await this.touchMatrix(browser,base);
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
 }
}
(async()=>{VesaGlobalLanguageProof.staticProof();VesaGlobalLanguageProof.platformProof();
 if(process.argv.includes('--browser'))await VesaGlobalLanguageProof.browserProof();
})().catch(e=>{console.error(e);process.exitCode=1;});
