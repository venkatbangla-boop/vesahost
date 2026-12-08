import {reopenCheck} from './snapshot.mjs';
import {compareOrder} from './order.mjs';
import {practiceOrder,practiceRow} from './practice.mjs';
export const maxBackupBytes=64*1024;
function scoped(copy){
 const first=practiceOrder();
 const ref=copy?.revision==='R3'?{...first,revision:'R3',rows:[practiceRow('M',35),practiceRow('L',25)]}:first;
 if(copy?.orderId!==ref.orderId||copy?.site!==ref.site||copy?.revision!==ref.revision||
    typeof copy.id!=='string'||!/^[a-z0-9-]{1,80}$/i.test(copy.id)||
    ![copy.original,copy.draft].every(rows=>Array.isArray(rows)&&rows.length===2&&
      rows.every((row,i)=>row?.style==='Practice tee'&&row.colour==='Navy'&&row.size===['M','L'][i]&&Number.isInteger(row.quantity)&&row.quantity>=0&&row.quantity<=999999)))throw Error('This copy does not match a supported practice order.');
 const {check,...saved}=reopenCheck(copy);
 if(compareOrder(ref.rows,saved.original).status!=='Quantities match')throw Error('The source quantities do not match this practice revision.');
 return saved;
}
export function writeCheckedBackup(copy){
 return JSON.stringify({type:'vesa-practice-po',version:1,copy:scoped(copy)});
}
export function readCheckedBackup(text){
 let file;
 try{file=JSON.parse(text);}catch{throw Error('This saved copy could not be read.');}
 if(file?.type!=='vesa-practice-po'||file.version!==1)throw Error('Choose a saved practice PO copy.');
 return scoped(file.copy);
}
