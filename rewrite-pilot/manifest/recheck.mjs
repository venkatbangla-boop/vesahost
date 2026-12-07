export const manifestKey='vesa.rewrite.practice.carton-manifest';
export const fixture=Object.freeze([
 ['N07','Navy','07',6,0,false], ['W07','White','07',6,0,false],
 ['N08','Navy','08',4,4,false], ['W08','White','08',6,6,true]
].map(([id,colour,label,m,l,opened])=>Object.freeze({id,style:'Practice tee',colour,label,m,l,opened})));
export const scope='PRACTICE-RECHECK-01';
export function validScope(ref,current){
 return ref?.scope===scope&&current?.scope===scope&&[1,2].includes(ref.revision)&&ref.revision===current.revision;
}
export function evaluateRecheck(ids, rows=null){
 if(!Array.isArray(ids)||ids.length===0||new Set(ids).size!==ids.length)throw Error('Select distinct cartons.');
 const selected=ids.map(id=>fixture.find(c=>c.id===id));
 if(selected.some(c=>!c||c.opened))throw Error('Use only eligible cartons on this packing list.');
 const available=selected.reduce((n,c)=>n+c.m+c.l,0);
 const coverage=rs=>new Set(rs.filter(c=>c.m+c.l>0).map(c=>c.colour)).size===2&&rs.some(c=>c.m>0)&&rs.some(c=>c.l>0);
 if(available<13||!coverage(selected))return {available,ready:false,message:available+' available. Select at least 13 pieces covering both colours and sizes M and L.'};
 if(rows===null)return {available,ready:false,message:available+' available. Enter pieces actually checked by carton and size.'};
 if(rows.length!==selected.length||rows.some((r,i)=>r.id!==selected[i].id||['m','l'].some(size=>!Number.isSafeInteger(r[size])||r[size]<0||r[size]>selected[i][size])))throw Error('Pieces checked cannot exceed the carton’s listed quantity for either size.');
 const actual=rows.map((r,i)=>({...r,colour:selected[i].colour}));
 const checked=actual.reduce((n,r)=>n+r.m+r.l,0),ready=checked>=13&&coverage(actual);
 return {available,checked,ready,message:ready?checked+' pieces checked across both colours and sizes. Internal recheck only.':checked+' checked. Check at least 13 pieces covering both colours and sizes M and L.'};
}
export function readManifest(storage){
 try{return JSON.parse(storage.getItem(manifestKey));}catch{return null;}
}
