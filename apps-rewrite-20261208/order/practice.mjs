export const practiceRow=(size,quantity)=>({style:'Practice tee',colour:'Navy',size,quantity});
export const practiceOrder=()=>({orderId:'PRACTICE-01',revision:'R2',site:'Practice factory',rows:[practiceRow('M',30),practiceRow('L',30)]});
export const transferKey='vesa.rewrite.practice.tna-reference.v1';
export const revisionKey='vesa.rewrite.practice.po-revision.v1';
export function currentPracticeOrder(storage){
 try{
  if(storage.getItem(revisionKey)==='R3'){
   return {...practiceOrder(),revision:'R3',rows:[practiceRow('M',35),practiceRow('L',25)]};
  }
 }catch{/* Storage failures leave the unsaved practice scenario on its initial revision. */}
 return practiceOrder();
}
export function reviewNextRevision(storage){
 if(currentPracticeOrder(storage).revision==='R3')return false;
 storage.setItem(revisionKey,'R3');
 return true;
}
