/* Browser record and portable-copy adapter. Uses only the authenticated demo
 * namespace. A corrupted or invalid file receives no persistent mutation. */
(function(root){
'use strict';
class FreightLocalPort{
 static limit=500000;
 constructor(owner,storage=root.localStorage,book=root.VesaFreightBook){
  this.storage=storage;this.book=book;
  this.key='vesa.freight-booking.v1.'+encodeURIComponent(String(owner||'browser').trim().toLowerCase());
 }
 read(){
  const raw=this.storage.getItem(this.key);
  if(!raw)return {records:[],active:''};
  if(raw.length>FreightLocalPort.limit)throw Error('invalidCopy');
  const data=JSON.parse(raw);
  if(!Array.isArray(data.records)||data.records.length>50)throw Error('invalidCopy');
  return {active:data.active,records:data.records.map(r=>this.book.validate(r))};
 }
 save(record){
  const r=this.book.validate(record),data=this.read(),prior=data.records.find(v=>v.id===r.id);
  if((prior&&prior.revision!==r.revision)||(!prior&&r.revision!==0))throw Error('stale');
  r.revision++;
  data.records=[r,...data.records.filter(v=>v.id!==r.id)];data.active=r.id;
  const raw=JSON.stringify(data);
  if(data.records.length>50||raw.length>FreightLocalPort.limit)throw Error('storageLimit');
  this.storage.setItem(this.key,raw);return r;
 }
 encode(record){return JSON.stringify({format:'vesa-freight-copy-1',record:this.book.validate(record)},null,2);}
 /** A verified local import always receives its own record ID. */
 recover(text){
  if(typeof text!=='string'||text.length>FreightLocalPort.limit)throw Error('invalidCopy');
  const data=JSON.parse(text);
  if(data?.format!=='vesa-freight-copy-1')throw Error('invalidCopy');
  const record=this.book.validate(data.record);record.id=this.book.id();record.revision=0;
  return this.save(record);
 }
}
root.VesaFreightPort=FreightLocalPort;
})(window);
