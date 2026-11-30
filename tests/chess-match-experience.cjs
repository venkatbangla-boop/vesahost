/**
 * Chess Match Experience regression: terminal results, PDF, customization,
 * browser reload recovery and native AI levels. Synthetic game data only.
 */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
/** Check bytes downloaded from the actual match UI against the legal fixture.
 * Each named PDF font must point to a real font, not a page that obscures text. */
function assertLocalMatchPdf(bytes,fen){
 const text=bytes.toString('latin1');
 assert.equal(text.slice(0,8),'%PDF-1.4');
 assert.match(text,/xref\s+0/);
 assert.match(text,/\(RESULT +0-1[^)]*Checkmate/);
 for(const token of ['White player','Black player','2-player local','4 plies / 2 turns','f3','e5','g4','Qd8h4#',fen]){
  assert.ok(text.includes('('+token+')'),'Match PDF has entered or expected value '+token);
 }
 assert.ok(!text.includes('(AI level)'),'Two humans do not receive an AI tier');
 const fonts=text.match(/\/F1 (\d+) 0 R \/F2 (\d+) 0 R/);
 assert.ok(fonts,'PDF page defines regular and bold font resources');
 assert.match(text,new RegExp('\\n'+fonts[1]+' 0 obj\\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'));
 assert.match(text,new RegExp('\\n'+fonts[2]+' 0 obj\\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'));
}
async function run(){
 const server=http.createServer((req,res)=>{
  try{
   const url=new URL(req.url,'http://localhost');
   let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
   if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
   if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
   res.writeHead(200,{'Content-Type':({'.js':'text/javascript','.css':'text/css','.html':'text/html'}[path.extname(file)]||'application/octet-stream'),'Cache-Control':'no-store'}).end(fs.readFileSync(file));
  }catch{res.writeHead(404).end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+server.address().port+'/apps/chess-360/';
 try{
  for(const width of [390,1440]){
   const ctx=await browser.newContext({viewport:{width,height:850},isMobile:width===390,hasTouch:width===390,acceptDownloads:true,serviceWorkers:'block',reducedMotion:'reduce'});
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url);
   await page.locator('#chessboard .square').first().waitFor();
   // every control accessible at phone and desktop widths
   if(width<=1180)await page.locator('#btnMobileMore').click();
   await page.locator('#btnOpenCustomize').click();
   assert.equal(await page.locator('#chessCustomizeModal').getAttribute('aria-hidden'),'false');
   await page.locator('#chessPrefMotion').selectOption('off');
   await page.locator('#chessPrefCapture').selectOption('off');
   await page.locator('#chessPrefDifficulty').selectOption('1');
   await page.locator('#btnApplyCustomize').click();
   assert.equal(await page.locator('#beastFxMode').inputValue(),'off');
   assert.equal(await page.evaluate(()=>localStorage.getItem('chess_beast_capture_fx')),'off');
   assert.equal(await page.locator('#chessCustomizeModal').getAttribute('aria-hidden'),'true');
   await page.locator('#btnOpenNewGame').click();
   await page.locator('#modalModeRow [data-mode="pvp"]').click();
   await page.locator('#btnConfirmStartGame').click();
   const move=async(from,to)=>{
     for(const square of [from,to]){
       const target=page.locator('#chessboard [data-sq="'+square+'"]');
       if(width===390)await target.tap();else await target.click();
     }
   };
   // Fool's mate: 1.f3 e5 2.g4 Qh4#
   await move(53,45);await move(12,28);await move(54,38);await move(3,39);
   await page.locator('#gameOverModal.open').waitFor({timeout:10000});
   assert.match(await page.locator('#gameOverHeadline').innerText(),/Black Wins/i);
   const scorecard=await page.locator('#gameOverScorecardBox').innerText();
   assert.match(scorecard,/0-1/);
   assert.match(scorecard,/White player/);
   assert.match(scorecard,/Black player/);
   assert.equal(await page.locator('#gameOverModal').getAttribute('aria-hidden'),'false');
   const pending=page.waitForEvent('download');
   await page.locator('#btnResultPdf').click();
   const download=await pending, bytes=fs.readFileSync(await download.path());
   const expectedFen='rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3';
   assertLocalMatchPdf(bytes,expectedFen);
   await page.locator('#btnCloseGameOver').click();
   assert.equal(await page.locator('#gameOverModal').getAttribute('aria-hidden'),'true');
   const current=await page.locator('#fenInputBox').inputValue();
   await page.reload();
   await page.locator('#chessResumeNotice').waitFor();
   await page.locator('#chessResumeNotice button').first().click();
   assert.equal(await page.locator('#fenInputBox').inputValue(),current,'restores ended full position');
   assert.equal(current,expectedFen,'Final position independently matches played moves');
   if(!await page.locator('#btnDownloadMatchPdf').isVisible())await page.locator('#btnMobileMore').click();
   const afterReopen=page.waitForEvent('download');
   await page.locator('#btnDownloadMatchPdf').click();
   const reopenedBytes=fs.readFileSync(await (await afterReopen).path());
   assertLocalMatchPdf(reopenedBytes,expectedFen);
   assert.deepEqual(reopenedBytes,bytes,'Save and reopen preserve report output bytes');
   if(width===390){
     // End the first report at its former worst page boundary using 16 real taps.
     await page.locator('#btnOpenNewGame').click();
     await page.locator('#modalModeRow [data-mode="pvp"]').click();
     await page.locator('#btnConfirmStartGame').click();
     for(const [from,to] of [[52,36],[12,28],[62,45],[1,18],[61,25],[8,16],[25,32],[6,21],[60,62],[5,12],[61,60],[9,25],[32,41],[11,19],[50,42],[4,6]])await move(from,to);
     if(!await page.locator('#btnDownloadMatchPdf').isVisible())await page.locator('#btnMobileMore').click();
     const longDownload=page.waitForEvent('download');
     await page.locator('#btnDownloadMatchPdf').click();
     const printed=fs.readFileSync(await (await longDownload).path()).toString('latin1');
     assert.match(printed,/\/Count 1 >>/,'An eight-turn match does not generate a page of only footer text');
     assert.ok(printed.includes('(16 plies / 8 turns)'),'All sixteen moves are counted');
     assert.ok(printed.includes('(O-O)'),'The castling moves reach the native print output');
   }
   assert.deepEqual(errors,[],'No JS errors');
   const geom=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth}));
   assert.ok(geom.scroll<=geom.width+10,'no horizontal overflow');
   console.log('CHESS_MATCH_EXPERIENCE_PASS',width,bytes.length);
   await ctx.close();
  }
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
}
run().catch(e=>{console.error(e);process.exitCode=1});
