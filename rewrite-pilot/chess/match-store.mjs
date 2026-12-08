import {makeSave,openSave,step,square} from './game.mjs';
export const modes=['Two players','Play computer'];
export function savePractice(moves,position,mode){
 if(!modes.includes(mode))throw Error('Choose a practice game mode.');
 return {...makeSave(moves,position),mode};
}
export function openPractice(raw){
 if(typeof raw!=='string'||raw.length>20000)throw Error('Select a practice game under 20 KB.');
 let record;try{record=JSON.parse(raw);}catch{throw Error('This file is not a practice game.');}
 const validated=openSave(record);
 const mode=record.mode??'Two players';
 if(!modes.includes(mode))throw Error('This game mode is not supported.');
 return {...validated,mode};
}
const value={p:1,n:3,b:3,r:5,q:9,k:0};
export function computerMove(position){
 if(position.side!=='b')return null;
 let best=null,score=-Infinity;
 for(let i=0;i<64;i++){
  const p=position.board[i];if(p?.[0]!=='b')continue;
  for(let j=0;j<64;j++){
   const destination=square(j),promotion=p[1]==='p'&&j>=56?'q':'',candidate=square(i)+destination+promotion;
   const next=step(position,candidate);if(!next)continue;
   const captured=position.board[j],central=7-(Math.abs(j%8-3.5)+Math.abs(Math.floor(j/8)-3.5));
   const s=(captured?value[captured[1]]*10:0)+(promotion?85:0)+central;
   if(s>score){score=s;best=candidate;}
  }
 }
 return best;
}
