import {createDraft,recipientBoard} from './board.mjs';
export const fabrics=['Cotton jersey','Cotton piqué','Polyester fleece'],silhouettes=['Classic crew tee','Relaxed polo','Straight jogger'];
export const buyers=['Practice Buyer A','Practice Buyer B','Practice Buyer C'];
export const boardKey='vesa.rewrite.development.boards.v1';
const integrity=['fabric','silhouette'];
const cleanText=(s,label,max,optional=false)=>{
 if(optional&&s==='')return '';
 if(typeof s!=='string'||!s.trim()||s.trim().length>max||/[\x00-\x1f]/.test(s))throw Error('Enter '+label+'.');return s.trim();
};
function identity(input){
 if(!buyers.includes(input.buyer))throw Error('Choose a practice buyer.');
 const style=cleanText(input.id,'a style reference',40),revision=cleanText(input.revision,'a board revision',40);
 if(!/^[A-Za-z0-9-]+$/.test(style)||!/^[A-Za-z0-9-]+$/.test(revision))throw Error('Use letters, numbers or hyphens for the references.');
 return {id:style,revision,buyer:input.buyer};
}
function history(storage){
 const rows=JSON.parse(storage.getItem(boardKey)??'[]');
 if(!Array.isArray(rows)||rows.length>50||rows.some((r,i)=>r.version!==i+1||r.board?.practice!==true))throw Error('Unable to read the local boards.');
 return rows;
}
function store(storage,board){
 const rows=history(storage);
 if(rows.length>=50)throw Error('This device already has 50 saved boards.');
 if(rows.some(r=>r.board.buyer===board.buyer&&r.board.id.toLowerCase()===board.id.toLowerCase()&&r.board.revision.toLowerCase()===board.revision.toLowerCase()))throw Error('Use a new revision for this style. The original stays frozen.');
 const version=rows.length+1;storage.setItem(boardKey,JSON.stringify([...rows,{version,board}]));return version;
}
export function saveOriginal(storage,input){
 const info=identity(input),technical={};
 for(const [k,allowed] of [['fabric',fabrics],['silhouette',silhouettes]]){
  if(input[k]&&!allowed.includes(input[k]))throw Error('Choose a generic '+k+'.');if(input[k])technical[k]=input[k];
 }
 if(!technical.fabric&&!technical.silhouette)throw Error('Choose at least one technical detail.');
 const privateNote=cleanText(input.privateNote,'a private note',200,true);
 return store(storage,{...info,practice:true,technical,privateNote,sourceReference:null,status:'Draft',approval:'Pending new buyer review'});
}
export function saveDerived(storage,version,selected,target){
 const source=openBoard(storage,version);
 if(!Array.isArray(selected)||selected.some(s=>!integrity.includes(s)))throw Error('Choose fabric and/or silhouette only.');
 const info=identity(target);
 const original={practice:true,id:source.id,buyer:source.buyer,revision:source.revision,...source.technical};
 const draft=createDraft({source:original,selected,...info});
 return store(storage,{...draft,privateNote:'',sourceReference:{...draft.sourceReference,version}});
}
export function openBoard(storage,version){
 const row=history(storage).find(r=>r.version===version);if(!row)throw Error('Choose a saved board.');
 return row.board;
}
export const listBoards=storage=>history(storage).map(r=>({version:r.version,...identity(r.board)}));
export function boardShareRows(board,buyer){
 const r=recipientBoard(board,buyer);
 return [['Buyer',r.buyer],['Style reference',r.id],['Board revision',r.revision],
 ...r.detail.map(d=>[d.label,d.value]),['State',r.approval],['Use','Concept only. No production or artwork approval.']];
}
