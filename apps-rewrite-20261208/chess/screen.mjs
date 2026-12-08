import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {initial,step,matchResult,square,pieceName} from './game.mjs';
import {savePractice,openPractice,computerMove,modes} from './match-store.mjs';
const el=id=>document.getElementById(id);
const glyph={p:'♟',n:'♞',b:'♝',r:'♜',q:'♛',k:'♚'};
const key='vesa.rewrite.chess.practice.v1';
let frames=[initial()],moves=[],cursor=0,selected=null,focusIndex=52,mode='Two players',liveResult=matchResult(frames[0]),timer=null,epoch=0,fileEpoch=0;
const coordinates=new Set([0,7,56,63]);
const controls=Array.from({length:64},(_,i)=>{
 const b=document.createElement('button');b.type='button';b.dataset.square=square(i);
 b.className=(Math.floor(i/8)+i%8)%2?'dark':'light';
 const mark=document.createElement('span');mark.className='piece';mark.setAttribute('aria-hidden','true');b.append(mark);
 if(coordinates.has(i)){const coord=document.createElement('small');coord.textContent=square(i);coord.setAttribute('aria-hidden','true');b.append(coord);}
 b.addEventListener('focus',()=>roving(i));
 b.addEventListener('click',()=>tap(i));
 b.addEventListener('keydown',event=>{
  const dy=event.key==='ArrowUp'?-8:event.key==='ArrowDown'?8:0;
  const dx=event.key==='ArrowLeft'&&i%8>0?-1:event.key==='ArrowRight'&&i%8<7?1:0;
  const offset=dy||dx;if(offset&&controls[i+offset]){event.preventDefault();controls[i+offset].focus();}
  if(event.key==='Escape'){selected=null;render();}
 });return b;
});
function roving(i){focusIndex=i;controls.forEach((b,j)=>b.tabIndex=j===focusIndex?0:-1);}
el('board').append(...controls);roving(focusIndex);
el('mode').append(...modes.map(n=>new Option(n)));
function resultText(result,side){
 if(result.finished)return result.winner?(result.winner==='w'?'White':'Black')+' wins by checkmate':'Draw by stalemate';
 return (side==='w'?'White':'Black')+' to move'+(result.check?' · Check':'');
}
const onLive=()=>cursor===moves.length;
const whiteTurn=()=>frames.at(-1).side==='w';
function render(){
 const pos=frames[cursor],live=onLive();
 for(let i=0;i<64;i++){
  const piece=pos.board[i],b=controls[i];b.firstElementChild.textContent=piece?glyph[piece[1]]+'\uFE0E':'';
  b.classList.toggle('white-piece',piece?.[0]==='w');b.classList.toggle('selected',selected===i);
  b.setAttribute('aria-label',square(i)+' '+pieceName(piece));b.setAttribute('aria-pressed',String(selected===i));
 }
 el('status').textContent=live?resultText(liveResult,pos.side):'Replay · move '+cursor+' of '+moves.length;
 if(live&&mode==='Play computer'&&!whiteTurn()&&!liveResult.finished)el('status').textContent='Computer to move'+(liveResult.check?' · Check':'');
 el('back').disabled=cursor===0;el('next').disabled=live;el('resume').disabled=live;
}
function cancelComputer(){clearTimeout(timer);timer=null;epoch++;}
function planComputer(){
 if(timer!==null||!onLive()||whiteTurn()||mode!=='Play computer'||liveResult.finished)return;
 const task=epoch,from=frames.at(-1);
 timer=setTimeout(()=>{
  timer=null;
  if(task!==epoch||!onLive()||from!==frames.at(-1)||mode!=='Play computer')return;
  const move=computerMove(from);if(move)play(move);
 },450);
}
function play(move){
 const next=step(frames.at(-1),move);
 if(!next){el('notice').textContent='That move is not legal.';return;}
 if(moves.length>=500){el('notice').textContent='Practice games are limited to 500 moves.';return;}
 frames.push(next);moves.push(move);cursor=moves.length;selected=null;liveResult=matchResult(next);el('report').hidden=true;render();
 if(liveResult.finished){el('end-title').textContent=resultText(liveResult,next.side);el('dialog').showModal();}
 else planComputer();
}
function tap(to){
 if(!onLive()||liveResult.finished||(mode==='Play computer'&&!whiteTurn()))return;
 const pos=frames[cursor],piece=pos.board[to];el('notice').textContent='';
 if(selected===null||piece?.[0]===pos.side){selected=piece?.[0]===pos.side?to:null;render();return;}
 const promote=pos.board[selected]?.[1]==='p'&&(to<=7||to>=56)?el('promotion').value:'';
 play(square(selected)+square(to)+promote);
}
function view(i){cancelComputer();cursor=i;selected=null;el('notice').textContent='';render();planComputer();}
function swap(data){
 cancelComputer();fileEpoch++;frames=data.frames;moves=data.moves;mode=data.mode;el('mode').value=mode;
 liveResult=matchResult(frames.at(-1));el('report').hidden=true;view(moves.length);el('mode-label').textContent=mode;
}
function snapshot(){return savePractice(moves,frames.at(-1),mode);}
el('back').addEventListener('click',()=>view(Math.max(0,cursor-1)));
el('next').addEventListener('click',()=>view(Math.min(moves.length,cursor+1)));
el('resume').addEventListener('click',()=>view(moves.length));
el('new').addEventListener('click',()=>{
 if(moves.length&&!window.confirm('Start a new game? The saved copy will stay on this device.'))return;
 swap({frames:[initial()],moves:[],mode:el('mode').value});
});
el('save').addEventListener('click',()=>{
 try{releaseLocal.setItem(key,JSON.stringify(snapshot()));el('notice').textContent='Game saved on this device.';}
 catch(error){el('notice').textContent=error.message;}
});
el('open').addEventListener('click',()=>{
 try{
  const raw=releaseLocal.getItem(key);if(!raw)throw Error('No game saved on this device.');
  swap(openPractice(raw));el('notice').textContent='Saved game reopened. Move history verified.';
 }catch(error){el('notice').textContent=error.message;}
});
el('download').addEventListener('click',()=>{
 try{const blob=new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='VESA-practice-chess.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
 catch(error){el('notice').textContent=error.message;}
});
el('restore').addEventListener('click',async()=>{
 const file=el('file').files[0],task=++fileEpoch;
 try{
  if(!file||file.size>20000)throw Error('Select a practice game under 20 KB.');
  const data=openPractice(await file.text());
  if(task!==fileEpoch)return;
  swap(data);el('notice').textContent='Game file opened. Move history verified.';
 }catch(error){if(task===fileEpoch)el('notice').textContent=error.message;}
});
el('prepare').addEventListener('click',()=>{
 el('report-status').textContent=resultText(liveResult,frames.at(-1).side);
 el('moves').replaceChildren(...moves.map(move=>{const li=document.createElement('li');li.textContent=move;return li;}));
 el('report').hidden=false;el('report-title').focus();
});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
render();
