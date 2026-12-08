const fabrics=['Cotton jersey','Cotton piqué','Polyester fleece'];
const silhouettes=['Classic crew tee','Relaxed polo','Straight jogger'];
export function createDraft({source,selected,buyer,id,revision}){
 if(source?.practice!==true||!source.id||!source.revision||typeof buyer!=='string'||!buyer.trim()||buyer===source.buyer||
    typeof id!=='string'||!id.trim()||!revision||!Array.isArray(selected)||!selected.length||selected.some(key=>!['fabric','silhouette'].includes(key)))throw new TypeError('Choose a new practice buyer and at least one technical detail.');
 const technical={};
 if(selected.includes('fabric')){
  if(!fabrics.includes(source.fabric))throw new TypeError('Fabric is not a generic practice detail.');
  technical.fabric=source.fabric;
 }
 if(selected.includes('silhouette')){
  if(!silhouettes.includes(source.silhouette))throw new TypeError('Silhouette is not a generic practice detail.');
  technical.silhouette=source.silhouette;
 }
 return {practice:true,id,revision,buyer,technical,sourceReference:{id:source.id,revision:source.revision},
   status:'Draft',approval:'Pending new buyer review'};
}
export function recipientBoard(draft,buyer){
 if(draft?.practice!==true||draft.buyer!==buyer||!draft.id||!draft.revision||!draft.technical)throw new TypeError('Select the intended practice recipient.');
 const detail=[];
 if(fabrics.includes(draft.technical.fabric))detail.push({label:'Fabric',value:draft.technical.fabric});
 if(silhouettes.includes(draft.technical.silhouette))detail.push({label:'Silhouette',value:draft.technical.silhouette});
 return {title:'Practice product concept',id:draft.id,revision:draft.revision,buyer,
  detail,status:'Practice draft',approval:'Pending new buyer review'};
}
