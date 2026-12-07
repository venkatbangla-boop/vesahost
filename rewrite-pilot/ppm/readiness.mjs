const checks=['sample','materials','measurements','safety'];
const statuses=['Pending','Passed in practice','Failed in practice'];
const decisions=['Not recorded','GO','HOLD','Conditional GO'];

export function reviewMeeting({basis,active,recorded,criteria,quantity,condition=null,at}){
  if(!decisions.includes(recorded)||!Number.isSafeInteger(quantity)||quantity<1||!Number.isFinite(Date.parse(at))) throw new TypeError('Check the meeting decision, date and quantity.');
  if(!basis?.practice||!active?.practice||!basis.orderId||!basis.revision||!basis.site||!basis.sourceCheckId||
    !Number.isSafeInteger(basis.quantity)||quantity>basis.quantity||
    ['orderId','revision','site','sourceCheckId','quantity'].some(k=>basis[k]!==active[k])){
    return {recorded,readiness:'HOLD',release:'Not authorised',reasons:['Current PO scope is not confirmed for this practice record.']};
  }
  if(checks.some(key=>!statuses.includes(criteria?.[key]))) throw new TypeError('Review each requirement.');
  const reasons=checks.filter(key=>criteria[key]!=='Passed in practice').map(key=>key[0].toUpperCase()+key.slice(1)+': '+criteria[key]);
  if(recorded==='HOLD'||recorded==='Not recorded')reasons.push('No GO decision recorded.');
  if(recorded==='Conditional GO'&&(!condition||!String(condition.by??'').trim()||!String(condition.reason??'').trim()||
    !Number.isSafeInteger(condition.limit)||condition.limit<quantity||condition.limit>basis.quantity||
    !Number.isFinite(Date.parse(condition.expires))||Date.parse(condition.expires)<=Date.parse(at))) reasons.push('Condition, approver, quantity or expiry is not valid for this scope.');
  return {recorded,readiness:reasons.length?'HOLD':recorded==='Conditional GO'?'Conditional in practice':'Ready in practice',release:'Not authorised',reasons};
}
