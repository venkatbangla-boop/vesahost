import {initial,step,matchResult,square,pieceName,makeSave,openSave} from './game.mjs';
const el=id=>document.getElementById(id);
const glyph={p:'♟',n:'♞',b:'♝',r:'♜',q:'♛',k:'♚'};
const key='vesa.rewrite.chess.practice.v1';
let frames=[initial()],moves=[],current=0,selected=null,liveResult=matchResult(frames[0]);
const controls=Array.from({length:64},(_,i)=>{
 const button=document.createElement('button');button.type='button';button.dataset.square=square(i);
 button.className=(Math.floor(i/8)+i%8)%2?'dark':'light';
 button.addEventListener('click',()=>tap(i));
 button.addEventListener('keydown',event=>{
  const vertical=event.key==='ArrowUp'?-8:event.key==='ArrowDown'?8:0;
  const horizontal=event.key==='ArrowLeft'&&i%8>0?-1:event.key==='ArrowRight'&&i%8<7?1:0;
  const offset=vertical||horizontal;if(offset&&controls[i+offset]){event.preventDefault();controls[i+offset].focus();}
 });
 return button;
});
el('board').append(...controls);
function resultText(result,side){
 if(result.finished)return result.winner?(result.winner==='w'?'White':'Black')+' wins by checkmate':'Draw by stalemate';
 return (side==='w'?'White':'Black')+' to move'+(result.check?' · Check':'');
}
function render(){
 const pos=frames[current],onLive=current===moves.length;
 for(let i=0;i<64;i++){
  const piece=pos.board[i],b=controls[i];
  b.textContent=piece?glyph[piece[1]]:'';
  b.classList.toggle('white-piece',piece?.[0]==='w');
  b.classList.toggle('selected',selected===i);
  b.setAttribute('aria-label',square(i)+' '+pieceName(piece));
  b.setAttribute('aria-pressed',String(selected===i));
 }
 el('status').textContent=onLive?resultText(liveResult,pos.side):'Replay · move '+current+' of '+moves.length;
 el('back').disabled=current===0;
 el('next').disabled=onLive;
 el('resume').disabled=onLive;
}
function tap(to){
 if(current!==moves.length||liveResult.finished)return;
 const pos=frames[current],piece=pos.board[to];
 el('notice').textContent='';
 if(selected===null||piece?.[0]===pos.side){selected=piece?.[0]===pos.side?to:null;render();return;}
 const promote=pos.board[selected]?.[1]==='p'&&(to<=7||to>=56)?el('promotion').value:'';
 const move=square(selected)+square(to)+promote,next=step(pos,move);
 if(!next){el('notice').textContent='That move is not legal.';return;}
 if(moves.length>=500){el('notice').textContent='Practice games are limited to 500 moves.';return;}
 frames.push(next);moves.push(move);current=moves.length;selected=null;liveResult=matchResult(next);el('report').hidden=true;render();
 if(liveResult.finished){el('end-title').textContent=resultText(liveResult,next.side);el('dialog').showModal();}
}
function view(index){current=index;selected=null;el('notice').textContent='';render();}
el('back').addEventListener('click',()=>view(Math.max(0,current-1)));
el('next').addEventListener('click',()=>view(Math.min(moves.length,current+1)));
el('resume').addEventListener('click',()=>view(moves.length));
el('new').addEventListener('click',()=>{frames=[initial()];moves=[];liveResult=matchResult(frames[0]);el('report').hidden=true;view(0);});
el('save').addEventListener('click',()=>{
 try{localStorage.setItem(key,JSON.stringify(makeSave(moves,frames.at(-1))));el('notice').textContent='Game saved on this device.';}
 catch(error){el('notice').textContent=error.message;}
});
el('open').addEventListener('click',()=>{
 try{
  const copy=JSON.parse(localStorage.getItem(key)??'null');
  if(!copy)throw new Error('No game saved on this device.');
  const opened=openSave(copy);
  frames=opened.frames;moves=opened.moves;liveResult=matchResult(frames.at(-1));el('report').hidden=true;view(moves.length);
  el('notice').textContent='Saved game reopened. Move history verified.';
 }catch(error){el('notice').textContent=error.message;}
});
el('prepare').addEventListener('click',()=>{
 el('report-status').textContent=resultText(liveResult,frames.at(-1).side);
 el('moves').replaceChildren(...moves.map(move=>{const li=document.createElement('li');li.textContent=move;return li;}));
 el('report').hidden=false;el('report-title').focus();
});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
render();
