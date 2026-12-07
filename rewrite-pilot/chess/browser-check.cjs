const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.goto('http://127.0.0.1:8778/launcher/');
   await page.getByLabel('Search apps').fill('chess');
   await page.getByRole('link',{name:/Chess Beast/}).click();
   const pos=s=>page.locator('[data-square="'+s+'"]');
   const move=async(from,to)=>{await pos(from).click();await pos(to).click();};
   await move('e2','e5');
   await page.getByText('That move is not legal.',{exact:true}).waitFor();
   await pos('e2').focus();
   await page.keyboard.press('ArrowUp');
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.square),'e3');
   await move('e2','e4');await move('e7','e5');
   await page.getByRole('button',{name:'Save game'}).click();
   await page.getByRole('button',{name:'Previous move'}).click();
   await page.getByText('Replay · move 1 of 2',{exact:true}).waitFor();
   await page.getByRole('button',{name:'Back to game'}).click();
   assert.equal(await pos('e5').getAttribute('aria-label'),'e5 Black pawn');
   await page.reload();
   await page.getByRole('button',{name:'Open saved game'}).click();
   await page.getByText('Saved game reopened. Move history verified.',{exact:true}).waitFor();
   await page.evaluate(()=>{
    const key='vesa.rewrite.chess.practice.v1',record=JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key,JSON.stringify({...record,signature:'does-not-match'}));
   });
   await page.getByRole('button',{name:'Open saved game'}).click();
   await page.getByText('Saved board and moves do not match. Replay withheld.',{exact:true}).waitFor();
   await page.getByRole('button',{name:'New game'}).click();
   await move('f2','f3');await move('e7','e5');await move('g2','g4');await move('d8','h4');
   await page.getByRole('dialog').getByText('Black wins by checkmate').waitFor();
   await page.getByRole('button',{name:'Back to board'}).click();
   await page.getByRole('button',{name:'Prepare report'}).click();
   await page.getByRole('heading',{name:'Practice chess report'}).waitFor();
   if(width===390)await page.pdf({path:'chess-practice.pdf',format:'A4'});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   assert.deepEqual(errors,[]);
   console.log(width+'px: keyboard, legal moves, save/replay, refused mismatch and checkmate dialog PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
