const permitted=['Identified','Enquiry recorded','Quote under review'];
const nonempty=value=>typeof value==='string'&&Boolean(value.trim());
const day=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
export function prepareAccount({account,contact,stage,evidence,followUp}){
 if(account?.practice!==true||!nonempty(account.id)||!nonempty(account.name)||!permitted.includes(stage))throw new TypeError('Select the practice buyer and a valid stage.');
 if(stage!=='Identified'&&(!nonempty(evidence?.source)||!day(evidence?.date)))throw new TypeError('A stage change needs dated practice evidence.');
 if(!contact?.id||contact.accountId!==account.id||typeof contact.email!=='string'||!/^[^\s@]+@example\.invalid$/i.test(contact.email))throw new TypeError('Use the scoped practice contact only.');
 if(followUp&&!day(followUp))throw new TypeError('Enter a valid local follow-up date.');
 return {account:{id:account.id,name:account.name,practice:true,segment:account.segment},contact:structuredClone(contact),stage,
  evidence:evidence?{source:evidence.source,date:evidence.date}:null,
  followUp:contact.suppressed||!followUp?null:followUp,
  followUpStatus:contact.suppressed?'Follow-up blocked: opted out':followUp?'Local follow-up noted':'No follow-up date',
  sending:'Nothing sent'};
}
export function recipientSummary(record){
 if(record?.account?.practice!==true||!permitted.includes(record.stage))throw new TypeError('Open a practice account.');
 return {name:record.account.name,segment:record.account.segment,stage:record.stage,practice:true,status:'Practice account summary'};
}
export function contactRelationship(first,second){
 if(!first?.id||!second?.id||!first.accountId||!second.accountId)throw new TypeError('Select both contacts.');
 if(first.id===second.id&&first.accountId===second.accountId)return 'Same record';
 if(nonempty(first.email)&&nonempty(second.email)&&first.email.trim().toLowerCase()===second.email.trim().toLowerCase())return 'Possible duplicate; review identity';
 return 'Separate records';
}
