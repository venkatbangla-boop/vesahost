// Release-local adapter. Old App Centre and older app storage are never read or changed.
const prefix='vesa.appcentre.20261208:';
function adapter(area){
 function keys(){return Array.from({length:area.length},(_,i)=>area.key(i)).filter(k=>k?.startsWith(prefix));}
 return Object.freeze({
  getItem:key=>area.getItem(prefix+String(key)),
  setItem:(key,value)=>area.setItem(prefix+String(key),value),
  removeItem:key=>area.removeItem(prefix+String(key)),
  key:index=>keys()[index]?.slice(prefix.length)??null,
  get length(){return keys().length;}
 });
}
export const releaseLocal=adapter(window.localStorage);
export const releaseSession=adapter(window.sessionStorage);
export const onReleaseStorage=callback=>window.addEventListener('storage',event=>{
 if(event.key===null)callback({key:null});
 else if(event.key?.startsWith(prefix))callback({key:event.key.slice(prefix.length)});
});
