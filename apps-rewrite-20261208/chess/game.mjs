const files='abcdefgh';
const pNames={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const other=side=>side==='w'?'b':'w';
export const square=i=>files[i%8]+(8-Math.floor(i/8));
export const pieceName=p=>p?(p[0]==='w'?'White ':'Black ')+pNames[p[1]]:'empty';
const index=s=>typeof s==='string'&&/^[a-h][1-8]$/.test(s)?(8-Number(s[1]))*8+files.indexOf(s[0]):-1;
export function initial(){
 const back=[...'rnbqkbnr'];
 return {side:'w',rights:'KQkq',ep:null,board:[...back.map(p=>'b'+p),...Array(8).fill('bp'),...Array(32).fill(null),...Array(8).fill('wp'),...back.map(p=>'w'+p)]};
}
function clear(board,from,to){
 const r0=Math.floor(from/8),c0=from%8,r1=Math.floor(to/8),c1=to%8;
 const dy=Math.sign(r1-r0),dx=Math.sign(c1-c0);
 for(let r=r0+dy,c=c0+dx;r!==r1||c!==c1;r+=dy,c+=dx)if(board[r*8+c])return false;
 return true;
}
function attacks(board,from,to){
 if(from===to||!board[from])return false;
 const [side,type]=board[from],dy=Math.floor(to/8)-Math.floor(from/8),dx=to%8-from%8;
 const a=Math.abs(dy),b=Math.abs(dx);
 if(type==='p')return a===1&&b===1&&dy===(side==='w'?-1:1);
 if(type==='n')return a*b===2;
 if(type==='k')return Math.max(a,b)===1;
 if(type==='r'&&(a===0||b===0)||type==='b'&&a===b||type==='q'&&(a===0||b===0||a===b))return clear(board,from,to);
 return false;
}
function threatened(board,to,side){return board.some((piece,from)=>piece?.[0]===side&&attacks(board,from,to));}
const rookRights={0:'q',7:'k',56:'Q',63:'K'};

export function step(position,move){
 if(typeof move!=='string'||!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move))return null;
 const from=index(move.slice(0,2)),to=index(move.slice(2,4));
 const board=position.board, piece=board[from],target=board[to],side=position.side;
 if(from===to||!piece||piece[0]!==side||target?.[0]===side||target?.[1]==='k')return null;
 const row=Math.floor(from/8),endRow=Math.floor(to/8),dy=endRow-row,dx=to%8-from%8;
 const opponent=other(side),type=piece[1],forward=side==='w'?-1:1;
 let capture=null,newEP=null,rookFrom=null,rookTo=null,can=false;
 if(type==='p'){
  if(dx===0&&!target&&dy===forward)can=true;
  if(dx===0&&!target&&dy===2*forward&&row===(side==='w'?6:1)&&!board[from+forward*8]){
    can=true;newEP=from+forward*8;
  }
  if(Math.abs(dx)===1&&dy===forward){
    if(target)can=true;
    else if(position.ep===to&&board[to-forward*8]===opponent+'p'){can=true;capture=to-forward*8;}
  }
 }else if(type==='k'&&dy===0&&Math.abs(dx)===2&&from===(side==='w'?60:4)){
  const kingside=dx>0,required=side==='w'?(kingside?'K':'Q'):(kingside?'k':'q');
  rookFrom=row*8+(kingside?7:0);rookTo=from+Math.sign(dx);
  can=position.rights.includes(required)&&board[rookFrom]===side+'r'&&clear(board,from,rookFrom)&&
      [from,rookTo,to].every(i=>!threatened(board,i,opponent));
 }else can=attacks(board,from,to);
 if(!can)return null;
 const promotion=type==='p'&&(endRow===0||endRow===7);
 if((promotion&&!move[4])||(!promotion&&move[4]))return null;
 const next=board.slice();
 next[from]=null;next[to]=promotion?side+move[4]:piece;
 if(capture!==null)next[capture]=null;
 if(rookFrom!==null){next[rookFrom]=null;next[rookTo]=side+'r';}
 const king=next.indexOf(side+'k');
 if(king<0||threatened(next,king,opponent))return null;
 let rights=position.rights;
 if(type==='k')rights=rights.replace(side==='w'?/[KQ]/g:/[kq]/g,'');
 if(type==='r'&&rookRights[from])rights=rights.replace(rookRights[from],'');
 if(target?.[1]==='r'&&rookRights[to])rights=rights.replace(rookRights[to],'');
 return {board:next,ep:newEP,rights,side:opponent};
}
export function matchResult(position){
 const {board,side}=position;
 const check=threatened(board,board.indexOf(side+'k'),other(side));
 for(let from=0;from<64;from++){
  if(board[from]?.[0]!==side)continue;
  for(let to=0;to<64;to++){
   const promotion=board[from]?.[1]==='p'&&(to<8||to>=56);
   if(step(position,square(from)+square(to)+(promotion?'q':'')))return {finished:false,check};
  }
 }
 return {finished:true,check,winner:check?other(side):null};
}
export const signature=position=>[position.board.map(value=>value??'--').join(''),position.side,position.rights,position.ep].join('|');
export function replay(moves){
 if(!Array.isArray(moves)||moves.length>500)throw new TypeError('This move history cannot be opened.');
 const frames=[initial()];
 for(const move of moves){
  const next=step(frames.at(-1),move);
  if(!next)throw new TypeError('A move does not match the game rules.');
  frames.push(next);
 }
 return frames;
}
export function makeSave(moves,position){
 const frames=replay(moves);
 if(signature(frames.at(-1))!==signature(position))throw new TypeError('The board does not match the move history.');
 return {format:1,moves:[...moves],signature:signature(position)};
}
export function openSave(record){
 if(record?.format!==1)throw new TypeError('This saved game cannot be opened.');
 const frames=replay(record.moves);
 if(signature(frames.at(-1))!==record.signature)throw new TypeError('Saved board and moves do not match. Replay withheld.');
 return {frames,moves:[...record.moves]};
}
