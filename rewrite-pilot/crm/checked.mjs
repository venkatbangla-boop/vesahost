export const crmKey='vesa.rewrite.crm.local.v1';
export const stages=['New','Researching','Ready for internal review','On hold','Closed'];
const empty=()=>({format:1,accounts:[],contacts:[],events:[]});
const key=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
const txt=(v,label,max=100)=>{
 if(typeof v!=='string'||!v.trim()||v.trim().length>max||/[\x00-\x1f]/.test(v))throw Error('Enter '+label+'.');return v.trim();
};
function date(v){
 if(typeof v!=='string'||!/^\d{4}-\d\d-\d\d$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)throw Error('Enter a valid date.');
 return v;
}
function read(storage){
 const r=JSON.parse(storage.getItem(crmKey)??JSON.stringify(empty()));
 if(r?.format!==1||!Array.isArray(r.accounts)||!Array.isArray(r.contacts)||!Array.isArray(r.events)||
  r.accounts.length>80||r.contacts.length>180||r.events.length>300)throw Error('Unable to read practice CRM.');
 return r;
}
const write=(storage,data)=>storage.setItem(crmKey,JSON.stringify(data));
const get=(rows,id,label)=>{const r=rows.find(x=>x.id===id);if(!r)throw Error('Choose '+label+'.');return r;};
export function accountList(storage){return read(storage).accounts;}
export function saveAccount(storage,input){
 const r=read(storage),name=txt(input.name,'a synthetic account name'),country=txt(input.country,'the market',60);
 if(r.accounts.length>=80)throw Error('Practice account limit reached.');
 if(r.accounts.some(a=>key(a.name)===key(name)&&key(a.country)===key(country)))throw Error('This practice account already exists. No records merged.');
 const id=r.accounts.length+1;r.accounts.push({id,name,country});write(storage,r);return id;
}
export function saveContact(storage,id,input){
 const r=read(storage);get(r.accounts,id,'an account');
 if(r.contacts.length>=180)throw Error('Practice contact limit reached.');
 const email=txt(input.email,'a synthetic email ending in .invalid',100).toLowerCase();
 if(!/^[a-z0-9._+-]+@[a-z0-9.-]+\.invalid$/.test(email))throw Error('Use a synthetic email ending in .invalid.');
 const person=txt(input.person,'a synthetic contact name'),role=txt(input.role,'a role'),source=txt(input.source,'a private source reference');
 const phone=input.phone?txt(input.phone,'a synthetic phone number',18):'';
 if(phone&&!/^\+1 202 555 01\d\d$/.test(phone))throw Error('Use a fictional phone in the format +1 202 555 01xx.');
 if(r.contacts.some(c=>c.email===email))throw Error('This synthetic email is already recorded. No contacts were merged.');
 const contactId=r.contacts.length+1;r.contacts.push({id:contactId,account:id,email,person,role,source,phone});write(storage,r);return contactId;
}
export function recordEvent(storage,id,input){
 const r=read(storage);get(r.accounts,id,'an account');
 if(r.events.length>=300)throw Error('Practice evidence limit reached.');
 const at=date(input.at),known=date(input.known),ref=txt(input.ref,'a private evidence reference');
 if(known<at)throw Error('Evidence cannot be known before it happened.');
 if(r.events.some(e=>e.account===id&&key(e.ref)===key(ref)))throw Error('This evidence reference is already recorded.');
 const kind=input.kind;
 let stage='',contact=null,due='';
 if(kind==='Stage update'){
  stage=input.stage;if(!stages.includes(stage))throw Error('Choose a stage.');
 }else if(kind==='Suppress contact'){
  const match=get(r.contacts,Number(input.contact),'a contact');if(match.account!==id)throw Error('This contact belongs to a different account.');
  contact=match.id;
 }else if(kind==='Local follow-up'){
  const match=get(r.contacts,Number(input.contact),'a contact');if(match.account!==id)throw Error('This contact belongs to a different account.');
  if(r.events.some(e=>e.account===id&&e.contact===match.id&&e.kind==='Suppress contact'))throw Error('This contact is suppressed. Follow-up not saved.');
  contact=match.id;due=date(input.due);if(due<at)throw Error('Choose a follow-up date on or after the event.');
 }else throw Error('Choose an evidence type.');
 const event=r.events.length+1;r.events.push({id:event,account:id,kind,at,known,ref,stage,contact,due});write(storage,r);return event;
}
export function accountReview(storage,id,cutoff){
 date(cutoff);const r=read(storage),account=get(r.accounts,id,'an account'),contacts=r.contacts.filter(c=>c.account===id);
 const events=r.events.filter(e=>e.account===id&&e.at<=cutoff&&e.known<=cutoff);
 const updates=events.filter(e=>e.kind==='Stage update'),latest=updates.map(e=>e.at).sort().at(-1);
 const recent=updates.filter(e=>e.at===latest),options=new Set(recent.map(e=>e.stage));
 const stage=options.size>1?'Review conflicting stages':recent[0]?.stage??'New';
 // Suppression remains active for today's operations even while reviewing an earlier stage.
 const blocked=new Set(r.events.filter(e=>e.account===id&&e.kind==='Suppress contact').map(e=>e.contact));
 const followups=events.filter(e=>e.kind==='Local follow-up'&&!blocked.has(e.contact)).map(e=>e.due).sort();
 return {account,cutoff,stage,contacts:contacts.map(c=>({...c,suppressed:blocked.has(c.id)})),followups,action:'No messages sent'};
}
export function crmRows(r){
 return [['Account',r.account.name],['Market',r.account.country],['Review through',r.cutoff],['Stage',r.stage],['Action',r.action]];
}
export function backupCRM(storage){return JSON.stringify(read(storage),null,2);}
export function restoreCRM(storage,raw){
 const existing=read(storage);
 if(existing.accounts.length||existing.contacts.length||existing.events.length)throw Error('Restore only to an empty practice CRM. Existing records were not changed.');
 if(typeof raw!=='string'||raw.length>250000)throw Error('Choose a practice backup under 250 KB.');
 const parsed=JSON.parse(raw);
 const tmp=new Map(),s={getItem:k=>tmp.get(k)??null,setItem:(k,v)=>tmp.set(k,v)};
 if(parsed?.format!==1||!Array.isArray(parsed.accounts)||!Array.isArray(parsed.contacts)||!Array.isArray(parsed.events))throw Error('Choose a practice CRM backup.');
 if(parsed.accounts.length>80||parsed.contacts.length>180||parsed.events.length>300)throw Error('Practice backup exceeds record limits.');
 for(const x of parsed.accounts)if(saveAccount(s,x)!==x.id)throw Error('Invalid practice account sequence.');
 for(const x of parsed.contacts)if(saveContact(s,x.account,x)!==x.id)throw Error('Invalid practice contact sequence.');
 for(const x of parsed.events)if(recordEvent(s,x.account,x)!==x.id)throw Error('Invalid practice evidence sequence.');
 write(storage,read(s));return parsed.accounts.length;
}
